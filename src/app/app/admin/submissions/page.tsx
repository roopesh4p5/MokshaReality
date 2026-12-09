import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminSubmissionsClient } from "@/components/AdminSubmissionsClient";
import { buildPaginationMeta, DEFAULT_PAGE_SIZE } from "@/lib/pagination";

export const dynamic = "force-dynamic";

export default async function AdminSubmissionsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/login");
  if (!canAccessModule(session.role, "projects")) redirect("/app/admin");

  const [totalSubmissions, submissions] = await Promise.all([
    prisma.ownerSubmission.count(),
    prisma.ownerSubmission.findMany({
      orderBy: { createdAt: "desc" },
      take: DEFAULT_PAGE_SIZE,
    }),
  ]);

  const initialPagination = buildPaginationMeta({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: totalSubmissions,
  });

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminSubmissionsClient
          initialSubmissions={submissions.map((s) => ({
            ...s,
            createdAt: s.createdAt.toISOString(),
          }))}
          initialPagination={initialPagination}
        />
      </div>
    </AdminShell>
  );
}
