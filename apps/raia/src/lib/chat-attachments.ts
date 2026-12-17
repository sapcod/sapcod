import path from "node:path";
import { signFileToken } from "@/lib/crypto";
import { savePrivateFile } from "@/lib/storage";

export const MAX_CHAT_SUPPORT_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export type AttachmentSubDir = "chat-attachments" | "support-attachments";

export interface SavedAttachmentMeta {
  storageKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isImage: boolean;
  downloadUrl: string;
  previewUrl: string | null;
}

const IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const ALLOWED_MIMES = new Set(Object.values(EXT_TO_MIME));

function detectMagicMime(buffer: Buffer): string | null {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (
    buffer.length >= 6 &&
    (buffer.subarray(0, 6).toString("ascii") === "GIF87a" ||
      buffer.subarray(0, 6).toString("ascii") === "GIF89a")
  ) {
    return "image/gif";
  }
  return null;
}

export function isImageMime(mimeType: string | null | undefined): boolean {
  return Boolean(mimeType && IMAGE_MIMES.has(mimeType.toLowerCase()));
}

export function isAllowedAttachmentKey(
  storageKey: string | null | undefined,
  expectedPrefix: `${AttachmentSubDir}/`
): boolean {
  if (!storageKey || typeof storageKey !== "string") return false;
  const trimmed = storageKey.trim();
  if (!trimmed.startsWith(expectedPrefix)) return false;
  if (trimmed.includes("..") || trimmed.includes("\\")) return false;
  return trimmed.length > expectedPrefix.length;
}

export function buildAttachmentPayload(params: {
  attachmentStorageKey?: string | null;
  attachmentFileName?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
}): {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isImage: boolean;
  downloadUrl: string;
  previewUrl: string | null;
} | null {
  const storageKey = params.attachmentStorageKey?.trim();
  if (!storageKey) return null;
  const fileName = params.attachmentFileName?.trim() || "attachment";
  const mimeType = params.attachmentMimeType?.trim() || "application/octet-stream";
  const sizeBytes = Number(params.attachmentSizeBytes ?? 0);
  const isImage = isImageMime(mimeType);

  const token = signFileToken({
    storageKey,
    fileName,
    mimeType,
    ttlSeconds: 3600,
  });

  return {
    fileName,
    mimeType,
    sizeBytes,
    isImage,
    downloadUrl: `/api/files/download?token=${encodeURIComponent(token)}`,
    previewUrl: isImage ? `/api/files/download?token=${encodeURIComponent(token)}&inline=1` : null,
  };
}

export async function validateAndSaveAttachment(
  rawFile: FormDataEntryValue | null,
  subDir: AttachmentSubDir
): Promise<{ ok: true; attachment: SavedAttachmentMeta } | { ok: false; error: string; status: number }> {
  if (!rawFile || !(rawFile instanceof File)) {
    return { ok: false, error: "Select a file to attach (max 5 MB).", status: 400 };
  }

  if (rawFile.size <= 0) {
    return { ok: false, error: "Attached file cannot be empty.", status: 400 };
  }

  if (rawFile.size > MAX_CHAT_SUPPORT_ATTACHMENT_BYTES) {
    return {
      ok: false,
      error: "File exceeds maximum allowed limit of 5 MB.",
      status: 400,
    };
  }

  const cleanFileName = path.basename(rawFile.name || "attachment").trim() || "attachment";
  const ext = path.extname(cleanFileName).toLowerCase();
  const declaredMime = (rawFile.type || "").split(";")[0].trim().toLowerCase();
  const extMime = ext ? EXT_TO_MIME[ext] : undefined;

  let resolvedMime = "";
  if (declaredMime && ALLOWED_MIMES.has(declaredMime)) {
    resolvedMime = declaredMime;
  } else if (extMime && (!declaredMime || declaredMime === "application/octet-stream")) {
    resolvedMime = extMime;
  }

  if (!resolvedMime) {
    return {
      ok: false,
      error: "Unsupported format. Allowed up to 5 MB: JPG, PNG, WebP, GIF, PDF, DOC/DOCX, XLS/XLSX, CSV, or TXT.",
      status: 400,
    };
  }

  const buffer = Buffer.from(await rawFile.arrayBuffer());
  if (buffer.length === 0 || buffer.length > MAX_CHAT_SUPPORT_ATTACHMENT_BYTES) {
    return {
      ok: false,
      error: "File must be non-empty and within 5 MB.",
      status: 400,
    };
  }

  // Verify binary magic bytes for images and PDFs so spoofed executables/HTML cannot pass as images/PDF.
  const binaryCheckRequired =
    IMAGE_MIMES.has(resolvedMime) || resolvedMime === "application/pdf";
  if (binaryCheckRequired) {
    const magicMime = detectMagicMime(buffer);
    if (!magicMime || magicMime !== resolvedMime) {
      return {
        ok: false,
        error: "File content signature does not match its declared type.",
        status: 400,
      };
    }
  }

  const saved = savePrivateFile(subDir, cleanFileName, buffer);
  const built = buildAttachmentPayload({
    attachmentStorageKey: saved.storageKey,
    attachmentFileName: cleanFileName,
    attachmentMimeType: resolvedMime,
    attachmentSizeBytes: buffer.length,
  });

  if (!built) {
    return { ok: false, error: "Failed to sign attachment URL.", status: 500 };
  }

  return {
    ok: true,
    attachment: {
      storageKey: saved.storageKey,
      ...built,
    },
  };
}

export function extractValidSupportAttachment(raw: Record<string, unknown>):
  | {
      ok: true;
      attachment: {
        attachmentStorageKey: string | null;
        attachmentFileName: string | null;
        attachmentMimeType: string | null;
        attachmentSizeBytes: number | null;
      };
    }
  | { ok: false; error: string } {
  const key =
    typeof raw.attachmentStorageKey === "string" ? raw.attachmentStorageKey.trim() : "";
  if (!key) {
    return {
      ok: true,
      attachment: {
        attachmentStorageKey: null,
        attachmentFileName: null,
        attachmentMimeType: null,
        attachmentSizeBytes: null,
      },
    };
  }
  if (!isAllowedAttachmentKey(key, "support-attachments/")) {
    return { ok: false, error: "Invalid attachment reference. Re-upload file (max 5 MB)." };
  }
  const size = Number(raw.attachmentSizeBytes ?? 0);
  if (!Number.isFinite(size) || size <= 0 || size > MAX_CHAT_SUPPORT_ATTACHMENT_BYTES) {
    return { ok: false, error: "Attachment size exceeds 5 MB limit." };
  }
  return {
    ok: true,
    attachment: {
      attachmentStorageKey: key,
      attachmentFileName:
        typeof raw.attachmentFileName === "string" && raw.attachmentFileName.trim()
          ? raw.attachmentFileName.trim().slice(0, 260)
          : "attachment",
      attachmentMimeType:
        typeof raw.attachmentMimeType === "string" && raw.attachmentMimeType.trim()
          ? raw.attachmentMimeType.trim().slice(0, 180)
          : "application/octet-stream",
      attachmentSizeBytes: Math.round(size),
    },
  };
}

export function mapSupportMessageAttachments<
  T extends {
    id: string;
    senderType: string;
    senderName: string;
    body: string;
    createdAt: Date;
    attachmentStorageKey?: string | null;
    attachmentFileName?: string | null;
    attachmentMimeType?: string | null;
    attachmentSizeBytes?: number | null;
  },
>(messages: T[]) {
  return messages.map((m) => ({
    id: m.id,
    senderType: m.senderType,
    senderName: m.senderName,
    body: m.body,
    createdAt: m.createdAt,
    attachment: buildAttachmentPayload(m),
  }));
}
