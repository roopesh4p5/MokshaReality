import React from "react";
import { Building2 } from "lucide-react";

export function ProjectImagePlaceholder({
  title,
  subtitle = "No Photos Uploaded Yet",
  className = "w-full h-full",
}: {
  title?: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div
      className={`bg-gradient-to-br from-[#16161B] via-[#1E1E26] to-[#121216] text-[#FAF8F5] flex flex-col items-center justify-center p-4 text-center select-none ${className}`}
    >
      <div className="w-11 h-11 rounded-2xl border border-[#C8A46B]/40 bg-[#1C1C22] flex items-center justify-center mb-2.5">
        <Building2 className="w-5 h-5 text-[#C8A46B]" />
      </div>
      {title && (
        <p className="font-display text-sm font-semibold text-[#E7CFA4] line-clamp-1 max-w-[220px]">
          {title}
        </p>
      )}
      <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E978B] mt-0.5">
        {subtitle}
      </p>
    </div>
  );
}
