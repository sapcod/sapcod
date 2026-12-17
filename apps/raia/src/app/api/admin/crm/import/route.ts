import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { normalizeIndianMobile, INDIAN_MOBILE_REGEX } from "@/lib/validation";
import { syncCrmLeadFromTouchpoint } from "@/lib/crm-and-compliance";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("STAFF");
    if (req.nextUrl.searchParams.get("template") !== "1") {
      return NextResponse.json({ ready: true });
    }
    const rows = [
      {
        "Full Name": "Rajesh Sharma",
        Mobile: "9876543210",
        Email: "rajesh@example.com",
        "Call Status": "INTERESTED",
        Segment: "Nifty Options",
        Capital: "250000",
        "Value 1": "CreativeA",
        "Value 2": "nifty tips",
        Notes: "Old interested prospect",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "CRM_Leads");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="yourcompany-crm-leads-import-template.xlsx"',
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to build CRM template" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("STAFF");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Upload an Excel (.xlsx) or CSV file." }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    const wb = XLSX.read(buf, { type: "buffer" });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) {
      return NextResponse.json({ error: "Uploaded spreadsheet has no sheets." }, { status: 400 });
    }
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
      defval: "",
    });

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let idx = 0; idx < rawRows.length; idx += 1) {
      const row = rawRows[idx];
      const normMap = new Map<string, string>();
      for (const [k, v] of Object.entries(row)) {
        normMap.set(k.trim().toLowerCase().replace(/[^a-z0-9]/g, ""), String(v ?? "").trim());
      }
      const fullName =
        normMap.get("fullname") || normMap.get("name") || normMap.get("clientname") || "";
      const mobileRaw =
        normMap.get("mobile") || normMap.get("phone") || normMap.get("contact") || "";
      const mobile = normalizeIndianMobile(mobileRaw);
      if (!fullName || !INDIAN_MOBILE_REGEX.test(mobile)) {
        skipped += 1;
        errors.push(`Row ${idx + 2}: invalid name or 10-digit mobile (${mobileRaw})`);
        continue;
      }

      const emailRaw = normMap.get("email") || `${mobile}@lead.yourcompany.com`;
      const callStatusRaw = (normMap.get("callstatus") || normMap.get("status") || "INTERESTED").toUpperCase();
      const segment = normMap.get("segment") || normMap.get("segmentinterest") || "";
      const capital = normMap.get("capital") || normMap.get("capitalamount") || "";
      const notes = normMap.get("notes") || normMap.get("remark") || "";

      const mappedLeadStatus =
        callStatusRaw === "NOT_INTERESTED"
          ? "LOST"
          : ["UNANSWERED", "SWITCH_OFF", "CALL_BACK", "FOLLOW_UP"].includes(callStatusRaw)
            ? "FOLLOW_UP"
            : callStatusRaw === "INTERESTED"
              ? "QUALIFIED"
              : "NEW";

      const mappedCallStatus = [
        "FRESH",
        "INTERESTED",
        "NOT_INTERESTED",
        "UNANSWERED",
        "SWITCH_OFF",
        "CALL_BACK",
      ].includes(callStatusRaw)
        ? callStatusRaw
        : "INTERESTED";

      await syncCrmLeadFromTouchpoint({
        fullName,
        mobile,
        email: emailRaw.toLowerCase(),
        source: "EXCEL_IMPORT",
        status: mappedLeadStatus,
        callStatus: mappedCallStatus,
        segmentInterest: segment || undefined,
        capitalAmount: capital || undefined,
        value1: normMap.get("value1") || undefined,
        value2: normMap.get("value2") || undefined,
        value3: normMap.get("value3") || undefined,
        value4: normMap.get("value4") || undefined,
        value5: normMap.get("value5") || undefined,
        sourcePage: normMap.get("sourcepage") || "Bulk Excel/CSV Import",
        notes: notes || `Imported by ${admin.email}`,
        activitySummary: `Imported historical CRM lead (${mappedCallStatus})`,
      });
      imported += 1;
    }

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "CRM_BULK_LEAD_IMPORT",
      entityType: "CrmLead",
      details: { imported, skipped, totalRows: rawRows.length },
    });

    return NextResponse.json({ success: true, imported, skipped, errors: errors.slice(0, 20) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/crm/import error:", err);
    return NextResponse.json({ error: "Failed to import CRM leads" }, { status: 500 });
  }
}
