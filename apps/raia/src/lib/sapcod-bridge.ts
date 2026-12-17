export interface SapcodBridgeConfig {
  ok?: boolean;
  gateEnabled: boolean;
  exitFeedbackEnabled: boolean;
  syncLeadsToSapcod: boolean;
  email: {
    configured: boolean;
    smtpHost: string;
    smtpPort: string;
    smtpUser: string;
    smtpPass: string;
    adminEmail: string;
  };
}

function getSapcodBridgeUrl(): string {
  const base = (
    process.env.SAPCOD_BRIDGE_ORIGIN ||
    process.env.SAPCOD_MAIN_ORIGIN ||
    "http://127.0.0.1:3001"
  ).replace(/\/$/, "");
  return `${base}/api/integrations/raia-bridge`;
}

function getBridgeSecret(): string {
  return process.env.RAIA_BRIDGE_SECRET?.trim() || "local-raia-bridge";
}

export async function fetchSapcodBridgeConfig(): Promise<SapcodBridgeConfig | null> {
  try {
    const res = await fetch(getSapcodBridgeUrl(), {
      method: "GET",
      headers: {
        "x-raia-bridge-secret": getBridgeSecret(),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    return (await res.json()) as SapcodBridgeConfig;
  } catch {
    return null;
  }
}

export async function postSapcodBridgeEvent(payload: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch(getSapcodBridgeUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-raia-bridge-secret": getBridgeSecret(),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
