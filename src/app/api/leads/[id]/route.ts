import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "leads")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (body.status) updateData.status = body.status;
  if (body.assignedToId !== undefined) updateData.assignedToId = body.assignedToId || null;
  if (body.nextFollowUp !== undefined) {
    updateData.nextFollowUp = body.nextFollowUp ? new Date(body.nextFollowUp) : null;
  }
  if (body.notes !== undefined) updateData.notes = body.notes;
  if (body.lostReason !== undefined) updateData.lostReason = body.lostReason;
  if (body.isDuplicateFlagged !== undefined) updateData.isDuplicateFlagged = body.isDuplicateFlagged;
  updateData.lastInteraction = new Date();

  const updated = await prisma.lead.update({
    where: { id },
    data: updateData,
    include: {
      assignedTo: { select: { id: true, name: true } },
      activities: { orderBy: { createdAt: "desc" } },
    },
  });

  if (body.activityNote) {
    await prisma.leadActivity.create({
      data: {
        leadId: id,
        userId: session.userId,
        activityType: body.activityType || "NOTE",
        outcome: body.outcome || null,
        notes: String(body.activityNote),
        nextAction: body.nextAction || null,
      },
    });
  } else if (body.status && body.status !== existing.status) {
    await prisma.leadActivity.create({
      data: {
        leadId: id,
        userId: session.userId,
        activityType: "STATUS_CHANGE",
        outcome: `${existing.status} → ${body.status}`,
        notes: `Pipeline stage updated to ${body.status} by ${session.name}.`,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: session.userId,
      userName: session.name,
      action: "LEAD_UPDATED",
      entityType: "LEAD",
      entityId: id,
      summary: `Updated lead ${existing.leadCode} (${existing.name})`,
    },
  });

  return NextResponse.json({ lead: updated });
}
