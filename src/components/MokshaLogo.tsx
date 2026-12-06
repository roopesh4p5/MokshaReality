import React from "react";

interface MokshaLogoProps {
  variant?: "light" | "dark";
  compact?: boolean;
}

export function MokshaLogo({ variant = "dark", compact = false }: MokshaLogoProps) {
  const titleColor = variant === "light" ? "text-[#FAF8F5]" : "text-[#141418]";
  const subColor = variant === "light" ? "text-[#C8A46B]" : "text-[#8A6D3B]";

  return (
    <span className="inline-flex items-center gap-2 sm:gap-3 select-none min-w-0">
      {/* Circular geometric mark inspired by the visiting card */}
      <svg
        width="40"
        height="40"
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${compact ? "w-8 h-8" : "w-8 h-8 sm:w-10 sm:h-10"}`}
      >
        <circle
          cx="22"
          cy="22"
          r="20"
          fill={variant === "light" ? "#1C1C22" : "#141418"}
          stroke="#C8A46B"
          strokeWidth="1.5"
        />
        <circle
          cx="22"
          cy="22"
          r="16.5"
          stroke="#B78478"
          strokeOpacity="0.45"
          strokeWidth="0.75"
        />
        <path
          d="M12.5 30V15.5L22 24.5L31.5 15.5V30"
          stroke="#C8A46B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 30V23.5L22 27.5L26.5 23.5V30"
          stroke="#E7CFA4"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="flex flex-col leading-none min-w-0">
        <span
          className={`font-display font-semibold uppercase whitespace-nowrap ${
            compact
              ? "text-[15px] tracking-[0.06em]"
              : "text-base sm:text-xl lg:text-2xl tracking-[0.08em] sm:tracking-[0.12em]"
          } ${titleColor}`}
        >
          Moksha Realty
        </span>
        {!compact && (
          <span
            className={`hidden sm:block text-[9px] lg:text-[10px] tracking-[0.16em] lg:tracking-[0.2em] uppercase font-medium mt-0.5 whitespace-nowrap ${subColor}`}
          >
            Luxury Real Estate · Bengaluru
          </span>
        )}
      </span>
    </span>
  );
}
