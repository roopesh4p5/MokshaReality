import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  canAccessModule,
  canAssignLeads,
  getAdminSession,
  isSalesExecutiveRole,
} from "@/lib/auth";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const projectName = String(body.projectName || "").trim();
    const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;

    if (!customerName || !customerPhone || !projectName || !scheduledAt) {
      return NextResponse.json(
        { error: "Name, mobile number, project, and preferred date/time are required." },
        { status: 400 }
      );
    }

    const session = await getAdminSession();
    let leadId: string | null = body.leadId || null;

    if (leadId) {
      const linkedLead = await prisma.lead.findUnique({
        where: { id: leadId },
        select: { id: true, assignedToId: true },
      });
      if (!linkedLead) {
        return NextResponse.json({ error: "Linked lead not found." }, { status: 404 });
      }
      if (
        session &&
        isSalesExecutiveRole(session.role) &&
        linkedLead.assignedToId !== session.userId
      ) {
        return NextResponse.json(
          { error: "Forbidden: You can only schedule visits for leads assigned to you." },
          { status: 403 }
        );
      }
    } else {
      const normalized = customerPhone.replace(/\D/g, "").slice(-10);
      const count = await prisma.lead.count();
      const lead = await prisma.lead.create({
        data: {
          leadCode: `MR-2026-${1001 + count + Math.floor(Math.random() * 90)}`,
          name: customerName,
          phone: customerPhone,
          normalizedPhone: normalized,
          city: body.city || null,
          interestedProjectId: body.projectId || null,
          interestedProjectName: projectName,
          source: "SITE_VISIT_REQUEST",
          sourcePage: body.sourcePage || "/projects",
          status: "SITE_VISIT_SCHEDULED",
          leadTemperature: "HOT",
          clientInterest: "SITE_VISIT_READY",
          assignedToId:
            session && isSalesExecutiveRole(session.role)
              ? session.userId
              : session && canAssignLeads(session.role) && body.assignedToId
                ? String(body.assignedToId)
                : null,
          addedById: session?.userId || null,
          notes: `Site visit requested for ${scheduledAt.toLocaleString("en-IN")}.`,
        },
      });
      leadId = lead.id;
    }

    const assignedToId =
      session && isSalesExecutiveRole(session.role)
        ? session.userId
        : session && canAssignLeads(session.role) && body.assignedToId
          ? String(body.assignedToId)
          : session?.userId || null;

    const visit = await prisma.siteVisit.create({
      data: {
        projectId: body.projectId || null,
        projectName,
        leadId,
        customerName,
        customerPhone,
        scheduledAt,
        assignedToId,
        status: "SCHEDULED",
        nextStep: body.nextStep || "Confirm pickup/location pin on WhatsApp",
      },
      include: {
        assignedTo: { select: { id: true, name: true } },
      },
    });

    if (body.leadId && leadId) {
      await prisma.lead.update({
        where: { id: leadId },
        data: {
          status: "SITE_VISIT_SCHEDULED",
          lastInteraction: new Date(),
        },
      });
      await prisma.leadActivity.create({
        data: {
          leadId,
          userId: session?.userId || null,
          activityType: "STATUS_CHANGE",
          outcome: "Site Visit Scheduled",
          notes: `Site visit scheduled for ${projectName} on ${scheduledAt.toLocaleString("en-IN")}${
            session ? ` by ${session.name}` : ""
          }.`,
        },
      });
    }

    return NextResponse.json({ success: true, visit }, { status: 201 });
  } catch (err) {
    console.error("SiteVisit POST error:", err);
    return NextResponse.json({ error: "Could not schedule site visit." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "visits")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const { page, limit, q } = parsePaginationParams(searchParams);
  const status = searchParams.get("status")?.trim();

  const andFilters: Prisma.SiteVisitWhereInput[] = [];

  if (isSalesExecutiveRole(session.role)) {
    andFilters.push({
      OR: [
        { assignedToId: session.userId },
        { lead: { assignedToId: session.userId } },
      ],
    });
  }

  if (status && status !== "ALL") {
    andFilters.push({ status });
  }

  if (q) {
    andFilters.push({
      OR: [
        { customerName: { contains: q, mode: "insensitive" } },
        { customerPhone: { contains: q, mode: "insensitive" } },
        { projectName: { contains: q, mode: "insensitive" } },
        { feedback: { contains: q, mode: "insensitive" } },
        { nextStep: { contains: q, mode: "insensitive" } },
        { assignedTo: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.SiteVisitWhereInput =
    andFilters.length > 0 ? { AND: andFilters } : {};

  const total = await prisma.siteVisit.count({ where });
  const pagination = buildPaginationMeta({ page, limit, total });
  const skip = (pagination.page - 1) * pagination.limit;

  const visits = await prisma.siteVisit.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true } },
      project: { select: { id: true, title: true, slug: true } },
    },
    orderBy: { scheduledAt: "asc" },
    skip,
    take: pagination.limit,
  });

  return NextResponse.json({ visits, pagination });
}
