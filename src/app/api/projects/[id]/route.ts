import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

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
  if (body.priceMinLakhs !== undefined) data.priceMinLakhs = body.priceMinLakhs ? Number(body.priceMinLakhs) : null;
  if (body.priceMaxLakhs !== undefined) data.priceMaxLakhs = body.priceMaxLakhs ? Number(body.priceMaxLakhs) : null;
  if (body.areaMinSqft !== undefined) data.areaMinSqft = body.areaMinSqft ? Number(body.areaMinSqft) : null;
  if (body.areaMaxSqft !== undefined) data.areaMaxSqft = body.areaMaxSqft ? Number(body.areaMaxSqft) : null;
  if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
  if (body.homepageOrder !== undefined) data.homepageOrder = Number(body.homepageOrder);
  if (body.reraStatus !== undefined) data.reraLastChecked = new Date();
  if (body.amenities !== undefined) {
    data.amenities = Array.isArray(body.amenities) ? JSON.stringify(body.amenities) : body.amenities;
  }
  if (body.images !== undefined) {
    data.images = Array.isArray(body.images) ? JSON.stringify(body.images) : body.images;
  }

  const updated = await prisma.project.update({ where: { id }, data });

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

  // Business rule from PRD: archive without deleting historical leads/visits
  const archived = await prisma.project.update({
    where: { id },
    data: { publishStatus: "ARCHIVED", isFeatured: false },
  });

  return NextResponse.json({ project: archived });
}
