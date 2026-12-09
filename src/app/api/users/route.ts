import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  canManageUsers,
  formatRoleLabel,
  getAdminSession,
  isValidTeamRole,
} from "@/lib/auth";
import {
  generateInviteToken,
  resolveRequestBaseUrl,
  sendTeamInviteEmail,
} from "@/lib/mailer";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";
import { serializeTeamUser, TEAM_USER_DB_SELECT } from "@/lib/user-serializer";

export async function GET(req: NextRequest) {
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

  const { searchParams } = new URL(req.url);
  const { page, limit, q } = parsePaginationParams(searchParams);
  const role = searchParams.get("role")?.trim();
  const onboardingStatus = searchParams.get("status")?.trim();

  const andFilters: Prisma.UserWhereInput[] = [];
  if (role && role !== "ALL") {
    andFilters.push({ role });
  }

  const now = new Date();
  if (onboardingStatus && onboardingStatus !== "ALL") {
    if (onboardingStatus === "INACTIVE") {
      andFilters.push({ active: false });
    } else if (onboardingStatus === "ACTIVE") {
      andFilters.push({ active: true, passwordHash: { not: "" }, totpEnabled: true });
    } else if (onboardingStatus === "PENDING_2FA") {
      andFilters.push({ active: true, passwordHash: { not: "" }, totpEnabled: false });
    } else if (onboardingStatus === "INVITE_FAILED") {
      andFilters.push({
        active: true,
        passwordHash: "",
        OR: [{ inviteEmailError: { not: null } }, { inviteSentAt: null }],
      });
    } else if (onboardingStatus === "INVITE_EXPIRED") {
      andFilters.push({
        active: true,
        passwordHash: "",
        inviteEmailError: null,
        inviteSentAt: { not: null },
        inviteExpiresAt: { lt: now },
      });
    } else if (onboardingStatus === "INVITE_SENT") {
      andFilters.push({
        active: true,
        passwordHash: "",
        inviteEmailError: null,
        inviteSentAt: { not: null },
        OR: [{ inviteExpiresAt: null }, { inviteExpiresAt: { gte: now } }],
      });
    }
  }

  if (q) {
    andFilters.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { role: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  const where: Prisma.UserWhereInput = andFilters.length > 0 ? { AND: andFilters } : {};

  const total = await prisma.user.count({ where });
  const pagination = buildPaginationMeta({ page, limit, total });
  const skip = (pagination.page - 1) * pagination.limit;

  const users = await prisma.user.findMany({
    where,
    select: TEAM_USER_DB_SELECT,
    orderBy: [{ role: "asc" }, { name: "asc" }],
    skip,
    take: pagination.limit,
  });

  return NextResponse.json({
    users: users.map(serializeTeamUser),
    pagination,
  });
}

export async function POST(req: NextRequest) {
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
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = body.phone ? String(body.phone).trim() : null;
    const role = String(body.role || "").trim().toUpperCase();
    const active = body.active !== false;

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Full name must be at least 2 characters." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!isValidTeamRole(role)) {
      return NextResponse.json(
        {
          error:
            "Invalid role. Choose Super Admin, Admin, Digital Marketing, or Sales Executive.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: `A user with email "${email}" already exists.` },
        { status: 409 }
      );
    }

    const { rawToken, tokenHash, expiresAt } = generateInviteToken();
    const baseUrl = resolveRequestBaseUrl(req);
    const inviteUrl = `${baseUrl}/app/admin/invite?token=${encodeURIComponent(rawToken)}`;

    const created = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: "",
        role,
        active,
        inviteTokenHash: tokenHash,
        inviteExpiresAt: expiresAt,
      },
      select: TEAM_USER_DB_SELECT,
    });

    const emailResult = await sendTeamInviteEmail({
      toEmail: email,
      toName: name,
      roleLabel: formatRoleLabel(role),
      invitedByName: session.name,
      inviteUrl,
    });

    const updated = await prisma.user.update({
      where: { id: created.id },
      data: emailResult.sent
        ? { inviteSentAt: new Date(), inviteEmailError: null }
        : { inviteSentAt: null, inviteEmailError: emailResult.error },
      select: TEAM_USER_DB_SELECT,
    });

    return NextResponse.json(
      {
        user: serializeTeamUser(updated),
        emailSent: emailResult.sent,
        emailError: emailResult.sent ? null : emailResult.error,
        inviteUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json(
      { error: "Unable to create user right now." },
      { status: 500 }
    );
  }
}
