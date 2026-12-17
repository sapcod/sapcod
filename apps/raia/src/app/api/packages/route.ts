import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serializePackageView } from "@/lib/package-utils";

export async function GET() {
  try {
    const rawPackages = await prisma.package.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
    });
    const packages = rawPackages.map(serializePackageView);
    return NextResponse.json({ packages });
  } catch (err) {
    console.error("GET /api/packages error:", err);
    return NextResponse.json({ error: "Failed to load packages" }, { status: 500 });
  }
}
