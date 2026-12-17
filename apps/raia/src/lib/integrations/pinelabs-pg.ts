import crypto from "node:crypto";
import { getEffectiveIntegrationConfigs } from "./runtime-config";

export interface CreatePineLabsLinkInput {
  orderId: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  description: string;
  returnUrl: string;
  notifyUrl: string;
  hostedPayUrl: string;
}

export interface CreatePineLabsLinkResult {
  ok: boolean;
  mode: "LIVE" | "SANDBOX";
  environment: "production" | "sandbox";
  orderId: string;
  gatewayLinkId?: string | null;
  paymentUrl?: string | null;
  errorCode?: string | null;
  error?: string;
}

export interface PineLabsOrderStatusResult {
  ok: boolean;
  mode: "LIVE" | "SANDBOX";
  orderId: string;
  orderStatus: "PAID" | "ACTIVE" | "FAILED" | "CANCELLED" | "UNKNOWN";
  amount: number;
  transactionRef?: string | null;
  paymentMethod?: string | null;
  failureCode?: string | null;
  error?: string;
}

function resolvePineLabsBaseUrl(environment: string): {
  baseUrl: string;
  env: "production" | "sandbox";
} {
  const isProd = environment.trim().toLowerCase() === "production";
  return {
    baseUrl: isProd ? "https://api.pluralonline.com" : "https://api-uat.pluralonline.com",
    env: isProd ? "production" : "sandbox",
  };
}

function signPineLabsPayload(base64Payload: string, secretKey: string): string {
  return crypto
    .createHmac("sha256", Buffer.from(secretKey, "hex"))
    .update(base64Payload)
    .digest("hex")
    .toUpperCase();
}

export async function createPineLabsPaymentLink(
  input: CreatePineLabsLinkInput
): Promise<CreatePineLabsLinkResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const pl = cfg.pinelabs_pg;
  const { baseUrl, env } = resolvePineLabsBaseUrl(pl.environment);

  if (pl.provider === "none") {
    return {
      ok: false,
      mode: "LIVE",
      environment: env,
      orderId: input.orderId,
      errorCode: "PINELABS_DISABLED",
      error: "PineLabs Payment Gateway is disabled in Admin Panel -> Integrations.",
    };
  }

  if (pl.provider === "sandbox") {
    return {
      ok: true,
      mode: "SANDBOX",
      environment: "sandbox",
      orderId: input.orderId,
      gatewayLinkId: `PL_SBX_${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
      paymentUrl: input.hostedPayUrl,
    };
  }

  if (!pl.merchantId || !pl.accessCode || !pl.secretKey) {
    return {
      ok: false,
      mode: "LIVE",
      environment: env,
      orderId: input.orderId,
      errorCode: "PINELABS_MISSING_CREDENTIALS",
      error:
        "PineLabs Merchant ID, Access Code, or Secret Key is missing. Configure them in Admin Panel -> Integrations.",
    };
  }

  try {
    const amountPaise = Math.round(input.amount * 100);
    const payloadObj = {
      merchant_data: {
        merchant_id: pl.merchantId,
        merchant_access_code: pl.accessCode,
        merchant_return_url: input.returnUrl,
        unique_merchant_txn_id: input.orderId,
      },
      payment_info_data: {
        amount: amountPaise,
        currency_code: "INR",
        order_desc: input.description.slice(0, 120),
      },
      customer_data: {
        customer_name: input.customerName.slice(0, 80),
        customer_email: input.customerEmail,
        customer_mobile_no: input.customerPhone.replace(/\D/g, "").slice(-10),
      },
      udf_data: {
        udf_field_1: input.notifyUrl,
      },
    };

    const base64Body = Buffer.from(JSON.stringify(payloadObj), "utf8").toString("base64");
    const xVerify = signPineLabsPayload(base64Body, pl.secretKey);

    const res = await fetch(`${baseUrl}/api/v1/order/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-VERIFY": xVerify,
      },
      body: JSON.stringify({ request: base64Body }),
    });

    const rawText = await res.text();
    let parsed: {
      response_code?: number | string;
      response_message?: string;
      plural_order_id?: string;
      token?: string;
      redirect_url?: string;
      payment_url?: string;
      error_message?: string;
    } = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { response_message: rawText.slice(0, 200) };
    }

    const payUrl = parsed.payment_url || parsed.redirect_url || null;
    if (!res.ok || (!payUrl && !parsed.plural_order_id)) {
      return {
        ok: false,
        mode: "LIVE",
        environment: env,
        orderId: input.orderId,
        errorCode: parsed.response_code ? String(parsed.response_code) : `HTTP_${res.status}`,
        error:
          parsed.error_message ||
          parsed.response_message ||
          `PineLabs Plural order creation failed (HTTP ${res.status})`,
      };
    }

    return {
      ok: true,
      mode: "LIVE",
      environment: env,
      orderId: input.orderId,
      gatewayLinkId: parsed.plural_order_id ? String(parsed.plural_order_id) : input.orderId,
      paymentUrl: payUrl || input.hostedPayUrl,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "LIVE",
      environment: env,
      orderId: input.orderId,
      errorCode: "PINELABS_NETWORK_ERROR",
      error: `PineLabs connection error: ${err instanceof Error ? err.message : "unknown"}`,
    };
  }
}

export async function fetchPineLabsOrderStatus(
  orderId: string,
  expectedAmount?: number
): Promise<PineLabsOrderStatusResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const pl = cfg.pinelabs_pg;

  if (pl.provider === "sandbox") {
    return {
      ok: true,
      mode: "SANDBOX",
      orderId,
      orderStatus: "PAID",
      amount: expectedAmount ?? 0,
      transactionRef: `PLPAY_SBX_${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
      paymentMethod: "PineLabs Plural (Sandbox Test)",
    };
  }

  if (!pl.merchantId || !pl.accessCode || !pl.secretKey) {
    return {
      ok: false,
      mode: "LIVE",
      orderId,
      orderStatus: "FAILED",
      amount: 0,
      failureCode: "PINELABS_MISSING_CREDENTIALS",
      error: "PineLabs PG credentials are missing.",
    };
  }

  const { baseUrl } = resolvePineLabsBaseUrl(pl.environment);
  try {
    const authHeader = `Basic ${Buffer.from(`${pl.merchantId}:${pl.accessCode}`).toString("base64")}`;
    const res = await fetch(
      `${baseUrl}/api/v1/inquiry/order/${encodeURIComponent(orderId)}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
      }
    );
    const data = (await res.json().catch(() => ({}))) as {
      order_data?: {
        order_status?: string;
        amount?: number;
        plural_order_id?: string;
      };
      payment_info_data?: {
        payment_status?: string;
        payment_mode?: string;
        pine_pg_transaction_id?: string | number;
        error_code?: string;
        error_message?: string;
      };
      response_message?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        mode: "LIVE",
        orderId,
        orderStatus: "FAILED",
        amount: 0,
        failureCode: `HTTP_${res.status}`,
        error: data.response_message || `PineLabs inquiry failed (HTTP ${res.status})`,
      };
    }

    const rawStatus = String(
      data.payment_info_data?.payment_status ||
        data.order_data?.order_status ||
        "UNKNOWN"
    ).toUpperCase();

    const mappedStatus: PineLabsOrderStatusResult["orderStatus"] =
      rawStatus === "CHARGED" || rawStatus === "CAPTURED" || rawStatus === "SUCCESS" || rawStatus === "PAID"
        ? "PAID"
        : rawStatus === "CREATED" || rawStatus === "PENDING" || rawStatus === "ATTEMPTED"
          ? "ACTIVE"
          : rawStatus === "CANCELLED"
            ? "CANCELLED"
            : rawStatus === "FAILED" || rawStatus === "DECLINED" || rawStatus === "REVERSED"
              ? "FAILED"
              : "UNKNOWN";

    return {
      ok: mappedStatus === "PAID",
      mode: "LIVE",
      orderId,
      orderStatus: mappedStatus,
      amount: data.order_data?.amount ? Number(data.order_data.amount) / 100 : expectedAmount ?? 0,
      transactionRef: data.payment_info_data?.pine_pg_transaction_id
        ? String(data.payment_info_data.pine_pg_transaction_id)
        : null,
      paymentMethod: data.payment_info_data?.payment_mode
        ? `PineLabs (${data.payment_info_data.payment_mode})`
        : "PineLabs Plural",
      failureCode: data.payment_info_data?.error_code || null,
      error: data.payment_info_data?.error_message || undefined,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "LIVE",
      orderId,
      orderStatus: "FAILED",
      amount: 0,
      failureCode: "PINELABS_LOOKUP_ERROR",
      error: err instanceof Error ? err.message : "PineLabs status lookup failed",
    };
  }
}

export function verifyPineLabsWebhookSignature(params: {
  rawBody: string;
  signature: string;
  secretKey: string;
}): boolean {
  if (!params.secretKey || !params.signature) return false;
  try {
    const keyBuf = /^[0-9a-fA-F]+$/.test(params.secretKey)
      ? Buffer.from(params.secretKey, "hex")
      : Buffer.from(params.secretKey, "utf8");
    const expected = crypto
      .createHmac("sha256", keyBuf)
      .update(params.rawBody)
      .digest("hex")
      .toUpperCase();
    return crypto.timingSafeEqual(
      Buffer.from(expected, "utf8"),
      Buffer.from(params.signature.trim().toUpperCase(), "utf8")
    );
  } catch {
    return false;
  }
}
