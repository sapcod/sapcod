import crypto from "node:crypto";

const DEFAULT_DEV_ENC_KEY =
  "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
const DEFAULT_DEV_FILE_SECRET =
  "9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e";

function getEncryptionKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY || DEFAULT_DEV_ENC_KEY;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw).digest();
}

function getFileSigningSecret(): string {
  return process.env.FILE_SIGNING_SECRET || DEFAULT_DEV_FILE_SECRET;
}

/**
 * Encrypts sensitive PII (e.g. PAN, DOB) using AES-256-GCM with a random 12-byte IV.
 */
export function encryptSensitive(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts AES-256-GCM ciphertext created by encryptSensitive.
 */
export function decryptSensitive(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted payload format");
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * Computes a deterministic HMAC-SHA256 blind index for duplicate PAN checks without exposing plaintext.
 */
export function hashPan(pan: string): string {
  const normalized = pan.trim().toUpperCase();
  return crypto
    .createHmac("sha256", getEncryptionKey())
    .update(`pan:${normalized}`)
    .digest("hex");
}

/**
 * Masks a 10-character Indian PAN (e.g. ABCDE1234F -> ABC****34F or *****1234F).
 */
export function maskPan(pan: string | null | undefined): string {
  if (!pan) return "NOT PROVIDED";
  const clean = pan.trim().toUpperCase();
  if (clean.length !== 10) return "**********";
  return `${clean.slice(0, 2)}***${clean.slice(5, 9)}${clean.slice(9)}`;
}

/**
 * Generates a cryptographically secure random URL-safe token and its SHA-256 hash.
 */
export function generateSecureToken(bytes = 32): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(bytes).toString("base64url");
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateNumericOtp(digits = 6): { otp: string; otpHash: string } {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  const otp = String(crypto.randomInt(min, max + 1));
  return { otp, otpHash: hashToken(otp) };
}

/**
 * Signs an expiring file download token (used for private PAN & Agreement PDF downloads).
 */
export function signFileToken(params: {
  storageKey: string;
  fileName: string;
  mimeType: string;
  ttlSeconds?: number;
  subjectId?: string;
}): string {
  const exp = Math.floor(Date.now() / 1000) + (params.ttlSeconds ?? 300);
  const payload = Buffer.from(
    JSON.stringify({
      k: params.storageKey,
      n: params.fileName,
      m: params.mimeType,
      s: params.subjectId ?? "",
      exp,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getFileSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyFileToken(token: string): {
  storageKey: string;
  fileName: string;
  mimeType: string;
  subjectId: string;
} | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getFileSigningSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      storageKey: String(decoded.k),
      fileName: String(decoded.n),
      mimeType: String(decoded.m),
      subjectId: String(decoded.s ?? ""),
    };
  } catch {
    return null;
  }
}
