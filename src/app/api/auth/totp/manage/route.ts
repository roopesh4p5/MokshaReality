import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createMfaChallengeToken,
  getAdminSession,
  MFA_CHALLENGE_COOKIE_NAME,
} from "@/lib/auth";
import {
  buildOtpAuthUri,
  decryptTotpSecret,
  encryptTotpSecret,
  formatManualSecret,
  generateQrDataUrl,
  generateRecoveryCodes,
  generateTotpSecret,
  verifyTotpCode,
} from "@/lib/totp";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action || "");

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user || !user.active) {
      return NextResponse.json({ error: "Account not active." }, { status: 401 });
    }

    if (action === "START_ENROLL_OR_ROTATE") {
      // If TOTP is already active, require password confirmation before issuing a rotation QR
      if (user.totpEnabled) {
        const password = String(body.password || "");
        const validPw = await bcrypt.compare(password, user.passwordHash);
        if (!validPw) {
          return NextResponse.json(
            { error: "Please enter your current password to rotate your authenticator." },
            { status: 400 }
          );
        }
      }

      const plainSecret = generateTotpSecret();
      const encryptedPendingSecret = encryptTotpSecret(plainSecret);
      const otpauthUri = buildOtpAuthUri(user.email, plainSecret);
      const qrDataUrl = await generateQrDataUrl(otpauthUri);

      const challengeToken = createMfaChallengeToken(
        {
          userId: user.id,
          mode: "ENROLL",
          encryptedPendingSecret,
        },
        1000 * 60 * 10
      );

      const res = NextResponse.json({
        qrDataUrl,
        manualSecret: formatManualSecret(plainSecret),
        otpauthUri,
      });

      res.cookies.set(MFA_CHALLENGE_COOKIE_NAME, challengeToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 10,
      });

      return res;
    }

    if (action === "REGENERATE_RECOVERY_CODES") {
      if (!user.totpEnabled || !user.totpSecret) {
        return NextResponse.json(
          { error: "Enable authenticator 2FA first." },
          { status: 400 }
        );
      }

      const code = String(body.code || "").trim();
      const plainSecret = decryptTotpSecret(user.totpSecret);
      const verification = verifyTotpCode(plainSecret, code, user.totpLastUsedStep);
      if (!verification.valid) {
        return NextResponse.json(
          { error: "Enter a valid 6-digit authenticator code to regenerate backup codes." },
          { status: 400 }
        );
      }

      const { plainCodes, hashedCodes } = generateRecoveryCodes(8);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          totpRecoveryCodes: JSON.stringify(hashedCodes),
          totpLastUsedStep: verification.step ?? null,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          userName: user.name,
          action: "TOTP_RECOVERY_REGENERATED",
          entityType: "USER",
          entityId: user.id,
          summary: `${user.email} regenerated 8 TOTP recovery backup codes.`,
        },
      });

      return NextResponse.json({ recoveryCodes: plainCodes });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    console.error("TOTP manage error:", err);
    return NextResponse.json({ error: "Unable to update 2FA settings." }, { status: 500 });
  }
}
