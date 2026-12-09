import React from "react";
import { redirect } from "next/navigation";
import { canManageUsers, getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminUsersClient } from "@/components/AdminUsersClient";
import { buildPaginationMeta, DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { serializeTeamUser, TEAM_USER_DB_SELECT } from "@/lib/user-serializer";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/login");
  if (!canManageUsers(session.role)) redirect("/app/admin");

  const [totalUsers, groupedRoles, users] = await Promise.all([
    prisma.user.count(),
    prisma.user.groupBy({
      by: ["role"],
      _count: { _all: true },
    }),
    prisma.user.findMany({
      select: TEAM_USER_DB_SELECT,
      orderBy: [{ role: "asc" }, { name: "asc" }],
      take: DEFAULT_PAGE_SIZE,
    }),
  ]);

  const roleCounts: Record<string, number> = {
    SUPER_ADMIN: 0,
    ADMIN: 0,
    DIGITAL_MARKETING: 0,
    SALES_EXECUTIVE: 0,
  };
  for (const g of groupedRoles) {
    roleCounts[g.role] = g._count._all;
  }

  const initialPagination = buildPaginationMeta({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: totalUsers,
  });

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminUsersClient
          currentUserId={session.userId}
          initialUsers={users.map(serializeTeamUser)}
          initialPagination={initialPagination}
          initialRoleCounts={roleCounts}
        />
      </div>
    </AdminShell>
  );
}
