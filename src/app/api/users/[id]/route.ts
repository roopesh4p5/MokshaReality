import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { canManageUsers, getAdminSession, isValidTeamRole } from "@/lib/auth";
import { serializeTeamUser, TEAM_USER_DB_SELECT } from "@/lib/user-serializer";

export async function PATCH(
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

    const body = await req.json();
    const updateData: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) {
        return NextResponse.json(
          { error: "Full name must be at least 2 characters." },
          { status: 400 }
        );
      }
      updateData.name = name;
    }

    if (body.phone !== undefined) {
      updateData.phone = body.phone ? String(body.phone).trim() : null;
    }

    if (body.role !== undefined) {
      const nextRole = String(body.role).trim().toUpperCase();
      if (!isValidTeamRole(nextRole)) {
        return NextResponse.json({ error: "Invalid role specified." }, { status: 400 });
      }
      if (existing.role === "SUPER_ADMIN" && nextRole !== "SUPER_ADMIN") {
        if (id === session.userId) {
          return NextResponse.json(
            { error: "You cannot demote your own Super Admin account." },
            { status: 400 }
          );
        }
        const otherSuperAdmins = await prisma.user.count({
          where: { role: "SUPER_ADMIN", active: true, id: { not: id } },
        });
        if (otherSuperAdmins === 0) {
          return NextResponse.json(
            { error: "At least one active Super Admin must remain." },
            { status: 400 }
          );
        }
      }
      updateData.role = nextRole;
    }

    if (body.active !== undefined) {
      const nextActive = Boolean(body.active);
      if (id === session.userId && !nextActive) {
        return NextResponse.json(
          { error: "You cannot deactivate your own account while signed in." },
          { status: 400 }
        );
      }
      if (existing.role === "SUPER_ADMIN" && !nextActive) {
        const otherSuperAdmins = await prisma.user.count({
          where: { role: "SUPER_ADMIN", active: true, id: { not: id } },
        });
        if (otherSuperAdmins === 0) {
          return NextResponse.json(
            { error: "Cannot deactivate the last active Super Admin." },
            { status: 400 }
          );
        }
      }
      updateData.active = nextActive;
    }

    if (body.password !== undefined && String(body.password).length > 0) {
      const password = String(body.password);
      if (password.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters long." },
          { status: 400 }
        );
      }
      updateData.passwordHash = await bcrypt.hash(password, 10);
      updateData.passwordSetAt = new Date();
      updateData.inviteTokenHash = null;
      updateData.inviteExpiresAt = null;
      updateData.inviteEmailError = null;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: TEAM_USER_DB_SELECT,
    });

    return NextResponse.json({ user: serializeTeamUser(updated) });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json({ error: "Unable to update user." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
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
    if (id === session.userId) {
      return NextResponse.json(
        { error: "You cannot delete your own active Super Admin account." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (existing.role === "SUPER_ADMIN") {
      const otherSuperAdmins = await prisma.user.count({
        where: { role: "SUPER_ADMIN", active: true, id: { not: id } },
      });
      if (otherSuperAdmins === 0) {
        return NextResponse.json(
          { error: "Cannot remove the last active Super Admin account." },
          { status: 400 }
        );
      }
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("Delete user error:", err);
    return NextResponse.json({ error: "Unable to remove user." }, { status: 500 });
  }
}
