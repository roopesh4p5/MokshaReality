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
    if (!name) {
      return NextResponse.json({ error: "Builder name is required." }, { status: 400 });
    }

    const existing = await prisma.builder.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true, name: true, slug: true },
    });
    if (existing) {
      return NextResponse.json({ builder: existing, alreadyExisted: true });
    }

    let slug = slugify(name) || `builder-${Date.now()}`;
    const slugConflict = await prisma.builder.findUnique({ where: { slug } });
    if (slugConflict) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const builder = await prisma.builder.create({
      data: {
        name,
        slug,
        tagline: String(body.tagline || `Curated Developments by ${name}`).trim(),
        description: String(
          body.description || `${name} residential and commercial developments curated by Moksha Realty.`
        ).trim(),
        establishedYear: Number(body.establishedYear) || new Date().getFullYear(),
        completedProjectsCount: Number(body.completedProjectsCount) || 1,
        headquarters: String(body.headquarters || "Bengaluru").trim(),
        seoTitle: `${name} Projects in Bengaluru | Moksha Realty`,
        seoDescription: `Explore properties and upcoming launches by ${name} with Moksha Realty.`,
        isFeatured: false,
      },
      select: { id: true, name: true, slug: true },
    });

    return NextResponse.json({ builder, alreadyExisted: false }, { status: 201 });
  } catch (err) {
    console.error("Builder POST error:", err);
    return NextResponse.json({ error: "Unable to create builder." }, { status: 500 });
  }
}
