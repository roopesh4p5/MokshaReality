import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  canAccessModule,
  canAssignLeads,
  getAdminSession,
  isSalesExecutiveRole,
} from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "visits")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json();

  const existing = await prisma.siteVisit.findUnique({
    where: { id },
    include: { lead: { select: { assignedToId: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Site visit not found." }, { status: 404 });
  }

  if (
    isSalesExecutiveRole(session.role) &&
    existing.assignedToId !== session.userId &&
    existing.lead?.assignedToId !== session.userId
  ) {
    return NextResponse.json(
      { error: "Forbidden: You can only access site visits assigned to you." },
      { status: 403 }
    );
  }

  const updated = await prisma.siteVisit.update({
    where: { id },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.feedback !== undefined ? { feedback: body.feedback } : {}),
      ...(body.nextStep !== undefined ? { nextStep: body.nextStep } : {}),
      ...(body.scheduledAt ? { scheduledAt: new Date(body.scheduledAt) } : {}),
      ...(body.assignedToId !== undefined && canAssignLeads(session.role)
        ? { assignedToId: body.assignedToId || null }
        : {}),
    },
    include: {
      assignedTo: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ visit: updated });
}
