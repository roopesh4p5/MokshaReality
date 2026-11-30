import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "cms")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (body.type === "BLOG") {
    const title = String(body.title || "").trim();
    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const existing = await prisma.blogPost.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const post = await prisma.blogPost.create({
      data: {
        title,
        slug,
        category: body.category || "Location & investment guides",
        excerpt: body.excerpt || "",
        content: body.content || "",
        coverImage: body.coverImage || "/images/interior-luxury-living.jpg",
        authorName: session.name,
        readTimeMinutes: Number(body.readTimeMinutes) || 5,
        publishStatus: body.publishStatus || "PUBLISHED",
        seoTitle: body.seoTitle || title,
        seoDescription: body.seoDescription || body.excerpt?.slice(0, 155) || "",
      },
    });
    return NextResponse.json({ post }, { status: 201 });
  }

  if (body.type === "TESTIMONIAL") {
    const testimonial = await prisma.testimonial.create({
      data: {
        clientName: body.clientName,
        clientRole: body.clientRole,
        city: body.city || "Bengaluru",
        projectName: body.projectName || null,
        quote: body.quote,
        rating: Number(body.rating) || 5,
        isFeatured: true,
      },
    });
    return NextResponse.json({ testimonial }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported CMS entity" }, { status: 400 });
}
