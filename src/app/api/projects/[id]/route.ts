import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      builder: { select: { id: true, name: true } },
      city: { select: { id: true, name: true } },
      locality: { select: { id: true, name: true } },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  return NextResponse.json({ project });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};
  const scalarFields = [
    "title",
    "address",
    "description",
    "category",
    "transactionType",
    "status",
    "priceDisplay",
    "priceQualifier",
    "configurations",
    "bhkTags",
    "totalLandArea",
    "furnishing",
    "possessionDate",
    "reraNumber",
    "reraStatus",
    "reraSource",
    "publishStatus",
    "seoTitle",
    "seoDescription",
    "builderId",
    "cityId",
    "localityId",
  ];
  for (const field of scalarFields) {
    if (body[field] !== undefined) data[field] = body[field];
  }

  const nullableNumberFields = [
    "priceMinLakhs",
    "priceMaxLakhs",
    "areaMinSqft",
    "areaMaxSqft",
    "towersCount",
    "unitsCount",
  ];
  for (const field of nullableNumberFields) {
    if (body[field] !== undefined) {
      data[field] =
        body[field] !== null && body[field] !== "" ? Number(body[field]) : null;
    }
  }

  if (body.latitude !== undefined && body.latitude !== "") {
    data.latitude = Number(body.latitude);
  }
  if (body.longitude !== undefined && body.longitude !== "") {
    data.longitude = Number(body.longitude);
  }
  if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
  if (body.isLuxury !== undefined) data.isLuxury = Boolean(body.isLuxury);
  if (body.isInvestmentPick !== undefined) {
    data.isInvestmentPick = Boolean(body.isInvestmentPick);
  }
  if (body.homepageOrder !== undefined) data.homepageOrder = Number(body.homepageOrder);
  if (body.reraStatus !== undefined) data.reraLastChecked = new Date();

  const jsonArrayFields = [
    "highlights",
    "amenities",
    "images",
    "floorPlans",
    "nearbyLandmarks",
  ];
  for (const field of jsonArrayFields) {
    if (body[field] !== undefined) {
      data[field] = Array.isArray(body[field]) ? JSON.stringify(body[field]) : body[field];
    }
  }

  const updated = await prisma.project.update({
    where: { id },
    data,
    include: {
      builder: { select: { name: true } },
      city: { select: { name: true } },
      locality: { select: { name: true } },
    },
  });

  return NextResponse.json({ project: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get("permanent") === "1";

  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  if (permanent) {
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  }

  // Archive without deleting historical leads/visits
  const archived = await prisma.project.update({
    where: { id },
    data: { publishStatus: "ARCHIVED", isFeatured: false },
  });

  return NextResponse.json({ project: archived });
}
