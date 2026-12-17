import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin, requireAdminRoleIn } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { evaluateActivationReadiness, tryActivateClient } from "@/lib/workflow";
import { normalizeIndianMobile } from "@/lib/validation";
import { resolveTierFeeForDuration } from "@/lib/package-utils";
import {
  computeEndDateFromDuration,
  computeSubscriptionPauseState,
  computeSubscriptionResumeState,
  DEFAULT_DELIVERY_CHANNEL,
  getTodayIsoDate,
} from "@/lib/subscription-utils";
import { buildClientDossierAndReport } from "@/lib/client-lifecycle-report";
import { syncClientDigioProgress } from "@/lib/integrations/digio-sync";
import {
  scheduleInvoiceForPayment,
  sendServiceLifecycleEmail,
} from "@/lib/trial-and-lifecycle";
import {
  dispatchSignedAgreementEmailsForClient,
  notifyPaymentTransaction,
  sendNotification,
} from "@/lib/integrations/notifications";
import { formatInrEmail, renderPremiumEmail } from "@/lib/email-templates";
import { resolvePublicAppUrl } from "@/lib/app-url";
import {
  dispatchClientPaymentLink,
  getCompanyPaymentPolicy,
  recordPaymentFailureOrReversal,
} from "@/lib/payment-links";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);
    const { id } = await context.params;

    await syncClientDigioProgress(id, "ADMIN", admin.adminId);

    const dossier = await buildClientDossierAndReport(id);
    if (!dossier) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const rawClient = await prisma.onboardingToken.findFirst({
      where: {
        clientId: id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      select: {
        encryptedToken: true,
        expiresAt: true,
        revokedAt: true,
        createdAt: true,
        resendCount: true,
      },
    });
    const { buildActiveOnboardingLink } = await import("@/lib/portal-links");
    const activeOnboardingLink =
      buildActiveOnboardingLink(rawClient, _req) || dossier.client.activeOnboardingLink;

    const [activationReadiness, companyPaymentPolicy] = await Promise.all([
      evaluateActivationReadiness(dossier.client.id),
      getCompanyPaymentPolicy(),
    ]);
    return NextResponse.json({
      client: {
        ...dossier.client,
        activeOnboardingLink,
      },
      activationReadiness,
      companyPaymentPolicy,
      crmLeads: dossier.crmLeads,
      tipDeliveryLogs: dossier.tipDeliveryLogs,
      tipDeliverySummary: dossier.tipDeliverySummary,
      lifecycleTimeline: dossier.lifecycleTimeline,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/clients/[id] error:", err);
    return NextResponse.json({ error: "Failed to load client details" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.client.findFirst({
      where: { id, deletedAt: null },
      include: {
        subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        agreements: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const action = body.action as string | undefined;

    if (action === "REJECT" || action === "SUSPEND") {
      const reason = String(body.reason || "").trim();
      if (!reason) {
        return NextResponse.json(
          { error: `A reason is required to ${action.toLowerCase()} a client.` },
          { status: 400 }
        );
      }

      const nextStatus = action === "REJECT" ? "REJECTED" : "SUSPENDED";
      await prisma.client.update({
        where: { id },
        data: {
          status: nextStatus,
          rejectedReason: reason,
          blockedReason: reason,
        },
      });

      await prisma.clientRegistration.updateMany({
        where: { clientId: id },
        data: {
          reviewDecision: action === "REJECT" ? "REJECTED" : "SUSPENDED",
          reviewNotes: reason,
          reviewedByAdminId: admin.adminId,
          reviewedAt: new Date(),
        },
      });

      // Revoke active onboarding tokens
      await prisma.onboardingToken.updateMany({
        where: { clientId: id, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: reason },
      });

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: `CLIENT_${nextStatus}`,
        entityType: "Client",
        entityId: id,
        clientId: id,
        details: { reason },
      });

      return NextResponse.json({ success: true, status: nextStatus });
    }

    if (action === "APPROVE_REVIEW") {
      const latestSub = existing.subscriptions[0];
      if (!latestSub) {
        return NextResponse.json(
          { error: "Configure package & subscription schedule before approving." },
          { status: 400 }
        );
      }
      await prisma.subscription.update({
        where: { id: latestSub.id },
        data: {
          isDraft: false,
          approvedByAdminId: admin.adminId,
          approvedAt: new Date(),
        },
      });
      await prisma.client.update({
        where: { id },
        data: {
          isDraft: false,
          status:
            existing.status === "NEW_REGISTRATION" || existing.status === "PENDING_ADMIN_REVIEW"
              ? "APPROVED_BY_ADMIN"
              : existing.status,
          blockedReason: null,
        },
      });
      await prisma.clientRegistration.updateMany({
        where: { clientId: id },
        data: {
          reviewDecision: "APPROVED",
          reviewedByAdminId: admin.adminId,
          reviewedAt: new Date(),
        },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "ADMIN_APPROVED_REGISTRATION",
        entityType: "Client",
        entityId: id,
        clientId: id,
      });
      return NextResponse.json({ success: true, status: "APPROVED_BY_ADMIN" });
    }

    if (action === "ACTIVATE_CLIENT") {
      const result = await tryActivateClient(id, {
        actorType: "ADMIN",
        actorId: admin.adminId,
      });
      if (!result.activated) {
        return NextResponse.json(
          {
            error: "Client cannot be activated yet.",
            reasons: result.readiness.reasons,
            readiness: result.readiness,
          },
          { status: 409 }
        );
      }

      // If no live SENT email has been sent yet for this signed agreement, dispatch now
      const alreadySentLive = await prisma.notification.findFirst({
        where: {
          clientId: id,
          templateKey: "AGREEMENT_COMPLETED_ADMIN",
          status: "SENT",
        },
      });
      let emailDispatch = null;
      if (!alreadySentLive) {
        try {
          emailDispatch = await dispatchSignedAgreementEmailsForClient(id);
        } catch {
          emailDispatch = null;
        }
      }

      return NextResponse.json({
        success: true,
        status: "ACTIVE",
        readiness: result.readiness,
        emailDispatch,
      });
    }

    if (action === "RESEND_SIGNED_EMAIL") {
      const dispatch = await dispatchSignedAgreementEmailsForClient(id);
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "ADMIN_RESENT_SIGNED_AGREEMENT_EMAIL",
        entityType: "Client",
        entityId: id,
        clientId: id,
        details: {
          clientStatus: dispatch.clientRes.status,
          adminStatus: dispatch.adminRes.status,
        },
      });
      return NextResponse.json({ success: true, dispatch });
    }

    if (action === "APPROVE_MANUAL_KYC") {
      const kyc = await prisma.kycRecord.findFirst({
        where: { clientId: id },
        orderBy: { createdAt: "desc" },
      });
      if (!kyc) {
        return NextResponse.json({ error: "No KYC record found" }, { status: 404 });
      }
      await prisma.kycRecord.update({
        where: { id: kyc.id },
        data: {
          newKycStatus: "COMPLETED",
          newKycMethod: "MANUAL_REVIEW",
          newKycReference: body.reference || `MANUAL-${Date.now()}`,
          completedAt: new Date(),
        },
      });
      await prisma.client.update({
        where: { id },
        data: {
          kycCompleted: true,
          kycCompletedAt: new Date(),
          status: "KYC_COMPLETED",
          blockedReason: null,
        },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "ADMIN_APPROVED_MANUAL_KYC",
        entityType: "KycRecord",
        entityId: kyc.id,
        clientId: id,
      });
      return NextResponse.json({ success: true, status: "KYC_COMPLETED" });
    }

    if (action === "CHANGE_PLAN_MUTUAL") {
      const requestedPlans = Array.isArray(body.selectedPlans) ? body.selectedPlans : [];
      const validReqPlans = requestedPlans.filter(
        (item: { packageId?: unknown; durationLabel?: unknown }) =>
          typeof item?.packageId === "string" && item.packageId.trim().length > 0
      );

      if (validReqPlans.length === 0) {
        return NextResponse.json(
          { error: "Select at least one active Advisory Plan to switch to." },
          { status: 400 }
        );
      }

      const uniquePackageIds = Array.from(
        new Set<string>(validReqPlans.map((p: { packageId: string }) => p.packageId))
      );
      const dbPackages = await prisma.package.findMany({
        where: { id: { in: uniquePackageIds }, isActive: true },
      });
      const pkgMap = new Map(dbPackages.map((p) => [p.id, p]));

      const resolvedItems: Array<{
        pkg: (typeof dbPackages)[number];
        durationLabel: string;
        fee: number;
      }> = [];

      for (const reqItem of validReqPlans) {
        const pkg = pkgMap.get(reqItem.packageId);
        if (!pkg) {
          return NextResponse.json(
            { error: "One or more selected plans are inactive or unavailable." },
            { status: 400 }
          );
        }
        const chosenDuration =
          typeof reqItem.durationLabel === "string" && reqItem.durationLabel.trim()
            ? reqItem.durationLabel.trim()
            : pkg.durationLabel;
        const fee = resolveTierFeeForDuration(pkg, chosenDuration);
        resolvedItems.push({ pkg, durationLabel: chosenDuration, fee });
      }

      const combinedFee = Math.round(resolvedItems.reduce((sum, item) => sum + item.fee, 0));
      const gstAmount = Math.round(combinedFee * 0.18);
      const totalPayable = combinedFee + gstAmount;

      const combinedPackageName = resolvedItems
        .map((item) =>
          resolvedItems.length > 1 ? `${item.pkg.name} (${item.durationLabel})` : item.pkg.name
        )
        .join(" + ");
      const combinedSegments = Array.from(new Set(resolvedItems.map((i) => i.pkg.segment))).join(
        ", "
      );
      const combinedDurationLabel =
        resolvedItems.length === 1
          ? resolvedItems[0].durationLabel
          : Array.from(new Set(resolvedItems.map((i) => i.durationLabel))).join(" / ");

      const latestSub = existing.subscriptions[0];
      const startIso =
        typeof body.commencementDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.commencementDate)
          ? body.commencementDate
          : latestSub?.commencementDate
            ? latestSub.commencementDate.toISOString().slice(0, 10)
            : getTodayIsoDate();

      let longestEndIso = "";
      for (const item of resolvedItems) {
        const endIso = computeEndDateFromDuration(startIso, item.durationLabel);
        if (endIso && (!longestEndIso || endIso > longestEndIso)) {
          longestEndIso = endIso;
        }
      }

      const selectedIdsJson = JSON.stringify(resolvedItems.map((i) => i.pkg.id));
      const mutualReason = String(body.reason || "Mutual agreement between client & research desk").trim();

      let targetSubId = latestSub?.id || null;
      if (latestSub) {
        await prisma.subscription.update({
          where: { id: latestSub.id },
          data: {
            packageId: resolvedItems[0].pkg.id,
            selectedPackageIdsJson: selectedIdsJson,
            packageName: combinedPackageName,
            segment: combinedSegments,
            durationLabel: combinedDurationLabel,
            commencementDate: new Date(startIso),
            endDate: longestEndIso ? new Date(longestEndIso) : latestSub.endDate,
            agreedFee: combinedFee,
            gstAmount,
            totalPayable,
            expiryReminderSentAt: null,
            expiryReminderCount: 0,
            approvedByAdminId: admin.adminId,
            approvedAt: latestSub.approvedAt || new Date(),
          },
        });
      } else {
        const createdSub = await prisma.subscription.create({
          data: {
            clientId: id,
            packageId: resolvedItems[0].pkg.id,
            selectedPackageIdsJson: selectedIdsJson,
            packageName: combinedPackageName,
            segment: combinedSegments,
            durationLabel: combinedDurationLabel,
            commencementDate: new Date(startIso),
            endDate: longestEndIso ? new Date(longestEndIso) : null,
            agreedFee: combinedFee,
            gstAmount,
            totalPayable,
            deliveryChannel: DEFAULT_DELIVERY_CHANNEL,
            deliveryContact: existing.mobile,
            isDraft: false,
            approvedByAdminId: admin.adminId,
            approvedAt: new Date(),
          },
        });
        targetSubId = createdSub.id;
      }

      const latestPayment = existing.payments[0];
      if (latestPayment) {
        const remainingAmount = Math.max(
          0,
          Number((totalPayable - latestPayment.amountPaid).toFixed(2))
        );
        const nextPaymentStatus =
          latestPayment.amountPaid <= 0
            ? "PENDING"
            : remainingAmount <= 0
              ? "PAID"
              : "PARTIAL";

        await prisma.payment.update({
          where: { id: latestPayment.id },
          data: {
            remainingAmount,
            paymentStatus: nextPaymentStatus,
            notes: latestPayment.notes
              ? `${latestPayment.notes} | Plan changed: ${mutualReason}`
              : `Plan changed by mutual understanding: ${mutualReason}`,
            recordedByAdminId: admin.adminId,
          },
        });
      } else if (targetSubId) {
        await prisma.payment.create({
          data: {
            clientId: id,
            subscriptionId: targetSubId,
            amountPaid: 0,
            remainingAmount: totalPayable,
            paymentStatus: "PENDING",
            notes: `Mutual plan change: ${mutualReason}`,
            recordedByAdminId: admin.adminId,
          },
        });
      }

      if (existing.agreements[0] && existing.agreements[0].status !== "CANCELLED") {
        await prisma.agreement.update({
          where: { id: existing.agreements[0].id },
          data: {
            needsAdminReview: true,
            failureReason: `Plan mutually changed to "${combinedPackageName}". Generate updated agreement version if required.`,
          },
        });
      }

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "CLIENT_PLAN_CHANGED_MUTUAL",
        entityType: "Subscription",
        entityId: targetSubId || id,
        clientId: id,
        details: {
          previousPackage: latestSub?.packageName || null,
          newPackage: combinedPackageName,
          newSegment: combinedSegments,
          selectedPackageIds: resolvedItems.map((i) => i.pkg.id),
          agreedFee: combinedFee,
          gstAmount,
          totalPayable,
          commencementDate: startIso,
          endDate: longestEndIso || null,
          mutualReason,
        },
      });

      if (body.notifyClient !== false) {
        const notifyText = `Dear ${existing.fullName}, as mutually agreed (${mutualReason}), your advisory subscription (${existing.registrationId}) has been updated to: ${combinedPackageName} (Total ₹${totalPayable.toLocaleString("en-IN")} incl. GST${longestEndIso ? `, valid till ${longestEndIso}` : ""}). You will automatically receive tips for your updated plan(s). — S N Sharma Research Desk`;
        await Promise.allSettled([
          existing.email
            ? sendNotification({
                clientId: id,
                channel: "EMAIL",
                templateKey: "MUTUAL_PLAN_SWITCH",
                recipient: existing.email,
                subject: `Advisory Plan Updated — ${combinedPackageName}`,
                bodyText: notifyText,
                bodyHtml: renderPremiumEmail({
                  badge: "Plan Updated",
                  badgeTone: "blue",
                  title: "Your Advisory Subscription Has Been Updated",
                  greetingName: existing.fullName,
                  summary: `As mutually agreed (${mutualReason}), your active advisory plan has been switched as detailed below.`,
                  rows: [
                    { label: "Registration ID", value: existing.registrationId, mono: true },
                    { label: "Updated Plan", value: combinedPackageName },
                    { label: "Segment", value: combinedSegments },
                    { label: "Total Fee (incl. GST)", value: formatInrEmail(totalPayable) },
                    { label: "Valid Till", value: longestEndIso || null },
                  ],
                }),
              })
            : Promise.resolve(),
          sendNotification({
            clientId: id,
            channel: "WHATSAPP",
            templateKey: "MUTUAL_PLAN_SWITCH",
            recipient: existing.mobile,
            bodyText: notifyText,
          }),
          sendNotification({
            clientId: id,
            channel: "SMS",
            templateKey: "MUTUAL_PLAN_SWITCH",
            recipient: existing.mobile,
            bodyText: notifyText,
          }),
        ]);
      }

      return NextResponse.json({
        success: true,
        packageName: combinedPackageName,
        totalPayable,
      });
    }

    if (action === "PAUSE_PLAN" || action === "RESUME_PLAN") {
      const subId = typeof body.subscriptionId === "string" ? body.subscriptionId : "";
      const targetSub = subId
        ? await prisma.subscription.findFirst({ where: { id: subId, clientId: id } })
        : existing.subscriptions[0];
      if (!targetSub) {
        return NextResponse.json({ error: "No active subscription found for this client." }, { status: 404 });
      }

      const reason = String(
        body.reason ||
          (action === "PAUSE_PLAN"
            ? "Client requested temporary trading pause"
            : "Client requested resuming advisory plan")
      ).trim();

      if (action === "PAUSE_PLAN") {
        const pauseState = computeSubscriptionPauseState({
          subscription: targetSub,
          reason,
          adminEmail: admin.email,
        });
        if (!pauseState.ok) {
          return NextResponse.json({ error: pauseState.error }, { status: 400 });
        }

        await prisma.subscription.update({
          where: { id: targetSub.id },
          data: {
            isPaused: true,
            pausedAt: new Date(),
            pausedRemainingDays: pauseState.remainingDays,
            pauseReason: reason,
            pauseHistoryJson: pauseState.pauseHistoryJson,
          },
        });

        await recordAuditLog({
          actorType: "ADMIN",
          actorId: admin.adminId,
          actorEmail: admin.email,
          action: "SUBSCRIPTION_PAUSED",
          entityType: "Subscription",
          entityId: targetSub.id,
          clientId: id,
          details: {
            packageName: targetSub.packageName,
            remainingDays: pauseState.remainingDays,
            reason,
          },
        });

        const linkedLead = await prisma.crmLead.findFirst({
          where: { OR: [{ clientId: id }, { mobile: existing.mobile }] },
          select: { id: true },
        });
        if (linkedLead) {
          await prisma.crmLeadActivity.create({
            data: {
              leadId: linkedLead.id,
              actorAdminId: admin.adminId,
              activityType: "NOTE",
              summary: `Plan PAUSED (${targetSub.packageName}) — ${pauseState.remainingDays} days remaining locked.`,
              details: reason,
            },
          });
        }

        if (body.notifyClient !== false) {
          const msgTxt = `Dear ${existing.fullName}, on your request (${reason}), your advisory plan "${targetSub.packageName}" (${existing.registrationId}) has been PAUSED. Your remaining ${pauseState.remainingDays} days balance is safely preserved and will resume whenever you request. — Your Company Desk`;
          await Promise.allSettled([
            existing.email
              ? sendNotification({
                  clientId: id,
                  channel: "EMAIL",
                  templateKey: "SUBSCRIPTION_PAUSED",
                  recipient: existing.email,
                  subject: `Advisory Plan Paused (${pauseState.remainingDays} Days Saved) — ${targetSub.packageName}`,
                  bodyText: msgTxt,
                  bodyHtml: renderPremiumEmail({
                    badge: "Plan Paused",
                    badgeTone: "amber",
                    title: "Subscription Paused · Days Preserved",
                    greetingName: existing.fullName,
                    summary:
                      "Your advisory subscription has been paused as requested. Your unused days remain safely locked.",
                    rows: [
                      { label: "Registration ID", value: existing.registrationId, mono: true },
                      { label: "Plan", value: targetSub.packageName },
                      { label: "Days Preserved", value: `${pauseState.remainingDays} day(s)` },
                      { label: "Reason", value: reason },
                    ],
                  }),
                })
              : Promise.resolve(),
            sendNotification({
              clientId: id,
              channel: "WHATSAPP",
              templateKey: "SUBSCRIPTION_PAUSED",
              recipient: existing.mobile,
              bodyText: msgTxt,
            }),
          ]);
        }

        return NextResponse.json({
          success: true,
          action: "PAUSED",
          remainingDays: pauseState.remainingDays,
        });
      }

      // RESUME_PLAN
      const resumeState = computeSubscriptionResumeState({
        subscription: targetSub,
        reason,
        adminEmail: admin.email,
      });
      if (!resumeState.ok) {
        return NextResponse.json({ error: resumeState.error }, { status: 400 });
      }

      await prisma.subscription.update({
        where: { id: targetSub.id },
        data: {
          isPaused: false,
          pausedAt: null,
          pausedRemainingDays: null,
          pauseReason: null,
          endDate: resumeState.newEndDate,
          totalPausedDays: resumeState.totalPausedDays,
          pauseHistoryJson: resumeState.pauseHistoryJson,
          expiryReminderSentAt: null,
        },
      });

      const newEndIso = resumeState.newEndDate.toISOString().slice(0, 10);
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "SUBSCRIPTION_RESUMED",
        entityType: "Subscription",
        entityId: targetSub.id,
        clientId: id,
        details: {
          packageName: targetSub.packageName,
          remainingDaysRestored: resumeState.remainingDays,
          pausedDaysElapsed: resumeState.pausedDaysElapsed,
          newEndDate: newEndIso,
          reason,
        },
      });

      const linkedLead = await prisma.crmLead.findFirst({
        where: { OR: [{ clientId: id }, { mobile: existing.mobile }] },
        select: { id: true },
      });
      if (linkedLead) {
        await prisma.crmLeadActivity.create({
          data: {
            leadId: linkedLead.id,
            actorAdminId: admin.adminId,
            activityType: "NOTE",
            summary: `Plan RESUMED (${targetSub.packageName}) — ${resumeState.remainingDays} days restored till ${newEndIso}.`,
            details: reason,
          },
        });
      }

      if (body.notifyClient !== false) {
        const msgTxt = `Dear ${existing.fullName}, welcome back! Your advisory plan "${targetSub.packageName}" (${existing.registrationId}) has been RESUMED with your remaining ${resumeState.remainingDays} days active through ${newEndIso}. Real-time market tips have restarted for your segment. — Your Company Desk`;
        await Promise.allSettled([
          existing.email
            ? sendNotification({
                clientId: id,
                channel: "EMAIL",
                templateKey: "SUBSCRIPTION_RESUMED",
                recipient: existing.email,
                subject: `Advisory Plan Resumed (Valid till ${newEndIso}) — ${targetSub.packageName}`,
                bodyText: msgTxt,
                bodyHtml: renderPremiumEmail({
                  badge: "Plan Resumed",
                  badgeTone: "emerald",
                  title: "Welcome Back · Subscription Resumed",
                  greetingName: existing.fullName,
                  summary:
                    "Your advisory access is active again with all remaining days restored.",
                  rows: [
                    { label: "Registration ID", value: existing.registrationId, mono: true },
                    { label: "Plan", value: targetSub.packageName },
                    { label: "Days Restored", value: `${resumeState.remainingDays} day(s)` },
                    { label: "New Expiry Date", value: newEndIso },
                  ],
                }),
              })
            : Promise.resolve(),
          sendNotification({
            clientId: id,
            channel: "WHATSAPP",
            templateKey: "SUBSCRIPTION_RESUMED",
            recipient: existing.mobile,
            bodyText: msgTxt,
          }),
        ]);
      }

      return NextResponse.json({
        success: true,
        action: "RESUMED",
        remainingDays: resumeState.remainingDays,
        newEndDate: newEndIso,
      });
    }

    if (action === "EXTEND_PLAN") {
      const subId = typeof body.subscriptionId === "string" ? body.subscriptionId : "";
      const targetSub = subId
        ? await prisma.subscription.findFirst({ where: { id: subId, clientId: id } })
        : existing.subscriptions[0];
      if (!targetSub) {
        return NextResponse.json({ error: "No subscription found to extend." }, { status: 404 });
      }
      const extraDays = Math.max(1, Math.min(730, Number(body.extraDays || 30)));
      const reason = String(body.reason || `Extended by ${extraDays} day(s)`).trim();
      const baseEnd =
        targetSub.endDate && targetSub.endDate > new Date() ? targetSub.endDate : new Date();
      const nextEndDate = new Date(baseEnd.getTime() + extraDays * 24 * 60 * 60 * 1000);
      const nextEndIso = nextEndDate.toISOString().slice(0, 10);

      await prisma.subscription.update({
        where: { id: targetSub.id },
        data: {
          endDate: nextEndDate,
          extendedCount: (targetSub.extendedCount || 0) + 1,
          lastExtendedAt: new Date(),
          serviceExpiredEmailSentAt: null,
          expiryReminderSentAt: null,
        },
      });

      if (existing.status === "EXPIRED" && existing.agreementSigned && existing.kycCompleted) {
        await prisma.client.update({
          where: { id },
          data: { status: "ACTIVE", blockedReason: null },
        });
      }

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "SUBSCRIPTION_EXTENDED",
        entityType: "Subscription",
        entityId: targetSub.id,
        clientId: id,
        details: { extraDays, newEndDate: nextEndIso, reason },
      });

      if (body.notifyClient !== false) {
        await sendServiceLifecycleEmail({
          clientId: id,
          event: "EXTENDED",
          extraDays,
          reason,
        }).catch(() => null);
      }

      return NextResponse.json({
        success: true,
        action: "EXTENDED",
        extraDays,
        newEndDate: nextEndIso,
      });
    }

    // Standard update of Client, Package/Subscription & Payment details
    const updatedMobile = body.mobile ? normalizeIndianMobile(body.mobile) : existing.mobile;
    const updatedEmail = body.email ? String(body.email).trim().toLowerCase() : existing.email;
    const isDraft = body.isDraft !== undefined ? Boolean(body.isDraft) : existing.isDraft;

    await prisma.client.update({
      where: { id },
      data: {
        fullName: body.fullName ? String(body.fullName).trim() : existing.fullName,
        mobile: updatedMobile,
        email: updatedEmail,
        address: body.address !== undefined ? body.address || null : existing.address,
        clientCategory: body.clientCategory || existing.clientCategory,
        isDraft,
      },
    });

    const latestSub = existing.subscriptions[0];
    if (latestSub && body.subscription) {
      const s = body.subscription;
      const agreedFee = Number(s.agreedFee ?? latestSub.agreedFee);
      const gstAmount = Number(s.gstAmount ?? latestSub.gstAmount);
      const totalPayable = Number(s.totalPayable ?? agreedFee + gstAmount);

      await prisma.subscription.update({
        where: { id: latestSub.id },
        data: {
          packageId: s.packageId ?? latestSub.packageId,
          packageName: s.packageName ?? latestSub.packageName,
          segment: s.segment ?? latestSub.segment,
          durationLabel: s.durationLabel ?? latestSub.durationLabel,
          commencementDate: s.commencementDate ? new Date(s.commencementDate) : latestSub.commencementDate,
          endDate: s.endDate ? new Date(s.endDate) : latestSub.endDate,
          agreedFee,
          gstAmount,
          totalPayable,
          deliveryChannel: s.deliveryChannel || latestSub.deliveryChannel || DEFAULT_DELIVERY_CHANNEL,
          deliveryContact: s.deliveryContact !== undefined ? s.deliveryContact : latestSub.deliveryContact,
          isDraft,
          approvedByAdminId: isDraft ? latestSub.approvedByAdminId : admin.adminId,
          approvedAt: isDraft ? latestSub.approvedAt : latestSub.approvedAt || new Date(),
        },
      });
    }

    const latestPayment = existing.payments[0];
    if (body.payment) {
      const p = body.payment;
      const totalPayable = Number(
        body.subscription?.totalPayable ?? latestSub?.totalPayable ?? 0
      );
      const amountPaid = Number(p.amountPaid ?? latestPayment?.amountPaid ?? 0);
      const remainingAmount = Math.max(0, Number((totalPayable - amountPaid).toFixed(2)));

      const nextStatus = p.paymentStatus ?? latestPayment?.paymentStatus ?? "PENDING";
      const prevStatus = latestPayment?.paymentStatus ?? "PENDING";
      const prevAmount = latestPayment?.amountPaid ?? 0;
      const resolvedPaymentDate = p.paymentDate
        ? new Date(p.paymentDate)
        : latestPayment?.paymentDate ?? (nextStatus === "PAID" || nextStatus === "PARTIAL" ? new Date() : null);

      let persistedPaymentId = latestPayment?.id || null;
      if (latestPayment) {
        await prisma.payment.update({
          where: { id: latestPayment.id },
          data: {
            amountPaid,
            remainingAmount,
            paymentStatus: nextStatus,
            paymentDate: resolvedPaymentDate,
            paymentMode: p.paymentMode !== undefined ? p.paymentMode : latestPayment.paymentMode,
            paymentSourceCategory:
              p.paymentSourceCategory !== undefined
                ? p.paymentSourceCategory
                : latestPayment.paymentSourceCategory,
            paymentSourceName:
              p.paymentSourceName !== undefined
                ? p.paymentSourceName
                : latestPayment.paymentSourceName,
            transactionReference:
              p.transactionReference !== undefined
                ? p.transactionReference
                : latestPayment.transactionReference,
            notes: p.notes !== undefined ? p.notes : latestPayment.notes,
            recordedByAdminId: admin.adminId,
          },
        });
      } else {
        const createdPayment = await prisma.payment.create({
          data: {
            clientId: id,
            subscriptionId: latestSub?.id ?? null,
            amountPaid,
            remainingAmount,
            paymentStatus: nextStatus,
            paymentDate: resolvedPaymentDate,
            paymentMode: p.paymentMode || null,
            paymentSourceCategory: p.paymentSourceCategory || null,
            paymentSourceName: p.paymentSourceName || null,
            transactionReference: p.transactionReference || null,
            notes: p.notes || null,
            recordedByAdminId: admin.adminId,
          },
        });
        persistedPaymentId = createdPayment.id;
      }

      if (
        prevStatus === "PAID" &&
        nextStatus === "FAILED" &&
        persistedPaymentId
      ) {
        await recordPaymentFailureOrReversal({
          paymentId: persistedPaymentId,
          failureCode: body.failureCode || "ADMIN_POST_SUCCESS_FAILED",
          failureReason:
            body.failureReason ||
            p.notes ||
            "Admin updated previously paid status to FAILED.",
          actorType: "ADMIN",
          actorLabel: admin.email,
          forcePostSuccess: true,
        }).catch(() => null);
      } else if (
        !isDraft &&
        remainingAmount > 0 &&
        (nextStatus === "PENDING" || nextStatus === "PARTIAL")
      ) {
        const payPolicy = await getCompanyPaymentPolicy();
        const hadLink = Boolean(latestPayment?.paymentLinkUrl);
        const amountChanged =
          latestPayment !== undefined &&
          Math.abs((latestPayment.remainingAmount ?? 0) - remainingAmount) > 0.5;
        const explicitSend = body.autoSendPaymentLink;
        const shouldSendOrUpdate =
          explicitSend === true ||
          (explicitSend !== false &&
            ((hadLink && amountChanged) ||
              (!hadLink && payPolicy.autoSendPaymentLinkOnSave)));

        if (shouldSendOrUpdate) {
          const gw =
            body.paymentGateway === "PINELABS" ||
            body.paymentGateway === "BANK_WIRE" ||
            body.paymentGateway === "CASHFREE"
              ? body.paymentGateway
              : latestPayment?.gatewayProvider === "PINELABS" ||
                  latestPayment?.gatewayProvider === "BANK_WIRE"
                ? latestPayment.gatewayProvider
                : payPolicy.defaultGateway;
          await dispatchClientPaymentLink({
            clientId: id,
            gateway: gw,
            amount: remainingAmount,
            includeKycLink:
              body.includeKycLink !== undefined
                ? Boolean(body.includeKycLink)
                : payPolicy.autoIncludeKycWithPaymentLink && !existing.kycCompleted,
            isAuto: explicitSend !== true,
            isUpdate: hadLink,
            appUrl: resolvePublicAppUrl(req),
            actorAdmin: { adminId: admin.adminId, email: admin.email },
          }).catch(() => null);
        }
      }

      if (nextStatus === "PAID" && persistedPaymentId && amountPaid > 0) {
        await scheduleInvoiceForPayment({
          clientId: id,
          paymentId: persistedPaymentId,
          paymentDate: resolvedPaymentDate || new Date(),
          totalAmount: amountPaid,
          paymentSource: p.paymentSourceName || p.paymentMode || "Manual",
        }).catch(() => null);

        const { creditAffiliateCommissionForPayment } = await import("@/lib/affiliate-service");
        await creditAffiliateCommissionForPayment({
          clientId: id,
          paymentId: persistedPaymentId,
          grossAmount: amountPaid,
          packageName: body.subscription?.packageName ?? latestSub?.packageName ?? "Advisory Plan",
        }).catch(() => null);
      }

      const statusBecameReceiptWorthy =
        (nextStatus === "PAID" || nextStatus === "PARTIAL" || nextStatus === "REFUNDED") &&
        (nextStatus !== prevStatus || amountPaid !== prevAmount);
      if (body.notifyClient !== false && updatedEmail && statusBecameReceiptWorthy) {
        await notifyPaymentTransaction({
          clientId: id,
          registrationId: existing.registrationId,
          fullName: body.fullName ? String(body.fullName).trim() : existing.fullName,
          email: updatedEmail,
          direction: nextStatus === "REFUNDED" ? "OUT" : "IN",
          amount: nextStatus === "REFUNDED" ? prevAmount || amountPaid : amountPaid,
          remainingAmount,
          packageName: body.subscription?.packageName ?? latestSub?.packageName ?? "Advisory Plan",
          paymentStatus: nextStatus,
          paymentMode: p.paymentMode ?? latestPayment?.paymentMode,
          transactionReference: p.transactionReference ?? latestPayment?.transactionReference,
          reason: p.notes ?? latestPayment?.notes,
          transactionDate: resolvedPaymentDate || new Date(),
        }).catch(() => null);
      }
    }

    // If an agreement already exists and client/subscription details changed, flag agreement for controlled new version
    if (existing.agreements[0] && existing.agreements[0].status !== "CANCELLED") {
      await prisma.agreement.update({
        where: { id: existing.agreements[0].id },
        data: {
          needsAdminReview: true,
          failureReason:
            existing.agreements[0].status === "SIGNED"
              ? "Client/package details updated after signing. Generate a controlled new agreement version and fresh signing request."
              : "Client/package details changed. Regenerate agreement before sending for signing.",
        },
      });
    }

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "ADMIN_UPDATED_CLIENT",
      entityType: "Client",
      entityId: id,
      clientId: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/clients/[id] error:", err);
    return NextResponse.json({ error: "Failed to update client" }, { status: 500 });
  }
}
