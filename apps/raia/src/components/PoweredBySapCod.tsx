import React from "react";

interface PoweredBySapCodProps {
  className?: string;
}

/**
 * Shared attribution link to SapCod Innovation Lab (https://sapcod.com)
 * displayed across public footers, portals, and admin/staff workspaces.
 */
export function PoweredBySapCod({ className = "" }: PoweredBySapCodProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs text-[#64748B] ${className}`}>
      <span>Powered by</span>
      <a
        href="https://sapcod.com"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-[#475569] transition hover:text-[#0B5D6B] hover:underline"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#45C4D6]" aria-hidden="true" />
        SapCod Innovation Lab
      </a>
    </span>
  );
}
