import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { prisma } from "@/lib/db";
import { serializePackageView } from "@/lib/package-utils";
import { getWebsiteConfig } from "@/lib/website-config";
import { getSebiComplianceProfile } from "@/lib/crm-and-compliance";
import { ArrowLeft, ChevronRight, ShieldCheck, FileText, ExternalLink } from "lucide-react";

const POLICY_CATALOG: Record<
  string,
  { title: string; category: string; summary: string; sections: Array<{ heading: string; body: string }> }
> = {
  "complaint-board": {
    title: "Investor Complaint Board",
    category: "Investor Redressal",
    summary:
      "Monthly and annual disclosure of investor complaints received and resolved by Your Company Desk (SEBI Registered Research Analyst DEMO-RA-2026001).",
    sections: [
      {
        heading: "Zero Pending Escalations Commitment",
        body: "All client complaints received directly or through SEBI SCORES / SMART ODR are acknowledged within 24 working hours and targeted for resolution within 21 calendar days as per SEBI guidelines.",
      },
      {
        heading: "Compliance Desk Contact",
        body: "Clients may lodge grievances by emailing desk@yourcompany.com / support@yourcompany.com or calling +91 9000000000.",
      },
    ],
  },
  "redressal-of-grievance": {
    title: "Redressal of Investor Grievance",
    category: "Investor Redressal",
    summary:
      "Step-by-step investor grievance redressal mechanism aligned with SEBI Circular for Research Analysts.",
    sections: [
      {
        heading: "Level 1 — Research Desk Support",
        body: "Contact Customer Support at support@yourcompany.com or +91 9000000000 for subscription, invoice, or research alert clarifications.",
      },
      {
        heading: "Level 2 — Principal Officer / SEBI SCORES & ODR",
        body: "Unresolved grievances may be escalated to Your Company Desk (desk@yourcompany.com) or lodged on SEBI SCORES (https://scores.sebi.gov.in) and SMART ODR (https://smartodr.in).",
      },
    ],
  },
  "investor-charter": {
    title: "Investor Charter — Research Analyst",
    category: "Investor Redressal",
    summary:
      "Rights and responsibilities of investors subscribing to SEBI Registered Research Analyst services under SEBI guidelines.",
    sections: [
      {
        heading: "Vision & Mission",
        body: "To empower retail and HNI investors with transparent, unbiased, and well-documented equity, derivatives, and commodity research free from false profit promises.",
      },
      {
        heading: "Investor Expectations",
        body: "Fair disclosures, strict stop-loss discipline, confidential handling of PAN/KYC records, and transparent fee schedules with GST.",
      },
    ],
  },
  "escalation-matrix": {
    title: "Grievance Escalation Matrix",
    category: "Investor Redressal",
    summary: "Structured escalation contacts, designations, and turnaround SLAs.",
    sections: [
      {
        heading: "Compliance & Principal Officer",
        body: "Your Company Advisory Desk · Phone: +91 9000000000 · Email: desk@yourcompany.com · Mon–Fri 9:30 AM – 6:00 PM IST.",
      },
    ],
  },
  "sebi-office-details": {
    title: "SEBI Regional & Head Office Details",
    category: "Investor Redressal",
    summary: "Official SEBI registration and regulatory oversight office references.",
    sections: [
      {
        heading: "SEBI Registration Details",
        body: "Registered Name: Your Company Advisory Desk · Registration No: DEMO-RA-2026001 · SEBI Head Office: Plot No. C4-A, 'G' Block, Bandra-Kurla Complex, Bandra (East), Mumbai — 400051.",
      },
    ],
  },
  "terms-and-conditions": {
    title: "Terms and Conditions",
    category: "Legal Terms",
    summary:
      "Terms governing subscription to Your Company research alerts, digital agreement eSign, and platform usage.",
    sections: [
      {
        heading: "Scope of Research Advisory",
        body: "Services cover market research recommendations only. Execution of trades rests solely with the client via their registered broker.",
      },
      {
        heading: "Mandatory KYC & Agreement",
        body: "Activation strictly requires verified PAN, CVL KRA compliance, and executed 12-page Research Analyst MITC Agreement.",
      },
    ],
  },
  "privacy-policy": {
    title: "Privacy Policy & Data Protection",
    category: "Legal Terms",
    summary: "How Your Company protects personal identity documents and subscription records.",
    sections: [
      {
        heading: "Encrypted PII Storage",
        body: "Sensitive documents including PAN and Date of Birth are collected exclusively through private expiring onboarding links and stored using AES-256-GCM encryption.",
      },
    ],
  },
  "refund-policy": {
    title: "Cancellation & Refund Policy",
    category: "Legal Terms",
    summary: "Subscription fee refund rules in line with SEBI Research Analyst guidelines.",
    sections: [
      {
        heading: "Non-Guarantee & Pro-Rata Compliance",
        body: "Subscription fees cover institutional research effort. Any statutory cancellation or unutilized balance adjustment follows applicable SEBI Research Analyst regulations.",
      },
    ],
  },
  disclaimer: {
    title: "Market Risk Disclaimer",
    category: "Legal Terms",
    summary: "Mandatory statutory risk warnings applicable to all Your Company publications.",
    sections: [
      {
        heading: "Standard Warning",
        body: "Investment in securities market are subject to market risks. Read all the related documents carefully before investing. We do not offer any guaranteed return services.",
      },
    ],
  },
  "legal-disclaimer": {
    title: "Legal Disclaimer",
    category: "Legal Terms",
    summary: "Jurisdiction and legal liability limitations for Your Company.",
    sections: [
      {
        heading: "No Assurance of Profits",
        body: "Registration granted by SEBI and NISM certification do not guarantee future performance or protect against trading losses.",
      },
    ],
  },
  "standard-disclosures": {
    title: "Standard SEBI Disclosures & MITC",
    category: "Legal Terms",
    summary:
      "Conflict of interest, holdings disclosure, and Most Important Terms & Conditions (MITC).",
    sections: [
      {
        heading: "Independence of Research",
        body: "Your Company has no association with issuers or brokerage houses and receives no compensation from third parties for published recommendations.",
      },
    ],
  },
  "code-of-conduct": {
    title: "SEBI Code of Conduct for Research Analysts",
    category: "Audits & Conduct",
    summary: "Ethical standards, honesty, diligence, and confidentiality commitments.",
    sections: [
      {
        heading: "Fiduciary & Professional Standards",
        body: "Your Company upholds integrity, conflict-free research publication, and transparent record maintenance in compliance with SEBI (Research Analysts) Regulations, 2014.",
      },
    ],
  },
  ar2526: {
    title: "Annual Compliance Audit Report (FY 2025–26)",
    category: "Audits & Conduct",
    summary: "Annual Research Analyst compliance audit status under SEBI regulations.",
    sections: [
      {
        heading: "Audit Disclosure",
        body: "Annual compliance review covers KYC verification, agreement execution, record retention, and investor grievance resolution for FY 2025–26.",
      },
    ],
  },
  ar2425: {
    title: "Annual Compliance Audit Report (FY 2024–25)",
    category: "Audits & Conduct",
    summary: "Annual Research Analyst compliance audit summary for FY 2024–25.",
    sections: [
      {
        heading: "Audit Disclosure",
        body: "Completed statutory compliance audit records for Your Company (DEMO-RA-2026001) for FY 2024–25.",
      },
    ],
  },
};

export default async function PolicyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [rawPackages, siteConfig, complianceProfile, complaintRows] = await Promise.all([
    prisma.package.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
    }),
    getWebsiteConfig(),
    getSebiComplianceProfile(),
    prisma.complaintRecord.findMany({
      where: { publishedOnSite: true },
      orderBy: { receivedDate: "desc" },
    }),
  ]);
  const packages = rawPackages.map(serializePackageView);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const complaintMonthMap = new Map<
    string,
    { month: string; pendingStart: number; received: number; resolved: number; pendingEnd: number }
  >();
  complaintMonthMap.set(currentMonth, {
    month: currentMonth,
    pendingStart: 0,
    received: 0,
    resolved: 0,
    pendingEnd: 0,
  });
  for (const c of complaintRows) {
    const m = c.complaintMonth || c.receivedDate.toISOString().slice(0, 7);
    if (!complaintMonthMap.has(m)) {
      complaintMonthMap.set(m, { month: m, pendingStart: 0, received: 0, resolved: 0, pendingEnd: 0 });
    }
    const row = complaintMonthMap.get(m)!;
    row.received += 1;
    if (c.status === "RESOLVED") row.resolved += 1;
    else row.pendingEnd += 1;
  }
  const monthlyComplaints = Array.from(complaintMonthMap.values()).sort((a, b) =>
    b.month.localeCompare(a.month),
  );

  const policy = POLICY_CATALOG[slug] || {
    title: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    category: "SEBI Compliance & Governance",
    summary:
      "Official disclosure & investor information for Your Company Advisory Desk.",
    sections: [
      {
        heading: "Statutory Information",
        body: "All services are strictly governed by SEBI (Research Analysts) Regulations, 2014. Contact desk@yourcompany.com or +91 9000000000 for verified copies.",
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader packages={packages} config={siteConfig} />

      {/* Institutional Legal & Compliance Document Header */}
      <section className="border-b border-[#E2ECEF] bg-white py-10 text-[#0F172A] sm:py-14">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#64748B]">
            <Link href="/" className="hover:text-[#084853]">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
            <span>Policies</span>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
            <span className="font-bold text-[#0F172A]">{policy.title}</span>
          </nav>

          <div className="rounded-3xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-6 shadow-xs sm:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-1 text-xs font-bold text-[#0B5D6B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D6B]" /> {policy.category} · Your Company
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-[#0F172A] sm:text-4xl">
              {policy.title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569] sm:text-base">
              {policy.summary}
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8 lg:col-span-8">
            <div className="space-y-5">
              {policy.sections.map((sec) => (
                <div key={sec.heading} className="rounded-2xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-5">
                  <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                    <FileText className="h-4 w-4 text-[#0B5D6B]" />
                    {sec.heading}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">{sec.body}</p>
                </div>
              ))}

              {slug === "complaint-board" && (
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5">
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Monthly Investor Complaint Disclosure Table (Updated by 7th of Every Month)
                  </h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Mandatory SEBI Research Analyst monthly disclosure showing complaints received
                    and resolved directly or via SCORES / SMART ODR.
                  </p>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
                        <tr>
                          <th className="px-3 py-2">Month</th>
                          <th className="px-3 py-2">Pending at Start</th>
                          <th className="px-3 py-2">Received</th>
                          <th className="px-3 py-2">Resolved</th>
                          <th className="px-3 py-2">Pending at End</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2ECEF]">
                        {monthlyComplaints.map((row) => (
                          <tr key={row.month}>
                            <td className="px-3 py-2 font-mono font-bold text-[#0F172A]">
                              {row.month}
                            </td>
                            <td className="px-3 py-2">{row.pendingStart}</td>
                            <td className="px-3 py-2">{row.received}</td>
                            <td className="px-3 py-2 text-[#0B5D6B] font-bold">{row.resolved}</td>
                            <td className="px-3 py-2 font-bold">{row.pendingEnd}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(slug === "terms-and-conditions" || slug === "standard-disclosures") && (
                <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-5">
                  <h2 className="text-base font-bold text-[#0F172A]">
                    AI Tools &amp; SEBI Fee Cap Disclosure
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                    {complianceProfile.aiToolsUsedInResearch
                      ? complianceProfile.aiDisclosureSummary
                      : "All research setups are independently evaluated by Your Company Advisory Desk. Where automated screening tools assist data aggregation, oversight rests with the research desk."}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-[#0B5D6B]">
                    Statutory Fee Cap: Maximum ₹1,51,000 (+ GST) per annum for Individual / HUF
                    clients · No Cash Collection · Pro-rata refund on early termination.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] pt-5 text-sm text-[#64748B]">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-bold text-[#0B5D6B] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Your Company Home
              </Link>
              <div className="flex items-center gap-4">
                <a
                  href="https://scores.sebi.gov.in"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0B5D6B] hover:underline"
                >
                  SEBI SCORES <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://smartodr.in"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0B5D6B] hover:underline"
                >
                  SMART ODR <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          <aside className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-sm lg:col-span-4">
            <h2 className="text-base font-bold text-[#0F172A]">All Compliance &amp; Policies</h2>
            <div className="mt-4 grid gap-1.5 text-sm">
              {Object.entries(POLICY_CATALOG).map(([key, item]) => (
                <Link
                  key={key}
                  href={`/policies/${key}`}
                  className={`rounded-xl px-3 py-2 font-medium transition ${
                    key === slug
                      ? "bg-[#0B5D6B] font-bold text-white"
                      : "text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
                  }`}
                >
                  {item.title}
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter packages={packages} config={siteConfig} />
    </div>
  );
}
