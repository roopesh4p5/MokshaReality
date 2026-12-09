import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";
import { normalizePhone } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ownerName = String(body.ownerName || "").trim();
    const ownerPhone = String(body.ownerPhone || "").trim();
    if (!ownerName || normalizePhone(ownerPhone).length < 10) {
      return NextResponse.json(
        { error: "Owner name and valid 10-digit mobile number are required." },
        { status: 400 }
      );
    }
    if (!body.consentAccepted) {
      return NextResponse.json(
        { error: "Please accept the verification & contact consent." },
        { status: 400 }
      );
    }

    const submission = await prisma.ownerSubmission.create({
      data: {
        ownerName,
        ownerPhone,
        ownerEmail: body.ownerEmail || null,
        contactPreference: body.contactPreference || "WHATSAPP_AND_CALL",
        consentAccepted: true,
        city: body.city || "Bengaluru",
        locality: body.locality || "",
        address: body.address || "",
        transactionType: body.transactionType || "BUY",
        propertyType: body.propertyType || "APARTMENT",
        bhk: body.bhk || null,
        areaSqft: Number(body.areaSqft) || 1200,
        expectedPriceDisplay: body.expectedPriceDisplay || "Price on Request",
        priceLakhs: Number(body.priceLakhs) || 100,
        availability: body.availability || "Immediate",
        description: body.description || "",
        photos: JSON.stringify(Array.isArray(body.photos) ? body.photos : []),
        documentsNote: body.documentsNote || null,
        status: "PENDING_REVIEW",
      },
    });

    // Also record in Lead CRM with OWNER_SUBMISSION source
    const count = await prisma.lead.count();
    await prisma.lead.create({
      data: {
        leadCode: `MR-2026-${1001 + count + Math.floor(Math.random() * 90)}`,
        name: ownerName,
        phone: ownerPhone,
        normalizedPhone: normalizePhone(ownerPhone),
        email: body.ownerEmail || null,
        city: body.city || "Bengaluru",
        preferredLocality: body.locality || null,
        budget: body.expectedPriceDisplay || null,
        propertyType: body.propertyType || "APARTMENT",
        bhk: body.bhk || null,
        message: `Owner property submission (${body.transactionType}) in ${body.locality}: ${body.description}`,
        source: "OWNER_SUBMISSION",
        sourcePage: "/post-property",
        status: "NEW",
        consentAccepted: true,
      },
    });

    return NextResponse.json({ success: true, submission }, { status: 201 });
  } catch (err) {
    console.error("Owner submission error:", err);
    return NextResponse.json({ error: "Submission failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const { page, limit, q } = parsePaginationParams(searchParams);
  const status = searchParams.get("status")?.trim();

  const where: Prisma.OwnerSubmissionWhereInput = {};
  if (status && status !== "ALL") {
    where.status = status;
  }
  if (q) {
    where.OR = [
      { ownerName: { contains: q, mode: "insensitive" } },
      { ownerPhone: { contains: q, mode: "insensitive" } },
      { ownerEmail: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
      { locality: { contains: q, mode: "insensitive" } },
      { address: { contains: q, mode: "insensitive" } },
      { propertyType: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const total = await prisma.ownerSubmission.count({ where });
  const pagination = buildPaginationMeta({ page, limit, total });
  const skip = (pagination.page - 1) * pagination.limit;

  const submissions = await prisma.ownerSubmission.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip,
    take: pagination.limit,
  });

  return NextResponse.json({ submissions, pagination });
}
