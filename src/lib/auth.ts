import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "moksha_session";
const SECRET =
  process.env.AUTH_SECRET || "moksha-realty-2026-neelima-gupta-secure-session-key";

export type UserRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "SALES_MANAGER"
  | "SALES_EXECUTIVE"
  | "CONTENT_MANAGER";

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
  return verifySessionToken(token);
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;

export function canAccessModule(role: UserRole, module: "projects" | "leads" | "users" | "cms" | "visits"): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (role === "ADMIN") return module !== "users";
  if (role === "SALES_MANAGER") return module === "leads" || module === "visits";
  if (role === "SALES_EXECUTIVE") return module === "leads" || module === "visits";
  if (role === "CONTENT_MANAGER") return module === "projects" || module === "cms";
  return false;
}
