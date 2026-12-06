import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminProjectsClient } from "@/components/AdminProjectsClient";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");
  if (!canAccessModule(session.role, "projects")) redirect("/app/admin");

  const [projects, builders, cities, localities] = await Promise.all([
    prisma.project.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        category: true,
        priceDisplay: true,
        priceQualifier: true,
        configurations: true,
        possessionDate: true,
        totalLandArea: true,
        unitsCount: true,
        reraNumber: true,
        reraStatus: true,
        isFeatured: true,
        publishStatus: true,
        images: true,
        builder: { select: { name: true } },
        city: { select: { name: true } },
        locality: { select: { name: true } },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.builder.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.city.findMany({ select: { id: true, name: true }, orderBy: { displayOrder: "asc" } }),
    prisma.locality.findMany({
      select: { id: true, name: true, cityId: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto">
        <AdminProjectsClient
          initialProjects={projects}
          builders={builders}
          cities={cities}
          localities={localities}
        />
      </div>
    </AdminShell>
  );
}
