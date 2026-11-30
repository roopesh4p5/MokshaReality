import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizePhone, buildProjectWhatsAppUrl, buildWhatsAppUrl } from "@/lib/constants";
import { getAdminSession, canAccessModule } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = body.email ? String(body.email).trim() : null;

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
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

    const count = await prisma.lead.count();
    const leadCode = `MR-2026-${1001 + count + Math.floor(Math.random() * 90)}`;

    const lead = await prisma.lead.create({
      data: {
        leadCode,
        name,
        phone,
        normalizedPhone: normalized,
        email,
        city: body.city || null,
        preferredLocality: body.preferredLocality || null,
        budget: body.budget || null,
        propertyType: body.propertyType || null,
        bhk: body.bhk || null,
        interestedProjectId: body.interestedProjectId || null,
        interestedProjectName: body.interestedProjectName || null,
        buyingTimeline: body.buyingTimeline || null,
        message: body.message || null,
        source: body.source || "CONTACT_FORM",
        sourcePage: body.sourcePage || "/",
        utmSource: body.utmSource || null,
        utmMedium: body.utmMedium || null,
        utmCampaign: body.utmCampaign || null,
        consentAccepted: body.consentAccepted !== false,
        isDuplicateFlagged: Boolean(existingDuplicate),
        duplicateOfId: existingDuplicate?.id || null,
        status: "NEW",
      },
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        activityType: "NOTE",
        outcome: "Enquiry Submitted",
        notes: `New enquiry captured via ${lead.source} (${lead.sourcePage || "/"}).${
          existingDuplicate ? ` Flagged as likely duplicate of ${existingDuplicate.leadCode}.` : ""
        }`,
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
  const status = searchParams.get("status");
  const city = searchParams.get("city");
  const source = searchParams.get("source");
  const format = searchParams.get("format");

  const where: Record<string, unknown> = {};
  if (status && status !== "ALL") where.status = status;
  if (city && city !== "ALL") where.city = city;
  if (source && source !== "ALL") where.source = source;
  if (session.role === "SALES_EXECUTIVE") {
    where.assignedToId = session.userId;
  }

  const leads = await prisma.lead.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      activities: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: { createdAt: "desc" },
  });

  if (format === "csv") {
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
      "Status",
      "Assigned To",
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
        l.status,
        l.assignedTo?.name || "Unassigned",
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

  return NextResponse.json({ leads });
}
