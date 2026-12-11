"use client";

import React, { useEffect, useMemo, useState } from "react";
import { pally, comico } from "@/lib/fonts";
import type { StoryAspectId } from "@/components/studio/CarouselStoryDeck";
import {
  AD_POSTER_TEMPLATES,
  POSTER_EDITOR_STORAGE_PREFIX,
  cloneTemplateState,
  type PosterFontId,
  type PosterLayer,
} from "@/lib/adPosterTemplates";

export type FoodDropSlideNum = 1 | 2;

const FOOD_DROP_TEMPLATE_IDS: Record<FoodDropSlideNum, string> = {
  1: "oslo-food-drop-dec11-s1",
  2: "oslo-food-drop-dec11-s2",
};

const SANS_STACK =
  'var(--font-jakarta), "Plus Jakarta Sans", var(--font-dmsans), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const comicoFont = comico.style.fontFamily;
const pallyFont = pally.style.fontFamily;

function getDropFontFamily(font: PosterFontId): string {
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

function FoodDropDotsFooter({ activeIndex }: { activeIndex: FoodDropSlideNum }) {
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
      {([1, 2] as const).map((dot) => {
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

function DropLayerView({ layer }: { layer: PosterLayer }) {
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
                  layer.vibrant ? "saturate(1.22) contrast(1.06) brightness(1.02)" : "",
                  layer.dropShadow ? "drop-shadow(0 14px 20px rgba(24, 22, 21, 0.22))" : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined,
            }}
          />
        </div>
      </div>
    );
  }

  if (layer.type === "map_pin") {
    return (
      <div
        style={{
          ...wrapperStyle,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 14px 8px 10px",
            borderRadius: 18,
            backgroundColor: layer.bgColor,
            border: "2.5px solid #2B1810",
            boxShadow: "0 8px 18px rgba(24, 22, 21, 0.20)",
          }}
        >
          {layer.logoSrc && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={layer.logoSrc}
              alt={layer.title}
              draggable={false}
              style={{
                width: layer.logoWidth ?? 44,
                maxHeight: 42,
                height: "auto",
                objectFit: "contain",
                flexShrink: 0,
              }}
            />
          )}
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.12, textAlign: "left" }}>
            <span
              style={{
                fontFamily: getDropFontFamily("jakarta"),
                fontWeight: 700,
                fontSize: 15,
                color: "#574C44",
              }}
            >
              {layer.title}
            </span>
            {layer.subtitle && (
              <span
                style={{
                  fontFamily: getDropFontFamily("pally"),
                  fontWeight: 700,
                  fontSize: 21,
                  letterSpacing: "-0.015em",
                  color: layer.textColor,
                }}
              >
                {layer.subtitle}
              </span>
            )}
          </div>
        </div>
        {layer.pinSrc && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={layer.pinSrc}
            alt=""
            draggable={false}
            style={{
              marginTop: 2,
              height: layer.pinSize ?? 38,
              width: "auto",
              objectFit: "contain",
              filter: "drop-shadow(0 4px 7px rgba(24, 22, 21, 0.28))",
            }}
          />
        )}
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
              fontFamily: getDropFontFamily("comico"),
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
                marginTop: 10,
              }}
            />
          )}
        </div>
      </div>
    );
  }

  if (layer.type === "text") {
    return (
      <div
        style={{
          ...wrapperStyle,
          fontFamily: getDropFontFamily(layer.font),
          fontSize: layer.fontSize,
          fontWeight: layer.fontWeight,
          letterSpacing: `${layer.letterSpacing}em`,
          lineHeight: layer.lineHeight,
          color: layer.color,
          textAlign: layer.align,
          textTransform: layer.uppercase ? "uppercase" : undefined,
          whiteSpace: "pre-wrap",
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
                fontFamily: getDropFontFamily(layer.accentFont ?? "pally"),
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

export function FoodDropSlideCanvas({
  slideNum,
  aspect,
}: {
  slideNum: FoodDropSlideNum;
  aspect: StoryAspectId;
}) {
  const templateId = FOOD_DROP_TEMPLATE_IDS[slideNum];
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
      if (e.key === null || e.key === `${POSTER_EDITOR_STORAGE_PREFIX}${template.id}`) sync();
    };
    const onPosterSaved = (e: Event) => {
      const detail = (e as CustomEvent<{ templateId?: string }>).detail;
      if (!detail?.templateId || detail.templateId === template.id) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("smakr-poster-saved", onPosterSaved);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("smakr-poster-saved", onPosterSaved);
    };
  }, [template.id, baseDoc]);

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
              transform: `scale(${mapLayer.mapScale ?? 1.24}) translate(${mapLayer.mapOffsetX ?? -2}%, ${mapLayer.mapOffsetY ?? 2}%)`,
              transformOrigin: "center center",
              filter: "saturate(0.92) contrast(1.02) hue-rotate(-4deg)",
              display: "block",
            }}
          />
        </div>
      )}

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
          <DropLayerView key={layer.id} layer={layer} />
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          left: 52,
          bottom: is916 ? 56 : is11 ? 26 : 36,
          zIndex: 95,
          pointerEvents: "none",
        }}
      >
        <FoodDropDotsFooter activeIndex={slideNum} />
      </div>
    </div>
  );
}
