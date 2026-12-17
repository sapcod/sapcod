import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { signFileToken } from "@/lib/crypto";
import { readPrivateFile } from "@/lib/storage";
import { recordAuditLog } from "@/lib/audit";
import { generateRegistrationId } from "@/lib/id-generator";
import {
  buildInvoiceExcelBuffer,
  generateDueClientInvoices,
  nextSerialInvoiceNumberForYear,
  parseInvoiceMetadata,
  renderAndSaveInvoicePdf,
  sendVerifiedInvoiceToClient,
  type InvoiceEditableMeta,
} from "@/lib/trial-and-lifecycle";

function normalizeMobileLast10(raw?: string | null): string {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

const STATE_POS_MAP: Array<{ keywords: string[]; label: string }> = [
  { keywords: ["uttar pradesh", "noida", "lucknow", "kanpur", "ghaziabad", "varanasi", "agra"], label: "Uttar Pradesh (09)" },
  { keywords: ["maharashtra", "mumbai", "pune", "nagpur", "thane", "nashik"], label: "Maharashtra (27)" },
  { keywords: ["delhi", "new delhi"], label: "Delhi (07)" },
  { keywords: ["karnataka", "bengaluru", "bangalore", "mysuru"], label: "Karnataka (29)" },
  { keywords: ["gujarat", "ahmedabad", "surat", "vadodara", "rajkot"], label: "Gujarat (24)" },
  { keywords: ["rajasthan", "jaipur", "udaipur", "jodhpur"], label: "Rajasthan (08)" },
  { keywords: ["tamil nadu", "chennai", "coimbatore", "madurai"], label: "Tamil Nadu (33)" },
  { keywords: ["telangana", "hyderabad"], label: "Telangana (36)" },
  { keywords: ["west bengal", "kolkata", "howrah"], label: "West Bengal (19)" },
  { keywords: ["haryana", "gurugram", "gurgaon", "faridabad"], label: "Haryana (06)" },
  { keywords: ["madhya pradesh", "indore", "bhopal", "gwalior"], label: "Madhya Pradesh (23)" },
  { keywords: ["punjab", "chandigarh", "ludhiana", "amritsar"], label: "Punjab (03)" },
  { keywords: ["bihar", "patna"], label: "Bihar (10)" },
  { keywords: ["kerala", "kochi", "thiruvananthapuram"], label: "Kerala (32)" },
  { keywords: ["odisha", "bhubaneswar"], label: "Odisha (21)" },
  { keywords: ["assam", "guwahati"], label: "Assam (18)" },
];

function derivePlaceOfSupply(address?: string | null): string {
  const lower = String(address || "").toLowerCase();
  if (!lower) return "Uttar Pradesh (09)";
  for (const row of STATE_POS_MAP) {
    if (row.keywords.some((kw) => lower.includes(kw))) return row.label;
  }
  return "Uttar Pradesh (09)";
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("ADMIN");

    const lookupMobileRaw = req.nextUrl.searchParams.get("lookupMobile");
    if (lookupMobileRaw !== null) {
      const target10 = normalizeMobileLast10(lookupMobileRaw);
      if (target10.length < 6) {
        return NextResponse.json({ found: false, match: null });
      }
      const tail6 = target10.slice(-6);

      const candidateClients = await prisma.client.findMany({
        where: { deletedAt: null, mobile: { contains: tail6 } },
        orderBy: { updatedAt: "desc" },
        take: 25,
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
          address: true,
          panMasked: true,
          subscriptions: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              packageName: true,
              segment: true,
              durationLabel: true,
              agreedFee: true,
              gstAmount: true,
              totalPayable: true,
            },
          },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              paymentMode: true,
              paymentSourceName: true,
              transactionReference: true,
              paymentDate: true,
              amountPaid: true,
            },
          },
          registrations: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              addressInput: true,
              packageNameInput: true,
              preferredDuration: true,
            },
          },
          invoices: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { metadataJson: true },
          },
        },
      });

      const matchedClient =
        candidateClients.find((c) => normalizeMobileLast10(c.mobile) === target10) ||
        (target10.length >= 10
          ? candidateClients.find((c) => normalizeMobileLast10(c.mobile).endsWith(target10))
          : candidateClients[0]);

      if (matchedClient) {
        const sub = matchedClient.subscriptions[0];
        const pay = matchedClient.payments[0];
        const reg = matchedClient.registrations[0];
        const prevMeta = parseInvoiceMetadata(matchedClient.invoices[0]?.metadataJson);
        const billingAddress =
          matchedClient.address?.trim() ||
          reg?.addressInput?.trim() ||
          prevMeta.billingAddress ||
          "";
        const base =
          sub?.agreedFee !== undefined && sub.agreedFee > 0
            ? Number(sub.agreedFee)
            : pay?.amountPaid
              ? Number((pay.amountPaid / 1.18).toFixed(2))
              : 10000;
        const gst =
          sub?.gstAmount !== undefined && sub.gstAmount >= 0
            ? Number(sub.gstAmount)
            : Number((base * 0.18).toFixed(2));
        const total =
          sub?.totalPayable !== undefined && sub.totalPayable > 0
            ? Number(sub.totalPayable)
            : pay?.amountPaid && pay.amountPaid > 0
              ? Number(pay.amountPaid)
              : Number((base + gst).toFixed(2));

        return NextResponse.json({
          found: true,
          source: "CLIENT",
          match: {
            clientId: matchedClient.id,
            registrationId: matchedClient.registrationId,
            fullName: matchedClient.fullName,
            mobile: matchedClient.mobile,
            email: matchedClient.email,
            billingAddress,
            panMasked: matchedClient.panMasked || null,
            clientGstin: prevMeta.clientGstin || "",
            placeOfSupply: prevMeta.placeOfSupply || derivePlaceOfSupply(billingAddress),
            packageName:
              sub?.packageName || reg?.packageNameInput || "Research Advisory Service",
            durationLabel: sub?.durationLabel || reg?.preferredDuration || "1 Month",
            baseAmount: base,
            gstAmount: gst,
            totalAmount: total,
            paymentMode: pay?.paymentMode || prevMeta.paymentMode || "UPI",
            paymentSource: pay?.paymentSourceName || prevMeta.paymentSource || "Axis",
            transactionRef: pay?.transactionReference || "",
            paymentDate: pay?.paymentDate ? pay.paymentDate.toISOString().slice(0, 10) : null,
          },
        });
      }

      const candidateLeads = await prisma.crmLead.findMany({
        where: { mobile: { contains: tail6 } },
        orderBy: { updatedAt: "desc" },
        take: 25,
        select: {
          id: true,
          leadCode: true,
          fullName: true,
          mobile: true,
          email: true,
          clientId: true,
          interestedPackageName: true,
          preferredDuration: true,
          expectedValue: true,
        },
      });
      const matchedLead =
        candidateLeads.find((l) => normalizeMobileLast10(l.mobile) === target10) ||
        candidateLeads[0];

      if (matchedLead) {
        const base =
          matchedLead.expectedValue && matchedLead.expectedValue > 0
            ? Number(matchedLead.expectedValue)
            : 10000;
        const gst = Number((base * 0.18).toFixed(2));
        return NextResponse.json({
          found: true,
          source: "LEAD",
          match: {
            clientId: matchedLead.clientId || null,
            leadId: matchedLead.id,
            leadCode: matchedLead.leadCode,
            registrationId: matchedLead.leadCode,
            fullName: matchedLead.fullName,
            mobile: matchedLead.mobile,
            email: matchedLead.email,
            billingAddress: "",
            panMasked: null,
            clientGstin: "",
            placeOfSupply: "Uttar Pradesh (09)",
            packageName: matchedLead.interestedPackageName || "Research Advisory Service",
            durationLabel: matchedLead.preferredDuration || "1 Month",
            baseAmount: base,
            gstAmount: gst,
            totalAmount: Number((base + gst).toFixed(2)),
            paymentMode: "UPI",
            paymentSource: "Axis",
            transactionRef: "",
            paymentDate: null,
          },
        });
      }

      return NextResponse.json({ found: false, match: null });
    }

    await generateDueClientInvoices().catch(() => null);

    const format = (req.nextUrl.searchParams.get("format") || "json").toLowerCase();
    const invoiceId = req.nextUrl.searchParams.get("id");

    const [invoices, clients] = await Promise.all([
      prisma.clientInvoice.findMany({
        ...(invoiceId ? { where: { id: invoiceId } } : {}),
        orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }],
        take: 400,
        include: {
          client: {
            select: {
              id: true,
              registrationId: true,
              fullName: true,
              mobile: true,
              email: true,
              address: true,
              subscriptions: {
                orderBy: { createdAt: "desc" },
                take: 1,
                select: {
                  packageName: true,
                  segment: true,
                  durationLabel: true,
                  totalPayable: true,
                },
              },
              payments: {
                orderBy: { createdAt: "desc" },
                take: 1,
                select: {
                  paymentMode: true,
                  paymentSourceName: true,
                  transactionReference: true,
                  amountPaid: true,
                },
              },
            },
          },
          payment: {
            select: {
              paymentMode: true,
              paymentSourceCategory: true,
              paymentSourceName: true,
              transactionReference: true,
            },
          },
        },
      }),
      prisma.client.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 300,
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
          address: true,
          panMasked: true,
          subscriptions: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              packageName: true,
              segment: true,
              durationLabel: true,
              agreedFee: true,
              gstAmount: true,
              totalPayable: true,
            },
          },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              paymentMode: true,
              paymentSourceName: true,
              transactionReference: true,
              paymentDate: true,
              amountPaid: true,
            },
          },
          registrations: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              addressInput: true,
              packageNameInput: true,
              preferredDuration: true,
            },
          },
          invoices: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { metadataJson: true },
          },
        },
      }),
    ]);

    if (format === "xlsx") {
      const buf = buildInvoiceExcelBuffer(invoices);
      const tag = invoiceId && invoices[0] ? invoices[0].invoiceNumber : new Date().toISOString().slice(0, 10);
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="YC_Invoice_${tag}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (format === "pdf" && invoiceId) {
      const target = invoices[0];
      if (!target) {
        return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
      }
      const saved = await renderAndSaveInvoicePdf(target.id);
      const pdfBuf = readPrivateFile(saved.storageKey);
      return new NextResponse(new Uint8Array(pdfBuf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${target.invoiceNumber}.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const formatted = invoices.map((inv) => ({
      ...inv,
      metadata: parseInvoiceMetadata(inv.metadataJson),
      downloadUrl: inv.storageKey
        ? `/api/files/download?token=${encodeURIComponent(
            signFileToken({
              storageKey: inv.storageKey,
              fileName: `${inv.invoiceNumber}.pdf`,
              mimeType: "application/pdf",
              ttlSeconds: 1800,
            })
          )}`
        : null,
    }));

    return NextResponse.json({ invoices: formatted, clients });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/invoices error:", err);
    return NextResponse.json({ error: "Failed to load invoices" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const body = (await req.json().catch(() => ({}))) as {
      action?: string;
      forceAll?: boolean;
      clientId?: string;
      invoiceNumber?: string;
      paymentDate?: string;
      templateKey?: "CLASSIC" | "EMERALD" | "MINIMAL";
      baseAmount?: number;
      gstAmount?: number;
      totalAmount?: number;
      paymentSource?: string;
      metadata?: InvoiceEditableMeta;
    };

    if (body.action === "create_custom") {
      const mobileInput = body.metadata?.clientMobile?.trim() || "";
      const mobileLast10 = normalizeMobileLast10(mobileInput);
      const emailInput = body.metadata?.clientEmail?.trim() || "";
      const nameInput = body.metadata?.clientName?.trim() || "";
      const addrInput = body.metadata?.billingAddress?.trim() || "";

      let client = body.clientId
        ? await prisma.client.findUnique({ where: { id: body.clientId } })
        : null;

      if (!client && mobileLast10.length >= 6) {
        const matches = await prisma.client.findMany({
          where: { deletedAt: null, mobile: { contains: mobileLast10.slice(-6) } },
          take: 20,
        });
        client =
          matches.find((c) => normalizeMobileLast10(c.mobile) === mobileLast10) || matches[0] || null;
      }

      if (!client && emailInput) {
        client = await prisma.client.findFirst({
          where: { deletedAt: null, email: emailInput },
        });
      }

      if (!client) {
        if (!nameInput || mobileLast10.length < 10) {
          return NextResponse.json(
            {
              error:
                "Please select an existing client or enter customer's full name and 10-digit mobile number.",
            },
            { status: 400 }
          );
        }
        const registrationId = await generateRegistrationId();
        client = await prisma.client.create({
          data: {
            registrationId,
            fullName: nameInput,
            mobile: mobileInput,
            email: emailInput || `${mobileLast10}@client.yourcompany.com`,
            address: addrInput || null,
            registrationSource: "ADMIN_PANEL",
            status: "NEW_REGISTRATION",
          },
        });
      } else if (!client.address && addrInput) {
        client = await prisma.client.update({
          where: { id: client.id },
          data: { address: addrInput },
        });
      }

      const pDate = body.paymentDate ? new Date(`${body.paymentDate}T00:00:00.000Z`) : new Date();
      const serialNo =
        body.invoiceNumber?.trim() || (await nextSerialInvoiceNumberForYear(pDate.getUTCFullYear()));

      const existsSerial = await prisma.clientInvoice.findUnique({
        where: { invoiceNumber: serialNo },
      });
      if (existsSerial) {
        return NextResponse.json(
          { error: `Invoice number ${serialNo} already exists.` },
          { status: 409 }
        );
      }

      const base = Math.max(0, Number(body.baseAmount ?? 0));
      const gst = Math.max(0, Number(body.gstAmount ?? Number((base * 0.18).toFixed(2))));
      const discount = Math.max(0, Number(body.metadata?.discountAmount ?? 0));
      const total = Math.max(0, Number(body.totalAmount ?? Number((base + gst - discount).toFixed(2))));

      const mergedMeta: InvoiceEditableMeta = {
        clientName: body.metadata?.clientName || client.fullName,
        registrationId: body.metadata?.registrationId || client.registrationId,
        clientEmail: body.metadata?.clientEmail || client.email,
        clientMobile: body.metadata?.clientMobile || client.mobile,
        billingAddress: body.metadata?.billingAddress ?? (client.address || ""),
        clientGstin: body.metadata?.clientGstin || "",
        placeOfSupply: body.metadata?.placeOfSupply || "Uttar Pradesh (09)",
        sacCode: body.metadata?.sacCode || "997158",
        packageName: body.metadata?.packageName || "Research Advisory Service",
        durationLabel: body.metadata?.durationLabel || "",
        paymentMode: body.metadata?.paymentMode || "Online",
        paymentSource: body.metadata?.paymentSource || body.paymentSource || "",
        transactionRef: body.metadata?.transactionRef || "",
        discountAmount: discount,
        notes: body.metadata?.notes || "",
        lineItems: body.metadata?.lineItems,
      };

      const created = await prisma.clientInvoice.create({
        data: {
          invoiceNumber: serialNo,
          clientId: client.id,
          paymentId: null,
          paymentDate: pDate,
          eligibleAt: pDate,
          status: "GENERATED",
          templateKey: body.templateKey || "CLASSIC",
          baseAmount: base,
          gstAmount: gst,
          totalAmount: total,
          paymentSource: body.paymentSource || mergedMeta.paymentSource || null,
          metadataJson: JSON.stringify(mergedMeta),
        },
      });

      await renderAndSaveInvoicePdf(created.id);
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "CLIENT_CUSTOM_INVOICE_CREATED",
        entityType: "ClientInvoice",
        entityId: created.id,
        clientId: client.id,
        details: { invoiceNumber: serialNo, templateKey: created.templateKey },
      });

      return NextResponse.json({ success: true, invoiceId: created.id, invoiceNumber: serialNo }, { status: 201 });
    }

    const result = await generateDueClientInvoices({
      forceAll: Boolean(body.forceAll),
      actorAdminId: admin.adminId,
    });
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/invoices error:", err);
    return NextResponse.json({ error: "Failed to process invoice request" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const body = (await req.json()) as {
      id: string;
      action: "update" | "verify" | "send_to_client" | "verify_and_send";
      invoiceNumber?: string;
      paymentDate?: string;
      templateKey?: "CLASSIC" | "EMERALD" | "MINIMAL";
      baseAmount?: number;
      gstAmount?: number;
      totalAmount?: number;
      paymentSource?: string | null;
      metadata?: InvoiceEditableMeta;
    };

    if (!body.id) {
      return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 });
    }

    const existing = await prisma.clientInvoice.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    if (body.action === "update") {
      const nextNum = body.invoiceNumber?.trim() || existing.invoiceNumber;
      if (nextNum !== existing.invoiceNumber) {
        const dup = await prisma.clientInvoice.findUnique({ where: { invoiceNumber: nextNum } });
        if (dup) {
          return NextResponse.json({ error: `Invoice number ${nextNum} already exists.` }, { status: 409 });
        }
      }

      const prevMeta = parseInvoiceMetadata(existing.metadataJson);
      const nextMeta: InvoiceEditableMeta = {
        ...prevMeta,
        ...(body.metadata || {}),
      };

      const base = body.baseAmount !== undefined ? Number(body.baseAmount) : existing.baseAmount;
      const gst = body.gstAmount !== undefined ? Number(body.gstAmount) : existing.gstAmount;
      const total = body.totalAmount !== undefined ? Number(body.totalAmount) : existing.totalAmount;

      await prisma.clientInvoice.update({
        where: { id: existing.id },
        data: {
          invoiceNumber: nextNum,
          paymentDate: body.paymentDate
            ? new Date(`${body.paymentDate}T00:00:00.000Z`)
            : existing.paymentDate,
          templateKey: body.templateKey || existing.templateKey,
          baseAmount: base,
          gstAmount: gst,
          totalAmount: total,
          paymentSource:
            body.paymentSource !== undefined
              ? body.paymentSource
              : nextMeta.paymentSource || existing.paymentSource,
          metadataJson: JSON.stringify(nextMeta),
        },
      });

      await renderAndSaveInvoicePdf(existing.id);
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "CLIENT_INVOICE_MODIFIED",
        entityType: "ClientInvoice",
        entityId: existing.id,
        details: { invoiceNumber: nextNum, templateKey: body.templateKey || existing.templateKey },
      });
      return NextResponse.json({ success: true });
    }

    if (body.action === "verify") {
      await prisma.clientInvoice.update({
        where: { id: existing.id },
        data: {
          status: "VERIFIED",
          verifiedAt: new Date(),
          verifiedById: admin.adminId,
        },
      });
      await renderAndSaveInvoicePdf(existing.id);
      return NextResponse.json({ success: true, status: "VERIFIED" });
    }

    if (body.action === "send_to_client" || body.action === "verify_and_send") {
      if (body.action === "send_to_client" && existing.status !== "VERIFIED" && existing.status !== "SENT") {
        return NextResponse.json(
          { error: "Invoice must be Verified by Admin before sending to customer." },
          { status: 400 }
        );
      }
      const res = await sendVerifiedInvoiceToClient({
        invoiceId: existing.id,
        actorAdminId: admin.adminId,
        actorEmail: admin.email,
      });
      return NextResponse.json({ success: true, ...res });
    }

    return NextResponse.json({ error: "Unsupported invoice action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/invoices error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invoice update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    await requireAdmin("ADMIN");
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Invoice ID required" }, { status: 400 });
    }
    await prisma.clientInvoice.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete invoice" }, { status: 500 });
  }
}
