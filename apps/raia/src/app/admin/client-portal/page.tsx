"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  AdminPauseRulesConsole,
  AdminSupportDeskConsole,
  AdminTradeJournalsConsole,
} from "@/components/AdminClientOpsViews";

function AdminClientPortalInner() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");

  if (tab === "pause") return <AdminPauseRulesConsole />;
  if (tab === "journal") return <AdminTradeJournalsConsole />;
  return <AdminSupportDeskConsole />;
}

export default function AdminClientPortalManagementPage() {
  return (
    <AdminShell>
      <Suspense fallback={null}>
        <AdminClientPortalInner />
      </Suspense>
    </AdminShell>
  );
}
