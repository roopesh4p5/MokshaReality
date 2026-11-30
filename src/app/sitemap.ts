import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { BRAND, SERVICES_DATA } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BRAND.siteUrl;

  const staticPaths = [
    "",
    "/projects",
    "/upcoming-projects",
    "/properties",
    "/bangalore",
    "/locations",
    "/compare",
    "/services",
    "/post-property",
    "/blog",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1.0 : 0.85,
  }));

  const [projects, localities, builders, blogs] = await Promise.all([
    prisma.project.findMany({
      where: { publishStatus: "PUBLISHED", city: { slug: "bangalore" } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.locality.findMany({
      where: { city: { slug: "bangalore" } },
      include: { city: { select: { slug: true } } },
    }),
    prisma.builder.findMany({ select: { slug: true } }),
    prisma.blogPost.findMany({
      where: { publishStatus: "PUBLISHED" },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const projectUrls = projects.map((p) => ({
    url: `${base}/projects/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const localityUrls = localities.map((l) => ({
    url: `${base}/${l.city.slug}/${l.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const builderUrls = builders.map((b) => ({
    url: `${base}/builders/${b.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const serviceUrls = SERVICES_DATA.map((s) => ({
    url: `${base}/services/${s.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const blogUrls = blogs.map((b) => ({
    url: `${base}/blog/${b.slug}`,
    lastModified: b.updatedAt,
    changeFrequency: "monthly" as const,
    priority: 0.8,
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
