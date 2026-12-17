import crypto from "node:crypto";
import { getEffectiveIntegrationConfigs } from "./runtime-config";

export interface CreateCashfreeOrderInput {
  orderId: string;
  orderAmount: number;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  returnUrl: string;
  notifyUrl?: string;
  orderNote?: string;
}

export interface CreateCashfreeOrderResult {
  ok: boolean;
  mode: "LIVE" | "SANDBOX";
  environment: "production" | "sandbox";
  orderId: string;
  cfOrderId?: string | null;
  paymentSessionId?: string | null;
  error?: string;
}

export interface CreateCashfreePaymentLinkInput {
  linkId: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  purpose: string;
  returnUrl: string;
  notifyUrl?: string;
  hostedPayUrl: string;
}

export interface CreateCashfreePaymentLinkResult {
  ok: boolean;
  mode: "LIVE" | "SANDBOX";
  environment: "production" | "sandbox";
  linkId: string;
  cfLinkId?: string | null;
  paymentUrl?: string | null;
  errorCode?: string | null;
  error?: string;
}

export interface CashfreeOrderStatusResult {
  ok: boolean;
  mode: "LIVE" | "SANDBOX";
  orderId: string;
  orderStatus: "PAID" | "ACTIVE" | "EXPIRED" | "TERMINATED" | "FAILED" | "UNKNOWN";
  orderAmount: number;
  cfPaymentId?: string | null;
  paymentMethod?: string | null;
  paymentTime?: string | null;
  bankReference?: string | null;
  gatewayFee?: number;
  error?: string;
}

function resolvePgBaseUrl(environment: string): {
  baseUrl: string;
  env: "production" | "sandbox";
} {
  const isProd = environment.trim().toLowerCase() === "production";
  return {
    baseUrl: isProd ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg",
    env: isProd ? "production" : "sandbox",
  };
}

export async function createCashfreePgOrder(
  input: CreateCashfreeOrderInput,
): Promise<CreateCashfreeOrderResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const pg = cfg.cashfree_pg;

  if (pg.provider === "none") {
    return {
      ok: false,
      mode: "LIVE",
      environment: "sandbox",
      orderId: input.orderId,
      error: "Cashfree Payment Gateway is disabled in Admin Panel -> Integrations.",
    };
  }

  if (pg.provider === "sandbox") {
    return {
      ok: true,
      mode: "SANDBOX",
      environment: "sandbox",
      orderId: input.orderId,
      cfOrderId: `CF_SBX_${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
      paymentSessionId: `session_sbx_${crypto.randomBytes(12).toString("hex")}`,
    };
  }

  if (!pg.appId || !pg.secretKey) {
    return {
      ok: false,
      mode: "LIVE",
      environment: "sandbox",
      orderId: input.orderId,
      error:
        "Cashfree Payment Gateway App ID or Secret Key is missing. Configure it in Admin Panel -> Integrations.",
    };
  }

  const { baseUrl, env } = resolvePgBaseUrl(pg.environment);

  try {
    const cleanPhone = input.customerPhone.replace(/\D/g, "").slice(-10);
    const res = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-version": "2023-08-01",
        "x-client-id": pg.appId,
        "x-client-secret": pg.secretKey,
      },
      body: JSON.stringify({
        order_id: input.orderId,
        order_amount: Number(input.orderAmount.toFixed(2)),
        order_currency: "INR",
        customer_details: {
          customer_id: input.customerId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 45),
          customer_name: input.customerName.slice(0, 100),
          customer_email: input.customerEmail,
          customer_phone: cleanPhone,
        },
        order_meta: {
          return_url: input.returnUrl,
          ...(input.notifyUrl ? { notify_url: input.notifyUrl } : {}),
        },
        order_note: input.orderNote || "Your Company SEBI RA Advisory Plan",
      }),
    });

    const data = (await res.json()) as {
      cf_order_id?: string | number;
      order_id?: string;
      payment_session_id?: string;
      message?: string;
    };

    if (!res.ok || !data.payment_session_id) {
      return {
        ok: false,
        mode: "LIVE",
        environment: env,
        orderId: input.orderId,
        error: data.message || `Cashfree PG Create Order failed (HTTP ${res.status})`,
      };
    }

    return {
      ok: true,
      mode: "LIVE",
      environment: env,
      orderId: data.order_id || input.orderId,
      cfOrderId: data.cf_order_id ? String(data.cf_order_id) : null,
      paymentSessionId: data.payment_session_id,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "LIVE",
      environment: env,
      orderId: input.orderId,
      error: `Cashfree PG connection error: ${err instanceof Error ? err.message : "unknown"}`,
    };
  }
}

export async function createCashfreePaymentLink(
  input: CreateCashfreePaymentLinkInput,
): Promise<CreateCashfreePaymentLinkResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const pg = cfg.cashfree_pg;
  const { baseUrl, env } = resolvePgBaseUrl(pg.environment);

  if (pg.provider === "none") {
    return {
      ok: false,
      mode: "LIVE",
      environment: env,
      linkId: input.linkId,
      errorCode: "CASHFREE_DISABLED",
      error: "Cashfree Payment Gateway is disabled in Admin Panel -> Integrations.",
    };
  }

  if (pg.provider === "sandbox") {
    return {
      ok: true,
      mode: "SANDBOX",
      environment: "sandbox",
      linkId: input.linkId,
      cfLinkId: `CFLNK_SBX_${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
      paymentUrl: input.hostedPayUrl,
    };
  }

  if (!pg.appId || !pg.secretKey) {
    return {
      ok: false,
      mode: "LIVE",
      environment: env,
      linkId: input.linkId,
      errorCode: "CASHFREE_MISSING_CREDENTIALS",
      error: "Cashfree PG App ID or Secret Key is missing in Admin Panel -> Integrations.",
    };
  }

  try {
    const cleanPhone = input.customerPhone.replace(/\D/g, "").slice(-10);
    const res = await fetch(`${baseUrl}/links`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-version": "2023-08-01",
        "x-client-id": pg.appId,
        "x-client-secret": pg.secretKey,
      },
      body: JSON.stringify({
        link_id: input.linkId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 50),
        link_amount: Number(input.amount.toFixed(2)),
        link_currency: "INR",
        link_purpose: input.purpose.slice(0, 120),
        customer_details: {
          customer_name: input.customerName.slice(0, 100),
          customer_email: input.customerEmail,
          customer_phone: cleanPhone,
        },
        link_notify: {
          send_sms: false,
          send_email: false,
        },
        link_meta: {
          return_url: input.returnUrl,
          ...(input.notifyUrl ? { notify_url: input.notifyUrl } : {}),
        },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      cf_link_id?: string | number;
      link_id?: string;
      link_url?: string;
      code?: string;
      message?: string;
    };

    if (!res.ok || !data.link_url) {
      return {
        ok: false,
        mode: "LIVE",
        environment: env,
        linkId: input.linkId,
        errorCode: data.code || `HTTP_${res.status}`,
        error: data.message || `Cashfree Payment Link failed (HTTP ${res.status})`,
      };
    }

    return {
      ok: true,
      mode: "LIVE",
      environment: env,
      linkId: data.link_id || input.linkId,
      cfLinkId: data.cf_link_id ? String(data.cf_link_id) : null,
      paymentUrl: data.link_url,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "LIVE",
      environment: env,
      linkId: input.linkId,
      errorCode: "CASHFREE_NETWORK_ERROR",
      error: `Cashfree connection error: ${err instanceof Error ? err.message : "unknown"}`,
    };
  }
}

export async function fetchCashfreePgOrderStatus(
  orderId: string,
  expectedAmount?: number,
): Promise<CashfreeOrderStatusResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const pg = cfg.cashfree_pg;

  if (pg.provider === "sandbox") {
    return {
      ok: true,
      mode: "SANDBOX",
      orderId,
      orderStatus: "PAID",
      orderAmount: expectedAmount ?? 0,
      cfPaymentId: `CFPAY_SBX_${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
      paymentMethod: "Cashfree PG (Sandbox Test)",
      paymentTime: new Date().toISOString(),
      bankReference: `UTR_SBX_${Date.now().toString().slice(-8)}`,
      gatewayFee: 0,
    };
  }

  if (!pg.appId || !pg.secretKey) {
    return {
      ok: false,
      mode: "LIVE",
      orderId,
      orderStatus: "FAILED",
      orderAmount: 0,
      error: "Cashfree PG credentials missing.",
    };
  }

  const { baseUrl } = resolvePgBaseUrl(pg.environment);
  const headers = {
    "x-api-version": "2023-08-01",
    "x-client-id": pg.appId,
    "x-client-secret": pg.secretKey,
  };

  try {
    const orderRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
      method: "GET",
      headers,
    });
    const orderData = (await orderRes.json()) as {
      order_status?: string;
      order_amount?: number;
      message?: string;
    };

    if (!orderRes.ok) {
      return {
        ok: false,
        mode: "LIVE",
        orderId,
        orderStatus: "FAILED",
        orderAmount: 0,
        error: orderData.message || `Cashfree Order lookup HTTP ${orderRes.status}`,
      };
    }

    const rawStatus = String(orderData.order_status || "UNKNOWN").toUpperCase();
    let cfPaymentId: string | null = null;
    let paymentMethod: string | null = "Cashfree PG";
    let paymentTime: string | null = null;
    let bankReference: string | null = null;
    let gatewayFee = 0;

    try {
      const paysRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}/payments`, {
        method: "GET",
        headers,
      });
      if (paysRes.ok) {
        const payments = (await paysRes.json()) as Array<{
          cf_payment_id?: string | number;
          payment_status?: string;
          payment_group?: string;
          payment_time?: string;
          bank_reference?: string;
          payment_gateway_details?: { gateway_settlement?: string };
        }>;
        const paidTx =
          payments.find((p) => String(p.payment_status).toUpperCase() === "SUCCESS") ||
          payments[0];
        if (paidTx) {
          cfPaymentId = paidTx.cf_payment_id ? String(paidTx.cf_payment_id) : null;
          paymentMethod = paidTx.payment_group
            ? `Cashfree (${paidTx.payment_group})`
            : "Cashfree PG";
          paymentTime = paidTx.payment_time || null;
          bankReference = paidTx.bank_reference || null;
        }
      }

      const settleRes = await fetch(
        `${baseUrl}/orders/${encodeURIComponent(orderId)}/settlements`,
        { method: "GET", headers },
      );
      if (settleRes.ok) {
        const sData = (await settleRes.json()) as Array<{
          service_charge?: number;
          service_tax?: number;
        }>;
        if (Array.isArray(sData) && sData[0]) {
          gatewayFee = Number(
            ((sData[0].service_charge || 0) + (sData[0].service_tax || 0)).toFixed(2),
          );
        }
      }
    } catch {
      // non-fatal detail lookup
    }

    const mappedStatus: CashfreeOrderStatusResult["orderStatus"] =
      rawStatus === "PAID"
        ? "PAID"
        : rawStatus === "ACTIVE"
          ? "ACTIVE"
          : rawStatus === "EXPIRED"
            ? "EXPIRED"
            : rawStatus === "TERMINATED"
              ? "TERMINATED"
              : "UNKNOWN";

    return {
      ok: true,
      mode: "LIVE",
      orderId,
      orderStatus: mappedStatus,
      orderAmount: Number(orderData.order_amount ?? 0),
      cfPaymentId,
      paymentMethod,
      paymentTime,
      bankReference,
      gatewayFee,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "LIVE",
      orderId,
      orderStatus: "FAILED",
      orderAmount: 0,
      error: `Cashfree order verification error: ${err instanceof Error ? err.message : "unknown"}`,
    };
  }
}

export function verifyCashfreeWebhookSignature(params: {
  rawBody: string;
  timestamp: string;
  signature: string;
  secretKey: string;
}): boolean {
  if (!params.secretKey || !params.timestamp || !params.signature) return false;
  const signedPayload = `${params.timestamp}${params.rawBody}`;
  const expected = crypto
    .createHmac("sha256", params.secretKey)
    .update(signedPayload)
    .digest("base64");
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "utf8"),
      Buffer.from(params.signature.trim(), "utf8"),
    );
  } catch {
    return false;
  }
}
