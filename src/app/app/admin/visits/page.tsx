import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminVisitsClient } from "@/components/AdminVisitsClient";

export const dynamic = "force-dynamic";

export default async function AdminVisitsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "visits")) redirect("/app/admin");

  const [visits, projects, salesUsers] = await Promise.all([
    prisma.siteVisit.findMany({
      include: { assignedTo: { select: { id: true, name: true } } },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.project.findMany({
      where: { publishStatus: "PUBLISHED" },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
    prisma.user.findMany({
      where: { active: true },
      select: { id: true, name: true },
    }),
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
        />
      </div>
    </AdminShell>
  );
}
