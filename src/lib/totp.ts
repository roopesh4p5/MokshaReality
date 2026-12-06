import crypto from "crypto";
import QRCode from "qrcode";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const RECOVERY_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const ISSUER_NAME = "Moksha Realty";

function getEncryptionKey(): Buffer {
  const rawSecret =
    process.env.TOTP_ENCRYPTION_KEY ||
    process.env.AUTH_SECRET ||
    "moksha-realty-2026-neelima-gupta-secure-session-key";
  return crypto.createHash("sha256").update(rawSecret).digest();
}

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(base32: string): Buffer {
  const cleaned = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  // 20 bytes = 160-bit secret (RFC 4226 / 6238 recommended minimum)
  return base32Encode(crypto.randomBytes(20));
}

export function formatManualSecret(secret: string): string {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}

export function buildOtpAuthUri(email: string, secret: string, issuer = ISSUER_NAME): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`;
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export async function generateQrDataUrl(otpAuthUri: string): Promise<string> {
  return QRCode.toDataURL(otpAuthUri, {
    width: 220,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#121216",
      light: "#FFFFFF",
    },
  });
}

export function generateTotpCodeForStep(secret: string, step: number): string {
  const key = base32Decode(secret);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(step));

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return otp.toString().padStart(TOTP_DIGITS, "0");
}

export function getCurrentTotpStep(nowMs = Date.now()): number {
  return Math.floor(nowMs / 1000 / TOTP_STEP_SECONDS);
}

export function verifyTotpCode(
  secret: string,
  rawCode: string,
  lastUsedStep?: number | null,
  nowMs = Date.now()
): { valid: boolean; step?: number; replayed?: boolean } {
  const code = rawCode.replace(/[\s-]/g, "");
  if (!/^\d{6}$/.test(code)) {
    return { valid: false };
  }

  const currentStep = getCurrentTotpStep(nowMs);
  const codeBuf = Buffer.from(code, "utf8");

  for (const offset of [-1, 0, 1]) {
    const step = currentStep + offset;
    if (step < 0) continue;
    const expected = generateTotpCodeForStep(secret, step);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      codeBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(codeBuf, expectedBuf)
    ) {
      if (lastUsedStep !== null && lastUsedStep !== undefined && step <= lastUsedStep) {
        return { valid: false, replayed: true };
      }
      return { valid: true, step };
    }
  }

  return { valid: false };
}

export function encryptTotpSecret(plainSecret: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainSecret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptTotpSecret(payload: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted TOTP secret payload");
  }
  const [ivStr, tagStr, cipherStr] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivStr, "base64url");
  const tag = Buffer.from(tagStr, "base64url");
  const encrypted = Buffer.from(cipherStr, "base64url");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

function normalizeRecoveryInput(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function hashRecoveryCode(normalizedCode: string): string {
  return crypto.createHash("sha256").update(normalizedCode).digest("hex");
}

export function generateRecoveryCodes(count = 8): {
  plainCodes: string[];
  hashedCodes: string[];
} {
  const plainCodes: string[] = [];
  const hashedCodes: string[] = [];

  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(8);
    let raw = "";
    for (let j = 0; j < 8; j++) {
      raw += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    plainCodes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
    hashedCodes.push(hashRecoveryCode(raw));
  }

  return { plainCodes, hashedCodes };
}

export function consumeRecoveryCode(
  inputCode: string,
  storedJson: string | null | undefined
): { matched: boolean; remainingJson: string; remainingCount: number } {
  if (!storedJson) {
    return { matched: false, remainingJson: "[]", remainingCount: 0 };
  }

  let hashes: string[] = [];
  try {
    const parsed = JSON.parse(storedJson);
    if (Array.isArray(parsed)) hashes = parsed.map(String);
  } catch {
    return { matched: false, remainingJson: "[]", remainingCount: 0 };
  }

  const norm = normalizeRecoveryInput(inputCode);
  if (norm.length < 6) {
    return { matched: false, remainingJson: storedJson, remainingCount: hashes.length };
  }

  const candidateHash = hashRecoveryCode(norm);
  const idx = hashes.findIndex((h) => h === candidateHash);
  if (idx === -1) {
    return { matched: false, remainingJson: storedJson, remainingCount: hashes.length };
  }

  const next = [...hashes.slice(0, idx), ...hashes.slice(idx + 1)];
  return {
    matched: true,
    remainingJson: JSON.stringify(next),
    remainingCount: next.length,
  };
}
