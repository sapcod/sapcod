import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import {
  generateResearchReportPdf,
  getPublishedResearchReportCodes,
} from "@/lib/research-report-pdf";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ reportCode: string }> }
) {
  try {
    const { reportCode } = await context.params;
    const cleanCode = decodeURIComponent(reportCode || "").trim();
    if (!cleanCode) {
      return NextResponse.json({ error: "Report code is required." }, { status: 400 });
    }

    const record = await prisma.researchArchiveRecord.findUnique({
      where: { reportCode: cleanCode },
    });
    if (!record) {
      return NextResponse.json({ error: "Research report not found." }, { status: 404 });
    }

    const [publishedCodes, adminSession] = await Promise.all([
      getPublishedResearchReportCodes(),
      getAdminSession(),
    ]);

    const isPublic = publishedCodes.includes(record.reportCode);
    if (!isPublic && !adminSession) {
      return NextResponse.json(
        { error: "This research report is archived privately and not published to the public website." },
        { status: 403 }
      );
    }

    const pdfBuf = await generateResearchReportPdf(record);
    const asDownload = req.nextUrl.searchParams.get("download") === "1";

    return new NextResponse(new Uint8Array(pdfBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${asDownload ? "attachment" : "inline"}; filename="${record.reportCode}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/research/[reportCode] error:", err);
    return NextResponse.json({ error: "Failed to generate research report PDF." }, { status: 500 });
  }
}
