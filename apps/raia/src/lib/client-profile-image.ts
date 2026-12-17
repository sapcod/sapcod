import path from "node:path";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { signFileToken } from "@/lib/crypto";
import { savePrivateFile, validatePanFileBuffer } from "@/lib/storage";

const ALLOWED_AVATAR_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

function inferImageMeta(storageKey: string): { fileName: string; mimeType: string } {
  const lower = storageKey.toLowerCase();
  if (lower.endsWith(".png")) {
    return { fileName: "avatar.png", mimeType: "image/png" };
  }
  if (lower.endsWith(".webp")) {
    return { fileName: "avatar.webp", mimeType: "image/webp" };
  }
  return { fileName: "avatar.jpg", mimeType: "image/jpeg" };
}

/**
 * Generates a short-lived signed inline preview URL for a private avatar key.
 */
export function signClientProfileImageUrl(
  storageKey: string | null | undefined,
  subjectId?: string
): string | null {
  if (!storageKey) return null;
  const { fileName, mimeType } = inferImageMeta(storageKey);
  const token = signFileToken({
    storageKey,
    fileName,
    mimeType,
    ttlSeconds: 3600,
    subjectId,
  });
  return `/api/files/download?inline=1&token=${encodeURIComponent(token)}`;
}

export const signStaffProfileImageUrl = signClientProfileImageUrl;

async function validateAndBufferAvatar(
  rawFile: unknown
): Promise<
  | { ok: true; buffer: Buffer; mimeType: string; ext: "jpg" | "png" | "webp" }
  | { ok: false; status: number; error: string }
> {
  if (!(rawFile instanceof File)) {
    return {
      ok: false,
      status: 400,
      error: "Please choose an image file (JPG, PNG, or WebP).",
    };
  }

  if (!ALLOWED_AVATAR_MIMES.has(rawFile.type)) {
    return {
      ok: false,
      status: 400,
      error: "Unsupported profile photo format. Upload JPG, PNG, or WebP.",
    };
  }

  const buffer = Buffer.from(await rawFile.arrayBuffer());
  if (buffer.length > 4 * 1024 * 1024) {
    return {
      ok: false,
      status: 400,
      error: "Profile image exceeds 4 MB maximum size.",
    };
  }

  const validation = validatePanFileBuffer(buffer, rawFile.type);
  if (!validation.valid) {
    return {
      ok: false,
      status: 400,
      error: validation.reason || "Invalid image file.",
    };
  }

  const detectedMime = validation.detectedMime || rawFile.type;
  const ext: "jpg" | "png" | "webp" =
    detectedMime === "image/png"
      ? "png"
      : detectedMime === "image/webp"
        ? "webp"
        : "jpg";

  return { ok: true, buffer, mimeType: detectedMime, ext };
}

/**
 * Validates, stores, and links a client profile portrait across Client, Admin, and Staff panels.
 */
export async function uploadClientProfileImageFromFile(params: {
  clientId: string;
  file: unknown;
  actorType: "CLIENT" | "ADMIN" | "STAFF";
  actorId: string;
  actorEmail?: string | null;
}): Promise<
  { ok: true; storageKey: string; profileImageUrl: string } | { ok: false; status: number; error: string }
> {
  const checked = await validateAndBufferAvatar(params.file);
  if (!checked.ok) return checked;

  const client = await prisma.client.findFirst({
    where: { id: params.clientId, deletedAt: null },
    select: { id: true },
  });
  if (!client) {
    return { ok: false, status: 404, error: "Client not found." };
  }

  const saved = savePrivateFile("avatars", `client_${client.id}.${checked.ext}`, checked.buffer);

  await prisma.client.update({
    where: { id: client.id },
    data: { profileImageKey: saved.storageKey },
  });

  await recordAuditLog({
    actorType: params.actorType === "STAFF" ? "ADMIN" : params.actorType,
    actorId: params.actorId,
    actorEmail: params.actorEmail || undefined,
    action: `${params.actorType}_PROFILE_IMAGE_UPDATED`,
    entityType: "Client",
    entityId: client.id,
    clientId: client.id,
  });

  return {
    ok: true,
    storageKey: saved.storageKey,
    profileImageUrl: signClientProfileImageUrl(saved.storageKey)!,
  };
}

/**
 * Validates, stores, and updates an AdminUser's profile portrait, auto-syncing across Admin & Staff panels.
 */
export async function uploadStaffProfileImageFromFile(params: {
  targetAdminId: string;
  file: unknown;
  actorId: string;
  actorEmail?: string | null;
  source: "STAFF_SELF" | "ADMIN_TEAM";
}): Promise<
  { ok: true; storageKey: string; profileImageUrl: string } | { ok: false; status: number; error: string }
> {
  const checked = await validateAndBufferAvatar(params.file);
  if (!checked.ok) return checked;

  const staff = await prisma.adminUser.findFirst({
    where: { id: params.targetAdminId, deletedAt: null },
    select: { id: true, email: true },
  });
  if (!staff) {
    return { ok: false, status: 404, error: "Staff or Admin user not found." };
  }

  const saved = savePrivateFile("avatars", `staff_${staff.id}.${checked.ext}`, checked.buffer);

  await prisma.adminUser.update({
    where: { id: staff.id },
    data: { profileImageKey: saved.storageKey },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.actorId,
    actorEmail: params.actorEmail || undefined,
    action: `${params.source}_PROFILE_IMAGE_UPDATED`,
    entityType: "AdminUser",
    entityId: staff.id,
    details: { targetEmail: staff.email },
  });

  return {
    ok: true,
    storageKey: saved.storageKey,
    profileImageUrl: signStaffProfileImageUrl(saved.storageKey)!,
  };
}

/**
 * Saves an admin/desk avatar for the public Floating WhatsApp Chat Widget and Contact page.
 */
export async function saveWhatsappAvatarImageFromFile(params: {
  file: unknown;
  agentId: string;
  actorId: string;
  actorEmail?: string | null;
}): Promise<
  { ok: true; avatarUrl: string } | { ok: false; status: number; error: string }
> {
  const checked = await validateAndBufferAvatar(params.file);
  if (!checked.ok) return checked;

  const safeTag = params.agentId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 30) || "desk";
  const saved = savePrivateFile(
    "avatars",
    `wa_${safeTag}.${checked.ext}`,
    checked.buffer
  );
  const fileName = path.posix.basename(saved.storageKey);

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.actorId,
    actorEmail: params.actorEmail || undefined,
    action: "WHATSAPP_AVATAR_UPLOADED",
    entityType: "SystemSetting",
    entityId: "website_cms_config_v1",
    details: { agentId: params.agentId, fileName },
  });

  return {
    ok: true,
    avatarUrl: `/api/website/avatar/${encodeURIComponent(fileName)}`,
  };
}
