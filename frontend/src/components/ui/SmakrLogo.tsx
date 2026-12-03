"use client";

import React from "react";
import Link from "next/link";

interface SmakrLogoProps {
  variant?: "solid-orange" | "big-s" | "two-tone";
  className?: string;
}

export default function SmakrLogo({
  variant = "solid-orange",
  className = "",
}: SmakrLogoProps) {
  const boldStrokeStyle: React.CSSProperties = {
    WebkitTextStroke: "0.042em currentColor",
    paintOrder: "stroke fill",
  };

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 group select-none ${className}`}
      aria-label="Smakr Home"
    >
      {/* Variant 1: Uniform All-Caps Burnt Paprika (Default) */}
      {variant === "solid-orange" && (
        <span
          className="font-comico text-base sm:text-[17px] tracking-[0.06em] text-[#e84a27] transition-transform duration-150 group-hover:scale-105"
          style={boldStrokeStyle}
        >
          SMAKR
        </span>
      )}

      {/* Variant 2: Big Orange S with Dark Espresso MAKR */}
      {variant === "big-s" && (
        <span className="font-comico flex items-baseline tracking-[0.06em]">
          <span className="text-xl text-[#e84a27] mr-[1px]" style={boldStrokeStyle}>
            S
          </span>
          <span className="text-base text-[#2B1810] dark:text-neutral-200" style={boldStrokeStyle}>
            MAKR
          </span>
        </span>
      )}

      {/* Variant 3: Two-tone SMA (Orange) + KR (Espresso) */}
      {variant === "two-tone" && (
        <span className="font-comico text-base sm:text-[17px] tracking-[0.06em]">
          <span className="text-[#e84a27]" style={boldStrokeStyle}>
            SMA
          </span>
          <span className="text-[#2B1810] dark:text-neutral-200" style={boldStrokeStyle}>
            KR
          </span>
        </span>
      )}

      {/* Clean Oslo Location Indicator without boxed border */}
      <span className="text-[9px] font-sans font-bold tracking-[0.22em] uppercase text-zinc-400 dark:text-zinc-500">
        OSLO
      </span>
    </Link>
  );
}
