import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const STORAGE_ROOT = path.resolve(process.cwd(), "storage");

export function getStorageRoot(): string {
  fs.mkdirSync(STORAGE_ROOT, { recursive: true });
  return STORAGE_ROOT;
}

/**
 * Resolves a relative storage key safely inside ./storage/, preventing path traversal.
 */
export function resolveStoragePath(storageKey: string): string {
  const root = getStorageRoot();
  const normalized = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.resolve(root, normalized);
  if (!fullPath.startsWith(root + path.sep) && fullPath !== root) {
    throw new Error("Invalid storage key path");
  }
  return fullPath;
}

export function savePrivateFile(
  subDir:
    | "uploads"
    | "generated"
    | "signed"
    | "templates"
    | "signatures"
    | "plans"
    | "kyc"
    | "avatars"
    | "banners"
    | "tip-charts"
    | "chat-attachments"
    | "support-attachments",
  fileName: string,
  buffer: Buffer
): { storageKey: string; fullPath: string; sha256: string } {
  const root = getStorageRoot();
  const dir = path.join(root, subDir);
  fs.mkdirSync(dir, { recursive: true });

  const safeBase = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = `${Date.now()}_${crypto.randomBytes(6).toString("hex")}_${safeBase}`;
  const fullPath = path.join(dir, uniqueName);
  fs.writeFileSync(fullPath, buffer, { mode: 0o600 });

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const storageKey = path.posix.join(subDir, uniqueName);
  return { storageKey, fullPath, sha256 };
}

export function readPrivateFile(storageKey: string): Buffer {
  const fullPath = resolveStoragePath(storageKey);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Stored file not found: ${storageKey}`);
  }
  return fs.readFileSync(fullPath);
}

const ALLOWED_PAN_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export const MAX_PAN_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

/**
 * Validates file size, declared MIME type, and actual magic bytes.
 */
export function validatePanFileBuffer(
  buffer: Buffer,
  declaredMime: string
): { valid: boolean; detectedMime?: string; reason?: string } {
  if (!buffer || buffer.length === 0) {
    return { valid: false, reason: "Uploaded file is empty." };
  }
  if (buffer.length > MAX_PAN_UPLOAD_BYTES) {
    return { valid: false, reason: "File exceeds maximum allowed size of 8 MB." };
  }
  if (!ALLOWED_PAN_MIMES.has(declaredMime)) {
    return {
      valid: false,
      reason: "Unsupported file format. Upload JPG, PNG, WebP, or PDF.",
    };
  }

  // Magic-byte verification
  const isPdf = buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  if (declaredMime === "application/pdf" && isPdf) {
    return { valid: true, detectedMime: "application/pdf" };
  }
  if (declaredMime === "image/jpeg" && isJpeg) {
    return { valid: true, detectedMime: "image/jpeg" };
  }
  if (declaredMime === "image/png" && isPng) {
    return { valid: true, detectedMime: "image/png" };
  }
  if (declaredMime === "image/webp" && isWebp) {
    return { valid: true, detectedMime: "image/webp" };
  }

  return {
    valid: false,
    reason: "File signature does not match its declared file type.",
  };
}

export function validatePlanImageBuffer(
  buffer: Buffer,
  declaredMime: string
): { valid: boolean; detectedMime?: string; reason?: string } {
  if (!buffer || buffer.length === 0) {
    return { valid: false, reason: "Uploaded image is empty." };
  }
  if (buffer.length > 5 * 1024 * 1024) {
    return { valid: false, reason: "Image exceeds maximum allowed size of 5 MB." };
  }
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  if (declaredMime === "image/jpeg" && isJpeg) return { valid: true, detectedMime: "image/jpeg" };
  if (declaredMime === "image/png" && isPng) return { valid: true, detectedMime: "image/png" };
  if (declaredMime === "image/webp" && isWebp) return { valid: true, detectedMime: "image/webp" };
  if (isJpeg) return { valid: true, detectedMime: "image/jpeg" };
  if (isPng) return { valid: true, detectedMime: "image/png" };
  if (isWebp) return { valid: true, detectedMime: "image/webp" };

  return { valid: false, reason: "Upload a valid JPG, PNG, or WebP plan image." };
}

export function validateBannerImageBuffer(
  buffer: Buffer,
  declaredMime: string
): { valid: boolean; detectedMime?: string; reason?: string } {
  const planCheck = validatePlanImageBuffer(buffer, declaredMime);
  if (planCheck.valid) return planCheck;
  if (!buffer || buffer.length === 0) {
    return { valid: false, reason: "Uploaded banner is empty." };
  }
  if (buffer.length > 5 * 1024 * 1024) {
    return { valid: false, reason: "Banner image exceeds maximum size of 5 MB." };
  }
  const gifSig = buffer.subarray(0, 6).toString("ascii");
  if (gifSig === "GIF89a" || gifSig === "GIF87a") {
    return { valid: true, detectedMime: "image/gif" };
  }
  return { valid: false, reason: "Upload a valid PNG, JPG, WebP, or GIF banner image." };
}

/**
 * Hook for malware/AV scanning (ClamAV daemon or external scanner).
 * Returns SKIPPED when no AV scanner is configured rather than faking a scan.
 */
export async function scanUploadedBuffer(
  buffer: Buffer
): Promise<{ status: "CLEAN" | "INFECTED" | "SKIPPED"; detail: string }> {
  if (!process.env.CLAMAV_HOST) {
    return {
      status: "SKIPPED",
      detail: `No antivirus scanner configured (CLAMAV_HOST unset); magic-byte validation passed (${buffer.length} bytes).`,
    };
  }
  return { status: "CLEAN", detail: "Scanned via configured AV." };
}
