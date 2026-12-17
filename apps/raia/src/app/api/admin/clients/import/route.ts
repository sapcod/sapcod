import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import {
  buildGoogleSheetCsvExportUrl,
  buildSampleClientImportTemplate,
  parseClientSheetBuffer,
} from "@/lib/client-import";
import { encryptSensitive, hashPan, maskPan } from "@/lib/crypto";
import { generateRegistrationId } from "@/lib/id-generator";
import { computeEndDateFromDuration, computeGstAndTotal, DEFAULT_DELIVERY_CHANNEL } from "@/lib/subscription-utils";
import {
  resolveOrCreatePortalUser,
  syncCrmLeadFromTouchpoint,
} from "@/lib/crm-and-compliance";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("ADMIN");
    const isTemplate = req.nextUrl.searchParams.get("template") === "1";
    if (!isTemplate) {
      return NextResponse.json({ ready: true });
    }

    const buf = buildSampleClientImportTemplate();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="yourcompany-clients-import-template.xlsx"',
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to download template" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const contentType = req.headers.get("content-type") || "";
    let fileBuffer: Buffer | null = null;
    let sourceTag: "EXCEL_IMPORT" | "GOOGLE_SHEET" = "EXCEL_IMPORT";
    let sourceLabel = "Excel / CSV Upload";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Please attach an Excel (.xlsx/.xls) or CSV file." }, { status: 400 });
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: "File size exceeds 5 MB limit." }, { status: 400 });
      }
      fileBuffer = Buffer.from(await file.arrayBuffer());
      sourceLabel = file.name;
    } else {
      const body = (await req.json()) as {
        mode?: "google_sheet" | "excel_base64";
        sheetUrl?: string;
        fileBase64?: string;
        fileName?: string;
      };

      if (body.mode === "google_sheet") {
        if (!body.sheetUrl) {
          return NextResponse.json({ error: "Google Sheet URL is required." }, { status: 400 });
        }
        const csvUrl = buildGoogleSheetCsvExportUrl(body.sheetUrl);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
          const resp = await fetch(csvUrl, {
            signal: controller.signal,
            headers: { Accept: "text/csv,text/plain,*/*" },
          });
          if (!resp.ok) {
            return NextResponse.json(
              {
                error:
                  "Unable to read Google Sheet (ensure sharing is set to 'Anyone with the link can view').",
              },
              { status: 400 }
            );
          }
          const text = await resp.text();
          if (text.trim().startsWith("<!DOCTYPE html") || text.trim().startsWith("<html")) {
            return NextResponse.json(
              {
                error:
                  "Google Sheet returned a sign-in page. Set sharing to 'Anyone with link can view' first.",
              },
              { status: 400 }
            );
          }
          fileBuffer = Buffer.from(text, "utf8");
          sourceTag = "GOOGLE_SHEET";
          sourceLabel = body.sheetUrl;
        } finally {
          clearTimeout(timeout);
        }
      } else if (body.fileBase64) {
        const cleanB64 = body.fileBase64.includes(",")
          ? body.fileBase64.split(",")[1]
          : body.fileBase64;
        fileBuffer = Buffer.from(cleanB64, "base64");
        sourceLabel = body.fileName || "Excel Upload";
      }
    }

    if (!fileBuffer || fileBuffer.byteLength === 0) {
      return NextResponse.json({ error: "No sheet data provided." }, { status: 400 });
    }

    const parsed = parseClientSheetBuffer(fileBuffer);
    const activePackages = await prisma.package.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
    const fallbackPkg = activePackages[0] || null;

    let imported = 0;
    let skipped = 0;
    const errors = [...parsed.rowErrors];
    const importedIds: string[] = [];

    for (const row of parsed.validRows) {
      const panHashVal = row.pan ? hashPan(row.pan) : null;
      const existing = await prisma.client.findFirst({
        where: {
          deletedAt: null,
          OR: [{ mobile: row.mobile }, ...(panHashVal ? [{ panHash: panHashVal }] : [])],
        },
        select: { id: true, registrationId: true },
      });
      if (existing) {
        skipped += 1;
        errors.push({
          rowNumber: row.rowNumber,
          reason: `Duplicate skipped (already exists as ${existing.registrationId}).`,
        });
        continue;
      }

      const matchedPkg =
        activePackages.find(
          (p) =>
            (row.packageName &&
              p.name.toLowerCase().includes(row.packageName.toLowerCase())) ||
            (row.segment && p.segment.toLowerCase().includes(row.segment.toLowerCase()))
        ) || fallbackPkg;

      const packageName = row.packageName || matchedPkg?.name || "Nifty Options Research";
      const segment = row.segment || matchedPkg?.segment || "Nifty Options";
      const durationLabel = matchedPkg?.durationLabel || "1 Month";
      const todayIso = new Date().toISOString().slice(0, 10);
      const endDateStr = computeEndDateFromDuration(todayIso, durationLabel);

      const defaultTotal = matchedPkg
        ? Math.round(matchedPkg.baseFee * (1 + matchedPkg.gstRate / 100))
        : 11800;
      const totalPayable = row.totalPayable ?? defaultTotal;
      const agreedFee = Math.round(totalPayable / 1.18);
      const { gstAmount, totalPayable: effectiveTotal } = computeGstAndTotal(agreedFee, 18);
      const amountPaid =
        row.amountPaid ?? (row.paymentStatus === "PAID" ? effectiveTotal : 0);
      const remainingAmount = Math.max(0, effectiveTotal - amountPaid);

      const regId = await generateRegistrationId();
      const user = await resolveOrCreatePortalUser({
        email: row.email,
        mobile: row.mobile,
        fullName: row.fullName,
      });

      const createdClient = await prisma.client.create({
        data: {
          registrationId: regId,
          userId: user.id,
          fullName: row.fullName,
          mobile: row.mobile,
          email: row.email,
          address: row.address,
          clientCategory: row.clientCategory,
          registrationSource: sourceTag === "GOOGLE_SHEET" ? "GOOGLE_SHEET" : "EXCEL_IMPORT",
          status:
            row.pan && row.paymentStatus === "PAID"
              ? "PAN_PENDING"
              : row.paymentStatus === "PAID"
              ? "NEW_REGISTRATION"
              : "NEW_REGISTRATION",
          panEncrypted: row.pan ? encryptSensitive(row.pan) : null,
          panHash: panHashVal,
          panMasked: row.pan ? maskPan(row.pan) : null,
          dobEncrypted: row.dob ? encryptSensitive(row.dob) : null,
          panVerified: false,
          kycCompleted: false,
          agreementSigned: false,
        },
      });

      const sub = await prisma.subscription.create({
        data: {
          clientId: createdClient.id,
          packageId: matchedPkg?.id || null,
          packageName,
          segment,
          durationLabel,
          commencementDate: new Date(`${todayIso}T00:00:00.000Z`),
          endDate: new Date(`${endDateStr}T00:00:00.000Z`),
          agreedFee,
          gstAmount,
          totalPayable: effectiveTotal,
          deliveryChannel: DEFAULT_DELIVERY_CHANNEL,
          isDraft: false,
          approvedByAdminId: admin.adminId,
          approvedAt: new Date(),
        },
      });

      await prisma.payment.create({
        data: {
          clientId: createdClient.id,
          subscriptionId: sub.id,
          amountPaid,
          remainingAmount,
          paymentStatus: row.paymentStatus,
          paymentDate: row.paymentStatus !== "PENDING" ? new Date() : null,
          paymentMode: sourceTag === "GOOGLE_SHEET" ? "Google Sheet Import" : "Excel Import",
          recordedByAdminId: admin.adminId,
        },
      });

      await prisma.kycRecord.create({
        data: {
          clientId: createdClient.id,
          panVerificationStatus: "PENDING",
          newKycStatus: "NOT_STARTED",
        },
      });

      await syncCrmLeadFromTouchpoint({
        fullName: row.fullName,
        mobile: row.mobile,
        email: row.email,
        source: sourceTag,
        status: row.paymentStatus === "PAID" ? "CONVERTED" : "PAYMENT_PENDING",
        priority: "MEDIUM",
        segmentInterest: segment,
        interestedPackageId: matchedPkg?.id ?? null,
        interestedPackageName: packageName,
        preferredDuration: durationLabel,
        expectedValue: effectiveTotal,
        clientId: createdClient.id,
        notes: `Imported from ${sourceLabel} (Row ${row.rowNumber}).`,
        activitySummary: `Client ${regId} imported via ${sourceTag} by ${admin.email}`,
      });

      imported += 1;
      importedIds.push(regId);
    }

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "CLIENTS_BULK_IMPORTED",
      entityType: "Client",
      details: { sourceTag, sourceLabel, imported, skipped, errorCount: errors.length },
    });

    return NextResponse.json({
      success: true,
      sourceTag,
      totalRows: parsed.totalRawRows,
      imported,
      skipped,
      importedIds,
      errors: errors.slice(0, 25),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Failed to import clients.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
