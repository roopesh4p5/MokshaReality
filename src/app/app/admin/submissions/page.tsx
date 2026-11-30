import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminSubmissionsClient } from "@/components/AdminSubmissionsClient";

export const dynamic = "force-dynamic";

export default async function AdminSubmissionsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "projects")) redirect("/app/admin");

  const submissions = await prisma.ownerSubmission.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminSubmissionsClient
          initialSubmissions={submissions.map((s) => ({
            ...s,
            createdAt: s.createdAt.toISOString(),
          }))}
        />
      </div>
    </AdminShell>
  );
}
