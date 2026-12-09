import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizePhone, buildProjectWhatsAppUrl, buildWhatsAppUrl } from "@/lib/constants";
import {
  canAccessModule,
  canAssignLeads,
  canCreateLeadsInCrm,
  getAdminSession,
  isSalesExecutiveRole,
} from "@/lib/auth";
import {
  buildPaginationMeta,
  getFollowUpDueCutoff,
  parsePaginationParams,
} from "@/lib/pagination";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await getAdminSession();
    const isCrmCreate = body.sourceMode === "CRM";

    if (isCrmCreate) {
      if (!session || !canCreateLeadsInCrm(session.role)) {
        return NextResponse.json(
          { error: "Forbidden: Only Marketing, Admin, or Super Admin can add CRM leads." },
          { status: 403 }
        );
      }
    }

    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = body.email ? String(body.email).trim() : null;

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Please enter the client's full name." }, { status: 400 });
    }
    const normalized = normalizePhone(phone);
    if (normalized.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const existingDuplicate = await prisma.lead.findFirst({
      where: {
        OR: [
          { normalizedPhone: normalized },
          ...(email ? [{ email }] : []),
        ],
      },
      orderBy: { createdAt: "desc" },
    });

    let interestedProjectName: string | null = body.interestedProjectName
      ? String(body.interestedProjectName).trim()
      : null;
    const interestedProjectId: string | null = body.interestedProjectId || null;

    if (interestedProjectId && !interestedProjectName) {
      const project = await prisma.project.findUnique({
        where: { id: interestedProjectId },
        select: { title: true },
      });
      if (project) {
        interestedProjectName = project.title;
      }
    }

    const validTemps = new Set(["HOT", "WARM", "COLD"]);
    const rawTemp = String(body.leadTemperature || "WARM").toUpperCase();
    const leadTemperature = validTemps.has(rawTemp) ? rawTemp : "WARM";

    const clientInterest = body.clientInterest
      ? String(body.clientInterest).trim()
      : "MEDIUM";

    const assignedToId =
      session && canAssignLeads(session.role) && body.assignedToId
        ? String(body.assignedToId)
        : null;

    const count = await prisma.lead.count();
    const leadCode = `MR-2026-${1001 + count + Math.floor(Math.random() * 90)}`;

    const lead = await prisma.lead.create({
      data: {
        leadCode,
        name,
        phone,
        normalizedPhone: normalized,
        email,
        city: body.city ? String(body.city).trim() : null,
        preferredLocality: body.preferredLocality ? String(body.preferredLocality).trim() : null,
        budget: body.budget ? String(body.budget).trim() : null,
        propertyType: body.propertyType ? String(body.propertyType).trim() : null,
        bhk: body.bhk ? String(body.bhk).trim() : null,
        interestedProjectId,
        interestedProjectName,
        buyingTimeline: body.buyingTimeline ? String(body.buyingTimeline).trim() : null,
        message: body.message ? String(body.message).trim() : null,
        notes: body.notes ? String(body.notes).trim() : null,
        source: body.source ? String(body.source).trim() : isCrmCreate ? "DIGITAL_MARKETING" : "CONTACT_FORM",
        sourcePage: body.sourcePage || (isCrmCreate ? "/app/admin/leads" : "/"),
        utmSource: body.utmSource || null,
        utmMedium: body.utmMedium || null,
        utmCampaign: body.utmCampaign || null,
        consentAccepted: body.consentAccepted !== false,
        isDuplicateFlagged: Boolean(existingDuplicate),
        duplicateOfId: existingDuplicate?.id || null,
        status: "NEW",
        leadTemperature,
        clientInterest,
        assignedToId,
        addedById: session?.userId || null,
        nextFollowUp: body.nextFollowUp ? new Date(body.nextFollowUp) : null,
      },
      include: {
        assignedTo: { select: { id: true, name: true, role: true } },
        addedBy: { select: { id: true, name: true, role: true } },
        activities: { orderBy: { createdAt: "desc" } },
      },
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        userId: session?.userId || null,
        activityType: "NOTE",
        outcome: isCrmCreate ? "Added in CRM" : "Enquiry Submitted",
        notes: isCrmCreate && session
          ? `Client lead added by ${session.name} (${session.role.replace(/_/g, " ")}) via ${lead.source}${
              lead.preferredLocality ? ` · Location: ${lead.preferredLocality}` : ""
            }.${existingDuplicate ? ` Flagged as likely duplicate of ${existingDuplicate.leadCode}.` : ""}`
          : `New enquiry captured via ${lead.source} (${lead.sourcePage || "/"}).${
              existingDuplicate ? ` Flagged as likely duplicate of ${existingDuplicate.leadCode}.` : ""
            }`,
      },
    });

    const refreshedLead = await prisma.lead.findUnique({
      where: { id: lead.id },
      include: {
        assignedTo: { select: { id: true, name: true, role: true } },
        addedBy: { select: { id: true, name: true, role: true } },
        activities: { orderBy: { createdAt: "desc" } },
      },
    });

    const whatsappUrl = lead.interestedProjectName
      ? buildProjectWhatsAppUrl(
          lead.interestedProjectName,
          lead.preferredLocality || lead.city || "Bengaluru"
        )
      : buildWhatsAppUrl(
          `Hello Neelima, I am ${name} (Ref: ${lead.leadCode}). ${
            lead.message || "I would like to discuss property options with Moksha Realty."
          }`
        );

    return NextResponse.json(
      {
        success: true,
        leadCode: lead.leadCode,
        id: lead.id,
        isDuplicateFlagged: lead.isDuplicateFlagged,
        whatsappUrl,
        lead: refreshedLead,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Lead POST error:", err);
    return NextResponse.json({ error: "Unable to submit enquiry right now." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "leads")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const { page, limit, q } = parsePaginationParams(searchParams);
  const status = searchParams.get("status")?.trim();
  const city = searchParams.get("city")?.trim();
  const locality = searchParams.get("locality")?.trim();
  const temperature = searchParams.get("temperature")?.trim();
  const source = searchParams.get("source")?.trim();
  const assignedToId = searchParams.get("assignedToId")?.trim();
  const dueOnly = searchParams.get("dueOnly") === "1";
  const includeCounts = searchParams.get("includeCounts") === "1";
  const format = searchParams.get("format");

  const baseScope: Prisma.LeadWhereInput = isSalesExecutiveRole(session.role)
    ? { assignedToId: session.userId }
    : {};

  const where: Prisma.LeadWhereInput = { ...baseScope };
  if (status && status !== "ALL") where.status = status;
  if (city && city !== "ALL") where.city = city;
  if (locality && locality !== "ALL") where.preferredLocality = locality;
  if (temperature && temperature !== "ALL") where.leadTemperature = temperature;
  if (source && source !== "ALL") where.source = source;

  if (!isSalesExecutiveRole(session.role) && assignedToId && assignedToId !== "ALL") {
    where.assignedToId = assignedToId === "UNASSIGNED" ? null : assignedToId;
  }

  if (dueOnly) {
    where.nextFollowUp = { lte: getFollowUpDueCutoff(3) };
    if (!status || status === "ALL") {
      where.status = { notIn: ["CONVERTED", "LOST_ON_HOLD"] };
    }
  }

  if (q) {
    where.OR = [
      { leadCode: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      { normalizedPhone: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
      { preferredLocality: { contains: q, mode: "insensitive" } },
      { interestedProjectName: { contains: q, mode: "insensitive" } },
      { notes: { contains: q, mode: "insensitive" } },
    ];
  }

  const leadInclude = {
    assignedTo: { select: { id: true, name: true, email: true, role: true } },
    addedBy: { select: { id: true, name: true, role: true } },
    activities: { orderBy: { createdAt: "desc" as const }, take: 10 },
  };

  if (format === "csv") {
    const leads = await prisma.lead.findMany({
      where,
      include: leadInclude,
      orderBy: { createdAt: "desc" },
    });

    const header = [
      "Lead Code",
      "Name",
      "Phone",
      "Email",
      "City",
      "Locality",
      "Budget",
      "Project",
      "BHK",
      "Source",
      "Temperature",
      "Client Interest",
      "Stage",
      "Next Follow-Up",
      "Assigned To",
      "Added By",
      "Created At",
    ].join(",");

    const rows = leads.map((l) =>
      [
        l.leadCode,
        l.name,
        l.phone,
        l.email || "",
        l.city || "",
        l.preferredLocality || "",
        l.budget || "",
        l.interestedProjectName || "",
        l.bhk || "",
        l.source,
        l.leadTemperature,
        l.clientInterest,
        l.status,
        l.nextFollowUp ? l.nextFollowUp.toISOString() : "",
        l.assignedTo?.name || "Unassigned",
        l.addedBy?.name || "Website",
        l.createdAt.toISOString(),
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(",")
    );

    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="moksha-leads-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  const total = await prisma.lead.count({ where });
  const pagination = buildPaginationMeta({ page, limit, total });
  const skip = (pagination.page - 1) * pagination.limit;

  const dueCutoff = getFollowUpDueCutoff(3);
  const [leads, counts] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: leadInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take: pagination.limit,
    }),
    includeCounts
      ? Promise.all([
          prisma.lead.count({ where: baseScope }),
          prisma.lead.count({ where: { ...baseScope, leadTemperature: "HOT" } }),
          prisma.lead.count({ where: { ...baseScope, leadTemperature: "WARM" } }),
          prisma.lead.count({ where: { ...baseScope, leadTemperature: "COLD" } }),
          prisma.lead.count({
            where: {
              ...baseScope,
              nextFollowUp: { lte: dueCutoff },
              status: { notIn: ["CONVERTED", "LOST_ON_HOLD"] },
            },
          }),
          prisma.lead.count({ where: { ...baseScope, assignedToId: null } }),
        ]).then(([all, hot, warm, cold, due, unassigned]) => ({
          all,
          hot,
          warm,
          cold,
          due,
          unassigned,
        }))
      : Promise.resolve(undefined),
  ]);

  return NextResponse.json({
    leads,
    pagination,
    ...(counts ? { counts } : {}),
  });
}
