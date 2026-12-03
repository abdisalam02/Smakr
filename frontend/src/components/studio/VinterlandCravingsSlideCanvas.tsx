"use client";

import React from "react";
import { ArrowRight, MapPin, Star } from "lucide-react";
import { comico } from "@/lib/fonts";
import type { StoryAspectId } from "@/components/studio/CarouselStoryDeck";

export interface VinterlandSpot {
  id: string;
  slide: 2 | 3;
  peekSide: "left" | "right";
  tag: string;
  name: string;
  area: string;
  address: string;
  price?: string;
  rating?: string;
  dish: string;
  cutoutSrc: string;
}

/**
 * Modular 5-spot winter carousel lineup (verified menus, prices & Oslo addresses).
 * Swap spot #5 cleanly with Cocoa Café:
 * { id: "cocoa-cafe", slide: 3, peekSide: "left", tag: "WINTER WARMER", name: "Cocoa Café", area: "Grünerløkka", address: "Toftes gate 48A", rating: "4.4", price: "70 kr", dish: "Signature Hot Cocoa", cutoutSrc: "/icons/food/hot_cocoa.webp" }
 */
export const VINTERLAND_SPOTS: VinterlandSpot[] = [
  {
    id: "palate",
    slide: 2,
    peekSide: "right",
    tag: "VINK PICK",
    name: "Palate",
    area: "Bjørvika",
    address: "Dronning Eufemias gt. 23",
    price: "99 kr",
    dish: "Crispy Rosemary Fries",
    cutoutSrc: "/icons/food/fries.webp",
  },
  {
    id: "haralds-vaffel",
    slide: 2,
    peekSide: "left",
    tag: "OSLO CLASSIC",
    name: "Haralds Vaffel",
    area: "Grünerløkka",
    address: "Olaf Ryes plass 3",
    rating: "4.6",
    price: "99 kr",
    dish: "Classic Brunost Waffle",
    cutoutSrc: "/icons/food/waffle.webp",
  },
  {
    id: "korndokki",
    slide: 2,
    peekSide: "right",
    tag: "FRIED TO ORDER",
    name: "KornDoKKi",
    area: "Mathallen",
    address: "Vulkan 5",
    rating: "4.6",
    price: "99 kr",
    dish: "Sausage & Half-Half Corndog",
    cutoutSrc: "/icons/food/korean_corndog.webp",
  },
  {
    id: "creperie-de-mari",
    slide: 3,
    peekSide: "right",
    tag: "COZY INDOORS",
    name: "Crêperie de Mari",
    area: "Grünerløkka",
    address: "Thorvald Meyers gt. 67",
    rating: "4.5",
    price: "135 kr",
    dish: "Nutella & Strawberry Crêpe",
    cutoutSrc: "/icons/food/crepe.webp",
  },
  {
    id: "chaiwala",
    slide: 3,
    peekSide: "left",
    tag: "WINTER WARMER",
    name: "Chaiwala",
    area: "Grønland",
    address: "Smalgangen 14",
    rating: "4.7",
    price: "55 kr",
    dish: "Slow-Brewed Karak Masala Chai",
    cutoutSrc: "/icons/food/masala_chai.webp",
  },
];

const SANS_STACK =
  'var(--font-jakarta), "Plus Jakarta Sans", var(--font-dmsans), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const WORDMARK_STYLE: React.CSSProperties = {
  fontFamily: `${comico.style.fontFamily}, sans-serif`,
  fontSize: 48,
  color: "#e84a27",
  letterSpacing: "0.06em",
  lineHeight: 1,
  WebkitTextStroke: "0.042em currentColor",
  paintOrder: "stroke fill",
};

function getHeight(aspect: StoryAspectId): number {
  if (aspect === "9:16") return 1920;
  if (aspect === "3:4") return 1440;
  if (aspect === "1:1") return 1080;
  return 1350;
}

function CrystalSnowflake({
  left,
  top,
  size,
  opacity,
  rotate = 0,
  tint = "#FFFFFF",
  edge = "#93C5FD",
}: {
  left: number;
  top: number;
  size: number;
  opacity: number;
  rotate?: number;
  tint?: string;
  edge?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      style={{
        position: "absolute",
        left,
        top,
        opacity,
        transform: `rotate(${rotate}deg)`,
        pointerEvents: "none",
      }}
    >
      <g stroke={edge} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.55">
        <path d="M16 2.5V29.5" />
        <path d="M4.3 9.25L27.7 22.75" />
        <path d="M27.7 9.25L4.3 22.75" />
        <path d="M12.5 6.2L16 9.2L19.5 6.2" />
        <path d="M12.5 25.8L16 22.8L19.5 25.8" />
      </g>
      <g stroke={tint} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 2.5V29.5" />
        <path d="M4.3 9.25L27.7 22.75" />
        <path d="M27.7 9.25L4.3 22.75" />
        <path d="M12.5 6.2L16 9.2L19.5 6.2" />
        <path d="M12.5 25.8L16 22.8L19.5 25.8" />
        <path d="M6.8 14L10.3 12.6L9.4 8.9" />
        <path d="M25.2 18L21.7 19.4L22.6 23.1" />
        <path d="M22.6 8.9L21.7 12.6L25.2 14" />
        <path d="M9.4 23.1L10.3 19.4L6.8 18" />
      </g>
    </svg>
  );
}

function SettledSnowWordmark({
  fontSize = 44,
  outlineColor = "#FAF7F2",
}: {
  fontSize?: number;
  outlineColor?: string;
}) {
  const capW = Math.round(fontSize * 3.15);
  return (
    <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <svg
        aria-hidden="true"
        width={capW}
        height={18}
        viewBox="0 0 132 18"
        fill="none"
        style={{
          position: "absolute",
          top: -8,
          left: -4,
          zIndex: 3,
          pointerEvents: "none",
        }}
      >
        <path
          d="M6 12C14 5 29 4 42 8C54 3 74 3 88 8C101 4 117 5 126 12C116 14 103 11 90 13C76 11 58 14 43 12C29 14 16 12 6 12Z"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          ...WORDMARK_STYLE,
          fontSize,
          position: "relative",
          zIndex: 2,
          filter: `drop-shadow(2px 0 0 ${outlineColor}) drop-shadow(-2px 0 0 ${outlineColor}) drop-shadow(0 2px 0 ${outlineColor}) drop-shadow(0 -2px 0 ${outlineColor})`,
        }}
      >
        SMAKR
      </span>
    </div>
  );
}

function SlideDotsFooter({
  activeIndex,
  rightText,
  dark = false,
  align = "left",
}: {
  activeIndex: 1 | 2 | 3;
  rightText?: string;
  dark?: boolean;
  align?: "left" | "right";
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: align === "right" ? "flex-end" : "space-between",
        width: "100%",
      }}
    >
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        {[1, 2, 3].map((dot) => {
          const isActive = dot === activeIndex;
          return (
            <span
              key={dot}
              style={{
                width: isActive ? 30 : 9,
                height: 9,
                borderRadius: 999,
                background: isActive
                  ? "#E84A27"
                  : dark
                    ? "rgba(250, 247, 242, 0.45)"
                    : "rgba(24, 22, 21, 0.2)",
              }}
            />
          );
        })}
        {rightText ? (
          <span
            style={{
              marginLeft: 10,
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: "0.02em",
              color: dark ? "#FAF7F2" : "#2B1810",
              background: dark ? "rgba(24, 22, 21, 0.65)" : "rgba(24, 22, 21, 0.06)",
              padding: "6px 14px",
              borderRadius: 999,
              border: dark ? "1px solid rgba(250, 247, 242, 0.24)" : "1px solid rgba(24, 22, 21, 0.08)",
            }}
          >
            {rightText}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function AtlasPeepCell({
  slot,
  height,
  flipX = false,
  dim,
  style,
}: {
  slot: number;
  height: number;
  flipX?: boolean;
  dim?: number;
  style?: React.CSSProperties;
}) {
  const cols = 8;
  const cellW = 240;
  const cellH = 324;
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  const scale = height / cellH;
  const width = Math.round(cellW * scale);

  return (
    <div
      style={{
        width,
        height,
        overflow: "hidden",
        position: "relative",
        transform: flipX ? "scaleX(-1)" : undefined,
        transformOrigin: "center center",
        filter: dim ? `brightness(${dim})` : undefined,
        pointerEvents: "none",
        ...style,
      }}
    >
      <img
        src="/boot/peeps-atlas-baked.webp"
        alt=""
        style={{
          position: "absolute",
          width: Math.round(1920 * scale),
          height: Math.round(1944 * scale),
          left: -Math.round(col * cellW * scale),
          top: -Math.round(row * cellH * scale),
          maxWidth: "none",
          display: "block",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

type WorldSpriteItem =
  | {
      id: string;
      kind: "svg";
      src: string;
      left: number;
      bottomY: number;
      height: number;
      flipX?: boolean;
      dim?: number;
      z: number;
    }
  | {
      id: string;
      kind: "atlas";
      slot: number;
      left: number;
      bottomY: number;
      height: number;
      flipX?: boolean;
      dim?: number;
      z: number;
    };

function VinterlandSlideOne({ aspect }: { aspect: StoryAspectId }) {
  const h = getHeight(aspect);
  const is34 = aspect === "3:4";
  const is916 = aspect === "9:16";
  const is11 = aspect === "1:1";

  const sceneTop = is916 ? 150 : is34 ? 0 : is11 ? -145 : -52;
  // Compact top Warm Oat fade sized ~40% smaller — just enough for SMAKR logo + hairline
  const topFadeH = is916 ? 250 : is11 ? 145 : is34 ? 200 : 185;
  const botFadeH = is916 ? 330 : is11 ? 215 : is34 ? 255 : 240;

  // Raining snowflakes across night sky, giant wheel, Christmas tree, and snowy stall eaves
  const skyFlakes = [
    { left: 54, top: topFadeH - 10, size: 28, opacity: 0.85, rotate: 14 },
    { left: 172, top: topFadeH + 54, size: 20, opacity: 0.72, rotate: 32 },
    { left: 284, top: topFadeH + 18, size: 24, opacity: 0.78, rotate: -10 },
    { left: 410, top: topFadeH + 64, size: 18, opacity: 0.66, rotate: 22 },
    { left: 538, top: topFadeH + 16, size: 22, opacity: 0.74, rotate: 12 },
    { left: 722, top: topFadeH + 40, size: 26, opacity: 0.82, rotate: -16 },
    { left: 856, top: topFadeH - 6, size: 30, opacity: 0.86, rotate: -24 },
    { left: 974, top: topFadeH + 60, size: 22, opacity: 0.72, rotate: 26 },
    { left: 94, top: topFadeH + 178, size: 24, opacity: 0.74, rotate: -12 },
    { left: 236, top: topFadeH + 216, size: 17, opacity: 0.62, rotate: 40 },
    { left: 378, top: topFadeH + 168, size: 20, opacity: 0.68, rotate: 15 },
    { left: 616, top: topFadeH + 188, size: 22, opacity: 0.72, rotate: -22 },
    { left: 794, top: topFadeH + 162, size: 26, opacity: 0.78, rotate: 18 },
    { left: 942, top: topFadeH + 212, size: 19, opacity: 0.65, rotate: -28 },
    { left: 68, top: topFadeH + 320, size: 20, opacity: 0.62, rotate: 8 },
    { left: 992, top: topFadeH + 314, size: 22, opacity: 0.64, rotate: -14 },
  ];

  const snowDots = [
    { left: 128, top: topFadeH + 16, size: 7, opacity: 0.78 },
    { left: 342, top: topFadeH + 44, size: 5, opacity: 0.68 },
    { left: 486, top: topFadeH + 92, size: 6, opacity: 0.72 },
    { left: 656, top: topFadeH + 68, size: 7, opacity: 0.75 },
    { left: 912, top: topFadeH + 32, size: 6, opacity: 0.74 },
    { left: 148, top: topFadeH + 248, size: 6, opacity: 0.62 },
    { left: 454, top: topFadeH + 264, size: 5, opacity: 0.58 },
    { left: 896, top: topFadeH + 256, size: 7, opacity: 0.64 },
  ];

  // Organically scattered, non-uniform Open Peeps winter crowd (varied depths, heights & clusters —
  // never neat parallel lines, and capped strictly smaller than foreground hero Rudolf)
  const crowdPeeps: WorldSpriteItem[] = [
    // Far market corridor clusters (staggered depths 858..906, heights 96..118)
    { id: "c-f1", kind: "atlas", slot: 0, left: 406, bottomY: 868, height: 98, dim: 0.88, z: 4 },
    { id: "c-f2", kind: "atlas", slot: 1, left: 454, bottomY: 882, height: 106, flipX: true, dim: 0.88, z: 5 },
    { id: "c-f3", kind: "atlas", slot: 11, left: 536, bottomY: 862, height: 96, dim: 0.88, z: 4 },
    { id: "c-f4", kind: "atlas", slot: 20, left: 582, bottomY: 890, height: 112, flipX: true, dim: 0.89, z: 5 },
    { id: "c-f5", kind: "svg", src: "/mascot/crowd-turban.svg", left: 368, bottomY: 916, height: 118, dim: 0.9, z: 6 },
    // Upper-mid irregular browsing groups (depths 922..986, heights 120..146)
    { id: "c-m1", kind: "atlas", slot: 13, left: 434, bottomY: 940, height: 126, dim: 0.91, z: 7 },
    { id: "c-m2", kind: "atlas", slot: 19, left: 504, bottomY: 924, height: 120, flipX: true, dim: 0.91, z: 6 },
    { id: "c-m3", kind: "svg", src: "/mascot/crowd-norwegian.svg", left: 618, bottomY: 938, height: 128, flipX: true, dim: 0.91, z: 7 },
    { id: "c-m4", kind: "svg", src: "/mascot/crowd-coffee-tired.svg", left: 312, bottomY: 974, height: 142, dim: 0.93, z: 8 },
    { id: "c-m5", kind: "atlas", slot: 24, left: 386, bottomY: 992, height: 146, flipX: true, dim: 0.93, z: 8 },
    { id: "c-m6", kind: "svg", src: "/mascot/crowd-shaved-suspicious.svg", left: 556, bottomY: 978, height: 138, dim: 0.93, z: 8 },
    { id: "c-m7", kind: "atlas", slot: 34, left: 668, bottomY: 998, height: 148, flipX: true, dim: 0.94, z: 8 },
    // Mid-alley lively clusters (depths 1018..1105, heights 152..182)
    { id: "c-n1", kind: "atlas", slot: 12, left: 256, bottomY: 1044, height: 162, dim: 0.95, z: 9 },
    { id: "c-n2", kind: "svg", src: "/mascot/crowd-cable.svg", left: 468, bottomY: 1036, height: 158, dim: 0.95, z: 9 },
    { id: "c-n3", kind: "atlas", slot: 32, left: 598, bottomY: 1068, height: 170, flipX: true, dim: 0.95, z: 10 },
    { id: "c-n4", kind: "svg", src: "/mascot/crowd-coat-shades.svg", left: 726, bottomY: 1052, height: 164, flipX: true, dim: 0.95, z: 9 },
    { id: "c-n5", kind: "svg", src: "/mascot/crowd-parka-beanie.svg", left: 316, bottomY: 1126, height: 182, flipX: true, dim: 0.96, z: 10 },
    { id: "c-n6", kind: "atlas", slot: 47, left: 416, bottomY: 1112, height: 182, dim: 0.96, z: 11 },
    { id: "c-n7", kind: "svg", src: "/mascot/crowd-scarf.svg", left: 522, bottomY: 1102, height: 174, flipX: true, dim: 0.96, z: 10 },
    { id: "c-n8", kind: "atlas", slot: 28, left: 662, bottomY: 1118, height: 180, flipX: true, dim: 0.96, z: 11 },
    // Closest crowd behind bottom blur (varied organic bottomY 1176..1252, compact heights 184..210 < Rudolf!)
    { id: "c-b1", kind: "svg", src: "/mascot/crowd-hoodie-paprika.svg", left: 168, bottomY: 1196, height: 194, z: 12 },
    { id: "c-b2", kind: "atlas", slot: 17, left: 274, bottomY: 1228, height: 204, flipX: true, z: 13 },
    { id: "c-b3", kind: "svg", src: "/mascot/crowd-norwegian.svg", left: 378, bottomY: 1188, height: 190, flipX: true, z: 12 },
    { id: "c-b4", kind: "atlas", slot: 38, left: 468, bottomY: 1240, height: 206, flipX: true, z: 14 },
    { id: "c-b5", kind: "svg", src: "/mascot/crowd-coffee-tired.svg", left: 586, bottomY: 1204, height: 196, flipX: true, z: 13 },
    { id: "c-b6", kind: "svg", src: "/mascot/crowd-shaved-suspicious.svg", left: 702, bottomY: 1246, height: 204, z: 14 },
    { id: "c-b7", kind: "atlas", slot: 1, left: 786, bottomY: 1192, height: 188, flipX: true, z: 12 },
  ];

  const heroHeight = is916 ? 356 : is11 ? 278 : is34 ? 336 : 322;
  const heroBottom = is916 ? 68 : is11 ? 12 : 18;

  return (
    <div
      style={{
        width: 1080,
        height: h,
        position: "relative",
        fontFamily: SANS_STACK,
        color: "#181615",
        background: "#FAF7F2",
        overflow: "hidden",
      }}
    >
      {/* 1080x1440 World Container locking SVG Spikersuppa backdrop & 5-row Open Peeps crowd */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: sceneTop,
          width: 1080,
          height: 1440,
        }}
      >
        <img
          src="/ad-slides/vinterland-spikersuppa-bg.svg"
          alt="Jul i Vinterland Spikersuppa vector scene"
          style={{
            position: "absolute",
            inset: 0,
            width: 1080,
            height: 1440,
            display: "block",
          }}
        />

        {/* 5-row packed Open Peeps winter crowd behind the bottom blur */}
        {crowdPeeps.map((peep) =>
          peep.kind === "svg" ? (
            <img
              key={peep.id}
              src={peep.src}
              alt=""
              style={{
                position: "absolute",
                left: peep.left,
                top: peep.bottomY - peep.height,
                height: peep.height,
                width: "auto",
                objectFit: "contain",
                zIndex: peep.z,
                transform: peep.flipX ? "scaleX(-1)" : undefined,
                filter: peep.dim ? `brightness(${peep.dim})` : undefined,
                pointerEvents: "none",
              }}
            />
          ) : (
            <AtlasPeepCell
              key={peep.id}
              slot={peep.slot}
              height={peep.height}
              flipX={peep.flipX}
              dim={peep.dim}
              style={{
                position: "absolute",
                left: peep.left,
                top: peep.bottomY - peep.height,
                zIndex: peep.z,
              }}
            />
          )
        )}
      </div>

      {/* Geometric snow crystals & soft snow dots raining across the market scene */}
      <div style={{ position: "absolute", inset: 0, zIndex: 19, pointerEvents: "none" }}>
        {skyFlakes.map((f, idx) => (
          <CrystalSnowflake key={`fl-${idx}`} {...f} />
        ))}
        {snowDots.map((d, idx) => (
          <span
            key={`dt-${idx}`}
            style={{
              position: "absolute",
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              borderRadius: "50%",
              background: "#FFFFFF",
              opacity: d.opacity,
            }}
          />
        ))}
      </div>

      {/* COMPACT TOP WARM OAT FADE FRAME (~40% reduced height, framing only SMAKR logo) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: topFadeH,
          background:
            "linear-gradient(180deg, rgba(250,247,242,1) 0%, rgba(250,247,242,0.98) 46%, rgba(250,247,242,0.72) 72%, rgba(250,247,242,0) 100%)",
          zIndex: 20,
          pointerEvents: "none",
        }}
      />

      {/* SOLO TOP SMAKR WORDMARK */}
      <div
        style={{
          position: "relative",
          zIndex: 25,
          padding: `${is916 ? 78 : is11 ? 24 : is34 ? 38 : 34}px 56px 0 56px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <SettledSnowWordmark fontSize={is916 ? 56 : is11 ? 44 : 50} outlineColor="#FFFFFF" />
        <div
          aria-hidden="true"
          style={{
            width: 84,
            height: 3.5,
            borderRadius: 999,
            background: "#E84A27",
            marginTop: 8,
          }}
        />
      </div>

      {/* BOTTOM WARM OAT ATMOSPHERIC FADE APRON (hides crowd cleanly behind hero mascot) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: botFadeH,
          background:
            "linear-gradient(0deg, rgba(250,247,242,1) 0%, rgba(250,247,242,0.98) 48%, rgba(250,247,242,0.78) 74%, rgba(250,247,242,0) 100%)",
          zIndex: 20,
          pointerEvents: "none",
        }}
      />

      {/* SOLO HERO RUDOLF MASCOT STANDING IN FRONT OF BOTTOM BLUR + SKETCHY SPEECH BUBBLE */}
      <img
        src="/mascot/smakr-rudolf-pointing.svg"
        alt="Smakr Nordic Rudolf mascot"
        style={{
          position: "absolute",
          left: is11 ? 34 : 42,
          bottom: heroBottom,
          height: heroHeight,
          width: "auto",
          objectFit: "contain",
          zIndex: 26,
          pointerEvents: "none",
          filter: "drop-shadow(0 16px 28px rgba(24, 22, 21, 0.16))",
        }}
      />

      {/* Inspo-Matched Organic Pill Speech Bubble beside Rudolf (variable ink weight + sweeping tail + inner corner pen highlights) */}
      <div
        style={{
          position: "absolute",
          left: is11 ? 256 : 292,
          bottom: is916 ? 128 : is11 ? 46 : is34 ? 64 : 56,
          width: is11 ? 580 : 596,
          zIndex: 26,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{
            position: "relative",
            padding: is11 ? "20px 36px 40px 36px" : "24px 42px 44px 42px",
            filter: "drop-shadow(0 14px 24px rgba(24, 22, 21, 0.14))",
          }}
        >
          <svg
            viewBox="0 0 600 180"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              overflow: "visible",
              pointerEvents: "none",
            }}
          >
            {/* Wide organic pill capsule with smooth curved bottom-left pointer sweeping down-left toward Rudolf */}
            <path
              d="M 84 18 C 195 14, 415 14, 526 20 C 572 23, 588 52, 586 88 C 584 126, 566 146, 518 148 C 402 152, 198 150, 128 148 C 102 164, 72 174, 44 176 C 58 164, 62 152, 58 142 C 26 132, 16 108, 18 76 C 20 42, 42 20, 84 18 Z"
              fill="#FFFDF9"
            />
            {/* Thinner clean outer ink rim across top/right */}
            <path
              d="M 84 18 C 195 14, 415 14, 526 20 C 572 23, 588 52, 586 88 C 584 126, 566 146, 518 148 C 402 152, 198 150, 128 148 C 102 164, 72 174, 44 176 C 58 164, 62 152, 58 142 C 26 132, 16 108, 18 76 C 20 42, 42 20, 84 18 Z"
              stroke="#181615"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Expressive variable ink weighting along left shoulder & sweeping tail (inspo #1) */}
            <path
              d="M 128 148 C 102 164, 72 174, 44 176 C 58 164, 62 152, 58 142 C 26 132, 16 108, 18 76 C 20 46, 38 24, 76 19"
              stroke="#181615"
              strokeWidth="7.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Hand-drawn upper-left & lower-right inner corner pen highlights (inspo #2) */}
            <path
              d="M 42 54 C 42 40, 52 32, 68 31"
              stroke="#181615"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.82"
            />
            <path
              d="M 558 104 C 556 122, 544 132, 522 134"
              stroke="#181615"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.82"
            />
          </svg>

          <div style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
            <div
              style={{
                fontSize: is11 ? 30 : 34,
                fontWeight: 900,
                lineHeight: 1.12,
                letterSpacing: "-0.025em",
                color: "#181615",
              }}
            >
              Jul i Vinterland cravings.
              <br />
              <span style={{ color: "#E84A27" }}>5 Oslo spots to find them.</span>
            </div>

            <div
              style={{
                marginTop: 7,
                fontSize: is11 ? 15 : 16.5,
                fontWeight: 700,
                color: "#57534E",
                lineHeight: 1.25,
              }}
            >
              + Spikersuppa · Fries, brunost waffles, crêpes &amp; hot chai
            </div>
          </div>
        </div>

        <div style={{ paddingRight: 18 }}>
          <SlideDotsFooter activeIndex={1} rightText="3 slides · Swipe" align="right" />
        </div>
      </div>
    </div>
  );
}

function SidePeekSpotRow({
  spot,
  rowHeight,
  compact,
}: {
  spot: VinterlandSpot;
  rowHeight: number;
  compact: boolean;
}) {
  const isRight = spot.peekSide === "right";
  const heroSize = compact ? 360 : rowHeight > 410 ? 485 : 445;
  // 1.5x dish silhouette shadow relative to each enlarged peeking dish image
  const echoSize = Math.round(heroSize * 1.5);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: rowHeight,
        display: "flex",
        alignItems: "center",
        justifyContent: isRight ? "flex-start" : "flex-end",
        paddingLeft: isRight ? 56 : 0,
        paddingRight: isRight ? 0 : 56,
        boxSizing: "border-box",
      }}
    >
      {/* 1.5x dish silhouette shadow */}
      <img
        src={spot.cutoutSrc}
        alt=""
        aria-hidden="true"
        style={{
          position: "absolute",
          top: "50%",
          ...(isRight ? { right: -Math.round(echoSize * 0.22) } : { left: -Math.round(echoSize * 0.22) }),
          transform: isRight
            ? "translateY(-50%) rotate(-10deg)"
            : "translateY(-50%) rotate(10deg)",
          width: echoSize,
          height: echoSize,
          maxWidth: "none",
          objectFit: "contain",
          opacity: 0.13,
          filter: "grayscale(35%) contrast(1.12)",
          pointerEvents: "none",
          zIndex: 2,
        }}
      />

      {/* Crisp enlarged hero cutout peeking off edge */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: "50%",
          ...(isRight ? { right: -64 } : { left: -64 }),
          transform: "translateY(-50%)",
          width: heroSize,
          height: heroSize,
          pointerEvents: "none",
          zIndex: 4,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img
          src={spot.cutoutSrc}
          alt={spot.dish}
          style={{
            position: "relative",
            width: heroSize,
            height: heroSize,
            objectFit: "contain",
            filter: "drop-shadow(0 18px 28px rgba(24, 22, 21, 0.2))",
          }}
        />
      </div>

      {/* Editorial Venue Typography on the opposite side with crisp map-contrast halo */}
      <div
        style={{
          position: "relative",
          zIndex: 8,
          width: 572,
          display: "flex",
          flexDirection: "column",
          alignItems: isRight ? "flex-start" : "flex-end",
          textAlign: isRight ? "left" : "right",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            flexDirection: isRight ? "row" : "row-reverse",
          }}
        >
          <span
            style={{
              background: "rgba(250, 247, 242, 0.92)",
              color: "#E84A27",
              border: "1.5px solid rgba(232, 74, 39, 0.35)",
              borderRadius: 999,
              padding: "5px 13px",
              fontSize: 13.5,
              fontWeight: 900,
              letterSpacing: "0.08em",
              boxShadow: "0 2px 10px rgba(24, 22, 21, 0.06)",
            }}
          >
            {spot.tag}
          </span>
          {spot.rating ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: 17,
                fontWeight: 800,
                color: "#181615",
                background: "rgba(250, 247, 242, 0.88)",
                padding: "4px 10px",
                borderRadius: 999,
              }}
            >
              <Star size={16} fill="#E84A27" color="#E84A27" />
              {spot.rating}
            </span>
          ) : null}
        </div>

        <h2
          style={{
            margin: compact ? "8px 0 0 0" : "10px 0 0 0",
            fontSize: compact ? 42 : 48,
            fontWeight: 900,
            lineHeight: 1.04,
            letterSpacing: "-0.025em",
            color: "#181615",
            textShadow: "0 2px 14px rgba(250, 247, 242, 0.98), 0 0 3px rgba(250, 247, 242, 0.96)",
          }}
        >
          {spot.name}
        </h2>

        <div
          style={{
            marginTop: compact ? 4 : 6,
            fontSize: compact ? 23 : 26,
            fontWeight: 800,
            color: "#2B1810",
            lineHeight: 1.25,
            textShadow: "0 2px 12px rgba(250, 247, 242, 0.98), 0 0 3px rgba(250, 247, 242, 0.95)",
          }}
        >
          {spot.dish}
        </div>

        <div
          style={{
            marginTop: compact ? 8 : 11,
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            justifyContent: isRight ? "flex-start" : "flex-end",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: compact ? 17 : 19,
              fontWeight: 700,
              color: "#292524",
              background: "rgba(250, 247, 242, 0.86)",
              padding: "4px 12px",
              borderRadius: 999,
              border: "1px solid rgba(24, 22, 21, 0.08)",
            }}
          >
            <MapPin size={17} color="#E84A27" strokeWidth={2.3} />
            {spot.area} · {spot.address}
          </span>
          {spot.price ? (
            <span
              style={{
                background: "#181615",
                color: "#FAF7F2",
                borderRadius: 999,
                padding: "5px 13px",
                fontSize: 16,
                fontWeight: 800,
              }}
            >
              {spot.price}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function VinterlandSpotsSlide({
  slideNum,
  aspect,
}: {
  slideNum: 2 | 3;
  aspect: StoryAspectId;
}) {
  const h = getHeight(aspect);
  const is34 = aspect === "3:4";
  const is916 = aspect === "9:16";
  const is11 = aspect === "1:1";
  const spots = VINTERLAND_SPOTS.filter((s) => s.slide === slideNum);

  const headerTopPad = is916 ? 78 : is11 ? 36 : 48;
  const bottomReserved = slideNum === 3 ? (is11 ? 210 : is34 ? 268 : 248) : is11 ? 76 : 96;
  const headerTotal = is11 ? 124 : 146;
  const availableRowsH = h - bottomReserved - headerTotal;
  const rowHeight = Math.floor(availableRowsH / spots.length);

  const mapBgSrc = is916 ? "/ad-slides/pure_oslo_map_9_16.png" : "/ad-slides/pure_oslo_map_4_5.png";
  const mapTransform =
    slideNum === 3
      ? is916
        ? "scale(1.24) translate(-2%, 2%)"
        : "scale(1.26) translate(-2%, 3%)"
      : is916
        ? "scale(1.16) translate(1%, -1%)"
        : "scale(1.18) translate(1%, 0%)";

  const oatFlakes = [
    { left: 486, top: 44, size: 22, opacity: 0.65, rotate: 18, tint: "#9BA8B6", edge: "#CBD5E1" },
    { left: 32, top: 380, size: 26, opacity: 0.55, rotate: -20, tint: "#9BA8B6", edge: "#CBD5E1" },
    { left: 1012, top: 690, size: 24, opacity: 0.58, rotate: 28, tint: "#9BA8B6", edge: "#CBD5E1" },
    { left: 68, top: h - 180, size: 20, opacity: 0.55, rotate: 12, tint: "#9BA8B6", edge: "#CBD5E1" },
  ];

  return (
    <div
      style={{
        width: 1080,
        height: h,
        position: "relative",
        fontFamily: SANS_STACK,
        color: "#181615",
        background: "#FAF7F2",
        overflow: "hidden",
      }}
    >
      {/* Oslo MapLibre street/fjord backdrop matching the other Smakr ad decks */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        <img
          src={mapBgSrc}
          alt="Oslo MapLibre backdrop"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "saturate(0.92) contrast(1.02) hue-rotate(-4deg)",
            transform: mapTransform,
            transformOrigin: "center center",
            display: "block",
          }}
        />
        {/* Soft Warm Oat veil + top header fade so Oslo map shows subtly without fighting dish art/type */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(250, 247, 242, 0.54)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(250, 247, 242, 0.94) 0%, rgba(250, 247, 242, 0.72) 13%, rgba(250, 247, 242, 0) 24%)",
          }}
        />
      </div>

      {/* Subtle frost-slate snowflakes floating over map canvas */}
      <div style={{ position: "absolute", inset: 0, zIndex: 1 }}>
        {oatFlakes.map((f, idx) => (
          <CrystalSnowflake key={idx} {...f} />
        ))}
      </div>

      {/* Top Editorial Chrome Strip */}
      <div
        style={{
          position: "relative",
          zIndex: 20,
          padding: `${headerTopPad}px 56px 16px 56px`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid rgba(24, 22, 21, 0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <SettledSnowWordmark fontSize={38} outlineColor="#FFFFFF" />
          <span
            style={{
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#78716C",
              textTransform: "uppercase",
            }}
          >
            Oslo · Dec 1 Winter Edit
          </span>
        </div>

        <div
          style={{
            padding: "7px 15px",
            borderRadius: 999,
            background: "rgba(24, 22, 21, 0.05)",
            border: "1px solid rgba(24, 22, 21, 0.09)",
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: "0.06em",
            color: "#2B1810",
            textTransform: "uppercase",
          }}
        >
          {slideNum === 2 ? "02 / 03 · Savory & Classics" : "03 / 03 · Sweet & Warm Finish"}
        </div>
      </div>

      {/* Alternating Side-Peek Spot Rows */}
      <div style={{ position: "relative", zIndex: 10, width: "100%" }}>
        {spots.map((spot, idx) => (
          <React.Fragment key={spot.id}>
            <SidePeekSpotRow spot={spot} rowHeight={rowHeight} compact={is11} />
            {idx < spots.length - 1 ? (
              <div
                style={{
                  margin: "0 56px",
                  height: 1,
                  background: "rgba(24, 22, 21, 0.08)",
                }}
              />
            ) : null}
          </React.Fragment>
        ))}
      </div>

      {/* Bottom Zone */}
      {slideNum === 2 ? (
        <div
          style={{
            position: "absolute",
            left: 56,
            bottom: 34,
            zIndex: 20,
            width: 720,
          }}
        >
          <SlideDotsFooter activeIndex={2} rightText="2 more cozy indoor spots on Slide 3" />
        </div>
      ) : (
        /* Left-aligned Espresso CTA Card leaving bottom-right ~280px completely clear of TikTok rail */
        <div
          style={{
            position: "absolute",
            left: 56,
            bottom: is11 ? 30 : is34 ? 46 : 40,
            zIndex: 25,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            width: 744,
          }}
        >
          <div
            style={{
              position: "relative",
              background: "#181615",
              color: "#FAF7F2",
              borderRadius: 28,
              padding: is11 ? "18px 26px 18px 158px" : "24px 30px 24px 176px",
              minHeight: is11 ? 116 : 138,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 18,
              boxShadow: "0 20px 44px rgba(24, 22, 21, 0.22)",
              overflow: "visible",
            }}
          >
            <img
              src="/mascot/smakr-rudolf-pointing.svg"
              alt="Smakr Rudolf mascot"
              style={{
                position: "absolute",
                left: 16,
                bottom: 0,
                height: is11 ? 148 : 176,
                width: "auto",
                objectFit: "contain",
              }}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 900,
                  letterSpacing: "0.09em",
                  textTransform: "uppercase",
                  color: "#E84A27",
                }}
              >
                Live on Oslo Radar
              </span>
              <span
                style={{
                  fontSize: is11 ? 26 : 30,
                  fontWeight: 900,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.12,
                  color: "#FAF7F2",
                }}
              >
                Winter map live on smakr.no
              </span>
              <span
                style={{
                  fontSize: 17,
                  fontWeight: 600,
                  color: "#D6D3D1",
                }}
              >
                All 5 spots pinned with live hours · Link in bio
              </span>
            </div>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 999,
                background: "#E84A27",
                color: "#FAF7F2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <ArrowRight size={24} strokeWidth={2.6} />
            </div>
          </div>

          <SlideDotsFooter activeIndex={3} />
        </div>
      )}
    </div>
  );
}

export function VinterlandCravingsSlideCanvas({
  slideNum,
  aspect,
}: {
  slideNum: 1 | 2 | 3;
  aspect: StoryAspectId;
}) {
  if (slideNum === 1) {
    return <VinterlandSlideOne aspect={aspect} />;
  }
  return <VinterlandSpotsSlide slideNum={slideNum} aspect={aspect} />;
}
