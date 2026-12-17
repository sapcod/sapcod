"use client";

import React from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StaffChatWorkspace } from "@/components/StaffChatWorkspace";
import { MessageSquare } from "lucide-react";

export default function AdminStaffChatPage() {
  return (
    <AdminShell>
      <AdminPageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-[#0B5D6B]" /> Internal Staff Chat &amp; Team Groups
          </span>
        }
        badge="Admin Group Control"
        badgePulse
        description="Create staff discussion groups, chat 1-on-1 or in groups, search complete message history by date, and download chat transcripts in TXT or Excel."
      />
      <div className="mt-5">
        <StaffChatWorkspace />
      </div>
    </AdminShell>
  );
}
