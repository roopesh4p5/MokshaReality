import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Bengaluru Real Estate Insights, Buying Guides & RERA Updates",
  description:
    "Editorial research on upcoming Bangalore projects, micro-market investment comparisons, NRI buying rules, home loans, and Karnataka RERA verification.",
  path: "/blog",
  imageAlt: "Bengaluru Real Estate Guides & RERA Updates — Moksha Realty",
});

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;

  const posts = await prisma.blogPost.findMany({
    where: {
      publishStatus: "PUBLISHED",
      ...(category ? { category } : {}),
    },
    orderBy: { publishedAt: "desc" },
  });

  const allCategories = await prisma.blogPost.findMany({
    where: { publishStatus: "PUBLISHED" },
    select: { category: true },
    distinct: ["category"],
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Editorial &amp; Research
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          Bengaluru Real Estate Guides &amp; Insights
        </h1>
        <p className="text-sm text-[#5D5850]">
          Objective market intelligence, RERA awareness, and home-buying frameworks curated by Neelima Gupta.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/blog"
          className={`px-4 py-1.5 rounded-full text-xs font-semibold border ${
            !category
              ? "bg-[#121216] text-white border-[#121216]"
              : "bg-white text-[#4A453E] border-[#E6DFD3]"
          }`}
        >
          All Guides
        </Link>
        {allCategories.map((c) => (
          <Link
            key={c.category}
            href={`/blog?category=${encodeURIComponent(c.category)}`}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border ${
              category === c.category
                ? "bg-[#121216] text-white border-[#121216]"
                : "bg-white text-[#4A453E] border-[#E6DFD3]"
            }`}
          >
            {c.category}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="luxury-card rounded-2xl overflow-hidden flex flex-col group"
          >
            <div className="relative h-48 bg-[#1C1C22]">
              <Image
                src={post.coverImage}
                alt={post.title}
                fill
                className="object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6D3B]">
                  {post.category}
                </span>
                <h2 className="font-display text-2xl font-semibold text-[#141418] group-hover:text-[#9D7A42]">
                  {post.title}
                </h2>
                <p className="text-xs text-[#5D5850] line-clamp-3">{post.excerpt}</p>
              </div>
              <div className="pt-3 border-t border-[#F0EAE0] flex items-center justify-between text-[11px] text-[#8A8377]">
                <span>By {post.authorName}</span>
                <span>{post.readTimeMinutes} min read</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
