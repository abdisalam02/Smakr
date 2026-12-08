"use client";

import React, { useEffect, useMemo, useState } from "react";
import { comico, pally } from "@/lib/fonts";
import {
  BISCOFF_FONT_VARIANTS,
  type BiscoffFontVariant,
  type BiscoffFontVariantId,
} from "@/components/studio/BiscoffOsloSlideCanvas";
import type { StoryAspectId } from "@/components/studio/CarouselStoryDeck";
import {
  AD_POSTER_TEMPLATES,
  POSTER_EDITOR_STORAGE_PREFIX,
  cloneTemplateState,
  type PosterFontId,
  type PosterLayer,
} from "@/lib/adPosterTemplates";

export type CocoaSlideNum = 1 | 2 | 3 | 4 | 5;

const COCOA_TEMPLATE_IDS: Record<CocoaSlideNum, string> = {
  1: "oslo-cocoa-slide1-cover-v1",
  2: "oslo-cocoa-slide2-papegoye-v1",
  3: "oslo-cocoa-slide3-kumi-v1",
  4: "oslo-cocoa-slide4-cocoa-cafe-v1",
  5: "oslo-cocoa-slide5-happis-v1",
};

const SANS_STACK =
  'var(--font-jakarta), "Plus Jakarta Sans", var(--font-dmsans), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const comicoFont = comico.style.fontFamily;
const pallyFont = pally.style.fontFamily;

function getCocoaFontFamily(font: PosterFontId): string {
  if (font === "comico") return `${comicoFont}, cursive, sans-serif`;
  if (font === "pally") return `${pallyFont}, "Plus Jakarta Sans", sans-serif`;
  return SANS_STACK;
}

function getHeight(aspect: StoryAspectId): number {
  if (aspect === "9:16") return 1920;
  if (aspect === "3:4") return 1440;
  if (aspect === "1:1") return 1080;
  return 1350;
}

interface SyncedTemplateDoc {
  bgColor: string;
  layers: PosterLayer[];
}

function readSavedTemplateDoc(templateId: string, fallback: SyncedTemplateDoc): SyncedTemplateDoc {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(`${POSTER_EDITOR_STORAGE_PREFIX}${templateId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SyncedTemplateDoc>;
    if (!parsed || !Array.isArray(parsed.layers) || parsed.layers.length === 0) return fallback;
    return {
      bgColor: parsed.bgColor ?? fallback.bgColor,
      layers: parsed.layers as PosterLayer[],
    };
  } catch {
    return fallback;
  }
}

function CocoaSlideDotsFooter({ activeIndex }: { activeIndex: CocoaSlideNum }) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        backgroundColor: "rgba(250, 247, 242, 0.92)",
        padding: "8px 14px",
        borderRadius: 999,
        border: "1px solid rgba(43, 24, 16, 0.10)",
        boxShadow: "0 4px 14px rgba(43, 24, 16, 0.08)",
      }}
    >
      {([1, 2, 3, 4, 5] as const).map((dot) => {
        const isActive = dot === activeIndex;
        return (
          <span
            key={dot}
            style={{
              width: isActive ? 28 : 9,
              height: 9,
              borderRadius: 999,
              background: isActive ? "#E84A27" : "rgba(43, 24, 16, 0.24)",
            }}
          />
        );
      })}
    </div>
  );
}

function TemplateLayerView({
  layer,
  activeFont,
  fontVariant,
}: {
  layer: PosterLayer;
  activeFont: BiscoffFontVariant;
  fontVariant: BiscoffFontVariantId;
}) {
  if (!layer.visible) return null;

  const wrapperStyle: React.CSSProperties = {
    position: "absolute",
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    transform: `rotate(${layer.rotation}deg)`,
    transformOrigin: "center center",
    zIndex: layer.zIndex,
    opacity: layer.opacity,
    pointerEvents: "none",
  };

  if (layer.type === "shape") {
    return (
      <div
        style={{
          ...wrapperStyle,
          background: layer.fill,
          borderRadius: layer.borderRadius,
          border:
            layer.borderWidth && layer.borderColor
              ? `${layer.borderWidth}px solid ${layer.borderColor}`
              : undefined,
        }}
      />
    );
  }

  if (layer.type === "image") {
    return (
      <div style={wrapperStyle}>
        <div
          style={{
            width: "100%",
            height: layer.height ? "100%" : "auto",
            overflow: layer.softMist || layer.dropShadow ? "visible" : "hidden",
            borderRadius: layer.softMist ? 24 : layer.borderRadius,
            backgroundColor: layer.softMist ? "rgba(250, 247, 242, 0.68)" : undefined,
            boxShadow: layer.softMist ? "0 0 28px 18px rgba(250, 247, 242, 0.80)" : undefined,
            border:
              layer.borderWidth && layer.borderColor
                ? `${layer.borderWidth}px solid ${layer.borderColor}`
                : undefined,
            position: "relative",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={layer.src}
            alt={layer.label}
            draggable={false}
            style={{
              width: "100%",
              height: layer.height ? "100%" : "auto",
              objectFit: layer.objectFit ?? "contain",
              objectPosition: layer.objectPosition ?? "center",
              transform:
                [
                  layer.flipX || layer.flipY
                    ? `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`
                    : "",
                  layer.mapScale || layer.mapOffsetX || layer.mapOffsetY
                    ? `scale(${layer.mapScale ?? 1}) translate(${layer.mapOffsetX ?? 0}%, ${layer.mapOffsetY ?? 0}%)`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined,
              transformOrigin: "center center",
              display: "block",
              filter:
                [
                  layer.vibrant ? "saturate(1.26) contrast(1.08) brightness(1.03)" : "",
                  layer.softMist
                    ? "drop-shadow(0 2px 10px rgba(250, 247, 242, 0.96))"
                    : layer.dropShadow
                      ? "drop-shadow(0 16px 24px rgba(24, 22, 21, 0.20))"
                      : layer.topFade || layer.bottomFade || layer.mapScale
                        ? "saturate(0.92) contrast(1.02) hue-rotate(-4deg)"
                        : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined,
            }}
          />
          {layer.scrimColor && (
            <div style={{ position: "absolute", inset: 0, backgroundColor: layer.scrimColor }} />
          )}
          {layer.topFade && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(247, 242, 232, 0.96) 0%, rgba(247, 242, 232, 0.80) 15%, rgba(247, 242, 232, 0.30) 26%, rgba(247, 242, 232, 0) 37%)",
              }}
            />
          )}
          {layer.bottomFade && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(0deg, rgba(247, 242, 232, 0.97) 0%, rgba(247, 242, 232, 0.80) 13%, rgba(247, 242, 232, 0.25) 24%, rgba(247, 242, 232, 0) 34%)",
              }}
            />
          )}
        </div>
      </div>
    );
  }

  if (layer.type === "brand_header") {
    return (
      <div
        style={{
          ...wrapperStyle,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            ...(layer.softMist
              ? {
                  backgroundColor: "rgba(250, 247, 242, 0.72)",
                  boxShadow: "0 0 28px 18px rgba(250, 247, 242, 0.82)",
                  borderRadius: 24,
                  padding: "2px 10px",
                }
              : {}),
          }}
        >
          <span
            style={{
              fontFamily: getCocoaFontFamily("comico"),
              fontSize: layer.fontSize,
              color: layer.color,
              letterSpacing: "0.06em",
              lineHeight: 1,
              WebkitTextStroke: "0.042em currentColor",
              paintOrder: "stroke fill",
            }}
          >
            {layer.text}
          </span>
          {layer.showDivider && (
            <div
              style={{
                width: layer.dividerWidth,
                height: layer.dividerHeight,
                borderRadius: 999,
                background: layer.dividerColor,
                marginTop: 12,
              }}
            />
          )}
        </div>
      </div>
    );
  }

  if (layer.type === "text") {
    const useOverrideFont =
      fontVariant !== "pally" &&
      (layer.id.endsWith("-heading") || layer.id.endsWith("-drink-title"));

    return (
      <div
        style={{
          ...wrapperStyle,
          fontFamily: useOverrideFont ? activeFont.fontFamily : getCocoaFontFamily(layer.font),
          fontSize: layer.fontSize,
          fontWeight: useOverrideFont ? activeFont.fontWeight : layer.fontWeight,
          fontVariationSettings: useOverrideFont ? activeFont.fontVariationSettings : undefined,
          letterSpacing: useOverrideFont ? activeFont.letterSpacing : `${layer.letterSpacing}em`,
          lineHeight: layer.lineHeight,
          color: layer.color,
          textAlign: layer.align,
          textTransform: useOverrideFont
            ? activeFont.textTransform
            : layer.uppercase
              ? "uppercase"
              : undefined,
          whiteSpace: "pre-line",
          ...(layer.textOutline
            ? {
                WebkitTextStroke: "5px rgba(250, 247, 242, 0.96)",
                paintOrder: "stroke fill",
              }
            : {}),
        }}
      >
        <span
          style={
            layer.softMist
              ? {
                  display: "inline-block",
                  backgroundColor: "rgba(250, 247, 242, 0.68)",
                  boxShadow: "0 0 26px 16px rgba(250, 247, 242, 0.82)",
                  borderRadius: 16,
                  padding: "1px 6px",
                  textShadow:
                    "0 2px 12px rgba(250, 247, 242, 0.96), 0 0 3px rgba(250, 247, 242, 0.95)",
                }
              : undefined
          }
        >
          <span>{layer.text}</span>
          {layer.accentText && (
            <span
              style={{
                fontFamily: useOverrideFont
                  ? activeFont.fontFamily
                  : getCocoaFontFamily(layer.accentFont ?? "comico"),
                fontSize: layer.accentFontSize ?? layer.fontSize,
                color: layer.accentColor ?? "#E84A27",
                marginLeft: 4,
              }}
            >
              {layer.accentText}
            </span>
          )}
          {layer.trailingText && <span>{layer.trailingText}</span>}
        </span>
      </div>
    );
  }

  return null;
}

export function CocoaOsloSlideCanvas({
  slideNum,
  aspect,
  fontVariant = "pally",
}: {
  slideNum: CocoaSlideNum;
  aspect: StoryAspectId;
  fontVariant?: BiscoffFontVariantId;
}) {
  const templateId = COCOA_TEMPLATE_IDS[slideNum];
  const template = useMemo(
    () => AD_POSTER_TEMPLATES.find((t) => t.id === templateId) ?? AD_POSTER_TEMPLATES[0],
    [templateId]
  );
  const baseDoc = useMemo<SyncedTemplateDoc>(() => {
    const cloned = cloneTemplateState(template);
    return { bgColor: cloned.bgColor, layers: cloned.layers };
  }, [template]);

  const [doc, setDoc] = useState<SyncedTemplateDoc>(baseDoc);

  useEffect(() => {
    const sync = () => setDoc(readSavedTemplateDoc(template.id, baseDoc));
    sync();

    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === `${POSTER_EDITOR_STORAGE_PREFIX}${template.id}`) {
        sync();
      }
    };
    const onPosterSaved = (e: Event) => {
      const detail = (e as CustomEvent<{ templateId?: string }>).detail;
      if (!detail?.templateId || detail.templateId === template.id) {
        sync();
      }
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("smakr-poster-saved", onPosterSaved);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("smakr-poster-saved", onPosterSaved);
    };
  }, [template.id, baseDoc]);

  const activeFont =
    BISCOFF_FONT_VARIANTS.find((v) => v.id === fontVariant) ?? BISCOFF_FONT_VARIANTS[1];

  const h = getHeight(aspect);
  const is11 = aspect === "1:1";
  const is916 = aspect === "9:16";
  const stageScale = Math.min(1, h / 1350);
  const stageTop = h >= 1350 ? Math.round((h - 1350) / 2) : 0;

  const mapLayer = doc.layers.find((l) => l.type === "image" && l.id.includes("map-backdrop"));
  const stageLayers = doc.layers.filter((l) => !(l.type === "image" && l.id.includes("map-backdrop")));

  const mapSrc =
    is916 && mapLayer?.type === "image"
      ? "/ad-slides/pure_oslo_map_9_16.png"
      : mapLayer?.type === "image"
        ? mapLayer.src
        : "/ad-slides/pure_oslo_map_4_5.png";

  return (
    <div
      style={{
        width: 1080,
        height: h,
        position: "relative",
        fontFamily: SANS_STACK,
        color: "#2B1810",
        background: doc.bgColor,
        overflow: "hidden",
      }}
    >
      {/* Full-bleed Oslo Map Backdrop matching all 5 Cocoa slides across every aspect */}
      {mapLayer && mapLayer.visible && mapLayer.type === "image" && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            opacity: mapLayer.opacity,
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mapSrc}
            alt="Oslo MapLibre backdrop"
            draggable={false}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${mapLayer.mapScale ?? 1.26}) translate(${mapLayer.mapOffsetX ?? -2}%, ${mapLayer.mapOffsetY ?? 3}%)`,
              transformOrigin: "center center",
              filter: "saturate(0.92) contrast(1.02) hue-rotate(-4deg)",
              display: "block",
            }}
          />
        </div>
      )}

      {/* Subtle Paper Grain Overlay matching Zine aesthetic */}
      <svg
        aria-hidden="true"
        width={1080}
        height={h}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          opacity: 0.045,
          pointerEvents: "none",
        }}
      >
        <filter id={`cocoaZinePaperGrain-${slideNum}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={1080} height={h} filter={`url(#cocoaZinePaperGrain-${slideNum})`} />
      </svg>

      {/* 1:1 Synchronized 1080×1350 Poster Editor Lab Stage (pixel-identical in 4:5, scaled cleanly in 1:1 / 3:4 / 9:16) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: stageTop,
          width: 1080,
          height: 1350,
          transform: stageScale !== 1 ? `scale(${stageScale})` : undefined,
          transformOrigin: "top center",
          zIndex: 3,
          pointerEvents: "none",
        }}
      >
        {stageLayers.map((layer) => (
          <TemplateLayerView
            key={layer.id}
            layer={layer}
            activeFont={activeFont}
            fontVariant={fontVariant}
          />
        ))}
      </div>

      {/* Bottom-left Carousel Page Indicator */}
      <div
        style={{
          position: "absolute",
          left: 52,
          bottom: is916 ? 56 : is11 ? 26 : 36,
          zIndex: 95,
          pointerEvents: "none",
        }}
      >
        <CocoaSlideDotsFooter activeIndex={slideNum} />
      </div>
    </div>
  );
}
