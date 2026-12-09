import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createMfaChallengeToken,
  createSessionToken,
  MFA_CHALLENGE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  UserRole,
} from "@/lib/auth";
import { hashInviteToken } from "@/lib/mailer";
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
    const rawToken = String(body.token || "").trim();
    const password = String(body.password || "");

    if (!rawToken) {
      return NextResponse.json({ error: "Missing invitation token." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const tokenHash = hashInviteToken(rawToken);
    const user = await prisma.user.findFirst({ where: { inviteTokenHash: tokenHash } });

    if (!user) {
      return NextResponse.json(
        { error: "This invitation link is invalid or has already been used." },
        { status: 404 }
      );
    }
    if (!user.active) {
      return NextResponse.json(
        { error: "This account is deactivated. Contact your Super Admin." },
        { status: 403 }
      );
    }
    if (user.passwordHash) {
      return NextResponse.json(
        { error: "Password has already been set. Please sign in normally." },
        { status: 400 }
      );
    }
    if (user.inviteExpiresAt && user.inviteExpiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This invitation link has expired. Ask your Super Admin to resend an invite." },
        { status: 410 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordSetAt: new Date(),
        inviteTokenHash: null,
        inviteExpiresAt: null,
        inviteEmailError: null,
      },
    });

    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
    };

    if (!user.totpEnabled || !user.totpSecret) {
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
        nextStep: "ENROLL",
        qrDataUrl,
        manualSecret: formatManualSecret(plainSecret),
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });

      res.cookies.set(SESSION_COOKIE_NAME, "", { ...cookieOpts, maxAge: 0 });
      res.cookies.set(MFA_CHALLENGE_COOKIE_NAME, challengeToken, {
        ...cookieOpts,
        maxAge: 60 * 10,
      });

      return res;
    }

    const sessionToken = createSessionToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
    });

    const res = NextResponse.json({
      nextStep: "DONE",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    res.cookies.set(MFA_CHALLENGE_COOKIE_NAME, "", { ...cookieOpts, maxAge: 0 });
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      ...cookieOpts,
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Accept invite error:", err);
    return NextResponse.json(
      { error: "Unable to complete account activation." },
      { status: 500 }
    );
  }
}
