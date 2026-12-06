import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessModule, getAdminSession } from "@/lib/auth";
import { slugify } from "@/lib/excel-project-parser";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const cityId = String(body.cityId || "").trim();

    if (!name || !cityId) {
      return NextResponse.json(
        { error: "Locality name and city are required." },
        { status: 400 }
      );
    }

    const city = await prisma.city.findUnique({ where: { id: cityId } });
    if (!city) {
      return NextResponse.json({ error: "City not found." }, { status: 404 });
    }

    const existing = await prisma.locality.findFirst({
      where: {
        cityId,
        name: { equals: name, mode: "insensitive" },
      },
      select: { id: true, name: true, slug: true, cityId: true },
    });
    if (existing) {
      return NextResponse.json({ locality: existing, alreadyExisted: true });
    }

    let slug = slugify(name) || `locality-${Date.now()}`;
    const slugConflict = await prisma.locality.findUnique({ where: { slug } });
    if (slugConflict) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const locality = await prisma.locality.create({
      data: {
        cityId,
        name,
        slug,
        overview: String(
          body.overview || `${name} residential & investment corridor in ${city.name}.`
        ).trim(),
        avgPricePerSqft: String(body.avgPricePerSqft || "On Request").trim(),
        appreciationNote: String(body.appreciationNote || `${name}, ${city.name} micro-market.`).trim(),
        metroConnectivity: String(body.metroConnectivity || "Details updated on request").trim(),
        itParksNearby: String(body.itParksNearby || "Details updated on request").trim(),
        schoolsNearby: String(body.schoolsNearby || "Details updated on request").trim(),
        hospitalsNearby: String(body.hospitalsNearby || "Details updated on request").trim(),
        image: "",
        seoTitle: `Projects & Properties in ${name}, ${city.name} | Moksha Realty`,
        seoDescription: `Explore curated residences and developments in ${name}, ${city.name} with Moksha Realty.`,
        isFeatured: false,
      },
      select: { id: true, name: true, slug: true, cityId: true },
    });

    return NextResponse.json({ locality, alreadyExisted: false }, { status: 201 });
  } catch (err) {
    console.error("Locality POST error:", err);
    return NextResponse.json({ error: "Unable to create locality." }, { status: 500 });
  }
}
