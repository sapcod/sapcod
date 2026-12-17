import * as XLSX from "xlsx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "./db";
import { parsePauseHistory } from "./subscription-utils";
import { signClientProfileImageUrl } from "./client-profile-image";
import { buildActiveOnboardingLink } from "./portal-links";

export type LifecycleCategory =
  | "REGISTRATION"
  | "CRM_TEAM"
  | "PLAN_LIFECYCLE"
  | "PAYMENT"
  | "KYC_COMPLIANCE"
  | "TIPS_DELIVERY"
  | "NOTIFICATION"
  | "ADMIN_AUDIT";

export interface LifecycleTimelineItem {
  id: string;
  timestamp: string;
  category: LifecycleCategory;
  title: string;
  subtitle: string;
  status: string;
  actor: string;
  channelOrTarget?: string;
}

export async function buildClientDossierAndReport(clientId: string) {
  const client = await prisma.client.findFirst({
    where: { id: clientId, deletedAt: null },
    select: {
      id: true,
      registrationId: true,
      fullName: true,
      mobile: true,
      email: true,
      address: true,
      clientCategory: true,
      registrationSource: true,
      profileImageKey: true,
      status: true,
      blockedReason: true,
      rejectedReason: true,
      isDraft: true,
      panMasked: true,
      panVerified: true,
      panVerifiedAt: true,
      kycCompleted: true,
      kycCompletedAt: true,
      agreementSigned: true,
      agreementSignedAt: true,
      contactVerifiedAt: true,
      packageConfirmedAt: true,
      activatedAt: true,
      createdAt: true,
      updatedAt: true,
      registrations: { orderBy: { createdAt: "desc" } },
      subscriptions: { orderBy: { createdAt: "desc" } },
      payments: { orderBy: { createdAt: "desc" } },
      onboardingTokens: { orderBy: { createdAt: "desc" } },
      verifications: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          mobileMatched: true,
          emailMatched: true,
          failedAttempts: true,
          lockedUntil: true,
          verifiedAt: true,
          createdAt: true,
        },
      },
      panDocuments: { orderBy: { createdAt: "desc" } },
      panVerificationLogs: { orderBy: { createdAt: "desc" } },
      kycRecords: {
        orderBy: { createdAt: "desc" },
        include: { providerLogs: { orderBy: { createdAt: "desc" } } },
      },
      agreements: {
        orderBy: { createdAt: "desc" },
        include: {
          template: { select: { name: true, version: true } },
          versions: { orderBy: { versionNumber: "desc" } },
          signingRequests: { orderBy: { createdAt: "desc" } },
          signingEvents: { orderBy: { createdAt: "desc" } },
        },
      },
      notifications: {
        orderBy: { createdAt: "desc" },
        include: { logs: { orderBy: { createdAt: "desc" } } },
      },
      paymentTxLogs: { orderBy: { createdAt: "desc" }, take: 150 },
      auditLogs: { orderBy: { createdAt: "desc" }, take: 250 },
    },
  });

  if (!client) return null;

  const [crmLeads, tipDeliveryLogs] = await Promise.all([
    prisma.crmLead.findMany({
      where: {
        OR: [{ clientId: client.id }, { mobile: client.mobile }],
      },
      orderBy: { createdAt: "desc" },
      include: {
        assignedToAdmin: {
          select: { id: true, fullName: true, staffLevel: true, department: true, email: true },
        },
        adCampaign: {
          select: { id: true, campaignCode: true, name: true, platform: true },
        },
        activities: {
          orderBy: { createdAt: "desc" },
          include: {
            actorAdmin: {
              select: { id: true, fullName: true, staffLevel: true, department: true },
            },
          },
        },
      },
    }),
    prisma.tipDeliveryLog.findMany({
      where: { clientId: client.id },
      orderBy: { createdAt: "desc" },
      take: 300,
      include: {
        tip: {
          select: {
            id: true,
            tipCode: true,
            symbol: true,
            action: true,
            exchange: true,
            marketCategory: true,
            tradeType: true,
            packageName: true,
            entryPrice: true,
            stopLoss: true,
            target1: true,
            outcomeStatus: true,
            profitLossAmount: true,
            dispatchedAt: true,
          },
        },
      },
    }),
  ]);

  const tipDeliverySummary = {
    totalDispatches: tipDeliveryLogs.length,
    receivedCount: tipDeliveryLogs.filter(
      (l) => l.status === "SENT" || l.status === "TEST_MODE"
    ).length,
    failedCount: tipDeliveryLogs.filter((l) => l.status === "FAILED").length,
    notConfiguredCount: tipDeliveryLogs.filter((l) => l.status === "NOT_CONFIGURED").length,
    byChannel: ["WHATSAPP", "TELEGRAM", "SMS"].map((ch) => {
      const chLogs = tipDeliveryLogs.filter((l) => l.channel === ch);
      return {
        channel: ch,
        total: chLogs.length,
        received: chLogs.filter((l) => l.status === "SENT" || l.status === "TEST_MODE").length,
        failed: chLogs.filter((l) => l.status === "FAILED").length,
      };
    }),
  };

  const timeline: LifecycleTimelineItem[] = [];

  timeline.push({
    id: `reg:${client.id}`,
    timestamp: client.createdAt.toISOString(),
    category: "REGISTRATION",
    title: `Client Registered (${client.registrationId})`,
    subtitle: `Source: ${client.registrationSource} · Category: ${client.clientCategory} · Status: ${client.status}`,
    status: "REGISTERED",
    actor: "Client / Portal",
    channelOrTarget: `${client.mobile} · ${client.email}`,
  });

  if (client.activatedAt) {
    timeline.push({
      id: `act:${client.id}`,
      timestamp: client.activatedAt.toISOString(),
      category: "PLAN_LIFECYCLE",
      title: "Client Advisory Account Activated",
      subtitle: "All SEBI compliance checks (PAN, KYC, Payment, MITC eSign) completed.",
      status: "ACTIVE",
      actor: "System Compliance Gate",
    });
  }

  for (const lead of crmLeads) {
    timeline.push({
      id: `lead:${lead.id}`,
      timestamp: lead.createdAt.toISOString(),
      category: "CRM_TEAM",
      title: `CRM Lead Captured (${lead.leadCode}) [${lead.adPlatform}]`,
      subtitle: `Interested Plan: ${lead.interestedPackageName || lead.segmentInterest || "General"} · Origin: ${lead.source}${
        lead.adCampaign ? ` · Campaign: ${lead.adCampaign.name}` : ""
      }`,
      status: lead.status,
      actor: lead.assignedToAdmin
        ? `L${lead.assignedToAdmin.staffLevel} ${lead.assignedToAdmin.fullName}`
        : "CRM Unassigned Queue",
    });

    for (const act of lead.activities) {
      timeline.push({
        id: `crm_act:${act.id}`,
        timestamp: act.createdAt.toISOString(),
        category: "CRM_TEAM",
        title: `Team ${act.activityType.replace(/_/g, " ")}: ${act.summary}`,
        subtitle: act.details || `Lead ${lead.leadCode} (${lead.fullName})`,
        status: act.activityType,
        actor: act.actorAdmin
          ? `L${act.actorAdmin.staffLevel} · ${act.actorAdmin.fullName}`
          : "Your Company System / Auto-Rule",
      });
    }
  }

  for (const sub of client.subscriptions) {
    const startRef = sub.approvedAt || sub.commencementDate || sub.createdAt;
    timeline.push({
      id: `sub:${sub.id}`,
      timestamp: startRef.toISOString(),
      category: "PLAN_LIFECYCLE",
      title: `Subscription Plan Assigned: ${sub.packageName}`,
      subtitle: `Segment: ${sub.segment} · Duration: ${sub.durationLabel} · Fee: ₹${sub.totalPayable.toLocaleString(
        "en-IN"
      )}${sub.endDate ? ` · Valid till ${sub.endDate.toISOString().slice(0, 10)}` : ""}`,
      status: sub.isPaused ? "PAUSED" : sub.isDraft ? "DRAFT" : "ACTIVE",
      actor: "Admin / Checkout",
      channelOrTarget: sub.deliveryChannel,
    });

    const pauses = parsePauseHistory(sub.pauseHistoryJson);
    pauses.forEach((p, idx) => {
      timeline.push({
        id: `pause:${sub.id}:${idx}`,
        timestamp: p.at,
        category: "PLAN_LIFECYCLE",
        title:
          p.action === "PAUSED"
            ? `Plan PAUSED (${p.remainingDays} days balance locked)`
            : `Plan RESUMED (${p.remainingDays} remaining days restored till ${p.newEndDate || "N/A"})`,
        subtitle: `Plan: ${sub.packageName} · Reason: ${p.reason}${
          typeof p.pausedDaysElapsed === "number"
            ? ` · Paused duration: ${p.pausedDaysElapsed}d`
            : ""
        }`,
        status: p.action,
        actor: p.adminEmail,
      });
    });
  }

  for (const pay of client.payments) {
    timeline.push({
      id: `pay:${pay.id}`,
      timestamp: (pay.paymentDate || pay.createdAt).toISOString(),
      category: "PAYMENT",
      title: `Payment ${pay.paymentStatus}${pay.postSuccessFailed ? " (POST-SUCCESS FAILURE)" : ""}: ₹${pay.amountPaid.toLocaleString("en-IN")}`,
      subtitle: `Mode: ${pay.paymentMode || "Gateway"} · Ref: ${
        pay.transactionReference || pay.gatewayOrderId || "N/A"
      }${pay.remainingAmount > 0 ? ` · Due: ₹${pay.remainingAmount.toLocaleString("en-IN")}` : ""}${pay.failureReason ? ` · Failure: ${pay.failureReason}` : ""}`,
      status: pay.postSuccessFailed ? "POST_SUCCESS_FAILED" : pay.paymentStatus,
      actor: pay.gatewayProvider || "Billing Desk",
    });
  }

  for (const ptx of client.paymentTxLogs) {
    timeline.push({
      id: `ptx:${ptx.id}`,
      timestamp: ptx.createdAt.toISOString(),
      category: "PAYMENT",
      title: `${ptx.eventType.replace(/_/g, " ")} (${ptx.gateway}) · ₹${ptx.amount.toLocaleString("en-IN")}`,
      subtitle: `${ptx.failureReason ? `${ptx.failureCode ? `[${ptx.failureCode}] ` : ""}${ptx.failureReason}` : `Status: ${ptx.status}`}${ptx.gatewayRef ? ` · Ref: ${ptx.gatewayRef}` : ""}${ptx.wasPreviouslyPaid ? " · Previously Settled" : ""}`,
      status: ptx.status,
      actor: ptx.actorLabel || ptx.actorType,
    });
  }

  for (const panLog of client.panVerificationLogs) {
    timeline.push({
      id: `pan:${panLog.id}`,
      timestamp: panLog.createdAt.toISOString(),
      category: "KYC_COMPLIANCE",
      title: `PAN Verification (${panLog.provider} · ${panLog.mode})`,
      subtitle: panLog.failureReason
        ? `Result: ${panLog.status} — ${panLog.failureReason}`
        : `Ref: ${panLog.providerRef || "N/A"} · Name/DOB Match Confirmed`,
      status: panLog.status,
      actor: panLog.provider,
    });
  }

  for (const kyc of client.kycRecords) {
    for (const pLog of kyc.providerLogs) {
      timeline.push({
        id: `kyc:${pLog.id}`,
        timestamp: pLog.createdAt.toISOString(),
        category: "KYC_COMPLIANCE",
        title: `KYC ${pLog.action.replace(/_/g, " ")} (${pLog.provider} · ${pLog.mode})`,
        subtitle:
          pLog.failureReason ||
          `Status: ${pLog.status}${pLog.providerRef ? ` · Ref: ${pLog.providerRef}` : ""}`,
        status: pLog.status,
        actor: pLog.provider,
      });
    }
  }

  for (const agr of client.agreements) {
    for (const ev of agr.signingEvents) {
      timeline.push({
        id: `agr_ev:${ev.id}`,
        timestamp: ev.createdAt.toISOString(),
        category: "KYC_COMPLIANCE",
        title: `Agreement ${ev.eventType.replace(/_/g, " ")} (${agr.agreementCode})`,
        subtitle: `Source: ${ev.source} · Status: ${ev.status}`,
        status: ev.status,
        actor: ev.source,
      });
    }
  }

  for (const dLog of tipDeliveryLogs) {
    const receivedLabel =
      dLog.status === "SENT"
        ? "RECEIVED (LIVE)"
        : dLog.status === "TEST_MODE"
          ? "DELIVERED (SANDBOX)"
          : dLog.status === "NOT_CONFIGURED"
            ? "SKIPPED (NOT CONFIGURED)"
            : "FAILED";
    timeline.push({
      id: `tip:${dLog.id}`,
      timestamp: dLog.createdAt.toISOString(),
      category: "TIPS_DELIVERY",
      title: `Tip ${dLog.tip.tipCode}: ${dLog.tip.action} ${dLog.tip.symbol} [${receivedLabel}]`,
      subtitle: `Plan: ${dLog.tip.packageName} · Channel: ${dLog.channel} → ${dLog.recipientTarget} (${dLog.provider}, ${dLog.latencyMs}ms)${
        dLog.providerRef ? ` · Ref: ${dLog.providerRef}` : ""
      }${dLog.errorMessage ? ` · Note: ${dLog.errorMessage}` : ""}`,
      status: dLog.status,
      actor: `Tips Dispatcher (${dLog.channel})`,
      channelOrTarget: dLog.recipientTarget,
    });
  }

  for (const notif of client.notifications) {
    timeline.push({
      id: `notif:${notif.id}`,
      timestamp: notif.createdAt.toISOString(),
      category: "NOTIFICATION",
      title: `Notification [${notif.channel}] ${notif.templateKey.replace(/_/g, " ")}`,
      subtitle: notif.subject || `Sent to ${notif.recipient}`,
      status: notif.status,
      actor: "Notification Engine",
      channelOrTarget: notif.recipient,
    });
  }

  for (const audit of client.auditLogs) {
    timeline.push({
      id: `audit:${audit.id}`,
      timestamp: audit.createdAt.toISOString(),
      category: "ADMIN_AUDIT",
      title: `Audit: ${audit.action.replace(/_/g, " ")}`,
      subtitle: `Entity: ${audit.entityType}${audit.ipAddress ? ` · IP: ${audit.ipAddress}` : ""}`,
      status: audit.actorType,
      actor: audit.actorEmail || audit.actorType,
    });
  }

  timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const activeTokenRow = client.onboardingTokens.find(
    (t) => !t.revokedAt && new Date(t.expiresAt).getTime() > Date.now()
  );
  const sanitizedOnboardingTokens = client.onboardingTokens.map(
    ({ encryptedToken: _enc, ...rest }) => {
      void _enc;
      return rest;
    }
  );

  return {
    client: {
      ...client,
      profileImageUrl: signClientProfileImageUrl(client.profileImageKey),
      activeOnboardingLink: buildActiveOnboardingLink(activeTokenRow),
      onboardingTokens: sanitizedOnboardingTokens,
    },
    crmLeads,
    tipDeliveryLogs,
    tipDeliverySummary,
    lifecycleTimeline: timeline,
  };
}

export async function generateClientCompleteExcel(
  dossier: NonNullable<Awaited<ReturnType<typeof buildClientDossierAndReport>>>
): Promise<Buffer> {
  const wb = XLSX.utils.book_new();
  const { client, lifecycleTimeline, tipDeliveryLogs } = dossier;

  const summaryRows = [
    {
      Registration_ID: client.registrationId,
      Full_Name: client.fullName,
      Mobile: client.mobile,
      Email: client.email,
      Status: client.status,
      Source: client.registrationSource,
      PAN_Masked: client.panMasked || "Pending",
      KYC_Completed: client.kycCompleted ? "Yes" : "No",
      Agreement_Signed: client.agreementSigned ? "Yes" : "No",
      Registered_At: client.createdAt.toISOString(),
      Activated_At: client.activatedAt ? client.activatedAt.toISOString() : "Pending",
    },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), "Client Profile");

  const planRows = client.subscriptions.map((s) => ({
    Package_Name: s.packageName,
    Segment: s.segment,
    Duration: s.durationLabel,
    Status: s.isPaused ? `PAUSED (${s.pausedRemainingDays ?? 0}d left)` : s.isDraft ? "DRAFT" : "ACTIVE",
    Start_Date: s.commencementDate ? s.commencementDate.toISOString().slice(0, 10) : "",
    End_Date: s.endDate ? s.endDate.toISOString().slice(0, 10) : "",
    Paused_Total_Days: s.totalPausedDays,
    Total_Payable_INR: s.totalPayable,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(planRows), "Plans & Pauses");

  const tipRows = tipDeliveryLogs.map((l) => ({
    Sent_At: new Date(l.createdAt).toLocaleString("en-IN"),
    Tip_Code: l.tip.tipCode,
    Segment: l.tip.marketCategory,
    Plan: l.tip.packageName,
    Signal: `${l.tip.action} ${l.tip.symbol}`,
    Channel: l.channel,
    Target: l.recipientTarget,
    Delivery_Status: l.status,
    Provider: l.provider,
    Provider_Ref: l.providerRef || "",
    Latency_ms: l.latencyMs,
    Error_Or_Note: l.errorMessage || "",
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tipRows), "Tip Delivery Logs");

  const timelineRows = [...lifecycleTimeline].reverse().map((ev) => ({
    Timestamp: new Date(ev.timestamp).toLocaleString("en-IN"),
    Category: ev.category,
    Title: ev.title,
    Details: ev.subtitle,
    Status: ev.status,
    Actor: ev.actor,
    Contact_Or_Target: ev.channelOrTarget || "",
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(timelineRows), "Complete Timeline");

  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

function toWinAnsi(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, (ch) => {
    if (ch === "₹") return "INR ";
    if (ch === "•" || ch === "·") return "-";
    if (ch === "→") return "->";
    if (ch === "–" || ch === "—") return "-";
    return " ";
  });
}

export async function generateClientCompletePdf(
  dossier: NonNullable<Awaited<ReturnType<typeof buildClientDossierAndReport>>>
): Promise<Buffer> {
  const { client, tipDeliveryLogs, tipDeliverySummary, lifecycleTimeline } = dossier;
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([595.28, 841.89]);
  let y = 800;

  const ensureSpace = (minY = 65) => {
    if (y < minY) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = 800;
    }
  };

  const drawLine = (text: string, opts?: { isBold?: boolean; size?: number; color?: [number, number, number] }) => {
    ensureSpace();
    const clean = toWinAnsi(text).slice(0, 108);
    page.drawText(clean, {
      x: 38,
      y,
      size: opts?.size ?? 9.5,
      font: opts?.isBold ? bold : font,
      color: opts?.color ? rgb(...opts.color) : rgb(0.12, 0.16, 0.22),
    });
    y -= (opts?.size ?? 9.5) + 5;
  };

  // Header
  drawLine("YOUR COMPANY (SEBI RA DEMO-RA-2026001) - COMPLETE CLIENT LIFECYCLE & TIP REPORT", {
    isBold: true,
    size: 12,
    color: [0.04, 0.48, 0.24],
  });
  drawLine(
    `Generated: ${new Date().toLocaleString("en-IN")} | Client: ${client.fullName} (${client.registrationId})`,
    { size: 9, color: [0.35, 0.4, 0.48] }
  );
  drawLine(
    `Contact: ${client.mobile} | ${client.email} | Status: ${client.status} | PAN: ${client.panMasked || "Pending"}`,
    { size: 9 }
  );
  y -= 6;

  drawLine("1. SUBSCRIPTION PLANS & PAUSE/RESUME HISTORY", { isBold: true, size: 10.5 });
  for (const sub of client.subscriptions) {
    const pauseNote = sub.isPaused
      ? `PAUSED (${sub.pausedRemainingDays ?? 0}d balance locked)`
      : "ACTIVE";
    drawLine(
      `- ${sub.packageName} (${sub.segment}) | ${sub.durationLabel} | ${pauseNote} | Valid till: ${
        sub.endDate ? sub.endDate.toISOString().slice(0, 10) : "N/A"
      } | Paused Total: ${sub.totalPausedDays}d`
    );
    for (const ph of parsePauseHistory(sub.pauseHistoryJson)) {
      drawLine(
        `   * [${ph.action}] ${new Date(ph.at).toLocaleString("en-IN")} | Rem: ${ph.remainingDays}d | By: ${ph.adminEmail} | ${ph.reason}`,
        { size: 8.5, color: [0.35, 0.4, 0.48] }
      );
    }
  }
  y -= 6;

  drawLine(
    `2. MARKET TIP DELIVERY LOGS (Total: ${tipDeliverySummary.totalDispatches}, Delivered: ${tipDeliverySummary.receivedCount}, Failed: ${tipDeliverySummary.failedCount})`,
    { isBold: true, size: 10.5 }
  );
  if (tipDeliveryLogs.length === 0) {
    drawLine("- No tips dispatched directly to this client yet.");
  } else {
    for (const l of tipDeliveryLogs.slice(0, 45)) {
      drawLine(
        `- ${new Date(l.createdAt).toLocaleString("en-IN")} | ${l.tip.tipCode} ${l.tip.action} ${l.tip.symbol} | ${l.channel}->${l.recipientTarget} | ${l.status} (${l.provider}, ${l.latencyMs}ms)`,
        { size: 8.5 }
      );
    }
  }
  y -= 6;

  drawLine(
    `3. CHRONOLOGICAL ACTIVITY LOGS (REGISTRATION TO PRESENT DATE - ${lifecycleTimeline.length} EVENTS)`,
    { isBold: true, size: 10.5 }
  );
  for (const ev of [...lifecycleTimeline].reverse().slice(0, 120)) {
    drawLine(
      `[${new Date(ev.timestamp).toLocaleString("en-IN")}] (${ev.category}) ${ev.title} - ${ev.actor}`,
      { isBold: true, size: 8.5 }
    );
    drawLine(`   ${ev.subtitle}`, { size: 8, color: [0.35, 0.4, 0.48] });
  }

  return Buffer.from(await pdfDoc.save());
}
