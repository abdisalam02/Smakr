"use client";

import React from "react";
import { ArrowRight, MapPin } from "lucide-react";
import {
  boska,
  cabinetGrotesk,
  clashDisplay,
  comico,
  pally,
  velvetSerif,
} from "@/lib/fonts";
import type { StoryAspectId } from "@/components/studio/CarouselStoryDeck";

export type BiscoffFontVariantId =
  | "velvet"
  | "pally"
  | "comico"
  | "clash"
  | "cabinet"
  | "boska";

export interface BiscoffFontVariant {
  id: BiscoffFontVariantId;
  label: string;
  fontFamily: string;
  fontWeight: number;
  fontVariationSettings?: string;
  letterSpacing: string;
  textTransform: "none" | "uppercase";
  size45: number;
  size11: number;
  color: string;
}

export const BISCOFF_FONT_VARIANTS: BiscoffFontVariant[] = [
  {
    id: "velvet",
    label: "Velvet",
    fontFamily: `${velvetSerif.style.fontFamily}, Georgia, serif`,
    fontWeight: 900,
    fontVariationSettings: '"SOFT" 100, "WONK" 1',
    letterSpacing: "-0.025em",
    textTransform: "none",
    size45: 74,
    size11: 66,
    color: "#4A2315",
  },
  {
    id: "pally",
    label: "Pally",
    fontFamily: `${pally.style.fontFamily}, sans-serif`,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    textTransform: "none",
    size45: 76,
    size11: 68,
    color: "#2B1810",
  },
  {
    id: "comico",
    label: "Comico",
    fontFamily: `${comico.style.fontFamily}, sans-serif`,
    fontWeight: 400,
    letterSpacing: "0.02em",
    textTransform: "uppercase",
    size45: 68,
    size11: 60,
    color: "#2B1810",
  },
  {
    id: "clash",
    label: "Clash Display",
    fontFamily: `${clashDisplay.style.fontFamily}, sans-serif`,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    textTransform: "none",
    size45: 76,
    size11: 68,
    color: "#2B1810",
  },
  {
    id: "cabinet",
    label: "Cabinet Grotesk",
    fontFamily: `${cabinetGrotesk.style.fontFamily}, sans-serif`,
    fontWeight: 900,
    letterSpacing: "-0.03em",
    textTransform: "none",
    size45: 82,
    size11: 74,
    color: "#2B1810",
  },
  {
    id: "boska",
    label: "Boska",
    fontFamily: `${boska.style.fontFamily}, Georgia, serif`,
    fontWeight: 900,
    letterSpacing: "-0.02em",
    textTransform: "none",
    size45: 82,
    size11: 74,
    color: "#3B1C0F",
  },
];

export type BiscoffMapStyleMode = "vivid" | "subtle" | "plain";
export type BiscoffDishEchoMode = "off" | "compact" | "large";

export interface BiscoffDeclutterOptions {
  mapStyle: BiscoffMapStyleMode;
  textHalos: boolean;
  dishEchoes: BiscoffDishEchoMode;
  subtleBiscuits: boolean;
}

export const DEFAULT_BISCOFF_DECLUTTER: BiscoffDeclutterOptions = {
  mapStyle: "subtle",
  textHalos: false,
  dishEchoes: "compact",
  subtleBiscuits: true,
};

export const LEGACY_BISCOFF_DECLUTTER: BiscoffDeclutterOptions = {
  mapStyle: "vivid",
  textHalos: true,
  dishEchoes: "large",
  subtleBiscuits: false,
};

export interface BiscoffSpot {
  id: string;
  slide: 2 | 3;
  peekSide: "left" | "right";
  tag: string;
  name: string;
  area: string;
  address: string;
  price: string;
  rating: string;
  dish: string;
  photoSrc: string;
  logoSrc: string;
  logoHeight: number;
  textInwardShift?: number;
  textVerticalOffset?: number;
  objectPosition?: string;
}

/**
 * 5 Oslo Biscoff spots with live verified menus & transparent floating real dish cutouts.
 */
export const BISCOFF_SPOTS: BiscoffSpot[] = [
  {
    id: "crantz-cookies",
    slide: 2,
    peekSide: "right",
    tag: "STUFFED COOKIE",
    name: "Crantz Cookies",
    area: "Bjørvika",
    address: "Dronning Eufemias gt. 22",
    rating: "5.0",
    price: "65 kr",
    dish: 'Biscoff ("The Golden One")',
    photoSrc: "/ad-slides/biscoff/crantz-biscoff-cookie-cutout.webp",
    logoSrc: "/ad-slides/biscoff/logo-crantz.png",
    logoHeight: 68,
    textInwardShift: 89,
    textVerticalOffset: 108,
  },
  {
    id: "smoothie-zone",
    slide: 2,
    peekSide: "left",
    tag: "AÇAÍ BOWL",
    name: "Smoothie Zone",
    area: "Hasle",
    address: "Vinslottet · Bøkkerveien 6D",
    rating: "4.2",
    price: "154 kr",
    dish: "Biscoff Crunch Açaí",
    photoSrc: "/ad-slides/biscoff/smoothiezone-biscoff-acai-cutout.webp",
    logoSrc: "/ad-slides/biscoff/logo-smoothiezone.png",
    logoHeight: 148,
    textInwardShift: 145,
    textVerticalOffset: 145,
  },
  {
    id: "ochaya-matcha",
    slide: 2,
    peekSide: "right",
    tag: "UJI MATCHA",
    name: "Ochaya",
    area: "Sentrum",
    address: "Bernt Ankers gt. 6A",
    rating: "4.9",
    price: "80 kr",
    dish: "Biscoff Matcha Latte",
    photoSrc: "/ad-slides/biscoff/ochaya-biscoff-matcha-cutout.webp",
    logoSrc: "/ad-slides/biscoff/logo-ochaya.png",
    logoHeight: 124,
    textInwardShift: 172,
    textVerticalOffset: 117,
  },
  {
    id: "amora-society",
    slide: 3,
    peekSide: "right",
    tag: "LATE NIGHT",
    name: "Amora Society",
    area: "Youngstorget",
    address: "Youngs gate 9",
    rating: "4.6",
    price: "119 kr",
    dish: "Biscoff Belgian Waffle",
    photoSrc: "/ad-slides/biscoff/amora-biscoff-waffle-cutout.webp",
    logoSrc: "/ad-slides/biscoff/logo-amora.png",
    logoHeight: 118,
    textInwardShift: 99,
    textVerticalOffset: 117,
  },
  {
    id: "hernandez-oslo",
    slide: 3,
    peekSide: "left",
    tag: "BASQUE CHEESECAKE",
    name: "Hernández",
    area: "Sagene",
    address: "Uelands gate 59K",
    rating: "4.9",
    price: "85 kr",
    dish: "Biscoff Basque Cheesecake",
    photoSrc: "/ad-slides/biscoff/hernandez-biscoff-cheesecake-cutout.webp",
    logoSrc: "/ad-slides/biscoff/logo-hernandez.png",
    logoHeight: 72,
    textInwardShift: 122,
    textVerticalOffset: 76,
  },
];

const SANS_STACK =
  'var(--font-jakarta), "Plus Jakarta Sans", var(--font-dmsans), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const WORDMARK_STYLE: React.CSSProperties = {
  fontFamily: `${comico.style.fontFamily}, sans-serif`,
  fontSize: 44,
  color: "#E84A27",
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

function SlideDotsFooter({
  activeIndex,
  rightText,
  align = "left",
}: {
  activeIndex: 1 | 2 | 3;
  rightText?: string;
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
                background: isActive ? "#E84A27" : "rgba(43, 24, 16, 0.22)",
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
              color: "#2B1810",
              background: "rgba(250, 247, 242, 0.9)",
              padding: "6px 14px",
              borderRadius: 999,
              border: "1px solid rgba(43, 24, 16, 0.12)",
            }}
          >
            {rightText}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function BiscoffSlideOne({
  aspect,
  fontVariant = "pally",
}: {
  aspect: StoryAspectId;
  fontVariant?: BiscoffFontVariantId;
}) {
  const h = getHeight(aspect);
  const is916 = aspect === "9:16";
  const is34 = aspect === "3:4";
  const is11 = aspect === "1:1";

  const activeFont =
    BISCOFF_FONT_VARIANTS.find((v) => v.id === fontVariant) ?? BISCOFF_FONT_VARIANTS[0];
  const topPad = is916 ? 78 : is11 ? 26 : 36;
  const headlineTop = is916 ? 1240 : is11 ? 575 : is34 ? 785 : 755;
  const headlineSize = is11 ? activeFont.size11 : activeFont.size45;
  const mapBgSrc = is916 ? "/ad-slides/pure_oslo_map_9_16.png" : "/ad-slides/pure_oslo_map_4_5.png";

  return (
    <div
      style={{
        width: 1080,
        height: h,
        position: "relative",
        fontFamily: SANS_STACK,
        color: "#2B1810",
        background: "#FAF7F2",
        overflow: "hidden",
      }}
    >
      {/* Oslo MapLibre street & fjord backdrop under a soft Warm Oat veil */}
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
            transform: "scale(1.14)",
            transformOrigin: "center center",
            display: "block",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(250, 247, 242, 0.56)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(250, 247, 242, 0.92) 0%, rgba(250, 247, 242, 0.65) 14%, rgba(250, 247, 242, 0) 28%)",
          }}
        />
      </div>

      {/* Canonical Centered SMAKR Wordmark + Burnt Paprika Accent Rule */}
      <div
        style={{
          position: "relative",
          zIndex: 20,
          padding: `${topPad}px 56px 0 56px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <span
          style={{
            ...WORDMARK_STYLE,
            fontSize: is916 ? 56 : is11 ? 44 : 50,
            filter:
              "drop-shadow(2px 0 0 rgba(255,255,255,0.92)) drop-shadow(-2px 0 0 rgba(255,255,255,0.92)) drop-shadow(0 2px 0 rgba(255,255,255,0.92)) drop-shadow(0 -2px 0 rgba(255,255,255,0.92))",
          }}
        >
          SMAKR
        </span>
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

      {/* Inline Headline Anchored so Caramel Drip at x=545 Replaces the "i" */}
      <div
        style={{
          position: "absolute",
          left: 545,
          top: headlineTop,
          transform: "translate(-50%, -50%)",
          zIndex: 6,
          pointerEvents: "none",
        }}
      >
        <h1
          style={{
            position: "relative",
            margin: 0,
            display: "inline-flex",
            alignItems: "baseline",
            justifyContent: "center",
            fontFamily: activeFont.fontFamily,
            fontWeight: activeFont.fontWeight,
            fontVariationSettings: activeFont.fontVariationSettings,
            fontSize: headlineSize,
            lineHeight: 0.96,
            letterSpacing: activeFont.letterSpacing,
            color: activeFont.color,
            textTransform: activeFont.textTransform,
            whiteSpace: "nowrap",
            textShadow:
              "0 2px 16px rgba(250, 247, 242, 0.95), 0 0 4px rgba(250, 247, 242, 0.95)",
          }}
        >
          <span style={{ position: "absolute", right: "100%", whiteSpace: "nowrap" }}>
            For the B
          </span>
          <span
            style={{
              display: "inline-block",
              width: is11 ? 42 : 48,
              textAlign: "center",
            }}
          >
            i
          </span>
          <span style={{ position: "absolute", left: "100%", whiteSpace: "nowrap" }}>
            scoff Lovers
          </span>
        </h1>
      </div>

      {/* Floating Dripping Biscoff Jar & Smooth Pool in Front of Headline */}
      <img
        src="/ad-slides/biscoff-bottle-drip-fg-v2.webp"
        alt="Floating dripping Lotus Biscoff bottle pouring into smooth cream pool"
        style={{
          position: "absolute",
          left: 0,
          ...(is916 ? { bottom: 0, height: 1446 } : { top: 0, height: h }),
          width: 1080,
          objectFit: "cover",
          objectPosition: is11 ? "center 24%" : is34 ? "center 50%" : "center 38%",
          display: "block",
          pointerEvents: "none",
          zIndex: 12,
        }}
      />

      {/* Bigger Floating Whole Biscuit Peeking Out Bottom-Right Side */}
      <img
        src="/ad-slides/biscoff/biscuit-whole.webp"
        alt=""
        aria-hidden="true"
        style={{
          position: "absolute",
          right: is11 ? -96 : -118,
          bottom: is916 ? 210 : is11 ? 115 : 148,
          width: is11 ? 350 : 420,
          height: "auto",
          transform: "rotate(-22deg)",
          filter: "drop-shadow(0 16px 26px rgba(43, 24, 16, 0.22))",
          display: "block",
          pointerEvents: "none",
          zIndex: 13,
        }}
      />

      {/* Borderless Bottom Footer over caramel pool: Left 3-Dot Indicator + Right Clean Prompt */}
      <div
        style={{
          position: "absolute",
          left: 56,
          right: 56,
          bottom: is916 ? 56 : is11 ? 28 : 38,
          zIndex: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {[1, 2, 3].map((dot) => {
            const isActive = dot === 1;
            return (
              <span
                key={dot}
                style={{
                  width: isActive ? 30 : 9,
                  height: 9,
                  borderRadius: 999,
                  background: isActive ? "#FAF7F2" : "rgba(250, 247, 242, 0.56)",
                  boxShadow: "0 2px 6px rgba(74, 35, 21, 0.35)",
                }}
              />
            );
          })}
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 9,
          }}
        >
          <span
            style={{
              fontSize: is11 ? 21 : 24,
              fontWeight: 800,
              color: "#FAF7F2",
              letterSpacing: "-0.01em",
              textShadow: "0 2px 10px rgba(74, 35, 21, 0.55), 0 1px 2px rgba(74, 35, 21, 0.45)",
            }}
          >
            Where to find Biscoff flavours in Oslo
          </span>
          <span
            style={{
              display: "inline-flex",
              filter: "drop-shadow(0 2px 6px rgba(74, 35, 21, 0.45))",
            }}
          >
            <ArrowRight size={is11 ? 20 : 23} color="#FAF7F2" strokeWidth={2.8} />
          </span>
        </div>
      </div>
    </div>
  );
}

function BiscoffSpotRow({
  spot,
  rowHeight,
  compact,
  tall,
  fontVariant = "pally",
  declutter = DEFAULT_BISCOFF_DECLUTTER,
}: {
  spot: BiscoffSpot;
  rowHeight: number;
  compact: boolean;
  tall: boolean;
  fontVariant?: BiscoffFontVariantId;
  declutter?: BiscoffDeclutterOptions;
}) {
  const isRight = spot.peekSide === "right";
  const heroSize = compact ? 350 : tall ? 465 : 425;
  const isCompactEcho = declutter.dishEchoes === "compact";
  const echoSize = Math.round(heroSize * (isCompactEcho ? 1.15 : 1.5));
  const echoPeek = -Math.round(echoSize * (isCompactEcho ? 0.16 : 0.22));
  const echoOpacity = isCompactEcho ? 0.18 : 0.25;
  const peekOffset = compact ? -48 : -56;
  const logoH = compact ? Math.round(spot.logoHeight * 0.84) : spot.logoHeight;
  const padScale = compact ? 0.82 : tall ? 1.15 : 1;
  const basePad = Math.round((148 + (spot.textInwardShift ?? 0)) * (compact ? 0.92 : 1));
  const vOffset = Math.round((spot.textVerticalOffset ?? 0) * padScale);
  const activeFont =
    BISCOFF_FONT_VARIANTS.find((v) => v.id === fontVariant) ?? BISCOFF_FONT_VARIANTS[1];
  const dishFontScale =
    activeFont.id === "comico"
      ? 0.88
      : activeFont.id === "cabinet" || activeFont.id === "boska"
        ? 1.06
        : 1;
  const dishFontSize = Math.round((compact ? 24 : 29) * dishFontScale);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: rowHeight,
        display: "flex",
        alignItems: "center",
        justifyContent: isRight ? "flex-start" : "flex-end",
        paddingLeft: isRight ? basePad : 0,
        paddingRight: isRight ? 0 : basePad,
        boxSizing: "border-box",
      }}
    >
      {/* Subtle dish silhouette shadow behind floating dish cutout (Off / Compact 1.15x / Large 1.5x) */}
      {declutter.dishEchoes !== "off" ? (
        <img
          src={spot.photoSrc}
          alt=""
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "50%",
            ...(isRight ? { right: echoPeek } : { left: echoPeek }),
            transform: isRight
              ? "translateY(-50%) rotate(-10deg)"
              : "translateY(-50%) rotate(10deg)",
            width: echoSize,
            height: echoSize,
            maxWidth: "none",
            objectFit: "contain",
            opacity: echoOpacity,
            filter: "grayscale(35%) contrast(1.1)",
            pointerEvents: "none",
            zIndex: 2,
          }}
        />
      ) : null}

      {/* Floating transparent real dish cutout peeking off the edge */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: "50%",
          ...(isRight ? { right: peekOffset } : { left: peekOffset }),
          transform: "translateY(-50%)",
          width: heroSize,
          height: heroSize,
          pointerEvents: "none",
          zIndex: 5,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img
          src={spot.photoSrc}
          alt={`${spot.name} — ${spot.dish}`}
          style={{
            position: "relative",
            width: heroSize,
            height: heroSize,
            objectFit: "contain",
            filter: "drop-shadow(0 18px 28px rgba(43, 24, 16, 0.22))",
            display: "block",
          }}
        />
      </div>

      {/* Borderless Spot Logo + Pally Dish Title + Address Column (tucked near dish bottom corner) */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          width: 495,
          display: "flex",
          flexDirection: "column",
          alignItems: isRight ? "flex-end" : "flex-start",
          textAlign: isRight ? "right" : "left",
          transform: vOffset ? `translateY(${vOffset}px)` : undefined,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            flexDirection: "column",
            alignItems: isRight ? "flex-end" : "flex-start",
            textAlign: isRight ? "right" : "left",
            ...(declutter.textHalos
              ? {
                  backgroundColor: "rgba(250, 247, 242, 0.68)",
                  boxShadow: "0 0 36px 26px rgba(250, 247, 242, 0.82)",
                  borderRadius: 28,
                  padding: "4px 8px",
                }
              : {}),
          }}
        >
          <img
            src={spot.logoSrc}
            alt={spot.name}
            style={{
              height: logoH,
              width: "auto",
              maxWidth: 445,
              objectFit: "contain",
              display: "block",
              filter:
                "drop-shadow(0 2px 10px rgba(250, 247, 242, 0.96)) drop-shadow(0 0 2px rgba(250, 247, 242, 0.9))",
            }}
          />

          <div
            style={{
              marginTop: compact ? 6 : 9,
              fontFamily: activeFont.fontFamily,
              fontSize: dishFontSize,
              fontWeight: activeFont.fontWeight,
              fontVariationSettings: activeFont.fontVariationSettings,
              letterSpacing: activeFont.letterSpacing,
              textTransform: activeFont.textTransform,
              color: "#6B3410",
              lineHeight: 1.18,
              textShadow:
                "0 2px 12px rgba(250, 247, 242, 0.96), 0 0 3px rgba(250, 247, 242, 0.95)",
            }}
          >
            {spot.dish}
          </div>

          <div
            style={{
              marginTop: compact ? 6 : 8,
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              fontSize: compact ? 17 : 19,
              fontWeight: 700,
              color: "#2B1810",
              textShadow:
                "0 2px 12px rgba(250, 247, 242, 0.96), 0 0 3px rgba(250, 247, 242, 0.95)",
            }}
          >
            <MapPin size={17} color="#E84A27" strokeWidth={2.4} />
            <span>
              {spot.area} · {spot.address}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BiscoffSpotsSlide({
  slideNum,
  aspect,
  fontVariant = "pally",
  declutter = DEFAULT_BISCOFF_DECLUTTER,
}: {
  slideNum: 2 | 3;
  aspect: StoryAspectId;
  fontVariant?: BiscoffFontVariantId;
  declutter?: BiscoffDeclutterOptions;
}) {
  const h = getHeight(aspect);
  const is34 = aspect === "3:4";
  const is916 = aspect === "9:16";
  const is11 = aspect === "1:1";
  const isSlide2 = slideNum === 2;
  const spots = BISCOFF_SPOTS.filter((s) => s.slide === slideNum);

  const headerTopPad = is916 ? 78 : is11 ? 26 : 36;
  const bottomReserved = slideNum === 3 ? (is11 ? 210 : is34 ? 268 : 248) : is11 ? 76 : 96;
  const headerTotal = is11 ? 124 : 146;
  const availableRowsH = h - bottomReserved - headerTotal;
  const rowHeight = Math.floor(availableRowsH / spots.length);

  const mapBgSrc = is916 ? "/ad-slides/pure_oslo_map_9_16.png" : "/ad-slides/pure_oslo_map_4_5.png";
  const mapTransform = is916 ? "scale(1.24) translate(-2%, 2%)" : "scale(1.26) translate(-2%, 3%)";

  const floatingBiscuits: Array<{
    src: string;
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
    width: number;
    rotate: string;
    opacity?: number;
    zIndex?: number;
  }> = declutter.subtleBiscuits
    ? isSlide2
      ? [
          {
            src: "/ad-slides/biscoff/biscuit-whole.webp",
            left: 42,
            top: is11 ? 98 : is916 ? 175 : 132,
            width: is11 ? 124 : 148,
            rotate: "22deg",
            opacity: 0.85,
            zIndex: 4,
          },
          {
            src: "/ad-slides/biscoff/biscuit-broken-pair.webp",
            left: is11 ? 895 : 882,
            top: is11 ? 470 : is916 ? 830 : is34 ? 625 : 585,
            width: is11 ? 140 : 168,
            rotate: "0deg",
            opacity: 0.9,
            zIndex: 5,
          },
          {
            src: "/ad-slides/biscoff/biscuit-whole.webp",
            left: 58,
            top: is11 ? 895 : is916 ? 1610 : is34 ? 1215 : 1140,
            width: is11 ? 124 : 148,
            rotate: "-26deg",
            opacity: 0.85,
            zIndex: 4,
          },
        ]
      : [
          {
            src: "/ad-slides/biscoff/biscuit-whole.webp",
            left: 42,
            top: is11 ? 98 : is916 ? 175 : 132,
            width: is11 ? 124 : 148,
            rotate: "22deg",
            opacity: 0.85,
            zIndex: 4,
          },
          {
            src: "/ad-slides/biscoff/biscuit-broken-pair.webp",
            left: is11 ? 895 : 882,
            top: is11 ? 520 : is916 ? 920 : is34 ? 692 : 650,
            width: is11 ? 140 : 168,
            rotate: "0deg",
            opacity: 0.9,
            zIndex: 5,
          },
        ]
    : isSlide2
      ? [
          {
            src: "/ad-slides/biscoff/biscuit-whole.webp",
            left: -46,
            top: is11 ? 12 : is916 ? 24 : 16,
            width: is11 ? 292 : 364,
            rotate: "22deg",
            opacity: 0.88,
            zIndex: 4,
          },
          {
            src: "/ad-slides/biscoff/biscuit-broken-pair.webp",
            left: is11 ? 790 : 724,
            top: is11 ? 398 : is916 ? 710 : is34 ? 532 : 499,
            width: is11 ? 290 : 361,
            rotate: "0deg",
            opacity: 0.92,
            zIndex: 5,
          },
          {
            src: "/ad-slides/biscoff/biscuit-whole.webp",
            left: 15,
            top: is11 ? 865 : is916 ? 1560 : is34 ? 1172 : 1098,
            width: is11 ? 295 : 368,
            rotate: "-26deg",
            opacity: 0.88,
            zIndex: 4,
          },
        ]
      : [
          {
            src: "/ad-slides/biscoff/biscuit-whole.webp",
            left: -46,
            top: is11 ? 12 : is916 ? 24 : 16,
            width: is11 ? 292 : 364,
            rotate: "22deg",
            opacity: 0.88,
            zIndex: 4,
          },
          {
            src: "/ad-slides/biscoff/biscuit-broken-pair.webp",
            left: is11 ? 790 : 724,
            top: is11 ? 464 : is916 ? 825 : is34 ? 618 : 580,
            width: is11 ? 290 : 361,
            rotate: "0deg",
            opacity: 0.92,
            zIndex: 5,
          },
        ];

  const mapVeilAlpha =
    declutter.mapStyle === "vivid" ? 0.56 : declutter.mapStyle === "subtle" ? 0.86 : 1;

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
      {/* Toggleable Oslo MapLibre backdrop: Vivid (0.44), Subtle (0.14), or Plain Cream */}
      {declutter.mapStyle !== "plain" ? (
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
              filter:
                declutter.mapStyle === "vivid"
                  ? "saturate(0.92) contrast(1.02) hue-rotate(-4deg)"
                  : "saturate(0.68) contrast(0.98) hue-rotate(-4deg)",
              transform: mapTransform,
              transformOrigin: "center center",
              display: "block",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: `rgba(250, 247, 242, ${mapVeilAlpha})`,
            }}
          />
        </div>
      ) : null}

      {/* Floating Lotus Biscoff Biscuits in Open Canvas Areas */}
      {floatingBiscuits.map((b, idx) => (
        <img
          key={idx}
          src={b.src}
          alt=""
          aria-hidden="true"
          style={{
            position: "absolute",
            ...(b.left !== undefined ? { left: b.left } : {}),
            ...(b.right !== undefined ? { right: b.right } : {}),
            ...(b.top !== undefined ? { top: b.top } : {}),
            ...(b.bottom !== undefined ? { bottom: b.bottom } : {}),
            width: b.width,
            height: "auto",
            opacity: b.opacity ?? 0.9,
            transform: `rotate(${b.rotate})`,
            filter: "drop-shadow(0 12px 20px rgba(43, 24, 16, 0.16))",
            pointerEvents: "none",
            zIndex: b.zIndex ?? 3,
          }}
        />
      ))}

      {/* Canonical Centered SMAKR Wordmark + Localized Warm Oat Mist Behind Text Only */}
      <div
        style={{
          position: "relative",
          zIndex: 20,
          padding: `${headerTopPad}px 56px ${is11 ? 42 : 48}px 56px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            ...(declutter.textHalos
              ? {
                  backgroundColor: "rgba(250, 247, 242, 0.72)",
                  boxShadow: "0 0 32px 22px rgba(250, 247, 242, 0.82)",
                  borderRadius: 24,
                  padding: "4px 14px",
                }
              : {}),
          }}
        >
          <span
            style={{
              ...WORDMARK_STYLE,
              fontSize: is916 ? 56 : is11 ? 44 : 50,
              filter:
                "drop-shadow(2px 0 0 rgba(255,255,255,0.92)) drop-shadow(-2px 0 0 rgba(255,255,255,0.92)) drop-shadow(0 2px 0 rgba(255,255,255,0.92)) drop-shadow(0 -2px 0 rgba(255,255,255,0.92))",
            }}
          >
            SMAKR
          </span>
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
      </div>

      {/* Alternating Side-Peek Rows */}
      <div style={{ position: "relative", zIndex: 10, width: "100%" }}>
        {spots.map((spot) => (
          <BiscoffSpotRow
            key={spot.id}
            spot={spot}
            rowHeight={rowHeight}
            compact={is11}
            tall={is916}
            fontVariant={fontVariant}
            declutter={declutter}
          />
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
          }}
        >
          <SlideDotsFooter activeIndex={2} />
        </div>
      ) : (
        <>
          {/* Borderless Floating Mascot + Smakr Orange CTA Text */}
          <div
            style={{
              position: "absolute",
              right: 48,
              bottom: is11 ? 18 : is34 ? 32 : 22,
              zIndex: 25,
              display: "flex",
              alignItems: "center",
              gap: 20,
              pointerEvents: "none",
            }}
          >
            <img
              src="/mascot/smakr-rudolf-pointing.svg"
              alt="Smakr mascot"
              style={{
                height: is11 ? 240 : 295,
                width: "auto",
                objectFit: "contain",
                filter: "drop-shadow(0 16px 26px rgba(43, 24, 16, 0.18))",
              }}
            />
            <div
              style={{
                display: "inline-flex",
                flexDirection: "column",
                gap: 4,
                ...(declutter.textHalos
                  ? {
                      backgroundColor: "rgba(250, 247, 242, 0.72)",
                      boxShadow: "0 0 34px 24px rgba(250, 247, 242, 0.84)",
                      borderRadius: 24,
                      padding: "4px 10px",
                    }
                  : {}),
              }}
            >
              <span
                style={{
                  fontFamily: `${pally.style.fontFamily}, sans-serif`,
                  fontSize: is11 ? 32 : 38,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.06,
                  color: "#E84A27",
                  textShadow:
                    "0 2px 16px rgba(250, 247, 242, 0.96), 0 0 4px rgba(250, 247, 242, 0.95)",
                }}
              >
                All 5 Biscoff spots on smakr.no
              </span>
              <span
                style={{
                  fontFamily: `${pally.style.fontFamily}, sans-serif`,
                  fontSize: is11 ? 20 : 23,
                  fontWeight: 700,
                  color: "#6B3410",
                  textShadow:
                    "0 2px 14px rgba(250, 247, 242, 0.96), 0 0 3px rgba(250, 247, 242, 0.95)",
                }}
              >
                Pinned with live hours · Link in bio
              </span>
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              left: 56,
              bottom: 34,
              zIndex: 25,
              ...(declutter.textHalos
                ? {
                    backgroundColor: "rgba(250, 247, 242, 0.72)",
                    boxShadow: "0 0 22px 14px rgba(250, 247, 242, 0.84)",
                    borderRadius: 999,
                    padding: "4px 8px",
                  }
                : {}),
            }}
          >
            <SlideDotsFooter activeIndex={3} />
          </div>
        </>
      )}
    </div>
  );
}

export function BiscoffOsloSlideCanvas({
  slideNum,
  aspect,
  fontVariant = "pally",
  declutter = DEFAULT_BISCOFF_DECLUTTER,
}: {
  slideNum: 1 | 2 | 3;
  aspect: StoryAspectId;
  fontVariant?: BiscoffFontVariantId;
  declutter?: BiscoffDeclutterOptions;
}) {
  if (slideNum === 1) {
    return <BiscoffSlideOne aspect={aspect} fontVariant={fontVariant} />;
  }
  return (
    <BiscoffSpotsSlide
      slideNum={slideNum}
      aspect={aspect}
      fontVariant={fontVariant}
      declutter={declutter}
    />
  );
}
