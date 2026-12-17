"use client";

import React from "react";
import { Download, FileText, Image as ImageIcon, Paperclip } from "lucide-react";

export interface MessageAttachmentDTO {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isImage: boolean;
  downloadUrl: string;
  previewUrl: string | null;
}

export interface UploadedPendingAttachment extends MessageAttachmentDTO {
  storageKey: string;
}

export function formatAttachmentBytes(bytes: number | null | undefined): string {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function ChatAttachmentBubble({
  attachment,
  tone = "light",
}: {
  attachment: MessageAttachmentDTO;
  tone?: "emerald" | "dark" | "light";
}) {
  const isInverted = tone === "emerald" || tone === "dark";

  return (
    <div
      className={`mt-2 overflow-hidden rounded-xl border ${
        isInverted
          ? "border-white/20 bg-slate-900/25 text-white"
          : "border-[#E2ECEF] bg-[#F4FAFB] text-[#0F172A]"
      }`}
    >
      {attachment.isImage && attachment.previewUrl && (
        <a
          href={attachment.previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block bg-slate-900/25"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={attachment.previewUrl}
            alt={attachment.fileName}
            className="max-h-56 w-full object-contain"
          />
        </a>
      )}
      <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 text-[11px]">
        <div className="flex min-w-0 items-center gap-2">
          {attachment.isImage ? (
            <ImageIcon
              className={`h-3.5 w-3.5 shrink-0 ${
                isInverted ? "text-[#E6F7FA]" : "text-[#0B5D6B]"
              }`}
            />
          ) : (
            <FileText
              className={`h-3.5 w-3.5 shrink-0 ${
                isInverted ? "text-[#E6F7FA]" : "text-[#0B5D6B]"
              }`}
            />
          )}
          <div className="min-w-0">
            <p className="truncate font-bold">{attachment.fileName}</p>
            <p
              className={`text-[9.5px] ${
                isInverted ? "text-white/75" : "text-[#64748B]"
              }`}
            >
              {formatAttachmentBytes(attachment.sizeBytes)}
            </p>
          </div>
        </div>
        <a
          href={attachment.downloadUrl}
          download={attachment.fileName}
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
            isInverted
              ? "bg-white/20 text-white hover:bg-white/30"
              : "bg-white text-[#475569] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA] hover:text-[#084853]"
          }`}
        >
          <Download className="h-3 w-3" />
          Download
        </a>
      </div>
    </div>
  );
}

export function PendingAttachmentChip({
  attachment,
  onClear,
}: {
  attachment: UploadedPendingAttachment;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/80 px-3 py-1.5 text-xs text-[#084853]">
      <div className="flex min-w-0 items-center gap-2">
        <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
        <span className="truncate font-bold">{attachment.fileName}</span>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#084853] ring-1 ring-[#E2ECEF]">
          {formatAttachmentBytes(attachment.sizeBytes)}
        </span>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="rounded-md px-1.5 py-0.5 text-[11px] font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
      >
        Remove
      </button>
    </div>
  );
}
