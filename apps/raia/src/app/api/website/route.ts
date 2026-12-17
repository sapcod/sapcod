import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serializePackageView } from "@/lib/package-utils";
import { getWebsiteConfig } from "@/lib/website-config";

export async function GET() {
  try {
    const [config, rawPackages] = await Promise.all([
      getWebsiteConfig(),
      prisma.package.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
      }),
    ]);

    return NextResponse.json({
      config,
      packages: rawPackages.map(serializePackageView),
    });
  } catch (err) {
    console.error("GET /api/website error:", err);
    return NextResponse.json({ error: "Failed to load website configuration." }, { status: 500 });
  }
}
