import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageUsers, formatRoleLabel, getAdminSession } from "@/lib/auth";
import {
  generateInviteToken,
  resolveRequestBaseUrl,
  sendTeamInviteEmail,
} from "@/lib/mailer";
import { serializeTeamUser, TEAM_USER_DB_SELECT } from "@/lib/user-serializer";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageUsers(session.role)) {
    return NextResponse.json(
      { error: "Forbidden: Super Admin access required." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if (!existing.active) {
      return NextResponse.json(
        { error: "Reactivate this user before sending an invitation email." },
        { status: 400 }
      );
    }
    if (existing.passwordHash) {
      return NextResponse.json(
        { error: "This user has already set their password and activated their account." },
        { status: 400 }
      );
    }

    const { rawToken, tokenHash, expiresAt } = generateInviteToken();
    const baseUrl = resolveRequestBaseUrl(req);
    const inviteUrl = `${baseUrl}/app/admin/invite?token=${encodeURIComponent(rawToken)}`;

    await prisma.user.update({
      where: { id },
      data: {
        inviteTokenHash: tokenHash,
        inviteExpiresAt: expiresAt,
      },
    });

    const emailResult = await sendTeamInviteEmail({
      toEmail: existing.email,
      toName: existing.name,
      roleLabel: formatRoleLabel(existing.role),
      invitedByName: session.name,
      inviteUrl,
    });

    const updated = await prisma.user.update({
      where: { id },
      data: emailResult.sent
        ? { inviteSentAt: new Date(), inviteEmailError: null }
        : { inviteEmailError: emailResult.error },
      select: TEAM_USER_DB_SELECT,
    });

    return NextResponse.json({
      user: serializeTeamUser(updated),
      emailSent: emailResult.sent,
      emailError: emailResult.sent ? null : emailResult.error,
      inviteUrl,
    });
  } catch (err) {
    console.error("Resend invite error:", err);
    return NextResponse.json(
      { error: "Unable to resend invite right now." },
      { status: 500 }
    );
  }
}
