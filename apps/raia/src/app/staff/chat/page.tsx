"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StaffShell, type StaffNavTab } from "@/components/StaffShell";
import { StaffChatWorkspace } from "@/components/StaffChatWorkspace";
import { MessageSquare } from "lucide-react";

interface StaffSidebarMeta {
  profile?: { staffLevel?: number };
  permissions?: {
    canViewUnassignedPool?: boolean;
    canViewLowerLevelLeads?: boolean;
    canViewAssignedClients?: boolean;
  };
  kpis?: {
    myTotal?: number;
    poolCount?: number;
    scopedTotal?: number;
    assignedClientsCount?: number;
  };
  leaves?: unknown[];
  payrollEntries?: unknown[];
}

export default function StaffChatPage() {
  const router = useRouter();
  const [meta, setMeta] = useState<StaffSidebarMeta | null>(null);

  useEffect(() => {
    fetch("/api/staff/workspace?page=1&pageSize=1", { cache: "no-store" })
      .then(async (r) => {
        if (r.ok) {
          const j = (await r.json()) as StaffSidebarMeta;
          setMeta(j);
        }
      })
      .catch(() => null);
  }, []);

  const navTabs: StaffNavTab[] = [
    { key: "my", label: "My Assigned Leads", badge: meta?.kpis?.myTotal },
    ...(meta?.permissions?.canViewUnassignedPool
      ? [
          {
            key: "pool",
            label: `Level ${meta.profile?.staffLevel || ""} Pool`,
            badge: meta.kpis?.poolCount,
          },
        ]
      : []),
    ...(meta?.permissions?.canViewLowerLevelLeads
      ? [{ key: "team", label: "Level Hierarchy Queue", badge: meta.kpis?.scopedTotal }]
      : []),
    ...(meta?.permissions?.canViewAssignedClients
      ? [
          {
            key: "clients",
            label: "Assigned Clients",
            badge: meta.kpis?.assignedClientsCount,
          },
        ]
      : []),
    { key: "leaves", label: "Staff Leaves", badge: meta?.leaves?.length },
    { key: "hr", label: "My HR & Commission", badge: meta?.payrollEntries?.length },
  ];

  return (
    <StaffShell
      activeTab="chat"
      onSelectTab={(key) => {
        router.push(key === "my" ? "/staff" : `/staff?tab=${encodeURIComponent(key)}`);
      }}
      tabs={navTabs}
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#E2ECEF]/80 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                <MessageSquare className="h-5 w-5 text-[#0B5D6B]" /> Team Chat &amp; Discussion Groups
              </h1>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Discuss client updates in Admin-created groups or direct chats, attach files up to 5 MB, and download transcripts anytime.
              </p>
            </div>
            <span className="rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-1 text-[11px] font-bold text-[#0B5D6B]">
              History &amp; Export Ready
            </span>
          </div>
        </div>

        <StaffChatWorkspace />
      </div>
    </StaffShell>
  );
}
