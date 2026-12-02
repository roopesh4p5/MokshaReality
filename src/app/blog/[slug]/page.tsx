import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BRAND } from "@/lib/constants";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { EnquiryForm } from "@/components/EnquiryForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || post.publishStatus !== "PUBLISHED") {
    return { title: "Article Not Found" };
  }
  const baseMeta = buildPageMetadata({
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.coverImage,
    imageAlt: post.title,
    type: "article",
  });

  return {
    ...baseMeta,
    openGraph: {
      ...baseMeta.openGraph,
      type: "article",
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: [post.authorName],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || post.publishStatus !== "PUBLISHED") {
    notFound();
  }

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    url: `${BRAND.siteUrl}/blog/${post.slug}`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${BRAND.siteUrl}/blog/${post.slug}`,
    },
    image: `${BRAND.siteUrl}${post.coverImage}`,
    author: { "@type": "Person", name: post.authorName },
    publisher: {
      "@type": "Organization",
      "@id": `${BRAND.siteUrl}/#organization`,
      name: BRAND.name,
      logo: {
        "@type": "ImageObject",
        url: `${BRAND.siteUrl}/images/hero-luxury-residence.jpg`,
      },
    },
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    inLanguage: "en-IN",
  };

  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
    { name: post.title, url: `/blog/${post.slug}` },
  ]);

  const blocks = post.content.split("\n\n");

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([articleLd, breadcrumbLd]) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-[#6E685F] flex gap-1.5">
        <Link href="/" className="hover:text-[#141418]">Home</Link>
        <span>/</span>
        <Link href="/blog" className="hover:text-[#141418]">Guides</Link>
        <span>/</span>
        <span className="text-[#141418] truncate">{post.title}</span>
      </nav>

      <header className="space-y-4">
        <span className="text-xs uppercase tracking-[0.2em] font-semibold text-[#8A6D3B]">
          {post.category}
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418] leading-tight">
          {post.title}
        </h1>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#6E685F]">
          <span>By <strong className="text-[#141418]">{post.authorName}</strong></span>
          <span>·</span>
          <span>{post.publishedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
          <span>·</span>
          <span>{post.readTimeMinutes} min read</span>
        </div>
      </header>

      <div className="relative h-64 sm:h-96 rounded-3xl overflow-hidden bg-[#1C1C22]">
        <Image
          src={post.coverImage}
          alt={post.title}
          fill
          priority
          className="object-cover"
        />
      </div>

      <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-10 space-y-4 text-[#2A292E] leading-relaxed text-sm sm:text-base">
        {blocks.map((block, i) => {
          if (block.startsWith("### ")) {
            return (
              <h2 key={i} className="font-display text-2xl sm:text-3xl font-semibold text-[#141418] pt-3">
                {block.replace("### ", "")}
              </h2>
            );
          }
          if (block.includes("\n- ") || block.startsWith("- ")) {
            const lines = block.split("\n").filter((l) => l.startsWith("- "));
            return (
              <ul key={i} className="list-disc pl-5 space-y-1.5">
                {lines.map((line, idx) => (
                  <li key={idx}>{line.replace(/^- /, "").replace(/\*\*/g, "")}</li>
                ))}
              </ul>
            );
          }
          return <p key={i}>{block.replace(/\*\*/g, "")}</p>;
        })}
      </div>

      <EnquiryForm
        title="Discuss This Topic With Neelima Gupta"
        source="BLOG_ARTICLE"
        sourcePage={`/blog/${post.slug}`}
      />
    </article>
  );
}
