"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { captureAndReadClientUtms } from "@/lib/utm-tracking";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
    __YC_PIXEL_CONFIG__?: {
      googleTagId: string | null;
      googleConversionLabel: string | null;
      metaPixelId: string | null;
    };
  }
}

/**
 * Dispatches deduplicated Browser Pixel events (Meta fbq + Google Ads gtag)
 * matching Server CAPI eventId when available.
 */
export function fireBrowserPixelEvent(
  eventName: "Lead" | "InitiateCheckout" | "Purchase" | "ViewContent",
  params?: {
    value?: number;
    currency?: string;
    contentName?: string;
    eventId?: string;
  }
) {
  if (typeof window === "undefined") return;
  const value = Math.round(Number(params?.value || 0));
  const currency = params?.currency || "INR";
  const eventId =
    params?.eventId || `br_${eventName.toLowerCase()}_${Date.now()}`;

  if (typeof window.fbq === "function") {
    try {
      window.fbq(
        "track",
        eventName,
        {
          value,
          currency,
          content_name: params?.contentName || "Your Company Advisory",
        },
        { eventID: eventId }
      );
    } catch {
      // ignore ad-blocker errors
    }
  }

  if (typeof window.gtag === "function") {
    try {
      const gaName =
        eventName === "Lead"
          ? "generate_lead"
          : eventName === "InitiateCheckout"
            ? "begin_checkout"
            : eventName === "Purchase"
              ? "purchase"
              : "view_item";

      window.gtag("event", gaName, {
        value,
        currency,
        transaction_id: eventId,
        content_name: params?.contentName || "Your Company Advisory",
      });

      const pxCfg = window.__YC_PIXEL_CONFIG__;
      if (
        pxCfg?.googleTagId &&
        pxCfg.googleTagId.startsWith("AW-") &&
        pxCfg.googleConversionLabel &&
        (eventName === "Lead" || eventName === "Purchase")
      ) {
        window.gtag("event", "conversion", {
          send_to: `${pxCfg.googleTagId}/${pxCfg.googleConversionLabel}`,
          value,
          currency,
          transaction_id: eventId,
        });
      }
    } catch {
      // ignore gtag errors
    }
  }
}

export function AdPixelManager() {
  const pathname = usePathname();
  const [cfg, setCfg] = useState<{
    googleTagId: string | null;
    googleConversionLabel: string | null;
    metaPixelId: string | null;
  }>({ googleTagId: null, googleConversionLabel: null, metaPixelId: null });

  const isBackoffice =
    pathname?.startsWith("/admin") || pathname?.startsWith("/staff");

  useEffect(() => {
    if (isBackoffice) return;
    fetch("/api/public/pixel-config", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const next = {
          googleTagId: j.googleTagId || null,
          googleConversionLabel: j.googleConversionLabel || null,
          metaPixelId: j.metaPixelId || null,
        };
        setCfg(next);
        if (typeof window !== "undefined") {
          window.__YC_PIXEL_CONFIG__ = next;
        }
      })
      .catch(() => {});
  }, [isBackoffice]);

  // Track route PageViews cleanly across SPA transitions + persist UTM params (value1..value5)
  useEffect(() => {
    if (isBackoffice) return;
    captureAndReadClientUtms();
    if (cfg.metaPixelId && typeof window.fbq === "function") {
      try {
        window.fbq("track", "PageView");
      } catch {
        // ignore
      }
    }
    if (cfg.googleTagId && typeof window.gtag === "function") {
      try {
        window.gtag("config", cfg.googleTagId, {
          page_path: pathname || "/",
        });
      } catch {
        // ignore
      }
    }
  }, [pathname, isBackoffice, cfg.googleTagId, cfg.metaPixelId]);

  if (isBackoffice) return null;

  return (
    <>
      {cfg.googleTagId && (
        <>
          <Script
            id="google-gtag-src"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.googleTagId)}`}
          />
          <Script id="google-gtag-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('js', new Date());
              gtag('config', '${cfg.googleTagId}');
            `}
          </Script>
        </>
      )}

      {cfg.metaPixelId && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${cfg.metaPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}
    </>
  );
}
