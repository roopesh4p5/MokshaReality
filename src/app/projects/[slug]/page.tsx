import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Building2,
  Calendar,
  Maximize2,
  Layers,
  AlertCircle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  BRAND,
  CATEGORY_LABELS,
  PROJECT_STATUS_META,
  RERA_STATUS_LABELS,
  safeJsonParse,
} from "@/lib/constants";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProjectJsonLd,
} from "@/lib/seo";
import { ProjectDetailActions } from "@/components/ProjectDetailActions";
import { BengaluruMapLibre } from "@/components/BengaluruMapLibre";
import { EnquiryForm } from "@/components/EnquiryForm";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectImagePlaceholder } from "@/components/ProjectImagePlaceholder";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await prisma.project.findUnique({
    where: { slug },
    include: { builder: true, city: true, locality: true },
  });

  if (!project || project.publishStatus !== "PUBLISHED") {
    return { title: "Project Not Found" };
  }

  const images = safeJsonParse<string[]>(project.images, []);
  const title =
    project.seoTitle ||
    `${project.title} in ${project.locality.name}, ${project.city.name} | ${BRAND.name}`;
  const description =
    project.seoDescription ||
    `${project.title} by ${project.builder.name} in ${project.locality.name}, ${project.city.name}. ${project.configurations}, ${project.priceDisplay}.`;

  return buildPageMetadata({
    title,
    description,
    path: `/projects/${project.slug}`,
    image: images[0] || "/images/hero-luxury-residence.jpg",
    imageAlt: `${project.title} in ${project.locality.name}, ${project.city.name}`,
    keywords: [
      project.title,
      `${project.title} ${project.locality.name}`,
      `${project.builder.name} ${project.locality.name}`,
      `flats in ${project.locality.name}`,
      `${project.locality.name} ${project.city.name} real estate`,
    ],
  });
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await prisma.project.findUnique({
    where: { slug },
    include: { builder: true, city: true, locality: true },
  });

  if (!project || project.publishStatus !== "PUBLISHED") {
    notFound();
  }

  const similarProjects = await prisma.project.findMany({
    where: {
      publishStatus: "PUBLISHED",
      cityId: project.cityId,
      id: { not: project.id },
    },
    include: {
      builder: { select: { name: true, slug: true } },
      city: { select: { name: true, slug: true } },
      locality: { select: { name: true, slug: true } },
    },
    take: 3,
  });

  const images = safeJsonParse<string[]>(project.images, []);
  const highlights = safeJsonParse<string[]>(project.highlights, []);
  const amenities = safeJsonParse<string[]>(project.amenities, []);
  const floorPlans = safeJsonParse<
    { title: string; config: string; areaSqft: string; priceNote: string; image: string }[]
  >(project.floorPlans, []);
  const landmarks = safeJsonParse<
    { name: string; category: string; distance: string }[]
  >(project.nearbyLandmarks, []);

  const statusMeta = PROJECT_STATUS_META[project.status] || {
    label: project.status,
    badgeClass: "bg-stone-800 text-white",
  };
  const reraMeta =
    RERA_STATUS_LABELS[project.reraStatus] || RERA_STATUS_LABELS.PENDING_VERIFICATION;

  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: project.city.name, url: `/${project.city.slug}` },
    { name: project.locality.name, url: `/${project.city.slug}/${project.locality.slug}` },
    { name: project.title, url: `/projects/${project.slug}` },
  ]);

  const listingLd = buildProjectJsonLd(project, images, amenities);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbLd, listingLd]) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6E685F] flex flex-wrap gap-1.5">
        <Link href="/" className="hover:text-[#141418]">Home</Link>
        <span>/</span>
        <Link href={`/${project.city.slug}`} className="hover:text-[#141418]">
          {project.city.name}
        </Link>
        <span>/</span>
        <Link
          href={`/${project.city.slug}/${project.locality.slug}`}
          className="hover:text-[#141418]"
        >
          {project.locality.name}
        </Link>
        <span>/</span>
        <span className="text-[#141418] font-medium">{project.title}</span>
      </nav>

      {/* Header & Gallery */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#F3EFE8] text-[#4A453E] border border-[#E6DFD3]">
                {CATEGORY_LABELS[project.category] || project.category}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${reraMeta.tone}`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {reraMeta.label}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
              {project.title}
            </h1>

            <p className="text-sm text-[#5D5850] flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                By{" "}
                <Link
                  href={`/builders/${project.builder.slug}`}
                  className="font-semibold text-[#8A6D3B] hover:underline"
                >
                  {project.builder.name}
                </Link>
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-[#C8A46B]" />
                {project.address}
              </span>
            </p>
          </div>

          <div className="bg-[#121216] text-[#FAF8F5] rounded-2xl px-5 py-4 shrink-0 border border-[#C8A46B]/40">
            <span className="text-[11px] uppercase tracking-widest text-[#E7CFA4] block">
              {project.priceQualifier === "INDICATIVE"
                ? "Indicative Launch Pricing"
                : "Confirmed Developer Pricing"}
            </span>
            <span className="font-display text-2xl sm:text-3xl font-semibold text-white">
              {project.priceDisplay}
            </span>
          </div>
        </div>

        {/* Action Bar */}
        <ProjectDetailActions
          projectId={project.id}
          projectTitle={project.title}
          localityName={project.locality.name}
          cityName={project.city.name}
          brochureUrl={project.brochureUrl || `/api/brochure/${project.slug}`}
        />

        {/* Photo Gallery */}
        {images.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 relative h-72 sm:h-[420px] rounded-2xl overflow-hidden bg-[#1C1C22]">
              <Image
                src={images[0]}
                alt={project.title}
                fill
                priority
                className="object-cover"
              />
            </div>
            <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
              {(images.slice(1, 3).length > 0 ? images.slice(1, 3) : [images[0]]).map(
                (img, idx) => (
                  <div
                    key={idx}
                    className="relative h-40 lg:h-[202px] rounded-2xl overflow-hidden bg-[#1C1C22]"
                  >
                    <Image
                      src={img}
                      alt={`${project.title} gallery view ${idx + 2}`}
                      fill
                      className="object-cover"
                    />
                  </div>
                )
              )}
            </div>
          </div>
        ) : (
          <div className="h-64 sm:h-80 rounded-2xl overflow-hidden border border-[#E6DFD3]">
            <ProjectImagePlaceholder
              title={project.title}
              subtitle="Project Photos Coming Soon"
            />
          </div>
        )}
      </div>

      {/* Main Content + Sticky Enquiry Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-10">
          {/* Quick Specs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: Building2, label: "Configurations", value: project.configurations },
              {
                icon: Maximize2,
                label: "Unit Area Range",
                value:
                  project.areaMinSqft && project.areaMaxSqft
                    ? `${project.areaMinSqft}–${project.areaMaxSqft} sq.ft`
                    : "On Request",
              },
              {
                icon: Calendar,
                label: "Expected Possession",
                value: project.possessionDate || "To be announced",
              },
              {
                icon: Layers,
                label: "Land / Scale",
                value: [project.totalLandArea, project.unitsCount ? `${project.unitsCount} Units` : null]
                  .filter(Boolean)
                  .join(" · ") || "Curated Enclave",
              },
            ].map((spec) => {
              const Icon = spec.icon;
              return (
                <div
                  key={spec.label}
                  className="bg-white border border-[#E6DFD3] rounded-2xl p-4 space-y-1.5"
                >
                  <Icon className="w-4 h-4 text-[#C8A46B]" />
                  <span className="text-[11px] uppercase tracking-wider text-[#8A8377] block">
                    {spec.label}
                  </span>
                  <span className="font-semibold text-sm text-[#141418] block">
                    {spec.value}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Overview & Highlights */}
          <section className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141418]">
              Project Overview
            </h2>
            <p className="text-sm sm:text-base text-[#3A3732] leading-relaxed">
              {project.description}
            </p>
            {highlights.length > 0 && (
              <div className="pt-2 space-y-2.5">
                <h3 className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                  Key Highlights
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-sm text-[#2A292E]">
                      <CheckCircle2 className="w-4 h-4 text-[#C8A46B] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* RERA & Price Verification Box */}
          <section className="bg-[#F3EFE8] border border-[#C8A46B]/50 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display text-2xl font-semibold text-[#141418] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#8A6D3B]" />
                Project RERA &amp; Pricing Verification
              </h2>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${reraMeta.tone}`}>
                {reraMeta.label}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-white border border-[#E6DFD3] rounded-xl p-4">
              <div>
                <span className="text-[#8A8377] block">Project RERA Number</span>
                <span className="font-mono font-semibold text-[#141418] break-all">
                  {project.reraNumber || "Awaiting State RERA Allotment"}
                </span>
              </div>
              <div>
                <span className="text-[#8A8377] block">Verification Source</span>
                <span className="font-medium text-[#141418]">
                  {project.reraSource || "Developer Fact Sheet"}
                </span>
              </div>
              <div>
                <span className="text-[#8A8377] block">Last Verified</span>
                <span className="font-medium text-[#141418]">
                  {project.reraLastChecked
                    ? project.reraLastChecked.toLocaleDateString("en-IN")
                    : "Pending"}
                </span>
              </div>
            </div>

            <p className="flex items-start gap-2 text-xs text-[#5D5850]">
              <AlertCircle className="w-4 h-4 text-[#8A6D3B] shrink-0 mt-0.5" />
              <span>
                Note: The project RERA details above are distinct from Neelima Gupta&apos;s Karnataka Agent RERA ({BRAND.agentRera}).
                {project.priceQualifier === "INDICATIVE" &&
                  " Indicative pre-launch figures are subject to developer revision upon formal RERA launch."}
              </span>
            </p>
          </section>

          {/* Floor Plans */}
          {floorPlans.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141418]">
                Configurations &amp; Floor Plan Guide
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {floorPlans.map((fp, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden"
                  >
                    <div className="relative h-44 bg-[#1C1C22]">
                      {fp.image || images[0] ? (
                        <Image
                          src={fp.image || images[0]}
                          alt={fp.title}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <ProjectImagePlaceholder title={fp.title} subtitle={fp.config} />
                      )}
                    </div>
                    <div className="p-4 space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6D3B]">
                        {fp.config}
                      </span>
                      <h3 className="font-display text-xl font-semibold text-[#141418]">
                        {fp.title}
                      </h3>
                      <p className="text-xs text-[#5D5850]">{fp.areaSqft}</p>
                      <p className="text-sm font-semibold text-[#141418] pt-1">{fp.priceNote}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Amenities */}
          {amenities.length > 0 && (
            <section className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141418]">
                Amenities &amp; Lifestyle
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {amenities.map((a) => (
                  <span
                    key={a}
                    className="px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs sm:text-sm font-medium text-[#1A1A1F]"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Location & Landmarks */}
          <section className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141418]">
                Location &amp; Nearby Landmarks
              </h2>
              <p className="text-xs text-[#5D5850] mt-1">{project.address}</p>
            </div>

            <BengaluruMapLibre projects={[project]} singleProjectMode />

            {landmarks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {landmarks.map((l) => (
                  <div
                    key={l.name}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-sm"
                  >
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#8A6D3B] font-semibold block">
                        {l.category}
                      </span>
                      <span className="font-medium text-[#141418]">{l.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-[#4A453E] bg-white px-2.5 py-1 rounded-full border border-[#E6DFD3]">
                      {l.distance}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Enquiry Sidebar */}
        <aside id="project-enquiry" className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
          <EnquiryForm
            projectId={project.id}
            projectName={project.title}
            defaultCity={project.city.name}
            defaultLocality={project.locality.name}
            source="PROJECT_PAGE"
            sourcePage={`/projects/${project.slug}`}
            title={`Enquire for ${project.title}`}
            subtitle="Receive the official cost sheet, floor plan dossier, and priority unit availability."
            compact
          />
        </aside>
      </div>

      {/* Similar Projects */}
      {similarProjects.length > 0 && (
        <section className="pt-8 border-t border-[#E6DFD3] space-y-6">
          <h2 className="font-display text-3xl font-semibold text-[#141418]">
            Similar Curated Projects in {project.city.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {similarProjects.map((sp) => (
              <ProjectCard key={sp.id} project={sp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
