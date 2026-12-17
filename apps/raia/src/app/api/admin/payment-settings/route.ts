import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import {
  getCompanyPaymentPolicy,
  saveCompanyPaymentPolicy,
} from "@/lib/payment-links";

const bankWireSchema = z.object({
  accountName: z.string().trim().max(120).optional(),
  bankName: z.string().trim().max(120).optional(),
  accountNumber: z.string().trim().max(60).optional(),
  ifscCode: z.string().trim().max(30).optional(),
  branchName: z.string().trim().max(100).optional(),
  upiId: z.string().trim().max(100).optional(),
  instructions: z.string().trim().max(400).optional(),
});

const patchSchema = z.object({
  autoSendPaymentLinkOnSave: z.boolean().optional(),
  autoIncludeKycWithPaymentLink: z.boolean().optional(),
  defaultGateway: z.enum(["CASHFREE", "PINELABS", "BANK_WIRE"]).optional(),
  bankWire: bankWireSchema.optional(),
});

export async function GET() {
  try {
    await requireAdmin("ADMIN");
    const policy = await getCompanyPaymentPolicy();
    return NextResponse.json({ policy });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load payment settings." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload" },
        { status: 400 }
      );
    }

    const prev = await getCompanyPaymentPolicy();
    const policy = await saveCompanyPaymentPolicy({
      policy: {
        ...parsed.data,
        bankWire: parsed.data.bankWire
          ? { ...prev.bankWire, ...parsed.data.bankWire }
          : undefined,
      },
      adminId: admin.adminId,
      adminEmail: admin.email,
    });
    return NextResponse.json({ success: true, policy });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update payment settings." }, { status: 500 });
  }
}
