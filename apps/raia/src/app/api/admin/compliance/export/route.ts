import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAdminRoleIn } from "@/lib/auth";
import { generateSebiExcelWorkbook, generateSebiPdfReport } from "@/lib/sebi-export";

export async function GET(req: NextRequest) {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);

    const format = (req.nextUrl.searchParams.get("format") || "xlsx").toLowerCase();
    const section = req.nextUrl.searchParams.get("section") || "all";
    const from = req.nextUrl.searchParams.get("from");
    const to = req.nextUrl.searchParams.get("to");
    const year = req.nextUrl.searchParams.get("year");
    const half = req.nextUrl.searchParams.get("half");
    const dateTag = new Date().toISOString().slice(0, 10);

    if (format === "pdf") {
      const buf = await generateSebiPdfReport({ section, from, to });
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="YC_SEBI_${section}_${dateTag}.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const buf = await generateSebiExcelWorkbook({ section, from, to, year, half });
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="YC_SEBI_${section}_${dateTag}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/compliance/export error:", err);
    return NextResponse.json({ error: "Failed to export compliance report" }, { status: 500 });
  }
}
