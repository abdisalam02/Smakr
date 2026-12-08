"use client";

import React from "react";
import { getVenueLogo } from "@/lib/venueLogos";

interface VenueBrandLogoProps {
  venueName: string;
  variant: "sheet" | "detail";
  className?: string;
}

/**
 * Renders a venue's verified transparent PNG brand mark in spot headers,
 * sitting in a Warm Oat pill over dark hero scrims and cleanly on desktop panes.
 */
export function VenueBrandLogo({
  venueName,
  variant,
  className = "",
}: VenueBrandLogoProps) {
  const logo = getVenueLogo(venueName);
  if (!logo) return null;

  const isSheet = variant === "sheet";
  const height = isSheet ? logo.sheetHeightPx : logo.detailHeightPx;

  return (
    <span
      className={
        isSheet
          ? `inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FAF7F2]/95 border border-black/10 shadow-sm w-fit max-w-full ${className}`
          : `inline-flex items-center gap-3 w-fit max-w-full dark:bg-[#FAF7F2] dark:px-3 dark:py-1.5 dark:rounded-xl ${className}`
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.src}
        alt={logo.alt}
        style={{ height }}
        className="w-auto max-w-[200px] sm:max-w-[240px] object-contain shrink-0"
      />
      {logo.showNameBeside && (
        <span
          className={`font-display font-bold tracking-tight leading-none truncate ${
            isSheet
              ? "text-[17px] sm:text-[20px] text-[#2B1810]"
              : "text-xl xl:text-2xl text-[#2B1810]"
          }`}
        >
          {venueName}
        </span>
      )}
      <span className="sr-only">{venueName}</span>
    </span>
  );
}
