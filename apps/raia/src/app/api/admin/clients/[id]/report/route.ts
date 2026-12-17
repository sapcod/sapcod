import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAdminRoleIn } from "@/lib/auth";
import {
  buildClientDossierAndReport,
  generateClientCompleteExcel,
  generateClientCompletePdf,
} from "@/lib/client-lifecycle-report";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);
    const { id } = await context.params;
    const format = (req.nextUrl.searchParams.get("format") || "pdf").toLowerCase();

    const dossier = await buildClientDossierAndReport(id);
    if (!dossier) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const safeRegId = dossier.client.registrationId.replace(/[^A-Za-z0-9_-]/g, "_");

    if (format === "excel" || format === "xlsx") {
      const buf = await generateClientCompleteExcel(dossier);
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="YC_${safeRegId}_Complete_Report.xlsx"`,
        },
      });
    }

    if (format === "json") {
      return NextResponse.json(dossier);
    }

    const pdfBuf = await generateClientCompletePdf(dossier);
    return new NextResponse(new Uint8Array(pdfBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="YC_${safeRegId}_Complete_Report.pdf"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/clients/[id]/report error:", err);
    return NextResponse.json({ error: "Failed to generate client report" }, { status: 500 });
  }
}
