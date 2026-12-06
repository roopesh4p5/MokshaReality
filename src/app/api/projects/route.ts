import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const includeAll = searchParams.get("all") === "1";

  if (includeAll) {
    const session = await getAdminSession();
    if (!session || !canAccessModule(session.role, "projects")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const projects = await prisma.project.findMany({
    where: includeAll ? {} : { publishStatus: "PUBLISHED" },
    include: {
      builder: { select: { id: true, name: true, slug: true } },
      city: { select: { id: true, name: true, slug: true } },
      locality: { select: { id: true, name: true, slug: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { homepageOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ projects });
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
