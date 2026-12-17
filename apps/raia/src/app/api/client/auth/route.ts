import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  assertSameOrigin,
  CLIENT_PORTAL_COOKIE_NAME,
  getClientPortalSession,
  shouldUseSecureCookie,
  signClientPortalSession,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your Registration ID or registered Email."),
  mobile: z.string().trim().min(10, "Enter your 10-digit registered mobile number."),
});

function last10Digits(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.length > 10 ? d.slice(-10) : d;
}

export async function GET() {
  const session = await getClientPortalSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  const client = await prisma.client.findFirst({
    where: { id: session.clientId, deletedAt: null },
    select: {
      id: true,
      registrationId: true,
      fullName: true,
      email: true,
      mobile: true,
      status: true,
    },
  });
  if (!client) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, client });
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const parsed = loginSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login credentials." },
        { status: 400 }
      );
    }

    const ident = parsed.data.identifier.trim();
    const identCompact = ident.replace(/\s+/g, "");
    const targetMob = last10Digits(parsed.data.mobile);
    if (targetMob.length < 10) {
      return NextResponse.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
    }

    const candidates = await prisma.client.findMany({
      where: {
        deletedAt: null,
        OR: [
          { registrationId: ident.toUpperCase() },
          { registrationId: identCompact.toUpperCase() },
          { registrationId: ident },
          { email: ident.toLowerCase() },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    const client = candidates.find((c) => last10Digits(c.mobile) === targetMob) || null;
    if (!client) {
      return NextResponse.json(
        {
          error:
            "No matching client found for that Registration ID/Email and Mobile Number. Please verify your registered details.",
        },
        { status: 401 }
      );
    }

    if (client.status === "REJECTED" || client.status === "SUSPENDED") {
      return NextResponse.json(
        { error: `Your account is currently ${client.status}. Please contact support.` },
        { status: 403 }
      );
    }

    const jwt = await signClientPortalSession({
      clientId: client.id,
      registrationId: client.registrationId,
      email: client.email,
    });

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: client.email,
      action: "CLIENT_PORTAL_LOGIN",
      entityType: "Client",
      entityId: client.id,
      clientId: client.id,
    });

    const res = NextResponse.json({
      success: true,
      client: {
        id: client.id,
        registrationId: client.registrationId,
        fullName: client.fullName,
        email: client.email,
      },
    });
    res.cookies.set(CLIENT_PORTAL_COOKIE_NAME, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: shouldUseSecureCookie(req),
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    console.error("POST /api/client/auth error:", err);
    return NextResponse.json({ error: "Client portal login failed." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(CLIENT_PORTAL_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}
