import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, hasRequiredRole, requireAdmin } from "@/lib/auth";
import {
  generateAssignmentHistoryCsv,
  generateAssignmentHistoryExcel,
  generateCrmExcelReport,
  generateCrmPdfReport,
} from "@/lib/crm-export";
import { buildHierarchyLeadScopeWhere } from "@/lib/crm-operations";
import { normalizeHierarchyRole } from "@/lib/crm-auto-assign";

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin("STAFF");
    const section = (req.nextUrl.searchParams.get("section") || "analytics").toLowerCase();
    const format = (req.nextUrl.searchParams.get("format") || "xlsx").toLowerCase();
    const fromDateIso = req.nextUrl.searchParams.get("from");
    const toDateIso = req.nextUrl.searchParams.get("to");
    const staffFilterId = req.nextUrl.searchParams.get("staffId");
    const methodFilter = req.nextUrl.searchParams.get("method");
    const dateTag = new Date().toISOString().slice(0, 10);

    if (section === "assign_history") {
      const actorUser = await prisma.adminUser.findUnique({
        where: { id: admin.adminId },
        select: { id: true, role: true, staffLevel: true, hierarchyRole: true },
      });
      const resolved = actorUser || {
        id: admin.adminId,
        role: admin.role,
        staffLevel: admin.staffLevel ?? 1,
        hierarchyRole: "TEAM_MEMBER",
      };
      const hRole = normalizeHierarchyRole(resolved);
      const isManager =
        hRole === "RESEARCH_ANALYST" ||
        hRole === "MANAGER" ||
        hasRequiredRole(admin.role, "ADMIN");
      const scopeWhere = buildHierarchyLeadScopeWhere(resolved) as Record<string, unknown>;

      if (format === "csv") {
        const csv = await generateAssignmentHistoryCsv({
          fromDateIso,
          toDateIso,
          staffFilterId,
          methodFilter,
          scopeWhere,
          isManager,
        });
        return new NextResponse(csv, {
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="YC_CRM_Assignment_History_${dateTag}.csv"`,
            "Cache-Control": "no-store",
          },
        });
      }

      const buf = await generateAssignmentHistoryExcel({
        fromDateIso,
        toDateIso,
        staffFilterId,
        methodFilter,
        scopeWhere,
        isManager,
      });
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="YC_CRM_Assignment_History_${dateTag}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (!hasRequiredRole(admin.role, "ADMIN")) {
      return NextResponse.json({ error: "Admin permission required for full analytics export" }, { status: 403 });
    }

    if (format === "pdf") {
      const buf = await generateCrmPdfReport();
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="YC_CRM_Analytics_${dateTag}.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const buf = await generateCrmExcelReport();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="YC_CRM_Analytics_${dateTag}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/crm/export error:", err);
    return NextResponse.json({ error: "Failed to export CRM analytics report" }, { status: 500 });
  }
}
