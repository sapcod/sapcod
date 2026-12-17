import * as XLSX from "xlsx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "./db";
import { computeCrmAnalytics } from "./crm-analytics";
import { getFreshLeadTrackerAndHistory } from "./crm-auto-assign";

function pdfSafe(input: unknown): string {
  return String(input ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/→/g, "->")
    .replace(/[•·]/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function buildCrmReportData() {
  const [leads, staff] = await Promise.all([
    prisma.crmLead.findMany({
      orderBy: [{ leadScore: "desc" }, { createdAt: "desc" }],
      include: {
        assignedToAdmin: {
          select: { fullName: true, staffLevel: true, department: true },
        },
      },
    }),
    prisma.adminUser.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: [{ staffLevel: "asc" }, { fullName: "asc" }],
      select: { id: true, fullName: true, staffLevel: true, department: true },
    }),
  ]);

  const { summary, analytics } = computeCrmAnalytics(leads, staff);
  return {
    generatedAt: new Date().toISOString(),
    summary,
    analytics,
    leads,
  };
}

export async function generateCrmExcelReport(): Promise<Buffer> {
  const data = await buildCrmReportData();
  const wb = XLSX.utils.book_new();
  const addSheet = (name: string, rows: Array<Record<string, unknown>>) => {
    const safeRows = rows.length > 0 ? rows : [{ Notice: "No records found." }];
    const ws = XLSX.utils.json_to_sheet(safeRows);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  };

  addSheet("Executive_Summary", [
    {
      Generated_At: data.generatedAt,
      Total_Leads: data.summary.total,
      Active_Open_Leads: data.summary.newOrOpen,
      Converted_Won: data.summary.converted,
      Win_Rate_Pct: `${data.summary.winRatePct}%`,
      Won_Revenue_INR: data.summary.wonRevenue,
      Open_Pipeline_INR: data.summary.pipelineValue,
      Weighted_Forecast_INR: data.summary.weightedExpectedRevenue,
      Avg_Days_To_Close: data.summary.avgDaysToClose,
      Hot_Leads: data.analytics.temperature.HOT.count,
      Warm_Leads: data.analytics.temperature.WARM.count,
      Cold_Leads: data.analytics.temperature.COLD.count,
      Closing_Next_7_Days: data.analytics.closingForecast.thisWeek.count,
      Closing_Next_7_Days_Value: data.analytics.closingForecast.thisWeek.value,
    },
  ]);

  addSheet(
    "Segment_Demand",
    data.analytics.segmentBreakdown.map((s) => ({
      Segment: s.segment,
      Total_Leads: s.count,
      Share_Pct: `${s.sharePct}%`,
      Hot_Leads: s.hotCount,
      Converted_Won: s.convertedCount,
      Win_Rate_Pct: `${s.winRatePct}%`,
      Expected_Value_INR: s.expectedValue,
    })),
  );

  addSheet("Closing_Forecast", [
    {
      Window: "Closing Today / Overdue",
      Leads: data.analytics.closingForecast.todayOrOverdue.count,
      Expected_Value_INR: data.analytics.closingForecast.todayOrOverdue.value,
    },
    {
      Window: "Next 3 Days",
      Leads: data.analytics.closingForecast.next3Days.count,
      Expected_Value_INR: data.analytics.closingForecast.next3Days.value,
    },
    {
      Window: "Within 7 Days (This Week)",
      Leads: data.analytics.closingForecast.thisWeek.count,
      Expected_Value_INR: data.analytics.closingForecast.thisWeek.value,
    },
    {
      Window: "Within 30 Days (This Month)",
      Leads: data.analytics.closingForecast.thisMonth.count,
      Expected_Value_INR: data.analytics.closingForecast.thisMonth.value,
    },
    {
      Window: "Later / Unscheduled",
      Leads: data.analytics.closingForecast.laterOrUnset.count,
      Expected_Value_INR: data.analytics.closingForecast.laterOrUnset.value,
    },
  ]);

  addSheet(
    "Staff_Performance",
    data.analytics.staffLeaderboard.map((st) => ({
      Staff_Name: st.fullName,
      CRM_Level: `Level ${st.staffLevel}`,
      Department: st.department,
      Open_Leads: st.openCount,
      Hot_Leads: st.hotCount,
      Converted_Won: st.convertedCount,
      Open_Value_INR: st.openValue,
      Won_Value_INR: st.wonValue,
    })),
  );

  addSheet(
    "Source_ROI",
    data.analytics.sourceBreakdown.map((src) => ({
      Source: src.source,
      Total_Leads: src.count,
      Converted: src.convertedCount,
      Conversion_Rate_Pct: `${src.conversionRatePct}%`,
      Expected_Value_INR: src.expectedValue,
    })),
  );

  addSheet(
    "Full_Lead_Register",
    data.leads.map((l) => ({
      Lead_Code: l.leadCode,
      Name: l.fullName,
      Mobile: l.mobile,
      Email: l.email,
      Source: l.source,
      Segment: l.segmentInterest || "General Inquiry",
      Package_Interest: l.interestedPackageName || "",
      Status: l.status,
      Temperature: l.leadTemperature,
      Score: l.leadScore,
      Expected_Value_INR: l.expectedValue,
      Expected_Close_Date: l.expectedCloseDate ? l.expectedCloseDate.toISOString().slice(0, 10) : "",
      Assigned_Level: `Level ${l.assignedLevel}`,
      Assigned_Staff: l.assignedToAdmin?.fullName || "Unassigned",
      Created_Date: l.createdAt.toISOString().slice(0, 10),
      Notes: l.notes || "",
    })),
  );

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export async function generateCrmPdfReport(): Promise<Buffer> {
  const data = await buildCrmReportData();
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 40;
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 48;

  const ensureSpace = (needed = 22) => {
    if (y - needed < 48) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - 48;
    }
  };

  const drawHeading = (text: string) => {
    ensureSpace(32);
    y -= 8;
    page.drawRectangle({
      x: margin,
      y: y - 4,
      width: pageWidth - margin * 2,
      height: 18,
      color: rgb(0.043, 0.478, 0.243),
    });
    page.drawText(pdfSafe(text), {
      x: margin + 6,
      y,
      size: 10,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 22;
  };

  const drawLine = (text: string, size = 8.5, isBold = false) => {
    const clean = pdfSafe(text);
    const maxChars = 98;
    for (let i = 0; i < Math.max(1, clean.length); i += maxChars) {
      ensureSpace(14);
      page.drawText(clean.slice(i, i + maxChars), {
        x: margin,
        y,
        size,
        font: isBold ? bold : font,
        color: rgb(0.12, 0.16, 0.22),
      });
      y -= 13;
    }
  };

  page.drawText("YOUR COMPANY - INTERNAL CRM ANALYTICS & CONVERSION REPORT", {
    x: margin,
    y,
    size: 13,
    font: bold,
    color: rgb(0.043, 0.478, 0.243),
  });
  y -= 16;
  drawLine(`Generated At: ${data.generatedAt.slice(0, 19)}Z | Total Leads: ${data.summary.total}`, 8.5);
  drawLine(
    `Open Pipeline: Rs.${data.summary.pipelineValue.toLocaleString("en-IN")} | Weighted Forecast: Rs.${data.summary.weightedExpectedRevenue.toLocaleString("en-IN")} | Won: ${data.summary.converted} (${data.summary.winRatePct}%) | Avg Close: ${data.summary.avgDaysToClose}d`,
    8.5,
    true,
  );

  drawHeading("1. HOT / WARM / COLD & CLOSING FORECAST");
  drawLine(
    `HOT Leads: ${data.analytics.temperature.HOT.count} (Rs.${data.analytics.temperature.HOT.value.toLocaleString("en-IN")}) | WARM: ${data.analytics.temperature.WARM.count} (Rs.${data.analytics.temperature.WARM.value.toLocaleString("en-IN")}) | COLD: ${data.analytics.temperature.COLD.count}`,
    8.5,
  );
  drawLine(
    `Closing Today/Overdue: ${data.analytics.closingForecast.todayOrOverdue.count} | Next 3d: ${data.analytics.closingForecast.next3Days.count} | This Week: ${data.analytics.closingForecast.thisWeek.count} (Rs.${data.analytics.closingForecast.thisWeek.value.toLocaleString("en-IN")}) | This Month: ${data.analytics.closingForecast.thisMonth.count}`,
    8.5,
  );

  drawHeading("2. SEGMENT DEMAND ANALYSIS (TOP DEMANDED SEGMENTS)");
  for (const s of data.analytics.segmentBreakdown) {
    drawLine(
      `${s.segment}: ${s.count} leads (${s.sharePct}% share) | Hot: ${s.hotCount} | Won: ${s.convertedCount} (${s.winRatePct}%) | Pipeline: Rs.${s.expectedValue.toLocaleString("en-IN")}`,
      8.5,
    );
  }

  drawHeading("3. STAFF LEVEL PERFORMANCE & WORKLOAD");
  for (const st of data.analytics.staffLeaderboard) {
    drawLine(
      `${st.fullName} (Level ${st.staffLevel} - ${st.department}): Open ${st.openCount} (${st.hotCount} Hot) | Won ${st.convertedCount} | Open Value Rs.${st.openValue.toLocaleString("en-IN")}`,
      8.5,
    );
  }

  drawHeading("4. LEAD PIPELINE REGISTER");
  for (const l of data.leads.slice(0, 80)) {
    const closeStr = l.expectedCloseDate ? l.expectedCloseDate.toISOString().slice(0, 10) : "-";
    drawLine(
      `${l.leadCode} | ${l.fullName} (${l.mobile}) | ${l.segmentInterest || "General"} | ${l.leadTemperature} (${l.leadScore}) | ${l.status} | Close: ${closeStr} | Rs.${l.expectedValue} | L${l.assignedLevel} ${l.assignedToAdmin?.fullName || "Unassigned"}`,
      7.8,
    );
  }

  const totalPages = pdfDoc.getPageCount();
  for (let i = 0; i < totalPages; i += 1) {
    const p = pdfDoc.getPage(i);
    p.drawText(`Your Company CRM Analytics Report | Page ${i + 1} of ${totalPages}`, {
      x: margin,
      y: 20,
      size: 7.5,
      font,
      color: rgb(0.45, 0.5, 0.58),
    });
  }

  return Buffer.from(await pdfDoc.save());
}

export async function generateAssignmentHistoryExcel(params: {
  fromDateIso?: string | null;
  toDateIso?: string | null;
  staffFilterId?: string | null;
  methodFilter?: string | null;
  scopeWhere: Record<string, unknown>;
  isManager: boolean;
}): Promise<Buffer> {
  const tracker = await getFreshLeadTrackerAndHistory(params);
  const wb = XLSX.utils.book_new();
  const addSheet = (name: string, rows: Array<Record<string, unknown>>) => {
    const safeRows = rows.length > 0 ? rows : [{ Notice: "No assignment records in selected range." }];
    const ws = XLSX.utils.json_to_sheet(safeRows);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  };

  addSheet(
    "Assignment_History_Log",
    tracker.assignmentHistory.map((h) => ({
      Timestamp_IST: new Date(h.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      Lead_Code: h.leadCode,
      Lead_Name: h.leadName,
      Mobile: h.leadMobile,
      Lead_Status: h.leadStatus,
      Assigned_To: h.assigneeName,
      Hierarchy_Role: h.assigneeRole,
      Previous_Assignee: h.previousAssigneeName,
      Assignment_Method: h.method,
      Rule_Target: h.ruleDetail,
      Assigned_By_Admin: h.actorName,
      Summary: h.summary,
    }))
  );

  addSheet(
    "Datewise_Fresh_Summary",
    tracker.dateWiseSummary.map((d) => ({
      Date_IST: d.date,
      Fresh_Leads_Arrived: d.arrivedCount,
      Currently_Unassigned: d.unassignedCount,
      Assigned_Count: d.assignedCount,
      Staff_Breakdown:
        d.byStaff.length > 0
          ? d.byStaff.map((s) => `${s.fullName}: ${s.assignedCount} (${s.sharePct}%)`).join(" | ")
          : "None",
    }))
  );

  addSheet(
    "Staff_Verification_Summary",
    tracker.staffVerificationSummary.map((s) => ({
      Staff_Name: s.fullName,
      Hierarchy_Role: s.hierarchyRole,
      Leads_Assigned: s.assignedCount,
      Actual_Share_Pct: `${s.actualSharePct}%`,
      Configured_Rule_Count: s.configuredCount,
      Configured_Rule_Pct: `${s.configuredPercent}%`,
      Target_Share_Pct: `${s.targetSharePct}%`,
    }))
  );

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export async function generateAssignmentHistoryCsv(params: {
  fromDateIso?: string | null;
  toDateIso?: string | null;
  staffFilterId?: string | null;
  methodFilter?: string | null;
  scopeWhere: Record<string, unknown>;
  isManager: boolean;
}): Promise<string> {
  const tracker = await getFreshLeadTrackerAndHistory(params);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const headers = [
    "Timestamp (IST)",
    "Lead Code",
    "Lead Name",
    "Mobile",
    "Lead Status",
    "Assigned To",
    "Role",
    "Previous Assignee",
    "Method",
    "Rule Target",
    "Assigned By",
    "Summary",
  ];
  const lines = [headers.map(esc).join(",")];
  for (const h of tracker.assignmentHistory) {
    lines.push(
      [
        new Date(h.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
        h.leadCode,
        h.leadName,
        h.leadMobile,
        h.leadStatus,
        h.assigneeName,
        h.assigneeRole,
        h.previousAssigneeName,
        h.method,
        h.ruleDetail,
        h.actorName,
        h.summary,
      ]
        .map(esc)
        .join(",")
    );
  }
  return lines.join("\n");
}
