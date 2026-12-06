import React from "react";
import { redirect } from "next/navigation";
import { canManageTeamSecurity, getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { safeJsonParse } from "@/lib/constants";
import { AdminShell } from "@/components/AdminShell";
import { AdminSecurityClient, TeamUserSecurityRow } from "@/components/AdminSecurityClient";

export const dynamic = "force-dynamic";

function toSecurityRow(u: {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  totpEnabled: boolean;
  totpVerifiedAt: Date | null;
  totpRecoveryCodes: string | null;
}): TeamUserSecurityRow {
  const codes = safeJsonParse<string[]>(u.totpRecoveryCodes, []);
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    active: u.active,
    totpEnabled: u.totpEnabled,
    totpVerifiedAt: u.totpVerifiedAt ? u.totpVerifiedAt.toISOString() : null,
    remainingRecoveryCodesCount: codes.length,
  };
}

export default async function AdminSecurityPage() {
  const session = await getAdminSession();
  if (!session) redirect("/app/admin");

  const canManageTeam = canManageTeamSecurity(session.role);

  const [meRecord, teamRecords] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        totpEnabled: true,
        totpVerifiedAt: true,
        totpRecoveryCodes: true,
      },
    }),
    canManageTeam
      ? prisma.user.findMany({
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            active: true,
            totpEnabled: true,
            totpVerifiedAt: true,
            totpRecoveryCodes: true,
          },
          orderBy: [{ role: "asc" }, { name: "asc" }],
        })
      : Promise.resolve([]),
  ]);

  if (!meRecord) redirect("/app/admin");

  return (
    <AdminShell session={session}>
      <div className="max-w-6xl mx-auto">
        <AdminSecurityClient
          currentUser={toSecurityRow(meRecord)}
          canManageTeam={canManageTeam}
          initialTeamUsers={teamRecords.map(toSecurityRow)}
        />
      </div>
    </AdminShell>
  );
}
