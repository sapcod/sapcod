'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AlertTriangle, Bell, CheckCircle2, Clock, Info, X, XCircle } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: ToastType;
  at: string;
}

declare global {
  interface Window {
    sapcodNotify?: (message: string, type?: ToastType, title?: string) => void;
  }
}

const SESSION_DURATION_MS = 5 * 60 * 1000; // 5 minutes

function describeApiUpdate(url: string, method: string): string | null {
  const cleanUrl = url.split('?')[0];
  if (
    cleanUrl.includes('/auth/login') ||
    cleanUrl.includes('/auth/logout') ||
    cleanUrl.includes('/auth/me') ||
    cleanUrl.includes('/support/presence') ||
    cleanUrl.includes('/ai/')
  ) {
    return null;
  }
  const verb = method.toUpperCase();
  if (cleanUrl.includes('/project-phases')) return 'Project phase & notes synced to Client Portal.';
  if (cleanUrl.includes('/portal/projects')) return verb === 'DELETE' ? 'Project removed.' : 'Project details updated.';
  if (cleanUrl.includes('/portal/invoices')) return verb === 'DELETE' ? 'Invoice deleted.' : 'Invoice updated & synced.';
  if (cleanUrl.includes('/portal/payment-links')) return 'Payment link generated.';
  if (cleanUrl.includes('/portal/amc')) return 'AMC plan updated.';
  if (cleanUrl.includes('/portal/users')) return verb === 'DELETE' ? 'User removed.' : 'Account profile updated.';
  if (cleanUrl.includes('/portal/tickets') || cleanUrl.includes('/support')) return 'Support chat updated.';
  if (cleanUrl.includes('/integrations/test')) return 'Integration test completed.';
  if (cleanUrl.includes('/integrations')) return 'Integration settings saved.';
  if (cleanUrl.includes('/quote')) return 'CRM quote & notes updated.';
  if (cleanUrl.includes('/contact')) return 'Contact inquiry updated.';
  if (cleanUrl.includes('/appointment')) return 'Meeting record updated.';
  if (cleanUrl.includes('/coupons')) return 'Coupon settings updated.';
  if (cleanUrl.includes('/pricing')) return 'Service pricing updated.';
  if (cleanUrl.includes('/blogs')) return 'Blog post saved.';
  if (cleanUrl.includes('/newsletter')) return 'Newsletter settings updated.';
  if (cleanUrl.includes('/partner')) return 'Partner record updated.';
  if (cleanUrl.includes('/press-logos') || cleanUrl.includes('/clients')) return 'Logo showcase updated.';
  if (cleanUrl.includes('/popups')) return 'Promo banner updated.';
  if (cleanUrl.includes('/whatsapp')) return 'WhatsApp settings updated.';
  if (cleanUrl.includes('/acquisition/')) return 'Acquisition record updated.';
  return 'Changes saved successfully.';
}

function getPanelContext(pathname: string): {
  panel: 'portal' | 'acquisition' | 'partner';
  isAuthPage: boolean;
  loginPath: string;
  logoutApi: string;
  meApi?: string;
} | null {
  if (pathname.startsWith('/portal')) {
    return {
      panel: 'portal',
      isAuthPage: pathname === '/portal/login' || pathname.startsWith('/portal/reset-password'),
      loginPath: '/portal/login',
      logoutApi: '/api/auth/logout',
      meApi: '/api/auth/me',
    };
  }
  if (pathname.startsWith('/acquisition')) {
    return {
      panel: 'acquisition',
      isAuthPage: pathname === '/acquisition/login',
      loginPath: '/acquisition/login',
      logoutApi: '/api/acquisition/auth/logout',
    };
  }
  if (pathname.startsWith('/partner/dashboard')) {
    return {
      panel: 'partner',
      isAuthPage: false,
      loginPath: '/partner/login',
      logoutApi: '/api/partner/auth/logout',
    };
  }
  if (pathname === '/partner/login' || pathname === '/partner/register') {
    return {
      panel: 'partner',
      isAuthPage: true,
      loginPath: '/partner/login',
      logoutApi: '/api/partner/auth/logout',
    };
  }
  return null;
}

export default function PortalSessionAndNotify({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const warnedRef = useRef(false);
  const loggedOutRef = useRef(false);
  const expiresAtRef = useRef<number | null>(null);

  const ctx = getPanelContext(pathname);

  const pushToast = useCallback((message: string, type: ToastType = 'info', title?: string) => {
    const cleanMsg = (message || '').trim();
    if (!cleanMsg) return;
    const defaultTitle =
      type === 'success'
        ? 'Update Confirmed'
        : type === 'error'
          ? 'Action Failed'
          : type === 'warning'
            ? 'Session Alert'
            : 'Notification';
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const item: ToastItem = {
      id,
      title: title || defaultTitle,
      message: cleanMsg,
      type,
      at: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }),
    };
    setToasts((prev) => [item, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Expose global helper
  useEffect(() => {
    window.sapcodNotify = pushToast;
    return () => {
      delete window.sapcodNotify;
    };
  }, [pushToast]);

  // Show session expired popup on login pages
  useEffect(() => {
    if (!ctx?.isAuthPage) return;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const reason = params.get('reason') || params.get('error');
      if (reason === 'session_expired') {
        pushToast(
          'For security, your session ended automatically after 5 minutes. Please sign in again.',
          'warning',
          'Session Timed Out'
        );
      }
    }
  }, [ctx?.isAuthPage, pushToast]);

  // Auto-logout helper
  const forceLogout = useCallback(async () => {
    if (!ctx || loggedOutRef.current) return;
    loggedOutRef.current = true;
    try {
      await fetch(ctx.logoutApi, { method: 'POST' });
    } catch {
      // ignore network error during logout
    }
    try {
      sessionStorage.removeItem('sapcod_session_exp_' + ctx.panel);
    } catch {
      // ignore
    }
    router.push(`${ctx.loginPath}?reason=session_expired`);
  }, [ctx, router]);

  // Intercept mutation fetch requests inside authenticated panels to show clear popup notifications
  useEffect(() => {
    if (!ctx || ctx.isAuthPage || typeof window === 'undefined') return;
    const originalFetch = window.fetch.bind(window);

    const patchedFetch: typeof window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
      const res = await originalFetch(input, init);

      if (url.includes('/api/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        const label = describeApiUpdate(url, method);
        if (label) {
          res
            .clone()
            .json()
            .then((data: any) => {
              if (!res.ok || data?.success === false) {
                const errText = data?.error || data?.message || 'Could not complete the update.';
                pushToast(String(errText), 'error', 'Update Failed');
              } else {
                const okText =
                  typeof data?.message === 'string' && data.message.trim()
                    ? data.message.trim()
                    : label;
                pushToast(okText, 'success', 'Update Saved');
              }
            })
            .catch(() => {
              if (!res.ok) {
                pushToast('Request failed. Please try again.', 'error', 'Update Failed');
              } else {
                pushToast(label, 'success', 'Update Saved');
              }
            });
        }
      }

      if (
        res.status === 401 &&
        url.includes('/api/') &&
        !url.includes('/auth/login') &&
        !url.includes('/integrations/test') &&
        !url.includes('/create-order')
      ) {
        forceLogout();
      }

      return res;
    };

    window.fetch = patchedFetch;
    return () => {
      window.fetch = originalFetch;
    };
  }, [ctx, pushToast, forceLogout]);

  // Strict 5-minute session countdown timer
  useEffect(() => {
    if (!ctx || ctx.isAuthPage) {
      setRemainingSec(null);
      return;
    }

    loggedOutRef.current = false;
    warnedRef.current = false;
    const storageKey = `sapcod_session_exp_${ctx.panel}`;

    const initExpiry = async () => {
      if (ctx.meApi) {
        try {
          const r = await fetch(ctx.meApi, { cache: 'no-store' });
          if (r.status === 401) {
            forceLogout();
            return;
          }
          const data = await r.json();
          if (data?.sessionExpiresAt) {
            expiresAtRef.current = Number(data.sessionExpiresAt);
            return;
          }
        } catch {
          // fallback below
        }
      }

      try {
        const stored = Number(sessionStorage.getItem(storageKey));
        if (stored && stored > Date.now() && stored - Date.now() <= SESSION_DURATION_MS + 10000) {
          expiresAtRef.current = stored;
          return;
        }
      } catch {
        // ignore
      }
      const nextExp = Date.now() + SESSION_DURATION_MS;
      expiresAtRef.current = nextExp;
      try {
        sessionStorage.setItem(storageKey, String(nextExp));
      } catch {
        // ignore
      }
    };

    initExpiry();

    const interval = setInterval(() => {
      if (!expiresAtRef.current) return;
      const diffMs = expiresAtRef.current - Date.now();
      const secs = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSec(secs);

      if (secs <= 60 && secs > 0 && !warnedRef.current) {
        warnedRef.current = true;
        pushToast(
          'Your session will automatically log out in 60 seconds for security. Please save any unsaved work.',
          'warning',
          'Auto-Logout in 60s'
        );
      }

      if (secs <= 0) {
        clearInterval(interval);
        pushToast(
          '5-minute session limit reached. Logging you out securely...',
          'warning',
          'Logging Out'
        );
        forceLogout();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [ctx?.panel, ctx?.isAuthPage, ctx?.meApi, forceLogout, pushToast]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <>
      {children}

      {/* Floating Popup Notification Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: 'fixed',
            top: '18px',
            right: '18px',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            width: 'min(360px, calc(100vw - 32px))',
            pointerEvents: 'none',
          }}
        >
          {toasts.map((t) => {
            const palette =
              t.type === 'success'
                ? { border: '#10B981', bg: '#ECFDF5', text: '#065F46', icon: CheckCircle2 }
                : t.type === 'error'
                  ? { border: '#E11D48', bg: '#FFF1F2', text: '#9F1239', icon: XCircle }
                  : t.type === 'warning'
                    ? { border: '#F59E0B', bg: '#FFFBEB', text: '#92400E', icon: AlertTriangle }
                    : { border: '#0B5D6B', bg: '#E6F7FA', text: '#0B5D6B', icon: Info };
            const Icon = palette.icon;
            return (
              <div
                key={t.id}
                role="alert"
                style={{
                  pointerEvents: 'auto',
                  background: '#FFFFFF',
                  border: `1px solid ${palette.border}`,
                  borderLeft: `4px solid ${palette.border}`,
                  borderRadius: '14px',
                  padding: '12px 14px',
                  boxShadow: '0 14px 36px rgba(15, 23, 42, 0.16)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  color: '#0F172A',
                  animation: 'sapcodToastIn 0.22s ease-out',
                }}
              >
                <span
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    background: palette.bg,
                    color: palette.border,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={16} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong style={{ fontSize: '0.8rem', color: palette.text, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Bell size={11} /> {t.title}
                    </strong>
                    <span style={{ fontSize: '0.66rem', color: '#64748B' }}>{t.at}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#334155', marginTop: '3px', lineHeight: 1.4, wordBreak: 'break-word' }}>
                    {t.message}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Close notification"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#94A3B8',
                    padding: '2px',
                    display: 'inline-flex',
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
          <style>{`
            @keyframes sapcodToastIn {
              from { opacity: 0; transform: translateY(-10px) scale(0.97); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }
          `}</style>
        </div>
      )}

      {/* Live 5-Minute Session Countdown Pill */}
      {ctx && !ctx.isAuthPage && remainingSec !== null && (
        <div
          title="For security, all SapCod panels automatically sign out after 5 minutes."
          style={{
            position: 'fixed',
            bottom: '16px',
            left: '16px',
            zIndex: 900,
            padding: '6px 12px',
            borderRadius: '999px',
            background: remainingSec <= 60 ? '#FFF1F2' : '#0F172A',
            color: remainingSec <= 60 ? '#BE123C' : '#F8FAFC',
            border: `1px solid ${remainingSec <= 60 ? '#FECDD3' : 'rgba(255,255,255,0.16)'}`,
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.18)',
            fontSize: '0.74rem',
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <Clock size={13} color={remainingSec <= 60 ? '#E11D48' : '#45C4D6'} />
          Auto-Logout: {formatTimer(remainingSec)}
        </div>
      )}
    </>
  );
}
