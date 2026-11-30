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

    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const existing = await prisma.project.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const project = await prisma.project.create({
      data: {
        title,
        slug,
        builderId: body.builderId,
        cityId: body.cityId,
        localityId: body.localityId,
        address: body.address || "",
        latitude: Number(body.latitude) || 12.9716,
        longitude: Number(body.longitude) || 77.5946,
        description: body.description || "",
        highlights: JSON.stringify(body.highlights || []),
        category: body.category || "APARTMENT",
        transactionType: body.transactionType || "BUY",
        status: body.status || "NEW_LAUNCH",
        priceMinLakhs: body.priceMinLakhs ? Number(body.priceMinLakhs) : null,
        priceMaxLakhs: body.priceMaxLakhs ? Number(body.priceMaxLakhs) : null,
        priceDisplay: body.priceDisplay || "Price on Request (Indicative)",
        priceQualifier: body.priceQualifier || "INDICATIVE",
        configurations: body.configurations || "2 & 3 BHK",
        bhkTags: body.bhkTags || "2,3",
        areaMinSqft: body.areaMinSqft ? Number(body.areaMinSqft) : null,
        areaMaxSqft: body.areaMaxSqft ? Number(body.areaMaxSqft) : null,
        totalLandArea: body.totalLandArea || null,
        towersCount: body.towersCount ? Number(body.towersCount) : null,
        unitsCount: body.unitsCount ? Number(body.unitsCount) : null,
        furnishing: body.furnishing || "UNFURNISHED",
        possessionDate: body.possessionDate || null,
        reraNumber: body.reraNumber || null,
        reraStatus: body.reraStatus || "PENDING_VERIFICATION",
        reraSource: body.reraSource || null,
        reraLastChecked: body.reraLastChecked ? new Date(body.reraLastChecked) : new Date(),
        amenities: JSON.stringify(body.amenities || ["Clubhouse", "Swimming Pool", "24/7 Security"]),
        images: JSON.stringify(body.images || ["/images/hero-luxury-residence.jpg"]),
        floorPlans: JSON.stringify(body.floorPlans || []),
        brochureUrl: `/api/brochure/${slug}`,
        nearbyLandmarks: JSON.stringify(body.nearbyLandmarks || []),
        isFeatured: Boolean(body.isFeatured),
        isLuxury: Boolean(body.isLuxury),
        isInvestmentPick: Boolean(body.isInvestmentPick),
        homepageOrder: Number(body.homepageOrder) || 50,
        publishStatus: body.publishStatus || "DRAFT",
        seoTitle: body.seoTitle || `${title} | Moksha Realty`,
        seoDescription: body.seoDescription || body.description?.slice(0, 155) || "",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        userName: session.name,
        action: "PROJECT_CREATED",
        entityType: "PROJECT",
        entityId: project.id,
        summary: `Created project "${project.title}" (${project.publishStatus})`,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    console.error("Project POST error:", err);
    return NextResponse.json({ error: "Unable to create project" }, { status: 500 });
  }
}
