import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getAdminSession,
  getMfaChallengeSession,
  MFA_CHALLENGE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  UserRole,
} from "@/lib/auth";
import {
  decryptTotpSecret,
  generateRecoveryCodes,
  verifyTotpCode,
} from "@/lib/totp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || "").trim();

    const challenge = await getMfaChallengeSession();
    const activeSession = await getAdminSession();

    if (!challenge || challenge.mode !== "ENROLL" || !challenge.encryptedPendingSecret) {
      return NextResponse.json(
        { error: "TOTP setup session expired. Please sign in again to generate a fresh QR code." },
        { status: 401 }
      );
    }

    if (activeSession && activeSession.userId !== challenge.userId) {
      return NextResponse.json({ error: "Session mismatch." }, { status: 403 });
    }

    const user = await prisma.user.findUnique({ where: { id: challenge.userId } });
    if (!user || !user.active) {
      return NextResponse.json({ error: "User account not active." }, { status: 401 });
    }

    const plainSecret = decryptTotpSecret(challenge.encryptedPendingSecret);
    const verification = verifyTotpCode(plainSecret, code);
    if (!verification.valid) {
      return NextResponse.json(
        { error: "Invalid 6-digit authenticator code. Please check your device time and try again." },
        { status: 400 }
      );
    }

    const { plainCodes, hashedCodes } = generateRecoveryCodes(8);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        totpEnabled: true,
        totpSecret: challenge.encryptedPendingSecret,
        totpVerifiedAt: new Date(),
        totpRecoveryCodes: JSON.stringify(hashedCodes),
        totpLastUsedStep: verification.step ?? null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        userName: user.name,
        action: user.totpEnabled ? "TOTP_ROTATED" : "TOTP_ENABLED",
        entityType: "USER",
        entityId: user.id,
        summary: `${user.email} configured Authenticator TOTP 2FA.`,
      },
    });

    const sessionToken = createSessionToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
    });

    const res = NextResponse.json({
      success: true,
      recoveryCodes: plainCodes,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });

    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
    };

    res.cookies.set(MFA_CHALLENGE_COOKIE_NAME, "", { ...cookieOpts, maxAge: 0 });
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      ...cookieOpts,
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("TOTP confirm-setup error:", err);
    return NextResponse.json({ error: "Unable to confirm TOTP setup." }, { status: 500 });
  }
}
