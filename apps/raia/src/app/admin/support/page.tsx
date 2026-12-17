"use client";

import React from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminSupportDeskConsole } from "@/components/AdminClientOpsViews";

export default function AdminSupportDeskPage() {
  return (
    <AdminShell>
      <AdminSupportDeskConsole />
    </AdminShell>
  );
}
