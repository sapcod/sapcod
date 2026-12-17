import { NextResponse } from "next/server";
import { fetchSapcodBridgeConfig } from "@/lib/sapcod-bridge";

export const dynamic = "force-dynamic";

export async function GET() {
  const bridge = await fetchSapcodBridgeConfig();
  return NextResponse.json({
    gateEnabled: bridge?.gateEnabled ?? true,
    exitFeedbackEnabled: bridge?.exitFeedbackEnabled ?? true,
    emailConfigured: bridge?.email?.configured ?? false,
  });
}
