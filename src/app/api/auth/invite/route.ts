import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashInviteToken } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  const rawToken = String(req.nextUrl.searchParams.get("token") || "").trim();
  if (!rawToken) {
    return NextResponse.json(
      { valid: false, error: "Missing invitation token." },
      { status: 400 }
    );
  }

  const tokenHash = hashInviteToken(rawToken);
  const user = await prisma.user.findFirst({
    where: { inviteTokenHash: tokenHash },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      passwordHash: true,
      inviteExpiresAt: true,
    },
  });

  if (!user) {
    return NextResponse.json(
      {
        valid: false,
        error: "This invitation link is invalid or has already been used.",
      },
      { status: 404 }
    );
  }

  if (!user.active) {
    return NextResponse.json(
      {
        valid: false,
        error: "This account has been deactivated. Contact your Super Admin.",
      },
      { status: 403 }
    );
  }

  if (user.passwordHash) {
    return NextResponse.json(
      {
        valid: false,
        error: "Your password has already been set. Please sign in at the workspace login.",
      },
      { status: 400 }
    );
  }

  if (user.inviteExpiresAt && user.inviteExpiresAt.getTime() < Date.now()) {
    return NextResponse.json(
      {
        valid: false,
        error: "This invitation link has expired. Ask your Super Admin to resend an invite.",
      },
      { status: 410 }
    );
  }

  return NextResponse.json({
    valid: true,
    user: {
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
}
