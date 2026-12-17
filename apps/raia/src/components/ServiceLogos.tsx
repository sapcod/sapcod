import React from "react";

export type ServiceLogoKey =
  | "google_meet"
  | "google_gmail"
  | "google_drive"
  | "google_sheets"
  | "google_notes"
  | "google_ads"
  | "meta_ads"
  | "meta"
  | "excel"
  | "whatsapp"
  | "telegram"
  | "cashfree"
  | "cashfree_pg"
  | "digio"
  | "digio_esign"
  | "cvl_kra"
  | "pan_ocr"
  | "pan_verification"
  | "new_kyc"
  | "email"
  | "sms";

export function ServiceLogo({
  service,
  size = 24,
  className = "",
}: {
  service: string;
  size?: number;
  className?: string;
}) {
  const key = service.toLowerCase().trim() as ServiceLogoKey;

  if (key === "google_meet") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Google Meet">
        <path fill="#00832d" d="M14.5 11.2 18.2 7.5c.5-.5 1.3-.1 1.3.6v7.8c0 .7-.8 1.1-1.3.6l-3.7-3.7v-1.6z" />
        <path fill="#0066da" d="M4.5 7.5A1.5 1.5 0 0 1 6 6h7.5a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 13.5 18H6a1.5 1.5 0 0 1-1.5-1.5v-9z" />
        <path fill="#e94235" d="M4.5 7.5 8 11V6H6a1.5 1.5 0 0 0-1.5 1.5z" />
        <path fill="#ffba00" d="M15 11.2 19.5 7v10L15 12.8v-1.6z" opacity="0.9" />
        <path fill="#00ac47" d="M4.5 16.5A1.5 1.5 0 0 0 6 18h7.5v-3H4.5v1.5z" />
      </svg>
    );
  }

  if (key === "google_gmail" || key === "email") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Gmail">
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
        <path fill="#4285f4" d="M4 18.5h2.5v-7.2L3 8.6V17.5a1 1 0 0 0 1 1z" />
        <path fill="#34a853" d="M17.5 18.5H20a1 1 0 0 0 1-1V8.6l-3.5 2.7v7.2z" />
        <path fill="#fbbc04" d="M17.5 11.3V5.8l2.2-1.6A1.3 1.3 0 0 1 21 5.3v3.3l-3.5 2.7z" />
        <path fill="#ea4335" d="M6.5 11.3 12 15.4l5.5-4.1V5.8L12 10 6.5 5.8v5.5z" />
        <path fill="#c5221f" d="M3 8.6V5.3a1.3 1.3 0 0 1 1.3-1.1L6.5 5.8v5.5L3 8.6z" />
      </svg>
    );
  }

  if (key === "google_drive") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Google Drive">
        <path fill="#0066da" d="M7.5 19.5 4.2 14l4.1-7 3.3 5.5z" />
        <path fill="#ffba00" d="M15.3 14H20l-4.5-8H11l4.3 8z" />
        <path fill="#00ac47" d="M4.2 14 7.5 19.5h9L20 14H4.2z" />
        <path fill="#ea4335" d="M11 6h4.5L12 12.1 8.3 7z" />
      </svg>
    );
  }

  if (key === "google_sheets") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Google Sheets">
        <path fill="#0f9d58" d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
        <path fill="#87ceac" d="M14 2v5h5l-5-5z" />
        <path fill="#ffffff" d="M7.5 11h9v7.5h-9V11zm1.5 1.5v2h2.25v-2H9zm3.75 0v2H15v-2h-2.25zM9 16v1.2h2.25V16H9zm3.75 0v1.2H15V16h-2.25z" />
      </svg>
    );
  }

  if (key === "google_notes") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Google Keep Notes">
        <path fill="#fbbc04" d="M6 3h12a2 2 0 0 1 2 2v10l-5 6H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
        <path fill="#f29900" d="M15 21v-6h5l-5 6z" />
        <path fill="#ffffff" d="M12 7a3 3 0 0 0-2 5.2V14h4v-1.8A3 3 0 0 0 12 7zm-1.5 8.2h3v1.3h-3v-1.3z" />
      </svg>
    );
  }

  if (key === "google_ads") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Google Ads">
        <path fill="#fbbc04" d="M4.2 18.2a2.5 2.5 0 0 0 4.3 2.5l6.8-11.8a2.5 2.5 0 0 0-4.3-2.5L4.2 18.2z" />
        <path fill="#4285f4" d="M19.8 18.2a2.5 2.5 0 0 1-4.3 2.5L8.7 8.9a2.5 2.5 0 0 1 4.3-2.5l6.8 11.8z" />
        <circle cx="6.3" cy="19.3" r="2.5" fill="#34a853" />
      </svg>
    );
  }

  if (key === "meta_ads" || key === "meta") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Meta Ads">
        <path
          fill="none"
          stroke="#0668e1"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7.5 16.8c-2 0-3.5-1.6-3.5-4.3 0-3.2 1.8-6 4.2-6 1.9 0 3 1.7 3.8 3.6.8-1.9 1.9-3.6 3.8-3.6 2.4 0 4.2 2.8 4.2 6 0 2.7-1.5 4.3-3.5 4.3-1.8 0-3-1.5-4.5-4.2-1.5 2.7-2.7 4.2-4.5 4.2z"
        />
      </svg>
    );
  }

  if (key === "excel") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Microsoft Excel">
        <rect x="3" y="3" width="18" height="18" rx="3" fill="#1d6f42" />
        <path fill="#ffffff" d="M8.5 7.5 12 12l-3.5 4.5h2.2l2.3-3.1 2.3 3.1h2.2L14 12l3.5-4.5h-2.2l-2.3 3-2.3-3H8.5z" />
      </svg>
    );
  }

  if (key === "whatsapp") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="WhatsApp">
        <circle cx="12" cy="12" r="10" fill="#25d366" />
        <path
          fill="#ffffff"
          d="M16.6 14.3c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.8 1-.1.1-.3.2-.5.1-.3-.1-1.1-.4-2-1.2-.7-.7-1.2-1.5-1.4-1.8-.1-.2 0-.4.1-.5l.4-.4c.1-.1.2-.3.3-.4.1-.2 0-.3 0-.4-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.2-.9.9-.9 2.1s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.2-.2-.5-.3z"
        />
      </svg>
    );
  }

  if (key === "telegram") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Telegram">
        <circle cx="12" cy="12" r="10" fill="#229ed9" />
        <path
          fill="#ffffff"
          d="M16.9 7.8 5.8 12.1c-.7.3-.7.7-.1.9l2.8.9 6.6-4.1c.3-.2.6-.1.4.1l-5.3 4.8-.2 2.9c.3 0 .4-.1.6-.3l1.5-1.4 3 2.2c.6.3 1 .1 1.1-.5l2-9.4c.2-.8-.3-1.2-.8-.9z"
        />
      </svg>
    );
  }

  if (key === "cashfree" || key === "cashfree_pg") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Cashfree">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="#5e2ced" />
        <path fill="#00d09c" d="M12.5 6.2a5.8 5.8 0 1 0 4.6 9.3l-2.1-1.6a3.2 3.2 0 1 1 .1-3.9l2.1-1.6a5.8 5.8 0 0 0-4.7-2.2z" />
        <rect x="11.5" y="10.8" width="6.5" height="2.4" rx="1.2" fill="#ffffff" />
      </svg>
    );
  }

  if (key === "digio" || key === "digio_esign") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Digio eSign">
        <rect x="3" y="3" width="18" height="18" rx="4" fill="#1e40af" />
        <path fill="#ffffff" d="M8 7h5.5a3.5 3.5 0 0 1 0 7H10.5v3H8V7zm2.5 2v3h3a1.5 1.5 0 0 0 0-3h-3z" />
        <circle cx="16.5" cy="16.5" r="2" fill="#38bdf8" />
      </svg>
    );
  }

  if (key === "cvl_kra") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="CVL KRA">
        <path fill="#0b7a3e" d="M12 2.5 4.5 5.8v5.8c0 4.8 3.2 9.1 7.5 10.4 4.3-1.3 7.5-5.6 7.5-10.4V5.8L12 2.5z" />
        <path fill="#ffffff" d="m10.5 15.2-3-3 1.4-1.4 1.6 1.6 4.4-4.4 1.4 1.4-5.8 5.8z" />
      </svg>
    );
  }

  if (key === "pan_ocr" || key === "pan_verification" || key === "new_kyc") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="KYC Verification">
        <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="#0f172a" />
        <circle cx="8" cy="11" r="2.2" fill="#38bdf8" />
        <path fill="#94a3b8" d="M12 9h7v1.8h-7zm0 3.5h5v1.8h-5z" />
        <path fill="#10b981" d="M5.5 16h5v-1.2a2.5 2.5 0 0 0-5 0V16z" />
      </svg>
    );
  }

  // SMS / Generic
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="SMS Alerts">
      <rect x="2.5" y="4" width="19" height="14" rx="4" fill="#0d9488" />
      <path fill="#0d9488" d="m7 17.5 3.5-.5L7 20.5z" />
      <circle cx="8.5" cy="11" r="1.3" fill="#ffffff" />
      <circle cx="12" cy="11" r="1.3" fill="#ffffff" />
      <circle cx="15.5" cy="11" r="1.3" fill="#ffffff" />
    </svg>
  );
}
