import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { findPackageBySlugOrId, serializePackageView } from "@/lib/package-utils";
import { getWebsiteConfig } from "@/lib/website-config";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PlanDetailView } from "@/components/PlanDetailView";

export const dynamic = "force-dynamic";

export default async function PlanDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [rawPackages, config] = await Promise.all([
    prisma.package.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
    }),
    getWebsiteConfig(),
  ]);

  const packages = rawPackages.map(serializePackageView);
  const pkg = findPackageBySlugOrId(packages, slug);
  if (!pkg) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader packages={packages} config={config} />
      <PlanDetailView pkg={pkg} allPackages={packages} config={config} />
      <SiteFooter packages={packages} config={config} />
    </div>
  );
}
