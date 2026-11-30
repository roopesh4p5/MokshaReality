import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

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

    // Also ensure a CRM lead exists or is created when a public user schedules a site visit
    let leadId: string | null = body.leadId || null;
    if (!leadId) {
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
          notes: `Site visit requested for ${scheduledAt.toLocaleString("en-IN")}.`,
        },
      });
      leadId = lead.id;
    }

    const visit = await prisma.siteVisit.create({
      data: {
        projectId: body.projectId || null,
        projectName,
        leadId,
        customerName,
        customerPhone,
        scheduledAt,
        assignedToId: body.assignedToId || session?.userId || null,
        status: "SCHEDULED",
        nextStep: body.nextStep || "Confirm pickup/location pin on WhatsApp",
      },
    });

    return NextResponse.json({ success: true, visit }, { status: 201 });
  } catch (err) {
    console.error("SiteVisit POST error:", err);
    return NextResponse.json({ error: "Could not schedule site visit." }, { status: 500 });
  }
}

export async function GET() {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "visits")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const visits = await prisma.siteVisit.findMany({
    include: {
      assignedTo: { select: { id: true, name: true } },
      project: { select: { id: true, title: true, slug: true } },
    },
    orderBy: { scheduledAt: "asc" },
  });

  return NextResponse.json({ visits });
}
