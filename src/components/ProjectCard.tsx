"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  MapPin,
  Heart,
  Scale,
  MessageCircle,
  ArrowUpRight,
  ShieldCheck,
  Clock,
} from "lucide-react";
import {
  PROJECT_STATUS_META,
  RERA_STATUS_LABELS,
  buildProjectWhatsAppUrl,
  safeJsonParse,
} from "@/lib/constants";
import { useUserPreferences } from "./UserPreferencesProvider";
import { ProjectImagePlaceholder } from "./ProjectImagePlaceholder";

export interface ProjectCardData {
  id: string;
  title: string;
  slug: string;
  priceDisplay: string;
  priceQualifier: string;
  configurations: string;
  status: string;
  category: string;
  possessionDate: string | null;
  reraStatus: string;
  reraNumber?: string | null;
  images: string;
  areaMinSqft?: number | null;
  areaMaxSqft?: number | null;
  builder: { name: string; slug: string };
  city: { name: string; slug: string };
  locality: { name: string; slug: string };
}

export function ProjectCard({ project }: { project: ProjectCardData }) {
  const { savedProjectIds, compareProjectIds, toggleSaveProject, toggleCompareProject } =
    useUserPreferences();
  const [limitNotice, setLimitNotice] = useState(false);

  const images = safeJsonParse<string[]>(project.images, []);
  const coverImage = images[0] || null;
  const statusMeta = PROJECT_STATUS_META[project.status] || {
    label: project.status,
    badgeClass: "bg-stone-800 text-white",
  };
  const reraMeta = RERA_STATUS_LABELS[project.reraStatus] || RERA_STATUS_LABELS.PENDING_VERIFICATION;
  const isSaved = savedProjectIds.includes(project.id);
  const isCompared = compareProjectIds.includes(project.id);

  function handleCompare() {
    const res = toggleCompareProject(project.id);
    if (res.limitReached) {
      setLimitNotice(true);
      setTimeout(() => setLimitNotice(false), 2500);
    }
  }

  return (
    <article className="luxury-card rounded-2xl overflow-hidden flex flex-col">
      <div className="relative h-56 w-full bg-[#1C1C22] overflow-hidden group">
        <Link href={`/projects/${project.slug}`} className="block w-full h-full">
          {coverImage ? (
            <Image
              src={coverImage}
              alt={`${project.title} in ${project.locality.name}, ${project.city.name}`}
              fill
              className="object-cover group-hover:scale-105 transition duration-500"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <ProjectImagePlaceholder title={project.title} />
          )}
        </Link>

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide backdrop-blur-sm ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => toggleSaveProject(project.id)}
              aria-label={isSaved ? "Remove from saved" : "Save project"}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
                isSaved
                  ? "bg-[#B78478] border-[#B78478] text-white"
                  : "bg-black/50 border-white/20 text-white hover:bg-black/75"
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleCompare}
              aria-label="Compare project"
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
                isCompared
                  ? "bg-[#C8A46B] border-[#C8A46B] text-[#121216]"
                  : "bg-black/50 border-white/20 text-white hover:bg-black/75"
              }`}
            >
              <Scale className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Price Overlay */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pt-8 pb-3 flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#E7CFA4] font-semibold">
              {project.priceQualifier === "INDICATIVE"
                ? "Indicative Pricing"
                : "Confirmed Price Range"}
            </p>
            <p className="text-white font-semibold text-base sm:text-lg leading-tight">
              {project.priceDisplay}
            </p>
          </div>
        </div>
      </div>

      {limitNotice && (
        <div className="bg-amber-50 text-amber-900 text-xs px-4 py-1.5 border-b border-amber-200">
          You can compare up to 3 projects at once.
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6E685F]">
            <span className="font-semibold uppercase tracking-wider text-[#8A6D3B]">
              {project.builder.name}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${reraMeta.tone}`}
            >
              <ShieldCheck className="w-3 h-3" />
              {project.reraStatus === "VERIFIED" ? "RERA Verified" : "RERA Pending"}
            </span>
          </div>

          <Link href={`/projects/${project.slug}`} className="block group">
            <h3 className="font-display text-xl font-semibold text-[#141418] group-hover:text-[#9D7A42] transition leading-snug">
              {project.title}
            </h3>
          </Link>

          <p className="flex items-center gap-1.5 text-xs text-[#5D5850]">
            <MapPin className="w-3.5 h-3.5 text-[#C8A46B] shrink-0" />
            <Link
              href={`/${project.city.slug}/${project.locality.slug}`}
              className="hover:underline"
            >
              {project.locality.name}, {project.city.name}
            </Link>
          </p>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F0EAE0] text-xs">
            <div>
              <span className="text-[#8A8377] block text-[11px]">Configuration</span>
              <span className="font-semibold text-[#1A1A1F]">{project.configurations}</span>
            </div>
            <div>
              <span className="text-[#8A8377] block text-[11px]">Possession</span>
              <span className="font-semibold text-[#1A1A1F] inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#C8A46B]" />
                {project.possessionDate || "TBA"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Link
            href={`/projects/${project.slug}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E] transition"
          >
            View Details
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A46B]" />
          </Link>
          <a
            href={buildProjectWhatsAppUrl(project.title, project.locality.name)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp enquiry for ${project.title}`}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full border border-[#E6DFD3] bg-[#FAF8F5] text-[#1A1A1F] text-xs font-semibold hover:border-emerald-600 hover:text-emerald-800 transition"
          >
            <MessageCircle className="w-4 h-4 text-emerald-700" />
            WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}
