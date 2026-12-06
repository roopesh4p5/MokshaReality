import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminBulkUploadClient } from "@/components/AdminBulkUploadClient";

export const dynamic = "force-dynamic";

export default async function AdminBulkUploadPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "projects")) redirect("/app/admin");

  const [builders, cities, localities] = await Promise.all([
    prisma.builder.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.city.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { displayOrder: "asc" },
    }),
    prisma.locality.findMany({
      select: { id: true, name: true, slug: true, cityId: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminBulkUploadClient
          initialBuilders={builders}
          initialCities={cities}
          initialLocalities={localities}
        />
      </div>
    </AdminShell>
  );
}
