import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { type UserRole } from "./roles";

export * from "./roles";

const COOKIE_NAME = "moksha_session";
const MFA_COOKIE_NAME = "moksha_mfa_challenge";
const SECRET =
  process.env.AUTH_SECRET || "moksha-realty-2026-neelima-gupta-secure-session-key";

export interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number;
}

function sign(data: string): string {
  return crypto.createHmac("sha256", SECRET).update(data).digest("base64url");
}

export function createSessionToken(user: Omit<SessionPayload, "exp">): string {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = sign(encoded);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    if (!user || !user.active) return null;
    return {
      ...payload,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
    };
  } catch {
    return payload;
  }
}

export interface MfaChallengePayload {
  userId: string;
  mode: "VERIFY" | "ENROLL";
  encryptedPendingSecret?: string;
  exp: number;
}

export function createMfaChallengeToken(
  payload: Omit<MfaChallengePayload, "exp">,
  ttlMs = 1000 * 60 * 10
): string {
  const full: MfaChallengePayload = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifyMfaChallengeToken(
  token: string | undefined
): MfaChallengePayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = sign(encoded);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as MfaChallengePayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getMfaChallengeSession(): Promise<MfaChallengePayload | null> {
  const store = await cookies();
  const token = store.get(MFA_COOKIE_NAME)?.value;
  return verifyMfaChallengeToken(token);
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
export const MFA_CHALLENGE_COOKIE_NAME = MFA_COOKIE_NAME;
