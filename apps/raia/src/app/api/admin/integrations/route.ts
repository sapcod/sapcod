import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import {
  getAdminIntegrationViews,
  getEffectiveIntegrationConfigs,
  IntegrationKey,
  saveIntegrationConfig,
} from "@/lib/integrations/runtime-config";
import { sendNotification } from "@/lib/integrations/notifications";
import { renderPremiumEmail } from "@/lib/email-templates";
import { verifyPanWithProvider } from "@/lib/integrations/pan-verification";
import { checkExistingKycCvlKra } from "@/lib/integrations/cvl-kra";
import { defaultDigioService } from "@/lib/integrations/digio-service";
import { panConfirmSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { z } from "zod";

const VALID_INTEGRATION_KEYS = new Set<IntegrationKey>([
  "cashfree_pg",
  "pinelabs_pg",
  "pan_ocr",
  "pan_verification",
  "cvl_kra",
  "new_kyc",
  "digio_esign",
  "email",
  "sms",
  "whatsapp",
  "telegram",
  "google_drive",
  "google_gmail",
  "google_meet",
  "google_notes",
  "google_ads",
  "meta_ads",
  "voice_agent",
  "data_scraper",
]);

export async function GET() {
  try {
    await requireAdmin("ADMIN");

    const [
      integrations,
      settings,
      recentNotifications,
      recentWebhooks,
      recentPanLogs,
      recentKycLogs,
      recentTipLogs,
      recentAuditLogs,
      recentVoiceLogs,
      recentScraperLogs,
      recentEmailLogs,
      recentPushLogs,
    ] = await Promise.all([
      getAdminIntegrationViews(),
      prisma.systemSetting.findMany({
        where: { key: { not: "integrations_config_v1" } },
        orderBy: { key: "asc" },
      }),
      prisma.notification.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { logs: { orderBy: { createdAt: "desc" } } },
      }),
      prisma.webhookEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.panVerificationLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { client: { select: { fullName: true, registrationId: true } } },
      }),
      prisma.kycProviderLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { client: { select: { fullName: true, registrationId: true } } },
      }),
      prisma.tipDeliveryLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { tip: { select: { tipCode: true, symbol: true } } },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.aiVoiceCallLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.dataScraperJob.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.adminCustomEmailLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.pushNotification.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

    return NextResponse.json({
      integrations,
      settings: settings.map((s) => ({
        ...s,
        value: (() => {
          try {
            return JSON.parse(s.valueJson);
          } catch {
            return s.valueJson;
          }
        })(),
      })),
      recentNotifications,
      recentWebhooks,
      recentPanLogs,
      recentKycLogs,
      recentTipLogs,
      recentAuditLogs,
      recentVoiceLogs,
      recentScraperLogs,
      recentEmailLogs,
      recentPushLogs,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to fetch integrations" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const body = (await req.json()) as {
      action?:
        | "save_integration"
        | "apply_kyc_preset"
        | "test_email"
        | "test_sms"
        | "test_whatsapp"
        | "test_telegram"
        | "test_pan_verify"
        | "test_digio";
      preset?: "localhost_test" | "live_server_test" | "live_production";
      digioValues?: Record<string, unknown>;
      cvlValues?: Record<string, unknown>;
      useCvlInLiveTest?: boolean;
      integrationKey?: string;
      values?: Record<string, unknown>;
      clearSecrets?: string[];
      toEmail?: string;
      panNumber?: string;
      printedName?: string;
      dob?: string;
      kraAgency?: "AUTO" | "CVL" | "NDML" | "CAMS";
      key?: string;
      value?: unknown;
    };

    if (body.action === "apply_kyc_preset") {
      const preset = body.preset;
      if (
        preset !== "localhost_test" &&
        preset !== "live_server_test" &&
        preset !== "live_production"
      ) {
        return NextResponse.json({ error: "Invalid KYC preset" }, { status: 400 });
      }

      const currentCfg = await getEffectiveIntegrationConfigs();
      const digioInput = body.digioValues || {};
      const cvlInput = body.cvlValues || {};

      const hasCvlCreds = Boolean(
        (cvlInput.password || currentCfg.cvl_kra.password) &&
          (cvlInput.aesKey || currentCfg.cvl_kra.aesKey) &&
          (cvlInput.apiKey || currentCfg.cvl_kra.apiKey)
      );

      if (preset === "localhost_test") {
        await saveIntegrationConfig({
          key: "digio_esign",
          values: {
            ...digioInput,
            provider: "sandbox",
            environment: "sandbox",
            baseUrl: "https://ext.digio.in:444",
          },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "pan_verification",
          values: { provider: "sandbox" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "new_kyc",
          values: { provider: "sandbox" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "cvl_kra",
          values: { ...cvlInput, provider: "sandbox" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
      } else if (preset === "live_server_test") {
        await saveIntegrationConfig({
          key: "digio_esign",
          values: {
            ...digioInput,
            provider: "digio",
            environment: "sandbox",
            baseUrl: "https://ext.digio.in:444",
          },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "pan_verification",
          values: { provider: "digio" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "new_kyc",
          values: { provider: "digio" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "cvl_kra",
          values: {
            ...cvlInput,
            provider: body.useCvlInLiveTest && hasCvlCreds ? "cvlkra" : "sandbox",
          },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
      } else {
        await saveIntegrationConfig({
          key: "digio_esign",
          values: {
            ...digioInput,
            provider: "digio",
            environment: "production",
            baseUrl: "https://api.digio.in",
          },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "pan_verification",
          values: { provider: "digio" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "new_kyc",
          values: { provider: "digio" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
        await saveIntegrationConfig({
          key: "cvl_kra",
          values: { ...cvlInput, provider: "cvlkra" },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
      }

      const existingRulesRow = await prisma.systemSetting.findUnique({
        where: { key: "activation_rules" },
      });
      const prevRules = existingRulesRow
        ? (JSON.parse(existingRulesRow.valueJson) as Record<string, unknown>)
        : {
            requirePaymentPaid: true,
            requirePanVerified: true,
            requireKycCompleted: true,
            requireAgreementSigned: true,
          };
      const nextRules = {
        ...prevRules,
        allowSandboxForActivation: preset !== "live_production",
      };
      await prisma.systemSetting.upsert({
        where: { key: "activation_rules" },
        update: { valueJson: JSON.stringify(nextRules), updatedByAdminId: admin.adminId },
        create: {
          key: "activation_rules",
          valueJson: JSON.stringify(nextRules),
          category: "WORKFLOW",
          updatedByAdminId: admin.adminId,
        },
      });

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "KYC_PRESET_APPLIED",
        entityType: "SystemSetting",
        details: { preset },
      });

      const integrations = await getAdminIntegrationViews();
      return NextResponse.json({
        success: true,
        preset,
        integrations,
        activationRules: nextRules,
      });
    }

    if (body.action === "save_integration") {
      if (
        !body.integrationKey ||
        !VALID_INTEGRATION_KEYS.has(body.integrationKey as IntegrationKey) ||
        !body.values
      ) {
        return NextResponse.json({ error: "Invalid integration payload" }, { status: 400 });
      }

      await saveIntegrationConfig({
        key: body.integrationKey as IntegrationKey,
        values: body.values,
        clearSecrets: body.clearSecrets,
        adminId: admin.adminId,
        adminEmail: admin.email,
      });

      const integrations = await getAdminIntegrationViews();
      return NextResponse.json({ success: true, integrations });
    }

    if (body.action === "test_email") {
      const to = (body.toEmail || admin.email).trim();
      const emailCheck = z.string().email().max(150).safeParse(to);
      if (!emailCheck.success) {
        return NextResponse.json(
          { success: false, error: "Valid recipient email address is required" },
          { status: 400 }
        );
      }
      const sentAt = new Date().toLocaleString("en-IN");
      const res = await sendNotification({
        channel: "EMAIL",
        templateKey: "ADMIN_SMTP_TEST",
        recipient: emailCheck.data,
        subject: "Your Company – Test Email Configuration",
        bodyText: `This is a test email from Your Company Admin Panel (${sentAt}).`,
        bodyHtml: renderPremiumEmail({
          badge: "SMTP Test Passed",
          badgeTone: "emerald",
          title: "Email Delivery Configured Successfully",
          summary:
            "Your SMTP integration is active and able to dispatch transactional client emails from Your Company.",
          rows: [
            { label: "Recipient", value: emailCheck.data },
            { label: "Triggered By", value: admin.email },
            { label: "Timestamp", value: sentAt },
          ],
        }),
      });
      return NextResponse.json({
        success: res.status === "SENT" || res.status === "TEST_MODE",
        result: res,
      });
    }

    if (body.action === "test_sms") {
      const mobile = String((body as { toMobile?: string }).toMobile || "").replace(/\D/g, "").slice(-10);
      if (mobile.length !== 10) {
        return NextResponse.json(
          { success: false, error: "Valid 10-digit mobile number is required" },
          { status: 400 }
        );
      }
      const res = await sendNotification({
        channel: "SMS",
        templateKey: "ADMIN_SMS_TEST",
        recipient: mobile,
        bodyText: `Your Company SMS Gateway Test (${new Date().toLocaleString("en-IN")}).`,
      });
      return NextResponse.json({
        success: res.status === "SENT" || res.status === "TEST_MODE",
        result: res,
      });
    }

    if (body.action === "test_telegram") {
      const chatId = String((body as { chatId?: string }).chatId || "").trim();
      const res = await sendNotification({
        channel: "TELEGRAM",
        templateKey: "ADMIN_TELEGRAM_TEST",
        recipient: chatId || "default",
        bodyText: `Your Company Telegram Multi-Channel Test (${new Date().toLocaleString("en-IN")}).`,
      });
      return NextResponse.json({
        success: res.status === "SENT" || res.status === "TEST_MODE",
        result: res,
      });
    }

    if (body.action === "test_whatsapp") {
      const mobile = String((body as { toMobile?: string }).toMobile || "")
        .replace(/\D/g, "")
        .slice(-10);
      if (mobile.length !== 10) {
        return NextResponse.json(
          { success: false, error: "Valid 10-digit WhatsApp mobile number is required" },
          { status: 400 }
        );
      }
      const res = await sendNotification({
        channel: "WHATSAPP",
        templateKey: "ADMIN_WHATSAPP_TEST",
        recipient: mobile,
        bodyText: `Your Company WhatsApp Gateway Test (${new Date().toLocaleString("en-IN")}).`,
      });
      return NextResponse.json({
        success: res.status === "SENT" || res.status === "TEST_MODE",
        result: res,
      });
    }

    if (body.action === "test_pan_verify") {
      const parsed = panConfirmSchema.safeParse({
        panNumber: body.panNumber,
        printedName: body.printedName,
        dob: body.dob,
        manualCorrectionFlag: false,
      });
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: parsed.error.issues[0]?.message || "Invalid PAN, Name, or DOB format",
          },
          { status: 400 },
        );
      }

      const idempotencyKey = `admin_test_${Date.now()}`;
      const panResult = await verifyPanWithProvider({
        panNumber: parsed.data.panNumber,
        dob: parsed.data.dob,
        fullName: parsed.data.printedName,
        idempotencyKey,
      });
      const kraResult = await checkExistingKycCvlKra({
        panNumber: parsed.data.panNumber,
        dob: parsed.data.dob,
        idempotencyKey: `${idempotencyKey}_kra`,
        kraAgency: body.kraAgency || "AUTO",
        fullName: parsed.data.printedName,
      });

      const ok =
        panResult.status === "VERIFIED" || panResult.status === "TEST_VERIFIED";
      return NextResponse.json({
        success: ok,
        panResult,
        kraResult,
      });
    }

    if (body.action === "test_digio") {
      const digioResult = await defaultDigioService.testConnectivity();
      const ok =
        digioResult.digiSign.authenticated || digioResult.digiKyc.authenticated;
      return NextResponse.json({
        success: ok,
        digioResult,
      });
    }

    if (!body.key || body.value === undefined) {
      return NextResponse.json({ error: "Setting key and value are required" }, { status: 400 });
    }

    const allowedKeys = new Set([
      "activation_rules",
      "kra_acceptable_statuses",
      "onboarding_link_policy",
      "research_analyst_profile",
      "ads_routing_config",
      "client_pause_rules",
    ]);
    if (!allowedKeys.has(body.key)) {
      return NextResponse.json({ error: "Setting key cannot be modified" }, { status: 400 });
    }

    const updated = await prisma.systemSetting.upsert({
      where: { key: body.key },
      update: {
        valueJson: JSON.stringify(body.value),
        updatedByAdminId: admin.adminId,
      },
      create: {
        key: body.key,
        valueJson: JSON.stringify(body.value),
        category: "GENERAL",
        updatedByAdminId: admin.adminId,
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "SYSTEM_SETTING_UPDATED",
      entityType: "SystemSetting",
      entityId: updated.id,
      details: { key: body.key },
    });

    return NextResponse.json({ success: true, setting: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/integrations error:", err);
    return NextResponse.json({ error: "Failed to update setting" }, { status: 500 });
  }
}
