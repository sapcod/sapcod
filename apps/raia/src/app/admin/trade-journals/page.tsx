"use client";

import React from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminTradeJournalsConsole } from "@/components/AdminClientOpsViews";

export default function AdminTradeJournalsPage() {
  return (
    <AdminShell>
      <AdminTradeJournalsConsole />
    </AdminShell>
  );
}
