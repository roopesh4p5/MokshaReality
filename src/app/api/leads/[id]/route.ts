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
  if (!session || !canAccessModule(session.role, "leads")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  // Sales Executives / Telecallers can only update leads assigned to them.
  if (isSalesExecutiveRole(session.role) && existing.assignedToId !== session.userId) {
    return NextResponse.json(
      { error: "Forbidden: You can only access leads assigned to you." },
      { status: 403 }
    );
  }

  if (body.assignedToId !== undefined && !canAssignLeads(session.role)) {
    return NextResponse.json(
      { error: "Forbidden: Only Admin or Super Admin can assign leads." },
      { status: 403 }
    );
  }

  const updateData: Record<string, unknown> = {};
  if (body.status) updateData.status = String(body.status);

  if (body.leadTemperature) {
    const temp = String(body.leadTemperature).toUpperCase();
    if (temp === "HOT" || temp === "WARM" || temp === "COLD") {
      updateData.leadTemperature = temp;
    }
  }

  if (body.clientInterest !== undefined) {
    updateData.clientInterest = String(body.clientInterest);
  }

  if (body.city !== undefined) {
    updateData.city = body.city ? String(body.city).trim() : null;
  }

  if (body.preferredLocality !== undefined) {
    updateData.preferredLocality = body.preferredLocality
      ? String(body.preferredLocality).trim()
      : null;
  }

  if (body.assignedToId !== undefined && canAssignLeads(session.role)) {
    updateData.assignedToId = body.assignedToId || null;
  }

  if (body.nextFollowUp !== undefined) {
    updateData.nextFollowUp = body.nextFollowUp ? new Date(body.nextFollowUp) : null;
  }
  if (body.notes !== undefined) updateData.notes = body.notes;
  if (body.lostReason !== undefined) updateData.lostReason = body.lostReason;
  if (body.isDuplicateFlagged !== undefined) {
    updateData.isDuplicateFlagged = body.isDuplicateFlagged;
  }
  updateData.lastInteraction = new Date();

  await prisma.lead.update({
    where: { id },
    data: updateData,
  });

  if (body.activityNote || body.activityType === "CALL") {
    const noteText = String(body.activityNote || "").trim();
    const outcomeText = body.outcome ? String(body.outcome) : null;
    await prisma.leadActivity.create({
      data: {
        leadId: id,
        userId: session.userId,
        activityType: body.activityType || "NOTE",
        outcome: outcomeText,
        notes:
          noteText ||
          `${body.activityType === "CALL" ? "Call logged" : "Update"} by ${session.name}${
            outcomeText ? ` (${outcomeText})` : ""
          }.`,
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
  } else if (
    body.assignedToId !== undefined &&
    body.assignedToId !== existing.assignedToId
  ) {
    const assignee = body.assignedToId
      ? await prisma.user.findUnique({
          where: { id: String(body.assignedToId) },
          select: { name: true },
        })
      : null;
    await prisma.leadActivity.create({
      data: {
        leadId: id,
        userId: session.userId,
        activityType: "NOTE",
        outcome: assignee ? `Assigned to ${assignee.name}` : "Unassigned",
        notes: assignee
          ? `Lead assigned to ${assignee.name} by ${session.name}.`
          : `Lead unassigned by ${session.name}.`,
      },
    });
  } else if (
    body.leadTemperature &&
    body.leadTemperature !== existing.leadTemperature
  ) {
    await prisma.leadActivity.create({
      data: {
        leadId: id,
        userId: session.userId,
        activityType: "NOTE",
        outcome: `Priority: ${body.leadTemperature}`,
        notes: `Follow-up temperature changed from ${existing.leadTemperature} to ${body.leadTemperature} by ${session.name}.`,
      },
    });
  }

  const updated = await prisma.lead.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true, role: true } },
      addedBy: { select: { id: true, name: true, role: true } },
      activities: { orderBy: { createdAt: "desc" } },
    },
  });

  return NextResponse.json({ lead: updated });
}
