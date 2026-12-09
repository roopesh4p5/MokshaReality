import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createMfaChallengeToken,
  MFA_CHALLENGE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import {
  buildOtpAuthUri,
  encryptTotpSecret,
  formatManualSecret,
  generateQrDataUrl,
  generateTotpSecret,
} from "@/lib/totp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.active) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (!user.passwordHash) {
      return NextResponse.json(
        {
          error:
            "Your account invitation is pending. Please open the invite link sent to your email to set your password.",
        },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
    };

    if (user.totpEnabled && user.totpSecret) {
      const challengeToken = createMfaChallengeToken(
        { userId: user.id, mode: "VERIFY" },
        1000 * 60 * 5
      );

      const res = NextResponse.json({
        requiresTotp: true,
        setupRequired: false,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      });

      res.cookies.set(SESSION_COOKIE_NAME, "", { ...cookieOpts, maxAge: 0 });
      res.cookies.set(MFA_CHALLENGE_COOKIE_NAME, challengeToken, {
        ...cookieOpts,
        maxAge: 60 * 5,
      });

      return res;
    }

    // User has not configured Authenticator TOTP yet -> begin mandatory guided enrollment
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
      requiresTotp: true,
      setupRequired: true,
      qrDataUrl,
      manualSecret: formatManualSecret(plainSecret),
      otpauthUri,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });

    res.cookies.set(SESSION_COOKIE_NAME, "", { ...cookieOpts, maxAge: 0 });
    res.cookies.set(MFA_CHALLENGE_COOKIE_NAME, challengeToken, {
      ...cookieOpts,
      maxAge: 60 * 10,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication error" }, { status: 500 });
  }
}
