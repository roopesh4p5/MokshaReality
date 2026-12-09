import React from "react";
import { redirect } from "next/navigation";
import {
  canAccessModule,
  canAssignLeads,
  canCreateLeadsInCrm,
  getAdminSession,
  isSalesExecutiveRole,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminLeadsClient } from "@/components/AdminLeadsClient";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "leads")) redirect("/app/admin");

  const isSalesExec = isSalesExecutiveRole(session.role);
  const canAssign = canAssignLeads(session.role);
  const canCreateLead = canCreateLeadsInCrm(session.role);
  const canScheduleVisit = canAccessModule(session.role, "visits");

  const where = isSalesExec ? { assignedToId: session.userId } : {};

  const [leads, salesUsers, projects, localities] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, name: true, role: true } },
        addedBy: { select: { id: true, name: true, role: true } },
        activities: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: {
        active: true,
        role: { in: ["SALES_EXECUTIVE", "ADMIN", "SUPER_ADMIN", "SALES_MANAGER"] },
      },
      select: { id: true, name: true, role: true },
      orderBy: [{ role: "desc" }, { name: "asc" }],
    }),
    prisma.project.findMany({
      where: { publishStatus: "PUBLISHED" },
      select: { id: true, title: true, locality: { select: { name: true } } },
      orderBy: { title: "asc" },
    }),
    prisma.locality.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedLeads = leads.map((l) => ({
    ...l,
    createdAt: l.createdAt.toISOString(),
    nextFollowUp: l.nextFollowUp ? l.nextFollowUp.toISOString() : null,
    lastInteraction: l.lastInteraction ? l.lastInteraction.toISOString() : null,
    activities: l.activities.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
  }));

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminLeadsClient
          initialLeads={serializedLeads}
          salesUsers={salesUsers}
          projects={projects.map((p) => ({
            id: p.id,
            title: p.title,
            localityName: p.locality?.name || "",
          }))}
          localities={localities.map((loc) => loc.name)}
          permissions={{
            canAssign,
            canCreateLead,
            canScheduleVisit,
            isSalesExec,
            currentUserId: session.userId,
          }}
        />
      </div>
    </AdminShell>
  );
}
