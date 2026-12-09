import React from "react";
import { redirect } from "next/navigation";
import {
  canAccessModule,
  canAssignLeads,
  getAdminSession,
  isSalesExecutiveRole,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminVisitsClient } from "@/components/AdminVisitsClient";

export const dynamic = "force-dynamic";

export default async function AdminVisitsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "visits")) redirect("/app/admin");

  const isSalesExec = isSalesExecutiveRole(session.role);
  const canAssign = canAssignLeads(session.role);

  const visitWhere = isSalesExec
    ? {
        OR: [
          { assignedToId: session.userId },
          { lead: { assignedToId: session.userId } },
        ],
      }
    : {};

  const [visits, projects, salesUsers] = await Promise.all([
    prisma.siteVisit.findMany({
      where: visitWhere,
      include: { assignedTo: { select: { id: true, name: true } } },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.project.findMany({
      where: { publishStatus: "PUBLISHED" },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
    canAssign
      ? prisma.user.findMany({
          where: {
            active: true,
            role: { in: ["SUPER_ADMIN", "ADMIN", "SALES_EXECUTIVE", "SALES_MANAGER"] },
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([{ id: session.userId, name: session.name }]),
  ]);

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminVisitsClient
          initialVisits={visits.map((v) => ({
            ...v,
            scheduledAt: v.scheduledAt.toISOString(),
          }))}
          projects={projects}
          salesUsers={salesUsers}
          canAssign={canAssign}
          currentUserId={session.userId}
        />
      </div>
    </AdminShell>
  );
}
