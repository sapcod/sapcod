import type { Metadata } from "next";
import "./globals.css";
import { AdPixelManager } from "@/components/AdPixelManager";
import { DemoGateAndExitFeedback } from "@/components/DemoGateAndExitFeedback";

export const metadata: Metadata = {
  title: "Your Company – Demo Advisory, KYC & Client Terminal",
  description:
    "Your Company interactive demo platform for client onboarding, KYC verification, digital agreements, research signals, and multi-portal advisory workflows.",
  icons: {
    icon: [
      { url: "/raia/favicon.ico" },
      { url: "/raia/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    shortcut: "/raia/favicon.ico",
    apple: "/raia/apple-touch-icon.png",
  },
  manifest: "/raia/site.webmanifest",
  appleWebApp: {
    title: "Your Company",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("yc_theme");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");}}catch(e){}})();`;
const RAIA_FETCH_SHIM_SCRIPT = `(function(){try{var bp="/raia";if(typeof window!=="undefined"&&window.fetch&&!window.__raiaFetchPatched){window.__raiaFetchPatched=true;var orig=window.fetch.bind(window);window.fetch=function(input,init){if(typeof input==="string"&&input.startsWith("/api/")){input=bp+input;}else if(input instanceof Request&&input.url){try{var u=new URL(input.url,window.location.origin);if(u.origin===window.location.origin&&u.pathname.startsWith("/api/")){input=new Request(bp+u.pathname+u.search,input);}}catch(e){}}return orig(input,init);};}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: RAIA_FETCH_SHIM_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--canvas-primary)] text-[var(--text-main)] antialiased">
        <AdPixelManager />
        <DemoGateAndExitFeedback />
        {children}
      </body>
    </html>
  );
}
