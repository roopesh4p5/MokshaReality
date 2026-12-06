import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageTeamSecurity, getAdminSession } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canManageTeamSecurity(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await prisma.user.update({
    where: { id },
    data: {
      totpEnabled: false,
      totpSecret: null,
      totpVerifiedAt: null,
      totpRecoveryCodes: null,
      totpLastUsedStep: null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.userId,
      userName: session.name,
      action: "TOTP_ADMIN_RESET",
      entityType: "USER",
      entityId: target.id,
      summary: `Reset Authenticator TOTP for ${target.email}; user will re-enroll on next sign in.`,
    },
  });

  return NextResponse.json({ success: true });
}
