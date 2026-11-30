import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminLeadsClient } from "@/components/AdminLeadsClient";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "leads")) redirect("/app/admin");

  const where =
    session.role === "SALES_EXECUTIVE" ? { assignedToId: session.userId } : {};

  const [leads, salesUsers] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, name: true } },
        activities: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: { active: true, role: { in: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER", "SALES_EXECUTIVE"] } },
      select: { id: true, name: true, role: true },
    }),
  ]);

  const serializedLeads = leads.map((l) => ({
    ...l,
    createdAt: l.createdAt.toISOString(),
    nextFollowUp: l.nextFollowUp ? l.nextFollowUp.toISOString() : null,
    activities: l.activities.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
  }));

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminLeadsClient initialLeads={serializedLeads} salesUsers={salesUsers} />
      </div>
    </AdminShell>
  );
}
