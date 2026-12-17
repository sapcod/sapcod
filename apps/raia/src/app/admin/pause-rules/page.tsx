"use client";

import React from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPauseRulesConsole } from "@/components/AdminClientOpsViews";

export default function AdminPauseRulesPage() {
  return (
    <AdminShell>
      <AdminPauseRulesConsole />
    </AdminShell>
  );
}
