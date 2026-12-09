import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const includeAll = searchParams.get("all") === "1";
  const summary = searchParams.get("summary") === "1";

  if (includeAll) {
    const session = await getAdminSession();
    if (!session || !canAccessModule(session.role, "projects")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const { page, limit, q } = parsePaginationParams(searchParams);
  const publishStatus = searchParams.get("publishStatus")?.trim();
  const status = searchParams.get("status")?.trim();
  const category = searchParams.get("category")?.trim();
  const citySlug = searchParams.get("city")?.trim();
  const localitySlug = searchParams.get("locality")?.trim();
  const rera = searchParams.get("rera")?.trim();
  const bhk = searchParams.get("bhk")?.trim();
  const maxPriceRaw = searchParams.get("maxPrice");
  const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;
  const sort = searchParams.get("sort")?.trim() || (includeAll ? "created_desc" : "featured");

  const where: Prisma.ProjectWhereInput = {};
  if (!includeAll) {
    where.publishStatus = "PUBLISHED";
  } else if (publishStatus && publishStatus !== "ALL") {
    where.publishStatus = publishStatus;
  }

  if (status && status !== "ALL") where.status = status;
  if (category && category !== "ALL") where.category = category;
  if (citySlug) where.city = { slug: citySlug };
  if (localitySlug) where.locality = { slug: localitySlug };
  if (rera === "VERIFIED") where.reraStatus = "VERIFIED";
  if (bhk) where.bhkTags = { contains: bhk, mode: "insensitive" };
  if (maxPrice !== undefined && Number.isFinite(maxPrice) && maxPrice > 0) {
    where.priceMinLakhs = { lte: maxPrice };
  }

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { address: { contains: q, mode: "insensitive" } },
      { configurations: { contains: q, mode: "insensitive" } },
      { reraNumber: { contains: q, mode: "insensitive" } },
      { builder: { name: { contains: q, mode: "insensitive" } } },
      { locality: { name: { contains: q, mode: "insensitive" } } },
      { city: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  let orderBy: Prisma.ProjectOrderByWithRelationInput[] = [
    { isFeatured: "desc" },
    { homepageOrder: "asc" },
    { createdAt: "desc" },
  ];
  if (sort === "created_desc" || sort === "newest") orderBy = [{ createdAt: "desc" }];
  if (sort === "price_asc") orderBy = [{ priceMinLakhs: "asc" }];
  if (sort === "price_desc") orderBy = [{ priceMinLakhs: "desc" }];

  const total = await prisma.project.count({ where });
  const pagination = buildPaginationMeta({ page, limit, total });
  const skip = (pagination.page - 1) * pagination.limit;

  const projects = summary
    ? await prisma.project.findMany({
        where,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          category: true,
          priceDisplay: true,
          priceQualifier: true,
          configurations: true,
          possessionDate: true,
          totalLandArea: true,
          unitsCount: true,
          reraNumber: true,
          reraStatus: true,
          isFeatured: true,
          publishStatus: true,
          images: true,
          builder: { select: { name: true } },
          city: { select: { name: true } },
          locality: { select: { name: true } },
        },
        orderBy,
        skip,
        take: pagination.limit,
      })
    : await prisma.project.findMany({
        where,
        include: {
          builder: { select: { id: true, name: true, slug: true } },
          city: { select: { id: true, name: true, slug: true } },
          locality: { select: { id: true, name: true, slug: true } },
        },
        orderBy,
        skip,
        take: pagination.limit,
      });

  return NextResponse.json({ projects, pagination });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Project title is required" }, { status: 400 });
    }
    if (!body.builderId || !body.cityId || !body.localityId) {
      return NextResponse.json(
        { error: "Builder, City, and Locality are required." },
        { status: 400 }
      );
    }

    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const existing = await prisma.project.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const highlights = Array.isArray(body.highlights) ? body.highlights : [];
    const amenities = Array.isArray(body.amenities) ? body.amenities : [];
    const images = Array.isArray(body.images) ? body.images : [];
    const floorPlans = Array.isArray(body.floorPlans) ? body.floorPlans : [];
    const nearbyLandmarks = Array.isArray(body.nearbyLandmarks) ? body.nearbyLandmarks : [];

    const project = await prisma.project.create({
      data: {
        title,
        slug,
        builderId: body.builderId,
        cityId: body.cityId,
        localityId: body.localityId,
        address: String(body.address || "").trim(),
        latitude: Number(body.latitude) || 12.9716,
        longitude: Number(body.longitude) || 77.5946,
        description: String(body.description || "").trim(),
        highlights: JSON.stringify(highlights),
        category: body.category || "APARTMENT",
        transactionType: body.transactionType || "BUY",
        status: body.status || "NEW_LAUNCH",
        priceMinLakhs:
          body.priceMinLakhs !== null && body.priceMinLakhs !== undefined && body.priceMinLakhs !== ""
            ? Number(body.priceMinLakhs)
            : null,
        priceMaxLakhs:
          body.priceMaxLakhs !== null && body.priceMaxLakhs !== undefined && body.priceMaxLakhs !== ""
            ? Number(body.priceMaxLakhs)
            : null,
        priceDisplay: String(body.priceDisplay || "").trim() || "Price on Request",
        priceQualifier: body.priceQualifier || "INDICATIVE",
        configurations: String(body.configurations || "").trim() || "On Request",
        bhkTags: String(body.bhkTags || "").trim(),
        areaMinSqft:
          body.areaMinSqft !== null && body.areaMinSqft !== undefined && body.areaMinSqft !== ""
            ? Number(body.areaMinSqft)
            : null,
        areaMaxSqft:
          body.areaMaxSqft !== null && body.areaMaxSqft !== undefined && body.areaMaxSqft !== ""
            ? Number(body.areaMaxSqft)
            : null,
        totalLandArea: body.totalLandArea ? String(body.totalLandArea).trim() : null,
        towersCount:
          body.towersCount !== null && body.towersCount !== undefined && body.towersCount !== ""
            ? Number(body.towersCount)
            : null,
        unitsCount:
          body.unitsCount !== null && body.unitsCount !== undefined && body.unitsCount !== ""
            ? Number(body.unitsCount)
            : null,
        furnishing: body.furnishing || "UNFURNISHED",
        possessionDate: body.possessionDate ? String(body.possessionDate).trim() : null,
        reraNumber: body.reraNumber ? String(body.reraNumber).trim() : null,
        reraStatus: body.reraStatus || "PENDING_VERIFICATION",
        reraSource: body.reraSource ? String(body.reraSource).trim() : null,
        reraLastChecked: body.reraLastChecked ? new Date(body.reraLastChecked) : new Date(),
        amenities: JSON.stringify(amenities),
        images: JSON.stringify(images),
        floorPlans: JSON.stringify(floorPlans),
        brochureUrl: `/api/brochure/${slug}`,
        nearbyLandmarks: JSON.stringify(nearbyLandmarks),
        isFeatured: Boolean(body.isFeatured),
        isLuxury: Boolean(body.isLuxury),
        isInvestmentPick: Boolean(body.isInvestmentPick),
        homepageOrder: Number(body.homepageOrder) || 50,
        publishStatus: body.publishStatus || "DRAFT",
        seoTitle: body.seoTitle || `${title} | Moksha Realty`,
        seoDescription: body.seoDescription || String(body.description || "").slice(0, 155),
      },
      include: {
        builder: { select: { name: true } },
        city: { select: { name: true } },
        locality: { select: { name: true } },
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    console.error("Project POST error:", err);
    return NextResponse.json({ error: "Unable to create project" }, { status: 500 });
  }
}
