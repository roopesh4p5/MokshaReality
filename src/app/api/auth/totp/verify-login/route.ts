import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getMfaChallengeSession,
  MFA_CHALLENGE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  UserRole,
} from "@/lib/auth";
import {
  consumeRecoveryCode,
  decryptTotpSecret,
  verifyTotpCode,
} from "@/lib/totp";

export async function POST(req: NextRequest) {
  try {
    const challenge = await getMfaChallengeSession();
    if (!challenge || challenge.mode !== "VERIFY") {
      return NextResponse.json(
        { error: "Verification session expired. Please sign in with email and password again." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const code = String(body.code || "").trim();
    const useRecoveryCode = Boolean(body.useRecoveryCode);

    const user = await prisma.user.findUnique({ where: { id: challenge.userId } });
    if (!user || !user.active || !user.totpEnabled || !user.totpSecret) {
      return NextResponse.json({ error: "Invalid MFA session." }, { status: 401 });
    }

    let remainingRecoveryCodes: number | undefined;

    if (useRecoveryCode) {
      const recovery = consumeRecoveryCode(code, user.totpRecoveryCodes);
      if (!recovery.matched) {
        return NextResponse.json(
          { error: "Invalid or already-used recovery code." },
          { status: 401 }
        );
      }
      remainingRecoveryCodes = recovery.remainingCount;
      await prisma.user.update({
        where: { id: user.id },
        data: { totpRecoveryCodes: recovery.remainingJson },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          userName: user.name,
          action: "TOTP_RECOVERY_LOGIN",
          entityType: "USER",
          entityId: user.id,
          summary: `${user.email} signed in using a one-time recovery code (${recovery.remainingCount} remaining).`,
        },
      });
    } else {
      const plainSecret = decryptTotpSecret(user.totpSecret);
      const verification = verifyTotpCode(plainSecret, code, user.totpLastUsedStep);
      if (!verification.valid) {
        return NextResponse.json(
          {
            error: verification.replayed
              ? "That 6-digit code was already used. Please wait for the next code in your authenticator app."
              : "Invalid 6-digit authenticator code.",
          },
          { status: 401 }
        );
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { totpLastUsedStep: verification.step ?? null },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          userName: user.name,
          action: "TOTP_LOGIN_VERIFIED",
          entityType: "USER",
          entityId: user.id,
          summary: `${user.email} verified TOTP login.`,
        },
      });
    }

    const sessionToken = createSessionToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
    });

    const res = NextResponse.json({
      success: true,
      remainingRecoveryCodes,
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
    console.error("TOTP verify-login error:", err);
    return NextResponse.json({ error: "Unable to verify authenticator code." }, { status: 500 });
  }
}
