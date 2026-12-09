import React from "react";
import { redirect } from "next/navigation";
import { canManageUsers, getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminUsersClient } from "@/components/AdminUsersClient";
import { serializeTeamUser, TEAM_USER_DB_SELECT } from "@/lib/user-serializer";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canManageUsers(session.role)) redirect("/app/admin");

  const users = await prisma.user.findMany({
    select: TEAM_USER_DB_SELECT,
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminUsersClient
          currentUserId={session.userId}
          initialUsers={users.map(serializeTeamUser)}
        />
      </div>
    </AdminShell>
  );
}
