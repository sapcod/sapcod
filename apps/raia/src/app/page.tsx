import { prisma } from "@/lib/db";
import { serializePackageView } from "@/lib/package-utils";
import { computeTipsPerformanceSummary } from "@/lib/tips-performance";
import { getWebsiteConfig } from "@/lib/website-config";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { YourCompanyHomeLanding } from "@/components/YourCompanyHomeLanding";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rawPackages, recentTips, siteConfig] = await Promise.all([
    prisma.package.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
    }),
    prisma.marketTip.findMany({
      orderBy: { dispatchedAt: "desc" },
      take: 200,
      select: {
        tipCode: true,
        marketCategory: true,
        tradeType: true,
        outcomeStatus: true,
        profitLossAmount: true,
        dispatchedAt: true,
        closedAt: true,
      },
    }),
    getWebsiteConfig(),
  ]);

  const packages = rawPackages.map(serializePackageView);
  const perf = computeTipsPerformanceSummary(recentTips);

  return (
    <div
      id="top"
      className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]"
    >
      <SiteHeader packages={packages} config={siteConfig} />
      <YourCompanyHomeLanding packages={packages} perf={perf} config={siteConfig} />
      <SiteFooter packages={packages} config={siteConfig} />
    </div>
  );
}
