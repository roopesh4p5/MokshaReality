import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminCmsClient } from "@/components/AdminCmsClient";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "cms")) redirect("/app/admin");

  const [blogs, audits] = await Promise.all([
    prisma.blogPost.findMany({ orderBy: { publishedAt: "desc" } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminCmsClient
          blogs={blogs.map((b) => ({ ...b, publishedAt: b.publishedAt.toISOString() }))}
          audits={audits.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() }))}
        />
      </div>
    </AdminShell>
  );
}
