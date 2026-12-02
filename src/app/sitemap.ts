import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { BRAND, SERVICES_DATA, safeJsonParse } from "@/lib/constants";

export const dynamic = "force-dynamic";

function toAbsoluteUrl(base: string, pathOrUrl: string): string {
  return pathOrUrl.startsWith("http") ? pathOrUrl : `${base}${pathOrUrl}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BRAND.siteUrl;
  const now = new Date();

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "", changeFrequency: "daily", priority: 1.0 },
    { path: "/projects", changeFrequency: "daily", priority: 0.95 },
    { path: "/upcoming-projects", changeFrequency: "daily", priority: 0.95 },
    { path: "/bangalore", changeFrequency: "weekly", priority: 0.9 },
    { path: "/locations", changeFrequency: "weekly", priority: 0.9 },
    { path: "/properties", changeFrequency: "daily", priority: 0.85 },
    { path: "/services", changeFrequency: "monthly", priority: 0.8 },
    { path: "/blog", changeFrequency: "weekly", priority: 0.85 },
    { path: "/compare", changeFrequency: "weekly", priority: 0.7 },
    { path: "/post-property", changeFrequency: "monthly", priority: 0.75 },
    { path: "/about", changeFrequency: "monthly", priority: 0.75 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
    { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  ];

  const staticPaths: MetadataRoute.Sitemap = staticRoutes.map((r) => ({
    url: `${base}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  const [projects, localities, builders, blogs] = await Promise.all([
    prisma.project.findMany({
      where: { publishStatus: "PUBLISHED", city: { slug: "bangalore" } },
      select: { slug: true, updatedAt: true, images: true },
    }),
    prisma.locality.findMany({
      where: { city: { slug: "bangalore" } },
      select: { slug: true, image: true, city: { select: { slug: true } } },
    }),
    prisma.builder.findMany({ select: { slug: true } }),
    prisma.blogPost.findMany({
      where: { publishStatus: "PUBLISHED" },
      select: { slug: true, updatedAt: true, coverImage: true },
    }),
  ]);

  const projectUrls: MetadataRoute.Sitemap = projects.map((p) => {
    const imgs = safeJsonParse<string[]>(p.images, []);
    return {
      url: `${base}/projects/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily",
      priority: 0.9,
      ...(imgs.length > 0
        ? { images: imgs.map((img) => toAbsoluteUrl(base, img)) }
        : {}),
    };
  });

  const localityUrls: MetadataRoute.Sitemap = localities.map((l) => ({
    url: `${base}/${l.city.slug}/${l.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.9,
    ...(l.image ? { images: [toAbsoluteUrl(base, l.image)] } : {}),
  }));

  const builderUrls: MetadataRoute.Sitemap = builders.map((b) => ({
    url: `${base}/builders/${b.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  const serviceUrls: MetadataRoute.Sitemap = SERVICES_DATA.map((s) => ({
    url: `${base}/services/${s.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  const blogUrls: MetadataRoute.Sitemap = blogs.map((b) => ({
    url: `${base}/blog/${b.slug}`,
    lastModified: b.updatedAt,
    changeFrequency: "monthly",
    priority: 0.8,
    ...(b.coverImage ? { images: [toAbsoluteUrl(base, b.coverImage)] } : {}),
  }));

  return [
    ...staticPaths,
    ...projectUrls,
    ...localityUrls,
    ...builderUrls,
    ...serviceUrls,
    ...blogUrls,
  ];
}
