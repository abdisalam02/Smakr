"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as maplibregl from "maplibre-gl";

// Next.js/Turbopack cannot emit MapLibre v6's ESM worker (it would 404 next to
// the hashed app chunk), so both worker files are self-hosted from
// `public/maplibre/` and pointed to once here, before any Map is constructed.
if (typeof window !== "undefined") {
  maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
}

/**
 * Increments for every MapLibre instance so the `[locate]` diagnostics can tell
 * apart "the camera moved" from "the whole map was torn down and re-created at
 * its initial centre" (a common cause of an unexpected jump to the start spot).
 */
let MAP_INSTANCE_SEQ = 0;
import { useCityPulseStore } from "@/store/useCityPulseStore";
import { MapControls } from "@/components/map/MapControls";
import { useGeolocation } from "@/hooks/useGeolocation";
import { fetchVenueDetail } from "@/lib/api";
import { WinterSnowCanvas } from "@/components/ui/WinterSnowCanvas";
import { isWinterThemeActive } from "@/lib/seasonalTheme";
import {
  SELECTION_CARD_HEIGHT,
  SELECTION_CARD_BOTTOM_INSET,
  SELECTION_PIN_GAP,
  WEEKLY_PICK_PIN_GAP,
  selectionFlightDuration,
} from "@/lib/mapMotion";

/**
 * Hides the floating map mascot when the user selects the Weekly Pick itself
 * (the card's perched mascot takes over) or a spot right next to it so it
 * never photobombs neighboring pins like King Falafel.
 */
const escapeHtml = (str: unknown): string =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const sanitizeSafeUrl = (url: unknown): string => {
  const s = String(url ?? "").trim();
  if (!s) return "#";
  if (s.startsWith("/")) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.toString();
  } catch {
    return "#";
  }
  return "#";
};

function shouldSuppressMapMascot(
  selectedVenue: Venue | null | undefined,
  pick: { venue_id?: string | null; coords?: number[] },
  map: maplibregl.Map | null
): boolean {
  if (!selectedVenue) return false;
  if (selectedVenue.id === pick.venue_id) return true;
  const [pickLng, pickLat] = pick.coords ?? [];
  if (
    typeof pickLng !== "number" ||
    typeof pickLat !== "number" ||
    typeof selectedVenue.longitude !== "number" ||
    typeof selectedVenue.latitude !== "number"
  ) {
    return false;
  }
  const cosLat = Math.cos((pickLat * Math.PI) / 180);
  const dxMeters = (selectedVenue.longitude - pickLng) * 111320 * cosLat;
  const dyMeters = (selectedVenue.latitude - pickLat) * 111320;
  if (Math.hypot(dxMeters, dyMeters) <= 140) return true;
  if (map && map.getZoom() >= 14.0) {
    const pPick = map.project([pickLng, pickLat]);
    const pSel = map.project([selectedVenue.longitude, selectedVenue.latitude]);
    if (Math.hypot(pPick.x - pSel.x, pPick.y - pSel.y) < 115) return true;
  }
  return false;
}
import { Venue } from "@/types";
import {
  createMascotDOMElement,
  buildMascotSVGString,
  MASCOT_VIEWBOX_WIDTH,
  MASCOT_VIEWBOX_HEIGHT,
} from "@/components/avatar/MascotCharacter";
import {
  OFFICIAL_SMAKR_MASCOT_CONFIG,
  getOfficialSmakrMascotConfig,
} from "@/lib/officialSmakrMascot";
import {
  FOOD_PIN_SVG_MAP,
  isCustomFoodIcon,
  resolveCustomIconKey,
  DISH_ICON_WEBP,
  FILTER_CATEGORY_WEBP,
  SMAKR_ICON_SVG_BODIES,
} from "@/components/food/FoodIcons";
import { resolveEntityTaxonomy, resolveVenueDisplayBadge, resolveDishIconKey } from "@/lib/taxonomy";
import { getIconDisplay } from "@/lib/iconRegistry";
import { formatDistance } from "@/lib/math";
import { getDirectionsUrl, formatVenueLocationLine } from "@/lib/location";
import {
  getPopupStatus,
  getPopupUrgencyLabel,
  getPopupMeta,
  isPopupVenue,
  resolvePopupLifecycle,
} from "@/lib/popupUtils";
import { getVenueLiveOpenStatus } from "@/lib/openingHours";
import {
  buildOpenPeepsSvg,
  ensureBustAvatarSvg,
  getOrCreateGuestOpenPeepsConfig,
  type OpenPeepsConfig,
} from "@/lib/onboardingAvatar";
import type { MascotConfig } from "@/types/mascot";

const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY || "ThoacZP1opK329U6AvTz";

function getMapStyles() {
  if (MAPTILER_KEY) {
    return {
      streets: `https://api.maptiler.com/maps/streets-v2/style.json?key=${MAPTILER_KEY}`,
      dataviz: `https://api.maptiler.com/maps/dataviz-light/style.json?key=${MAPTILER_KEY}`,
      aquarelle: `https://api.maptiler.com/maps/aquarelle-v4/style.json?key=${MAPTILER_KEY}`,
    };
  }

  return {
    streets: "https://demotiles.maplibre.org/style.json",
    dataviz: "https://demotiles.maplibre.org/style.json",
    aquarelle: "https://demotiles.maplibre.org/style.json",
  };
}

// Fixed-position marker builder:
// Root node MUST be absolute with top:0, left:0 so MapLibre's translate3d() math places it precisely at its GPS point
// Single subtle shadow reserved strictly for the 1 currently selected pin (zero filters on 35+ idle markers)
const PIN_SHADOW_SELECTED = "drop-shadow(0 3px 6px rgba(232, 74, 39, 0.42))";

function getMapMascotDimensions(zoom: number): { width: number; height: number } {
  // Prominently sized mascot bust (~76px x 62px at default zoom 13.5) framing the 50px dish pin
  const height = Math.round(Math.min(92, Math.max(56, (zoom - 10) * 9 + 44)));
  const width = Math.round(height * 0.82);
  return { width, height };
}

// One fixed DOM size for the weekly mascot; zoom only scales the cached wrapper.
const WEEKLY_BASE_HEIGHT = 92;
const WEEKLY_BASE_WIDTH = Math.round(WEEKLY_BASE_HEIGHT * 0.82);

/** Gently dim/cool land, frost parks, and slate-tint fjord water under the Dec 1 Winter Edit. */
function applyWinterMapPalette(map: maplibregl.Map) {
  if (!isWinterThemeActive()) return;
  const layers = map.getStyle()?.layers;
  if (!Array.isArray(layers)) return;
  for (const layer of layers) {
    const id = layer.id.toLowerCase();
    try {
      if (layer.type === "background") {
        map.setPaintProperty(layer.id, "background-color", "#ECEFF2");
      } else if (layer.type === "fill") {
        if (
          id.includes("water") ||
          id.includes("ocean") ||
          id.includes("sea") ||
          id.includes("river") ||
          id.includes("lake")
        ) {
          map.setPaintProperty(layer.id, "fill-color", "#B4C8DC");
        } else if (
          id.includes("park") ||
          id.includes("grass") ||
          id.includes("wood") ||
          id.includes("forest") ||
          id.includes("green") ||
          id.includes("cemetery") ||
          id.includes("pitch") ||
          id.includes("landcover")
        ) {
          map.setPaintProperty(layer.id, "fill-color", "#DDE6E3");
        } else if (id.includes("building")) {
          map.setPaintProperty(layer.id, "fill-color", "#DCE2E8");
        } else if (
          id.includes("land") ||
          id.includes("residential") ||
          id.includes("commercial") ||
          id.includes("industrial") ||
          id.includes("pedestrian")
        ) {
          map.setPaintProperty(layer.id, "fill-color", "#E5E9EE");
        }
      } else if (
        layer.type === "line" &&
        (id.includes("waterway") || id.includes("river") || id.includes("canal"))
      ) {
        map.setPaintProperty(layer.id, "line-color", "#B4C8DC");
      }
    } catch {
      // Ignore expression/data-driven layers that reject static string overrides
    }
  }
}

function getUserAvatarDimensions(zoom: number): { width: number; height: number } {
  // Calibrated so user bust visual head volume matches the Smakr mascot head (head ~21-22px at zoom 13.5)
  const height = Math.round(Math.min(42, Math.max(26, (zoom - 10) * 3.6 + 23)));
  const width = Math.round(height * 0.82);
  return { width, height };
}

function isMatchaOrDumplingIcon(key?: string | null): boolean {
  if (!key) return false;
  const k = key.toLowerCase();
  return (
    k === "matcha" ||
    k === "matcha_cup" ||
    k === "dumplings" ||
    k === "dumplings_buns" ||
    k === "gyoza" ||
    k === "dim_sum"
  );
}

function getZoomMarkerScale(zoom: number): number {
  if (zoom < 12.2) return 0.58;
  if (zoom < 13.8) return 0.80;
  return 1.0;
}

/**
 * Updates a pin's selected/unselected visuals IN PLACE. Markers are created once
 * and only mutated afterwards, so store updates never tear down and rebuild the
 * marker DOM (which caused layout thrash and frame drops).
 */
function applyPinState(root: HTMLElement, isSelected: boolean, currentZoom?: number) {
  const isWeeklyPick = root.dataset.isWeeklyPick === "1";
  const isMatchaOrDumpling = isMatchaOrDumplingIcon(root.dataset.iconKey);
  const isMapMode = useCityPulseStore.getState().viewMode === "map";
  const wasSelected = root.dataset.selected === "1";
  root.dataset.selected = isSelected ? "1" : "0";
  root.style.zIndex = isSelected ? "60" : isWeeklyPick ? "18" : "15";
  const visual = root.querySelector<HTMLElement>(".pin-visual");
  // The actual transform is pure CSS: .pin-visual uses
  // scale(var(--pin-visual-scale, var(--pin-scale, 1))), so zoom frames only
  // update one custom property on the map container instead of looping 32 pins.
  root.style.setProperty(
    "--pin-visual-scale",
    isSelected ? (isMapMode ? "1.55" : "1.15") : "var(--pin-scale, 1)"
  );
  if (visual && wasSelected !== isSelected) {
    // Animate only discrete selection changes. Zoom frames are pure CSS.
    visual.style.transition = "transform 170ms cubic-bezier(0.22,1,0.36,1)";
    window.setTimeout(() => {
      visual.style.transition = "";
    }, 190);
  }
  const puck = root.querySelector<HTMLElement>(".smakr-map-puck");
  const iconContainer = root.querySelector<HTMLElement>(".smakr-puck-icon");
  // Calibrated size override specifically for wide (dumplings aspect 2.07) and tall (matcha aspect 0.48) icons
  // so their visual surface area and presence matches standard round/square icons (39px/44px)
  const baseIconPx = isWeeklyPick ? (isMatchaOrDumpling ? 56 : 44) : (isMatchaOrDumpling ? 51 : 39);
  const selectedIconPx = isWeeklyPick ? (isMatchaOrDumpling ? 60 : 48) : (isMatchaOrDumpling ? 55 : 43);
  if (puck) {
    puck.style.background = "transparent";
    puck.style.border = "none";
    puck.style.borderRadius = "0";
    puck.style.boxShadow = "none";
    puck.style.overflow = "visible";
  }
  if (iconContainer) {
    // Reserve a single subtle drop-shadow strictly for the 1 selected pin
    iconContainer.style.filter = isSelected ? PIN_SHADOW_SELECTED : "none";
    if (isSelected) {
      iconContainer.style.width = `${selectedIconPx}px`;
      iconContainer.style.height = `${selectedIconPx}px`;
      const svg = iconContainer.querySelector("svg");
      if (svg) {
        svg.setAttribute("width", `${selectedIconPx}`);
        svg.setAttribute("height", `${selectedIconPx}`);
      }
      const img = iconContainer.querySelector("img");
      if (img) {
        img.style.width = `${selectedIconPx}px`;
        img.style.height = `${selectedIconPx}px`;
      }
    } else {
      iconContainer.style.width = `${baseIconPx}px`;
      iconContainer.style.height = `${baseIconPx}px`;
      const svg = iconContainer.querySelector("svg");
      if (svg) {
        svg.setAttribute("width", `${baseIconPx}`);
        svg.setAttribute("height", `${baseIconPx}`);
      }
      const img = iconContainer.querySelector("img");
      if (img) {
        img.style.width = `${baseIconPx}px`;
        img.style.height = `${baseIconPx}px`;
      }
    }
  }
}

function buildUserAvatarPuckElement(
  avatarUrl?: string | null,
  avatarConfig?: OpenPeepsConfig | null,
  mascotConfig?: MascotConfig | null,
  useMascot = false
): HTMLDivElement {
  // MapLibre MUST exclusively own the root's `style.transform` (translate3d).
  // All zoom/viewport scaling is applied strictly to the inner `.puck-scale` child.
  const root = document.createElement("div");
  root.className = "select-none pointer-events-auto cursor-pointer group";
  root.style.zIndex = "60";

  const container = document.createElement("div");
  container.className =
    "puck-scale relative flex flex-col items-center select-none pointer-events-none transition-transform duration-150 ease-out";
  container.style.transformOrigin = "bottom center";
  container.style.willChange = "transform";

  const initialDims = getUserAvatarDimensions(13.5);
  // Free-standing Open Peeps Bust Sticker (synchronized with Smakr Pick dimensions)
  const charContainer = document.createElement("div");
  charContainer.className =
    "puck-char relative flex items-end justify-center overflow-visible";
  charContainer.style.width = `${initialDims.width}px`;
  charContainer.style.height = `${initialDims.height}px`;
  // Clean single elevation shadow instead of 5 chained drop-shadow filter passes
  charContainer.style.borderRadius = "9999px";
  charContainer.style.boxShadow = "0 3px 8px rgba(24, 22, 21, 0.22)";

  const renderSvgInto = (svgStr: string, _isMascotEngine = false) => {
    const cleaned = svgStr.replace(/<g data-layer="ambience">[\s\S]*?<\/g>/g, "");
    charContainer.innerHTML = cleaned;
    const svgEl = charContainer.querySelector("svg");
    if (svgEl) {
      svgEl.setAttribute("preserveAspectRatio", "xMidYMax meet");
      svgEl.style.width = "100%";
      svgEl.style.height = "100%";
      svgEl.style.display = "block";
      svgEl.style.overflow = "visible";
    }
  };

  if (avatarConfig) {
    renderSvgInto(buildOpenPeepsSvg(avatarConfig), false);
  } else if (avatarUrl && avatarUrl.startsWith("data:image/svg+xml")) {
    renderSvgInto(ensureBustAvatarSvg(avatarUrl), false);
  } else if (useMascot) {
    renderSvgInto(
      buildMascotSVGString(
        mascotConfig ?? getOfficialSmakrMascotConfig(),
        false,
        MASCOT_VIEWBOX_WIDTH,
        MASCOT_VIEWBOX_HEIGHT
      ),
      true
    );
  } else {
    renderSvgInto(buildOpenPeepsSvg(getOrCreateGuestOpenPeepsConfig()), false);
  }

  // Subtle warm-paper editorial micro-pill
  const badge = document.createElement("div");
  badge.className =
    "puck-badge -mt-1 relative z-20 bg-[#FAF7F2] text-[#181615]/85 font-bold text-[7px] tracking-[0.06em] uppercase leading-none px-1 py-0.5 rounded-full shadow-[0_1px_3px_rgba(24,22,21,0.12)] border border-[#181615]/12 whitespace-nowrap flex items-center gap-1 group-hover:scale-105 transition-transform";
  badge.style.fontFamily = "var(--font-comico), sans-serif";
  badge.innerHTML = `<span style="width:3.5px;height:3.5px;border-radius:9999px;background:#10B981;display:inline-block;"></span><span>You</span>`;

  // Glowing emerald GPS radar pulse dot directly beneath the bust
  const gpsDotWrapper = document.createElement("div");
  gpsDotWrapper.className = "relative flex items-center justify-center mt-0.5";

  const ripple = document.createElement("div");
  ripple.className =
    "absolute w-3 h-3 rounded-full bg-[#10B981]/30 border border-[#10B981]/50 animate-ping pointer-events-none";
  ripple.style.animationDuration = "2s";

  const gpsDot = document.createElement("div");
  gpsDot.className =
    "relative z-10 w-1.5 h-1.5 rounded-full bg-[#10B981] border-[1.5px] border-white shadow-[0_0_6px_#10B981]";

  gpsDotWrapper.appendChild(ripple);
  gpsDotWrapper.appendChild(gpsDot);

  container.appendChild(charContainer);
  container.appendChild(badge);
  container.appendChild(gpsDotWrapper);
  root.appendChild(container);
  return root;
}

/**
 * Calibrated zoom-responsive scale for user avatar bust.
 */
function applyPuckZoomScale(rootEl: HTMLElement, zoom: number, _containerWidth?: number) {
  const { width, height } = getUserAvatarDimensions(zoom);
  const charEl = rootEl.querySelector<HTMLElement>(".puck-char");
  if (charEl) {
    charEl.style.width = `${width}px`;
    charEl.style.height = `${height}px`;
  }
  const scaleEl = rootEl.querySelector<HTMLElement>(".puck-scale") ?? rootEl;
  scaleEl.style.transform = "scale(1)";
}

function createAquarellePinElement(
  venue: Venue,
  isSelected: boolean,
  onClick: () => void,
  overrideIconKey?: string | null,
  isWeeklyPickVenue = false,
  currentZoom?: number
): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "maplibregl-marker";
  root.style.position = "absolute";
  root.style.top = "0";
  root.style.left = "0";
  root.style.width = isWeeklyPickVenue ? "52px" : "48px";
  root.style.height = isWeeklyPickVenue ? "58px" : "54px";
  root.style.margin = "0";
  root.style.padding = "0";
  root.style.cursor = "pointer";
  root.style.userSelect = "none";
  root.style.overflow = "visible";

  const isPopup = venue.spot_type === "popup";
  root.dataset.isPopup = isPopup ? "1" : "0";
  root.dataset.isWeeklyPick = isWeeklyPickVenue ? "1" : "0";

  const popupStatus = getPopupStatus(venue);
  const kitchenStatus = venue.kitchen_status?.status;
  const isFreshBatch = kitchenStatus === "fresh_batch";
  const isLowStock = kitchenStatus === "low_stock";
  const isSoldOut = kitchenStatus === "sold_out";

  const taxonomy = resolveEntityTaxonomy(venue);
  const venueBadge = resolveVenueDisplayBadge(venue);
  const dishCustomKey = resolveCustomIconKey(taxonomy.dishCategory);
  const explicitVenueIcon = venue.icon ? resolveCustomIconKey(venue.icon) : null;
  const badgePinKey = resolveCustomIconKey(venueBadge.pinIcon);
  const categoryKey = overrideIconKey || badgePinKey || explicitVenueIcon || taxonomy.dishCategory || venue.food_category || "all";
  const rawIcon =
    !overrideIconKey && venue.icon
      ? String(venue.icon).replace(/[<>&"']/g, "").trim()
      : "";
  const customKey =
    (overrideIconKey ? resolveCustomIconKey(overrideIconKey) : null) ||
    badgePinKey ||
    explicitVenueIcon ||
    dishCustomKey ||
    resolveCustomIconKey(rawIcon) ||
    resolveCustomIconKey(categoryKey);
  const isCustomVectorKey = Boolean(customKey);
  const iconKey = customKey || overrideIconKey || rawIcon || categoryKey;
  root.dataset.iconKey = iconKey;
  const iconSvg = FOOD_PIN_SVG_MAP[iconKey] || FOOD_PIN_SVG_MAP[categoryKey] || FOOD_PIN_SVG_MAP.all;
  const curatedIcon = isCustomVectorKey
    ? ""
    : rawIcon
    ? rawIcon
    : venue.spot_type === "food_truck"
    ? "🚚"
    : venue.spot_type === "popup"
    ? "✨"
    : "";
  const isMatchaOrDumpling = isMatchaOrDumplingIcon(iconKey);
  const pinIconPx = isWeeklyPickVenue
    ? (isMatchaOrDumpling ? 56 : 44)
    : (isMatchaOrDumpling ? 51 : 39);
  const puckPx = isWeeklyPickVenue ? 50 : 46;
  const webpUrl =
    DISH_ICON_WEBP[iconKey] ||
    FILTER_CATEGORY_WEBP[iconKey] ||
    (categoryKey ? DISH_ICON_WEBP[categoryKey] || FILTER_CATEGORY_WEBP[categoryKey] : null);
  const pinGlyph = webpUrl
    ? `<img src="${webpUrl}" width="${pinIconPx}" height="${pinIconPx}" alt="${iconKey}" style="width:${pinIconPx}px;height:${pinIconPx}px;object-fit:contain;display:block;user-select:none;pointer-events:none;" />`
    : curatedIcon
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="${pinIconPx}" height="${pinIconPx}" viewBox="-2 -2 28 28" style="overflow:visible !important; display:block;"><text x="12" y="13" font-size="21" text-anchor="middle" dominant-baseline="central" style="font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif; user-select:none;">${curatedIcon}</text></svg>`
    : iconSvg
        .replace(/width="\d+"/, `width="${pinIconPx}"`)
        .replace(/height="\d+"/, `height="${pinIconPx}"`);

  const inner = document.createElement("div");
  inner.className = "pin-visual";
  inner.style.width = "100%";
  inner.style.height = "100%";
  inner.style.display = "flex";
  inner.style.flexDirection = "column";
  inner.style.alignItems = "center";
  inner.style.justifyContent = "flex-start";
  inner.style.position = "relative";
  inner.style.boxSizing = "border-box";
  inner.style.transformOrigin = "bottom center";

  if (popupStatus.lifecycle === "passed") {
    inner.style.opacity = "0.72";
  }

  const winterGlowHtml =
    isWinterThemeActive() && !isFreshBatch
      ? `<span aria-hidden="true" style="position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:9999px;background:rgba(245,158,11,0.14);border:1.5px solid rgba(232,74,39,0.28);pointer-events:none;z-index:0;"></span>`
      : "";

  const haloHtml = isFreshBatch
    ? `<div style="position:absolute;top:-6px;left:-6px;width:46px;height:46px;border-radius:9999px;border:2px solid #e84a27;background:rgba(232,74,39,0.25);animation:ping 1.4s cubic-bezier(0,0,0.2,1) infinite;pointer-events:none;"></div>`
    : "";

  let kitchenBadgeHtml = "";
  if (isFreshBatch) {
    kitchenBadgeHtml = `<div title="Fresh Batch Live" style="position:absolute;top:-5px;right:-5px;width:16px;height:16px;border-radius:9999px;background:#e84a27;color:white;font-size:10px;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,0.3);border:1.5px solid #fff;line-height:1;z-index:2;">🔥</div>`;
  } else if (isLowStock) {
    kitchenBadgeHtml = `<div title="Few Left Today" style="position:absolute;top:-5px;right:-5px;width:16px;height:16px;border-radius:9999px;background:#d97706;color:white;font-size:10px;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,0.3);border:1.5px solid #fff;line-height:1;z-index:2;">⚡</div>`;
  } else if (isSoldOut) {
    kitchenBadgeHtml = `<div title="Sold Out" style="position:absolute;top:-5px;right:-5px;width:16px;height:16px;border-radius:9999px;background:#57534e;color:white;font-size:9px;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,0.3);border:1.5px solid #fff;line-height:1;z-index:2;">✕</div>`;
  }

  const popupTopBadgeHtml = isPopup
    ? `<div style="
        position: absolute;
        bottom: -9px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(232, 74, 39, 0.94);
        color: #FAF7F2;
        font-family: var(--font-comico, sans-serif);
        font-size: 8px;
        font-weight: 700;
        line-height: 1;
        letter-spacing: 0.02em;
        padding: 2.5px 6px;
        border-radius: 9999px;
        border: none;
        box-shadow: 0 2px 6px rgba(24, 22, 21, 0.22);
        white-space: nowrap;
        pointer-events: none;
        z-index: 10;
        ${popupStatus.lifecycle === "passed" ? "opacity: 0.85;" : ""}
      ">Pop-up</div>`
    : "";

  inner.innerHTML = `
    <!-- Die-Cut Floating Dish Silhouette Pin (Crisp, perfectly centered ground dot) -->
    ${haloHtml}
    <div class="smakr-map-puck" style="
      width: 100%;
      height: 100%;
      box-sizing: border-box;
      padding: 0;
      margin: 0;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      overflow: visible !important;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
      cursor: pointer;
    ">
      ${popupTopBadgeHtml}
      ${kitchenBadgeHtml}
      ${winterGlowHtml}
      <div class="smakr-puck-icon" style="
        width: ${pinIconPx}px;
        height: ${pinIconPx}px;
        display: flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
        margin: 0;
        padding: 0;
        position: relative;
        z-index: 1;
        flex-shrink: 0;
        overflow: visible !important;
        transition: width 150ms ease, height 150ms ease;
      ">
        ${pinGlyph}
      </div>
    </div>
  `;

  const puckEl = inner.querySelector<HTMLElement>(".smakr-map-puck");
  if (puckEl) {
    puckEl.addEventListener("mouseenter", () => {
      if (root.dataset.selected !== "1") {
        puckEl.style.transform = "scale(1.10)";
      }
    });
    puckEl.addEventListener("mouseleave", () => {
      if (root.dataset.selected !== "1") {
        puckEl.style.transform = "scale(1.0)";
      }
    });
    puckEl.addEventListener("mousedown", () => {
      puckEl.style.transform = "scale(0.95)";
    });
    puckEl.addEventListener("mouseup", () => {
      puckEl.style.transform = root.dataset.selected === "1" ? "scale(1.0)" : "scale(1.10)";
    });
  }

  root.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });

  root.appendChild(inner);
  applyPinState(root, isSelected, currentZoom);
  return root;
}

/** Isolated snow layer so map move / card selection pause never re-renders MapRadarView. */
function MapSnowOverlay({
  isBooting,
  viewMode,
  isDesktopViewport,
  mapInstanceRef,
  isMapReady,
}: {
  isBooting: boolean;
  viewMode: string;
  isDesktopViewport: boolean;
  mapInstanceRef: React.RefObject<maplibregl.Map | null>;
  isMapReady: boolean;
}) {
  const hasSelectedVenue = useCityPulseStore((state) => Boolean(state.selectedVenue));
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!isMapReady || !map) return;

    let idleTimer: number | null = null;
    const onMoveStart = () => {
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
      setIsMoving(true);
    };
    const onMoveEnd = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        idleTimer = null;
        setIsMoving(false);
      }, 220);
    };

    map.on("movestart", onMoveStart);
    map.on("moveend", onMoveEnd);
    return () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      map.off("movestart", onMoveStart);
      map.off("moveend", onMoveEnd);
    };
  }, [isMapReady, mapInstanceRef]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
      <WinterSnowCanvas
        variant="map"
        targetFps={28}
        paused={
          Boolean(isBooting) ||
          viewMode === "feed" ||
          (!isDesktopViewport && viewMode !== "map") ||
          hasSelectedVenue ||
          isMoving
        }
      />
    </div>
  );
}

export function MapRadarView({ isBooting = false }: { isBooting?: boolean } = {}) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<maplibregl.Map | null>(null);
  const isBootingRef = useRef(isBooting);
  isBootingRef.current = isBooting;
  const winter = isWinterThemeActive();
  const [isDesktopViewport, setIsDesktopViewport] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktopViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const containerSizeRef = useRef({ width: 390, height: 844 });
  const markerPoolRef = useRef<
    Map<
      string,
      {
        marker: maplibregl.Marker;
        rootEl: HTMLElement;
        /** Cached per-pin visual wrapper so zoom frames never query the DOM. */
        visualEl: HTMLElement | null;
      }
    >
  >(new Map());
  const weeklyMarkerRef = useRef<maplibregl.Marker | null>(null);
  const weeklyPickIdRef = useRef<string | null>(null);
  const weeklyMascotSuppressedRef = useRef(false);
  const weeklyMascotRevealTimerRef = useRef<number | null>(null);
  const weeklyPlaceRightRef = useRef(false);
  const weeklyBustRef = useRef<HTMLDivElement | null>(null);
  const weeklyInnerRef = useRef<HTMLDivElement | null>(null);
  const weeklyBadgeRef = useRef<HTMLDivElement | null>(null);
  const weeklyImgRef = useRef<HTMLImageElement | null>(null);
  const venuePopupRef = useRef<maplibregl.Popup | null>(null);
  const flyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMapReadyRef = useRef(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const pendingMarkerAttachRef = useRef(false);
  const flushMarkersRef = useRef<(() => void) | null>(null);

  // Flush queued marker attachment immediately once boot dismissal finishes so
  // DOM pin creation never competes with the Peeps march animation.
  useEffect(() => {
    if (isBooting || !pendingMarkerAttachRef.current) return;
    pendingMarkerAttachRef.current = false;
    const raf = requestAnimationFrame(() => {
      flushMarkersRef.current?.();
    });
    return () => cancelAnimationFrame(raf);
  }, [isBooting]);
  // Future Map Filter slot
  const [isMapFilterOpen, setIsMapFilterOpen] = useState(false);
  void isMapFilterOpen;
  void setIsMapFilterOpen;

  // Fast, responsive Streets v2 default
  const [activeTheme, setActiveTheme] = useState<"streets" | "dataviz" | "aquarelle">("streets");
  const venues = useCityPulseStore((state) => state.venues);
  const foodPosts = useCityPulseStore((state) => state.foodPosts);
  // In map mode the focused card lives in the bottom dock; keeping selectedVenue
  // out of this component's render means opening/closing a card never
  // re-renders the 2,000-line map wrapper. Split/feed modes still get the venue
  // for the MapLibre popup.
  const selectedVenue = useCityPulseStore((state) =>
    state.viewMode === "map" ? null : state.selectedVenue
  );
  const setSelectedVenue = useCityPulseStore((state) => state.setSelectedVenue);
  const setIsVenueDetailModalOpen = useCityPulseStore((state) => state.setIsVenueDetailModalOpen);
  const mapCategory = useCityPulseStore((state) => state.mapCategory);
  const feedCategory = useCityPulseStore((state) => state.feedCategory);
  const selectedGroup = useCityPulseStore((state) => state.selectedGroup);
  const selectedDishCategory = useCityPulseStore((state) => state.selectedDishCategory);
  const selectedSpotKind = useCityPulseStore((state) => state.selectedSpotKind);
  const selectedCuisine = useCityPulseStore((state) => state.selectedCuisine);
  const selectedDietary = useCityPulseStore((state) => state.selectedDietary);
  const spotTypeFilter = useCityPulseStore((state) => state.filters.spot_type);
  const priceTierFilter = useCityPulseStore((state) => state.filters.price_tier);
  const staffPicksOnly = useCityPulseStore((state) => state.filters.staff_picks_only);
  const savedOnly = useCityPulseStore((state) => state.filters.saved_only);
  const savedPostIds = useCityPulseStore((state) => state.savedPostIds);
  const mapNeighborhood = useCityPulseStore((state) => state.mapNeighborhood);
  const openNow = useCityPulseStore((state) => state.filters.open_now);
  const mapCenter = useCityPulseStore((state) => state.mapCenter);
  const mapZoom = useCityPulseStore((state) => state.mapZoom);
  const weeklyPick = useCityPulseStore((state) => state.weeklyPick);
  const mascotConfig = useCityPulseStore((state) => state.mascotConfig);
  const userLocation = useCityPulseStore((state) => state.userLocation);
  const currentUser = useCityPulseStore((state) => state.currentUser);
  const mobileSheetState = useCityPulseStore((state) => state.mobileSheetState);
  const viewMode = useCityPulseStore((state) => state.viewMode);
  const userLocationMarkerRef = useRef<maplibregl.Marker | null>(null);
  const lastAvatarSigRef = useRef<string>("");
  const isProgrammaticFlightRef = useRef(false);
  const selectionFlightUntilRef = useRef(0);
  const { requestLocation } = useGeolocation();

  // Unified smooth flight logic matching the venue pins on the map
  const flyToTarget = useCallback(
    (lng: number, lat: number, targetZoom = 15.5, reason = "unspecified") => {
      const map = mapInstance.current;
      if (!map) {
        console.info("[locate] flyTo skipped (no map).", { reason });
        return;
      }

      const isMobile = typeof window !== "undefined" && window.innerWidth < 1024;
      const containerH =
        map.getContainer()?.clientHeight ||
        (typeof window !== "undefined" ? window.innerHeight : 650);
      // Venue pins and weekly-pick leave room below the pin for the spotlight card + pointer gap.
      const isVenuePin =
        reason === "venue-pin" ||
        reason === "weekly-pick" ||
        (reason === "mapCenter-effect" && Boolean(useCityPulseStore.getState().selectedVenue));
      const pinGap = reason === "weekly-pick" ? WEEKLY_PICK_PIN_GAP : SELECTION_PIN_GAP;
      const bottomPad = isMobile
        ? isVenuePin
          ? Math.min(
              containerH - 120,
              Math.max(360, SELECTION_CARD_HEIGHT + SELECTION_CARD_BOTTOM_INSET + pinGap)
            )
          : Math.min(160, Math.max(80, Math.round(containerH * 0.20)))
        : 0;

      const from = map.getCenter();
      const pxNow = map.project([lng, lat]);
      const viewW = map.getContainer()?.clientWidth || 390;
      const pxDist = Math.hypot(
        pxNow.x - viewW / 2,
        pxNow.y - (isMobile && isVenuePin ? containerH - bottomPad : containerH / 2)
      );
      const currentZoom = map.getZoom();
      const zoomDelta = Math.abs(targetZoom - currentZoom);
      const isNearbySameZoom = pxDist < 420 && zoomDelta < 0.75;
      const duration = selectionFlightDuration(pxDist, zoomDelta);

      console.info("[locate] flyTo", {
        reason,
        target: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        from: `${from.lat.toFixed(6)}, ${from.lng.toFixed(6)}`,
        zoom: targetZoom,
        bottomPad,
        duration,
      });

      isProgrammaticFlightRef.current = true;
      const cameraBase = {
        center: [lng, lat] as [number, number],
        zoom: targetZoom,
        essential: true,
        duration,
        pitch: 0,
        padding: {
          top: isMobile ? 60 : 0,
          bottom: bottomPad,
          left: 0,
          right: 0,
        },
        easing: (t: number) => 1 - Math.pow(1 - t, 3.2),
      };
      if (isNearbySameZoom) {
        map.easeTo(cameraBase);
      } else {
        map.flyTo({
          ...cameraBase,
          curve: Math.min(1.22, 0.75 + zoomDelta * 0.14),
        });
      }

      map.once("moveend", () => {
        isProgrammaticFlightRef.current = false;
      });
    },
    []
  );

  const handleLocateMe = useCallback(() => {
    const store = useCityPulseStore.getState();
    store.setIsLocating(true);
    console.info("[locate] button pressed", {
      storedUserLocation: store.userLocation,
      willFlyTo: store.userLocation
        ? [store.userLocation.lon, store.userLocation.lat]
        : "no stored fix — asking the browser only",
    });
    if (store.selectedVenue) {
      store.setSelectedVenue(null);
    }
    store.setMobileSheetState("peek");

    if (userLocation) {
      flyToTarget(userLocation.lon, userLocation.lat, 15.5, "locate-button");
    }
    requestLocation(true);
  }, [userLocation, flyToTarget, requestLocation]);

  // Trigger map resize on mobile sheet gestures and initial load
  useEffect(() => {
    if (!mapInstance.current) return;
    const handleResize = () => mapInstance.current?.resize();
    window.addEventListener("resize", handleResize);
    const timer = setTimeout(handleResize, 350);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timer);
    };
  }, [mobileSheetState]);

  // Synchronize markers to MapLibre via reusable DOM Marker Pool
  const renderMarkers = useCallback(() => {
    const map = mapInstance.current;
    if (!map || !isMapReadyRef.current) return;

    const state = useCityPulseStore.getState();
    const currentVenues = state.venues;
    const currentPosts = state.foodPosts;
    const currentSelectedId = state.selectedVenue?.id;
    const currentMapCategory = state.mapCategory;
    const currentFeedCategory = state.feedCategory;
    const currentGroup = state.selectedGroup;
    const currentDishCat = state.selectedDishCategory;
    const currentSpotKind = state.selectedSpotKind;
    const currentCuisine = state.selectedCuisine;
    const currentDietary = state.selectedDietary;
    const currentSpotType = state.filters.spot_type;
    const currentPriceTier = state.filters.price_tier;
    const currentStaffPicks = state.filters.staff_picks_only;
    const currentSavedOnly = state.filters.saved_only;
    const currentSavedIds = state.savedPostIds;
    const currentNeighborhood = state.mapNeighborhood;
    const currentOpenNow = state.filters.open_now;

    // Group posts by spot_id for fast O(1) venue-level dish matching
    const postsByVenueId = new Map<string, typeof currentPosts>();
    for (const p of currentPosts) {
      if (p.is_archived || p.is_published === false) continue;
      const list = postsByVenueId.get(p.spot_id);
      if (list) list.push(p);
      else postsByVenueId.set(p.spot_id, [p]);
    }

    const overrideIconByVenueId = new Map<string, string>();

    // Filter venues based on all 7 active store filter axes
    const visibleVenues = currentVenues.filter((venue) => {
      // Suppress pins for ended pop-ups in grace period or expired pop-ups
      const popupStatus = getPopupStatus(venue);
      if (popupStatus.hideMapPin) return false;

      const venuePosts = postsByVenueId.get(venue.id) ?? [];
      const venueTax = resolveEntityTaxonomy(venue);

      // 1. Taxonomy: Child dish category, Parent group, or legacy Category
      if (currentDishCat) {
        const venueMatches =
          venueTax.dishCategory === currentDishCat ||
          venue.food_category === currentDishCat;
        const matchingPost = venuePosts.find((p) => {
          const pTax = resolveEntityTaxonomy(venue, p);
          return pTax.dishCategory === currentDishCat || p.category === currentDishCat;
        });
        if (!venueMatches && !matchingPost) return false;
        overrideIconByVenueId.set(venue.id, currentDishCat);
      } else if (currentGroup) {
        const venueMatches = venueTax.group.id === currentGroup;
        const matchingPost = venuePosts.find(
          (p) => resolveEntityTaxonomy(venue, p).group.id === currentGroup
        );
        if (!venueMatches && !matchingPost) return false;
        const explicitIcon = venue.icon ? resolveCustomIconKey(venue.icon) : null;
        const matchedDishKey = explicitIcon || (matchingPost
          ? resolveEntityTaxonomy(venue, matchingPost).dishCategory || matchingPost.category
          : venueTax.dishCategory || venue.food_category);
        if (matchedDishKey) {
          overrideIconByVenueId.set(venue.id, matchedDishKey);
        }
      } else if (currentMapCategory !== "all" || currentFeedCategory !== "all") {
        const activeCat =
          currentFeedCategory !== "all" ? currentFeedCategory : currentMapCategory;
        const venueMatches =
          venue.food_category === activeCat || venueTax.dishCategory === activeCat;
        const matchingPost = venuePosts.find(
          (p) =>
            p.category === activeCat ||
            resolveEntityTaxonomy(venue, p).dishCategory === activeCat
        );
        if (!venueMatches && !matchingPost) return false;
      }

      // 2. Spot Kind / Spot Type
      if (currentSpotKind && venueTax.spotKind !== currentSpotKind) {
        return false;
      }
      if (currentSpotType && currentSpotType !== "all") {
        const vType = venue.spot_type || "restaurant";
        if (vType !== currentSpotType) return false;
      }

      // 3. Cuisine
      if (currentCuisine) {
        const venueHasCuisine = (venueTax.cuisines as string[]).includes(currentCuisine);
        const postHasCuisine = venuePosts.some((p) =>
          (resolveEntityTaxonomy(venue, p).cuisines as string[]).includes(currentCuisine)
        );
        if (!venueHasCuisine && !postHasCuisine) return false;
      }

      // 4. Dietary
      if (currentDietary.length > 0) {
        const vTags = venue.dietary_tags ?? [];
        const venueMatchesDiet = currentDietary.every((t) => vTags.includes(t));
        const postMatchesDiet = venuePosts.some((p) => {
          const pTags = p.dietary_tags ?? vTags;
          return currentDietary.every((t) => pTags.includes(t));
        });
        if (!venueMatchesDiet && !postMatchesDiet) return false;
      }

      // 5. Price Tier
      if (currentPriceTier) {
        const venueMatchesPrice = venue.price_level === currentPriceTier;
        const postMatchesPrice = venuePosts.some((p) => {
          if (p.price_tier === currentPriceTier) return true;
          if (typeof p.price_nok === "number" && p.price_nok > 0) {
            const tier = p.price_nok <= 120 ? "$" : p.price_nok <= 250 ? "$$" : "$$$";
            return tier === currentPriceTier;
          }
          return false;
        });
        if (!venueMatchesPrice && !postMatchesPrice) return false;
      }

      // 6. Staff Picks & Saved
      if (currentStaffPicks) {
        const postPicked = venuePosts.some((p) => p.is_official_pick);
        if (!venue.is_official_pick && !postPicked) return false;
      }
      if (currentSavedOnly) {
        const postSaved = venuePosts.some((p) => currentSavedIds.has(p.id));
        if (!currentSavedIds.has(venue.id) && !postSaved) return false;
      }

      // 7. Neighborhood & Open Now
      if (
        currentNeighborhood !== "all" &&
        venue.neighborhood !== currentNeighborhood
      ) {
        return false;
      }
      if (currentOpenNow && getVenueLiveOpenStatus(venue).isOpen !== true) return false;
      return true;
    });

    const visibleIds = new Set(visibleVenues.map((v) => v.id));
    const allStoreVenueIds = new Set(currentVenues.map((v) => v.id));

    // 1. Maintain pool: hide filtered markers (zero DOM destruction!), prune deleted venues
    markerPoolRef.current.forEach((entry, id) => {
      if (!allStoreVenueIds.has(id)) {
        entry.marker.remove();
        markerPoolRef.current.delete(id);
      } else if (!visibleIds.has(id)) {
        // Zero-allocation hide: pin remains anchored on map canvas without repainting
        entry.rootEl.style.display = "none";
      } else {
        entry.rootEl.style.display = "";
      }
    });

    // 2. Reconcile or create markers for visible venues
    const currentWeeklyVenueId = state.weeklyPick.venue_id;
    const currentZoom = map.getZoom();

    // Gently nudge neighboring pins apart at city zoom (< 14.8) so closely placed
    // spots (e.g. Crantz Cookies & Mint on Wheels in Bjørvika) don't cover each other.
    const offsetByVenueId = new Map<string, [number, number]>();
    if (currentZoom < 14.8 && visibleVenues.length > 1) {
      const pxPerDegLng = (512 * Math.pow(2, currentZoom)) / 360;
      const pxPerDegLat = pxPerDegLng / Math.cos((59.9145 * Math.PI) / 180);
      const minDist = 42;
      for (let i = 0; i < visibleVenues.length; i++) {
        const a = visibleVenues[i];
        for (let j = i + 1; j < visibleVenues.length; j++) {
          const b = visibleVenues[j];
          const dx = (b.longitude - a.longitude) * pxPerDegLng;
          const dy = -(b.latitude - a.latitude) * pxPerDegLat;
          const dist = Math.hypot(dx, dy);
          if (dist < minDist) {
            const push = (minDist - dist) / 2;
            const ux = dist > 0.5 ? dx / dist : 0.707;
            const uy = dist > 0.5 ? dy / dist : -0.707;
            const prevA = offsetByVenueId.get(a.id) ?? [0, 0];
            const prevB = offsetByVenueId.get(b.id) ?? [0, 0];
            offsetByVenueId.set(a.id, [Math.round(prevA[0] - ux * push), Math.round(prevA[1] - uy * push)]);
            offsetByVenueId.set(b.id, [Math.round(prevB[0] + ux * push), Math.round(prevB[1] + uy * push)]);
          }
        }
      }
    }

    visibleVenues.forEach((venue) => {
      const isSelected = currentSelectedId === venue.id;
      const isWeeklyPickVenue = venue.id === currentWeeklyVenueId;
      const popupStatus = getPopupStatus(venue);
      const kitchenStatus = venue.kitchen_status?.status ?? "normal";
      const overrideIconKey = overrideIconByVenueId.get(venue.id) ?? null;
      const venueTax = resolveEntityTaxonomy(venue);
      const venueBadge = resolveVenueDisplayBadge(venue);
      const badgePinKey = resolveCustomIconKey(venueBadge.pinIcon) || "";
      const dishKey = resolveCustomIconKey(venueTax.dishCategory) || venueTax.dishCategory;
      const pinKey = `v7|${badgePinKey}|${venue.icon ?? ""}|${dishKey}|${venue.spot_type ?? ""}|${popupStatus.status}|${popupStatus.lifecycle ?? ""}|${kitchenStatus}|${venue.food_category}|${venue.name}|${venue.popup_end_date ?? ""}|${overrideIconKey ?? ""}|${isWeeklyPickVenue ? "1" : "0"}`;
      const pinOffset = offsetByVenueId.get(venue.id) ?? [0, 0];

      let existing = markerPoolRef.current.get(venue.id);
      if (existing && existing.rootEl.dataset.pinKey !== pinKey) {
        existing.marker.remove();
        markerPoolRef.current.delete(venue.id);
        existing = undefined;
      }
      if (existing) {
        existing.marker.setLngLat([venue.longitude, venue.latitude]);
        existing.marker.setOffset(pinOffset);
        existing.rootEl.style.display = "";
        applyPinState(existing.rootEl, isSelected, currentZoom);
        return;
      }

      const handleSelect = () => {
        // Read the freshest venue snapshot so the handler never goes stale.
        const state = useCityPulseStore.getState();
        const current =
          state.venues.find((v) => v.id === venue.id) ?? venue;

        // Optimistic, instant selection: show the card + fly immediately, then
        // hydrate the richer detail in the background (no network wait in the
        // tap → animation path).
        setSelectedVenue({
          ...current,
          recent_checkins: [],
          recent_speed_tests: [],
        });

        if (state.viewMode !== "map") {
          flyToTarget(current.longitude, current.latitude, 15.5, "venue-pin");
        }
        // In map mode the store subscription owns the synchronized 520ms
        // pin glide + spotlight card rise (no duplicate flight here).

        void fetchVenueDetail(venue.id)
          .then((detail) => {
            if (useCityPulseStore.getState().selectedVenue?.id === venue.id) {
              setSelectedVenue(detail);
            }
          })
          .catch(() => {
            /* optimistic card remains */
          });
      };

      const el = createAquarellePinElement(
        venue,
        isSelected,
        handleSelect,
        overrideIconKey,
        isWeeklyPickVenue,
        currentZoom
      );
      el.dataset.pinKey = pinKey;

      const marker = new maplibregl.Marker({
        element: el,
        anchor: "center",
        offset: pinOffset,
      })
        .setLngLat([venue.longitude, venue.latitude])
        .addTo(map);

      markerPoolRef.current.set(venue.id, {
        marker,
        rootEl: el,
        visualEl: el.querySelector<HTMLElement>(".pin-visual"),
      });
    });
  }, [setSelectedVenue, flyToTarget]);

  // Floating "Pick of the Week" badge attached to the mascot marker
  const buildWeeklyBadge = useCallback((): HTMLDivElement => {
    const badge = document.createElement("div");
    badge.textContent = "Smakr Pick";
    Object.assign(badge.style, {
      position: "absolute",
      bottom: "calc(100% - 2px)",
      left: "50%",
      transform: "translateX(-50%)",
      background: "#e84a27",
      color: "#ffffff",
      fontFamily: "var(--font-comico, sans-serif)",
      fontSize: "8px",
      fontWeight: "700",
      letterSpacing: "0.02em",
      whiteSpace: "nowrap",
      padding: "1.5px 6px",
      borderRadius: "999px",
      border: "none",
      boxShadow: "0 2px 8px rgba(232, 74, 39, 0.35)",
      pointerEvents: "none",
      zIndex: "45",
    } as Partial<CSSStyleDeclaration>);
    return badge;
  }, []);

  const openWeeklyVenue = useCallback(() => {
    const state = useCityPulseStore.getState();
    const pick = state.weeklyPick;
    const [lng, lat] = pick.coords;
    const existingVenue = state.venues.find((v) => v.id === pick.venue_id);

    // Stay on the map view (never force-open the full-screen restaurant detail sheet)
    state.setIsVenueDetailModalOpen(false);
    if (state.mobileSheetState !== "peek") {
      state.setMobileSheetState("peek");
    }

    if (existingVenue) {
      // Instant optimistic card; hydrate details in the background.
      setSelectedVenue({
        ...existingVenue,
        recent_checkins: [],
        recent_speed_tests: [],
      });
      void fetchVenueDetail(existingVenue.id)
        .then((detail) => {
          if (useCityPulseStore.getState().selectedVenue?.id === existingVenue.id) {
            setSelectedVenue(detail);
          }
        })
        .catch(() => {
          /* optimistic card remains */
        });
    } else {
      setSelectedVenue({
        id: pick.venue_id,
        name: pick.dish_name,
        address: "Oslo, Norway",
        neighborhood: "sentrum",
        latitude: lat,
        longitude: lng,
        city: "Oslo",
        place_type: "cafe",
        food_category: "coffee",
        cover_image_url: pick.dish_image,
        vibe: {
          seat_score: 8,
          seat_label: "Available",
          noise_score: 4,
          noise_label: "Lively",
          outlets_percentage: 50,
          outlets_label: "Available",
          overall_status: "optimal",
          overall_score: 8,
          active_checkins_count: 1,
          last_checkin_at: null,
          is_live: true,
          decay_factor: 1,
          avg_download_mbps: null,
          avg_ping_ms: null,
        },
        has_wifi: true,
        has_outlets: true,
        silent_zone: false,
        outdoor_seating: false,
        dog_friendly: false,
        open_late: false,
        baseline_seats: 10,
        baseline_noise: 5,
        baseline_outlets: true,
        recent_checkins: [],
        recent_speed_tests: [],
      });
    }

    if (useCityPulseStore.getState().viewMode !== "map") {
      flyToTarget(lng, lat, 15.6, "weekly-pick");
    }
    // In map mode the store subscription owns the synchronized camera glide.
  }, [setSelectedVenue, flyToTarget]);

  // Anchor the official Smakr pointing mascot bust exclusively to the Weekly Pick.
  const updateWeeklyScale = useCallback((zoom: number) => {
    const bust = weeklyBustRef.current;
    const inner = weeklyInnerRef.current;
    const pinScale = getZoomMarkerScale(zoom);
    if (bust) {
      const { height } = getMapMascotDimensions(zoom);
      bust.style.transform = `scale(${height / WEEKLY_BASE_HEIGHT})`;
    }
    if (inner) {
      // Keep the fingertip a constant gap from the (zoom-scaled) pin icon:
      // pins shrink to 0.58x when zoomed out, so a fixed 26px gap drifted away.
      const gap = Math.round(26 * pinScale);
      inner.style.left = `${
        weeklyPlaceRightRef.current
          ? gap - Math.round(0.0613 * WEEKLY_BASE_WIDTH)
          : -gap - Math.round(0.9387 * WEEKLY_BASE_WIDTH)
      }px`;
    }
  }, []);

  const renderWeeklyMarker = useCallback(() => {
    const map = mapInstance.current;
    if (!map || !isMapReadyRef.current) return;

    const state = useCityPulseStore.getState();
    const pick = state.weeklyPick;
    const [lng, lat] = pick.coords;
    if (typeof lng !== "number" || typeof lat !== "number") return;
    // Hide the map mascot only while the weekly spot or an adjacent pin is selected.
    const isSuppressed = shouldSuppressMapMascot(state.selectedVenue, pick, map);
    const hideMascot = isSuppressed;
    weeklyMascotSuppressedRef.current = isSuppressed;

    // Check if any filter is active and whether the Weekly Pick venue is hidden by it.
    // Guard on markerPoolRef.size > 0 so early boot never hides the mascot before pins mount.
    const hasActiveFilter =
      Boolean(state.selectedDishCategory) ||
      Boolean(state.selectedGroup) ||
      state.mapCategory !== "all" ||
      state.feedCategory !== "all" ||
      Boolean(state.selectedSpotKind) ||
      Boolean(state.selectedCuisine) ||
      state.selectedDietary.length > 0 ||
      Boolean(state.filters.spot_type && state.filters.spot_type !== "all") ||
      Boolean(state.filters.price_tier) ||
      Boolean(state.filters.staff_picks_only) ||
      Boolean(state.filters.saved_only) ||
      state.mapNeighborhood !== "all" ||
      Boolean(state.filters.open_now);

    if (hasActiveFilter && markerPoolRef.current.size > 0) {
      const pickPoolEntry = markerPoolRef.current.get(pick.venue_id);
      const isPickVenueVisible = pickPoolEntry
        ? pickPoolEntry.rootEl.style.display !== "none"
        : false;
      if (!isPickVenueVisible) {
        if (weeklyMarkerRef.current) {
          weeklyMarkerRef.current.getElement().style.display = "none";
        }
        return;
      }
    }

    // Rebuild only when the pick actually changes. Zoom/move never touch the DOM.
    if (weeklyMarkerRef.current && weeklyPickIdRef.current !== pick.venue_id) {
      weeklyMarkerRef.current.remove();
      weeklyMarkerRef.current = null;
      weeklyBustRef.current = null;
      weeklyInnerRef.current = null;
      weeklyBadgeRef.current = null;
      weeklyImgRef.current = null;
    }

    // Screen-space collision avoidance against the user's "YOU" avatar marker
    let placeRight = false;
    if (state.userLocation) {
      try {
        const youPt = map.project([state.userLocation.lon, state.userLocation.lat]);
        const pickPt = map.project([lng, lat]);
        if (Math.hypot(youPt.x - pickPt.x, youPt.y - pickPt.y) < 58) {
          placeRight = youPt.x < pickPt.x;
        }
      } catch {}
    }
    weeklyPlaceRightRef.current = placeRight;

    const winterMascot = isWinterThemeActive();
    const weeklyHeight = winterMascot ? Math.round(WEEKLY_BASE_HEIGHT * (1446.375 / 1288.913)) : WEEKLY_BASE_HEIGHT;
    const weeklyYFraction = winterMascot ? 0.5673 : 0.5145;
    const weeklyPctY = (weeklyYFraction * 100).toFixed(2);
    const weeklyImgSrc = winterMascot ? "/mascot/smakr-rudolf-pointing.svg" : "/mascot/smakr-pick-pointing.svg";

    const updateInnerPlacement = () => {
      const inner = weeklyInnerRef.current;
      const badge = weeklyBadgeRef.current;
      if (!inner || !badge) return;
      // Fingertip lock calibrated to SVG viewBox height (regular vs antler-expanded Rudolf)
      const gap = Math.round(26 * getZoomMarkerScale(map.getZoom()));
      const leftOffset = placeRight
        ? gap - Math.round(0.0613 * WEEKLY_BASE_WIDTH)
        : -gap - Math.round(0.9387 * WEEKLY_BASE_WIDTH);
      const topOffset = -Math.round(weeklyYFraction * weeklyHeight);
      inner.style.left = `${leftOffset}px`;
      inner.style.top = `${topOffset}px`;
      badge.style.transform = "translateX(-50%)";
      if (weeklyBustRef.current) {
        // Pivot the zoom scale on the fingertip so the hand never drifts off
        // the pin while the mascot shrinks/grows.
        weeklyBustRef.current.style.transformOrigin = placeRight
          ? `6.13% ${weeklyPctY}%`
          : `93.87% ${weeklyPctY}%`;
      }
      if (weeklyImgRef.current) {
        weeklyImgRef.current.style.transform = placeRight ? "scaleX(-1)" : "none";
      }
    };

    if (!weeklyMarkerRef.current) {
      // Root element is owned by MapLibre for GPS projection: MUST be absolute top:0 left:0
      const root = document.createElement("div");
      root.className = "maplibregl-marker weekly-pick-marker-root";
      root.style.position = "absolute";
      root.style.top = "0";
      root.style.left = "0";
      root.style.width = "0px";
      root.style.height = "0px";
      root.style.margin = "0";
      root.style.padding = "0";
      root.style.pointerEvents = "none";
      root.style.zIndex = "18";
      root.style.display = "block";

      const inner = document.createElement("div");
      inner.className =
        "weekly-pick-marker-inner relative flex flex-col items-center group cursor-pointer select-none pointer-events-auto";
      inner.style.position = "absolute";
      inner.style.zIndex = "65";

      const badge = buildWeeklyBadge();

      const bustContainer = document.createElement("div");
      bustContainer.className = "weekly-pick-bust-inner";
      bustContainer.style.width = `${WEEKLY_BASE_WIDTH}px`;
      bustContainer.style.height = `${weeklyHeight}px`;
      bustContainer.style.position = "relative";
      bustContainer.style.transformOrigin = placeRight ? `6.13% ${weeklyPctY}%` : `93.87% ${weeklyPctY}%`;
      bustContainer.style.willChange = "transform";
      bustContainer.innerHTML = `
        <img
          src="${weeklyImgSrc}"
          alt="Smakr Pick"
          width="${WEEKLY_BASE_WIDTH}"
          height="${weeklyHeight}"
          style="display:block; width:100%; height:100%; object-fit:contain; pointer-events:none;"
        />
      `;

      // Badge lives inside the bust so it stays glued to the mascot's head at
      // every zoom level (the bust is scaled around the fingertip).
      bustContainer.appendChild(badge);
      inner.appendChild(bustContainer);
      weeklyInnerRef.current = inner;
      weeklyBadgeRef.current = badge;
      weeklyBustRef.current = bustContainer;
      weeklyImgRef.current = bustContainer.querySelector("img");

      inner.addEventListener("click", (e) => {
        e.stopPropagation();
        void openWeeklyVenue();
      });

      root.appendChild(inner);

      const marker = new maplibregl.Marker({
        element: root,
        anchor: "center",
      })
        .setLngLat([lng, lat])
        .addTo(map);

      weeklyMarkerRef.current = marker;
      weeklyPickIdRef.current = pick.venue_id;
      if (hideMascot) root.style.display = "none";
    } else {
      weeklyMarkerRef.current.setLngLat([lng, lat]);
      const rootEl = weeklyMarkerRef.current.getElement();
      if (hideMascot) {
        rootEl.style.display = "none";
      } else {
        // Cancel any lingering fill:"forwards" exit animation so opacity can never stick at 0
        if (weeklyInnerRef.current) {
          for (const anim of weeklyInnerRef.current.getAnimations()) anim.cancel();
          weeklyInnerRef.current.style.opacity = "";
          weeklyInnerRef.current.style.transform = "";
        }
        rootEl.style.display = "block";
      }
    }

    updateInnerPlacement();
    updateWeeklyScale(map.getZoom());
  }, [buildWeeklyBadge, openWeeklyVenue, updateWeeklyScale]);

  // 1. Initialize MapLibre
  useEffect(() => {
    if (!mapContainer.current || mapInstance.current) return;

    const styles = getMapStyles();
    const styleUrl = styles[activeTheme];

    const currentCenter = useCityPulseStore.getState().mapCenter;
    const currentZoom = useCityPulseStore.getState().mapZoom;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: styleUrl,
      center: currentCenter,
      zoom: currentZoom,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      maxPitch: 60,
      minZoom: 9,
      maxZoom: 19,
      doubleClickZoom: true,
      fadeDuration: 110,
      maxTileCacheSize: 220,
      refreshExpiredTiles: false,
    });

    mapInstance.current = map;
    if (typeof window !== "undefined") {
      const win = window as unknown as { __cityPulseMap?: maplibregl.Map; __smakrMap?: maplibregl.Map };
      win.__cityPulseMap = map;
      win.__smakrMap = map;
    }
    const instanceId = ++MAP_INSTANCE_SEQ;
    console.info("[locate] map created", {
      instanceId,
      initialCenter: `${mapCenter[1].toFixed(6)}, ${mapCenter[0].toFixed(6)}`,
      initialZoom: mapZoom,
    });

    // Cache container dimensions so map.on("move") performs zero DOM layout reads
    const syncContainerSize = () => {
      const el = mapContainer.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        containerSizeRef.current = { width: w, height: h };
      }
    };
    syncContainerSize();
    const containerResizeObserver =
      typeof ResizeObserver !== "undefined" && mapContainer.current
        ? new ResizeObserver(syncContainerSize)
        : null;
    if (containerResizeObserver && mapContainer.current) {
      containerResizeObserver.observe(mapContainer.current);
    }

    // Attach marker DOM cleanly only after PeepsBootScreen has dismissed so DOM
    // pin creation never competes with the boot crowd march.
    const attachMarkers = () => {
      renderMarkers();
      renderWeeklyMarker();
    };
    flushMarkersRef.current = attachMarkers;
    const scheduleMarkerAttachment = () => {
      if (isBootingRef.current) {
        pendingMarkerAttachRef.current = true;
        return;
      }
      requestAnimationFrame(attachMarkers);
    };

    let winterPaletteAppliedStyle: unknown = null;
    const ensureWinterPalette = () => {
      const styleObj = map.getStyle();
      if (!styleObj || winterPaletteAppliedStyle === styleObj) return;
      winterPaletteAppliedStyle = styleObj;
      applyWinterMapPalette(map);
    };

    // Guarded resize: `map.resize()` can synchronously re-enter `moveend`, which
    // previously recursed into "Maximum call stack size exceeded". The flag is
    // released on the next macrotask so genuine later resizes still work.
    let resizing = false;
    const safeResize = () => {
      if (resizing || !mapInstance.current) return;
      resizing = true;
      try {
        map.resize();
        syncContainerSize();
      } finally {
        setTimeout(() => {
          resizing = false;
        }, 0);
      }
    };

    map.on("resize", syncContainerSize);

    map.on("load", () => {
      isMapReadyRef.current = true;
      setIsMapReady(true);
      ensureWinterPalette();
      safeResize();
      scheduleMarkerAttachment();
      // Catch a late layout pass (mobile browser chrome / sheet settling).
      requestAnimationFrame(() => safeResize());
    });

    map.on("style.load", () => {
      winterPaletteAppliedStyle = null;
      ensureWinterPalette();
      if (!isMapReadyRef.current) return;
      safeResize();
      scheduleMarkerAttachment();
    });

    // Pin scaling is pure CSS: crossing a zoom threshold writes one custom
    // property on the container. No marker is touched per frame.
    let lastPinScale = -1;
    const syncPinScaleVar = (z: number) => {
      const scale = getZoomMarkerScale(z);
      if (scale === lastPinScale) return;
      lastPinScale = scale;
      mapContainer.current?.style.setProperty("--pin-scale", String(scale));
    };
    syncPinScaleVar(map.getZoom());

    // Auto-dismiss the floating venue card when the user zooms OUT past city
    // level. Guard on a *decreasing* zoom so the programmatic fly-IN (from a
    // zoomed-out view) doesn't immediately clear the card that was just opened.
    let lastZoom = map.getZoom();
    map.on("zoom", () => {
      const z = map.getZoom();
      const zoomingOut = z < lastZoom;
      lastZoom = z;
      if (z < 13.8 && zoomingOut && !isProgrammaticFlightRef.current) {
        const state = useCityPulseStore.getState();
        if (state.selectedVenue) {
          state.setSelectedVenue(null);
        }
      }

      syncPinScaleVar(z);

      updateWeeklyScale(z);

      if (userLocationMarkerRef.current) {
        const el = userLocationMarkerRef.current.getElement();
        if (el) applyPuckZoomScale(el, z, mapContainer.current?.clientWidth);
      }
    });

    let wasDecluttered = map.getZoom() < 14.8;
    map.on("zoomend", () => {
      const nextDecluttered = map.getZoom() < 14.8;
      if (nextDecluttered !== wasDecluttered) {
        wasDecluttered = nextDecluttered;
        renderMarkers();
      }
    });

    const checkSpotlightDriftDismiss = (requireUserEvent: boolean, ev?: { originalEvent?: unknown }) => {
      if (requireUserEvent && (!ev?.originalEvent || isProgrammaticFlightRef.current)) return;
      const moveState = useCityPulseStore.getState();
      // Never auto-dismiss while the full venue detail sheet is open or during a deep-link flight lock
      if (moveState.isVenueDetailModalOpen || Date.now() < moveState.deepLinkLockUntil) return;
      if (
        moveState.viewMode === "map" &&
        moveState.selectedVenue &&
        Date.now() >= selectionFlightUntilRef.current
      ) {
        const v = moveState.selectedVenue;
        if (typeof v.longitude === "number" && typeof v.latitude === "number") {
          const p = map.project([v.longitude, v.latitude]);
          const { width: w, height: h } = containerSizeRef.current;
          const targetX = w / 2;
          const cardTop = h - (SELECTION_CARD_HEIGHT + SELECTION_CARD_BOTTOM_INSET);
          const pinGap =
            v.id === moveState.weeklyPick.venue_id ? WEEKLY_PICK_PIN_GAP : SELECTION_PIN_GAP;
          const targetY = cardTop - pinGap;
          const drift = Math.hypot(p.x - targetX, p.y - targetY);
          if (drift > 36) {
            moveState.setSelectedVenue(null);
            moveState.setBottomSheetOpen(false);
          }
        }
      }
    };

    const clearFlightLockOnUserGesture = (e: { originalEvent?: unknown }) => {
      if (!e?.originalEvent) return;
      selectionFlightUntilRef.current = 0;
      isProgrammaticFlightRef.current = false;
      useCityPulseStore.getState().setDeepLinkLockUntil(0);
    };
    map.on("dragstart", clearFlightLockOnUserGesture);
    map.on("touchstart", clearFlightLockOnUserGesture);

    map.on("move", (e) => {
      checkSpotlightDriftDismiss(true, e);
    });

    map.on("moveend", () => {
      // If a card is open and the user has panned/zoomed the map away from the
      // pin's landing spot, dismiss it — the fixed card would no longer line up
      // with its icon.
      checkSpotlightDriftDismiss(false);

      const currentState = useCityPulseStore.getState();
      const currentPickId = currentState.weeklyPick.venue_id;
      if (!weeklyMarkerRef.current || weeklyPickIdRef.current !== currentPickId) {
        renderWeeklyMarker();
      } else if (
        weeklyMarkerRef.current.getElement().style.display === "none" &&
        !shouldSuppressMapMascot(currentState.selectedVenue, currentState.weeklyPick, map) &&
        weeklyMascotRevealTimerRef.current === null
      ) {
        // Reconcile after map pans/zooms so the mascot never stays stuck hidden
        renderWeeklyMarker();
      }
      if (process.env.NODE_ENV !== "production") {
        const c = map.getCenter();
        console.info("[locate] camera settled", {
          instanceId,
          center: `${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`,
          zoom: +map.getZoom().toFixed(2),
        });
      }
    });

    // Single click on empty map: deselects the venue immediately. No extra
    // camera ease — the dock card shrink is the closing motion.
    map.on("click", () => {
      const state = useCityPulseStore.getState();
      if (state.selectedVenue || state.bottomSheetOpen) {
        state.setSelectedVenue(null);
        state.setBottomSheetOpen(false);
      }
      if (state.mobileSheetState !== "peek") {
        state.setMobileSheetState("peek");
      }
    });

    const handleResize = () => {
      safeResize();
      if (userLocationMarkerRef.current && mapInstance.current) {
        const el = userLocationMarkerRef.current.getElement();
        if (el) {
          applyPuckZoomScale(
            el,
            mapInstance.current.getZoom(),
            containerSizeRef.current.width
          );
        }
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    if (mapContainer.current) resizeObserver.observe(mapContainer.current);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (flyTimerRef.current) clearTimeout(flyTimerRef.current);
      if (weeklyMascotRevealTimerRef.current !== null) {
        window.clearTimeout(weeklyMascotRevealTimerRef.current);
        weeklyMascotRevealTimerRef.current = null;
      }
      containerResizeObserver?.disconnect();
      resizeObserver.disconnect();
      markerPoolRef.current.forEach(({ marker }) => marker.remove());
      markerPoolRef.current.clear();
      if (weeklyMarkerRef.current) weeklyMarkerRef.current.remove();
      if (userLocationMarkerRef.current) {
        userLocationMarkerRef.current.remove();
        userLocationMarkerRef.current = null;
      }
      isMapReadyRef.current = false;
      setIsMapReady(false);
      if (typeof window !== "undefined") {
        delete (window as unknown as { __cityPulseMap?: maplibregl.Map }).__cityPulseMap;
        delete (window as unknown as { __smakrMap?: maplibregl.Map }).__smakrMap;
      }
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // 2. Re-render / filter markers when venues or any active store filter changes (selection decoupled)
  useEffect(() => {
    if (isBootingRef.current) {
      pendingMarkerAttachRef.current = true;
      return;
    }
    renderMarkers();
    renderWeeklyMarker();
  }, [
    venues,
    foodPosts,
    mapCategory,
    feedCategory,
    selectedGroup,
    selectedDishCategory,
    selectedSpotKind,
    selectedCuisine,
    selectedDietary,
    spotTypeFilter,
    priceTierFilter,
    staffPicksOnly,
    savedOnly,
    savedPostIds,
    mapNeighborhood,
    openNow,
    weeklyPick.venue_id,
    renderMarkers,
    renderWeeklyMarker,
  ]);

  // 2.1 Selection highlight + camera padding are applied imperatively from the
  // store, so selecting a map pin/card doesn't re-render this map wrapper.
  useEffect(() => {
    const flyToSelectedVenue = () => {
      const map = mapInstance.current;
      const state = useCityPulseStore.getState();
      const venue = state.selectedVenue;
      if (!map || !venue || state.viewMode !== "map") return;
      if (typeof venue.longitude !== "number" || typeof venue.latitude !== "number") return;

      const currentZoom = map.getZoom();
      const targetZoom = Math.max(currentZoom, 15.4);
      const zoomDelta = Math.max(0, targetZoom - currentZoom);
      const isMobileViewport =
        typeof window !== "undefined" && window.innerWidth < 1024;
      const mapHeight = map.getContainer().clientHeight || 844;
      const cardTop =
        mapHeight - (SELECTION_CARD_HEIGHT + SELECTION_CARD_BOTTOM_INSET);

      // Deterministic Mercator math: solve for the camera centre that projects
      // the selected venue cleanly ABOVE the spotlight card + pointer arrow
      // (and above the perched mascot/bubble on Weekly Pick cards).
      const pinGap =
        venue.id === state.weeklyPick.venue_id ? WEEKLY_PICK_PIN_GAP : SELECTION_PIN_GAP;
      let center: [number, number] = [venue.longitude, venue.latitude];
      if (isMobileViewport) {
        const targetY = cardTop - pinGap;
        // Derive the map's world size from the public projection so the math
        // works regardless of MapLibre's internal tile size.
        const p0 = map.project([venue.longitude, venue.latitude]);
        const p1 = map.project([venue.longitude + 1, venue.latitude]);
        const worldSizeCurrent = (p1.x - p0.x) * 360;
        const worldSize = worldSizeCurrent * Math.pow(2, targetZoom - currentZoom);
        const venueMerc = maplibregl.MercatorCoordinate.fromLngLat([
          venue.longitude,
          venue.latitude,
        ]);
        const centerY = venueMerc.y - (targetY - mapHeight / 2) / worldSize;
        const centerMerc = new maplibregl.MercatorCoordinate(venueMerc.x, centerY);
        const lngLat = centerMerc.toLngLat();
        center = [lngLat.lng, lngLat.lat];
      }

      // Time the flight by both screen distance and zoom change: nearby zoomed-in
      // switches glide fast; zoomed-out or cross-city jumps take longer so tiles
      // stream smoothly without popping.
      const container = map.getContainer();
      const viewW = container.clientWidth || 390;
      const viewH = container.clientHeight || mapHeight;
      const pinNow = map.project([venue.longitude, venue.latitude]);
      const targetScreenX = viewW / 2;
      const targetScreenY = isMobileViewport ? cardTop - pinGap : viewH / 2;
      const panDistance = Math.hypot(
        pinNow.x - targetScreenX,
        pinNow.y - targetScreenY
      );
      const flightDuration = selectionFlightDuration(panDistance, zoomDelta);

      // Mark this as a programmatic flight so the pan-away guard doesn't
      // dismiss the card while the camera is flying to it. Use a time window
      // because setPadding/fly can emit more than one moveend.
      isProgrammaticFlightRef.current = true;
      selectionFlightUntilRef.current = Date.now() + flightDuration + 600;
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      const camera = {
        center,
        zoom: targetZoom,
        duration: flightDuration,
        easing: (t: number) => 1 - Math.pow(1 - t, 3.2),
        essential: true,
      } as const;
      // Zoomed-out or cross-city clicks arc proportionally to zoomDelta; already
      // zoomed-in neighborhood pans & card swipes use a calm linear easeTo.
      if (panDistance > 750 || zoomDelta > 1.35) {
        map.flyTo({ ...camera, curve: Math.min(1.18, 0.72 + zoomDelta * 0.16) });
      } else {
        map.easeTo(camera);
      }
      map.once("moveend", () => {
        isProgrammaticFlightRef.current = false;
      });
    };

    const applySelection = (prevId: string | null, nextId: string | null) => {
      const map = mapInstance.current;
      if (!map) return;
      const zoom = map.getZoom();
      if (prevId) {
        const prevEntry = markerPoolRef.current.get(prevId);
        if (prevEntry) applyPinState(prevEntry.rootEl, false, zoom);
      }
      if (nextId) {
        const nextEntry = markerPoolRef.current.get(nextId);
        if (nextEntry) applyPinState(nextEntry.rootEl, true, zoom);
        flyToSelectedVenue();
      } else if (typeof window !== "undefined" && window.innerWidth < 1024) {
        // Restore the resting-map clearance smoothly in sync with card close.
        map.easeTo({
          padding: { top: 60, bottom: 160, left: 0, right: 0 },
          duration: 300,
          easing: (t: number) => 1 - Math.pow(1 - t, 3),
          essential: true,
        });
      }

      // Smoothly hand off between the map mascot and the card's perched mascot
      // on click/unclick, and hide the mascot if a neighboring pin is selected.
      const weeklyRoot = weeklyMarkerRef.current?.getElement();
      if (weeklyRoot) {
        const currentState = useCityPulseStore.getState();
        const inner = weeklyInnerRef.current;
        const shouldHide = shouldSuppressMapMascot(
          currentState.selectedVenue,
          currentState.weeklyPick,
          map
        );

        // Always cancel any pending reveal timer so rapid taps never race
        if (weeklyMascotRevealTimerRef.current !== null) {
          window.clearTimeout(weeklyMascotRevealTimerRef.current);
          weeklyMascotRevealTimerRef.current = null;
        }

        if (shouldHide) {
          const wasAlreadyHidden =
            weeklyMascotSuppressedRef.current && weeklyRoot.style.display === "none";
          weeklyMascotSuppressedRef.current = true;
          if (!wasAlreadyHidden && inner && typeof inner.animate === "function") {
            for (const anim of inner.getAnimations()) anim.cancel();
            const exitAnim = inner.animate(
              [
                { opacity: 1, transform: "translateY(0) scale(1)" },
                { opacity: 0, transform: "translateY(-8px) scale(0.84)" },
              ],
              {
                duration: 180,
                easing: "cubic-bezier(0.22,1,0.36,1)",
                fill: "forwards",
              }
            );
            exitAnim.addEventListener("finish", () => {
              const latest = useCityPulseStore.getState();
              if (
                shouldSuppressMapMascot(
                  latest.selectedVenue,
                  latest.weeklyPick,
                  mapInstance.current
                )
              ) {
                weeklyRoot.style.display = "none";
              }
              // Always cancel fill:"forwards" so inner never remains stuck at opacity:0
              exitAnim.cancel();
            });
          } else {
            if (inner) {
              for (const anim of inner.getAnimations()) anim.cancel();
              inner.style.opacity = "";
              inner.style.transform = "";
            }
            weeklyRoot.style.display = "none";
          }
        } else {
          const wasHidden =
            weeklyMascotSuppressedRef.current || weeklyRoot.style.display === "none";
          weeklyMascotSuppressedRef.current = false;

          const revealMascot = () => {
            weeklyMascotRevealTimerRef.current = null;
            const st = useCityPulseStore.getState();
            if (
              shouldSuppressMapMascot(
                st.selectedVenue,
                st.weeklyPick,
                mapInstance.current
              )
            ) {
              return;
            }
            const root = weeklyMarkerRef.current?.getElement();
            if (!root) return;
            const curInner = weeklyInnerRef.current;
            if (curInner) {
              for (const anim of curInner.getAnimations()) anim.cancel();
              curInner.style.opacity = "";
              curInner.style.transform = "";
            }
            root.style.display = "block";
            if (wasHidden && curInner && typeof curInner.animate === "function") {
              curInner.animate(
                [
                  { opacity: 0, transform: "translateY(10px) scale(0.84)" },
                  { opacity: 1, transform: "translateY(0) scale(1)" },
                ],
                {
                  duration: 280,
                  easing: "cubic-bezier(0.22,1,0.36,1)",
                  fill: "none",
                }
              );
            }
          };

          // Cancel any in-flight exit animation immediately so it cannot fire after deselect
          if (inner) {
            for (const anim of inner.getAnimations()) anim.cancel();
            inner.style.opacity = "";
            inner.style.transform = "";
          }

          if (wasHidden) {
            weeklyMascotRevealTimerRef.current = window.setTimeout(revealMascot, 180);
          } else {
            revealMascot();
          }
        }
      }
    };

    const unsubscribe = useCityPulseStore.subscribe((state, prevState) => {
      const nextId = state.selectedVenue?.id ?? null;
      const prevId = prevState.selectedVenue?.id ?? null;
      if (nextId !== prevId) {
        applySelection(prevId, nextId);
        return;
      }
      // Feed card taps set selectedVenue first (still in feed/split mode) and
      // then switch to map mode. Fly once the map is actually visible and
      // re-apply the map-mode selected pin scale (1.55x) so the icon matches a
      // pin tapped directly on the map.
      if (state.viewMode === "map" && prevState.viewMode !== "map") {
        const m = mapInstance.current;
        if (nextId) {
          const entry = markerPoolRef.current.get(nextId);
          if (entry && m) {
            const visual = entry.visualEl;
            if (visual) {
              visual.style.transition = "transform 260ms cubic-bezier(0.22,1,0.36,1)";
              window.setTimeout(() => {
                visual.style.transition = "";
              }, 280);
            }
            applyPinState(entry.rootEl, true, m.getZoom());
          }
          flyToSelectedVenue();
        } else if (
          m &&
          weeklyMarkerRef.current &&
          !shouldSuppressMapMascot(null, state.weeklyPick, m)
        ) {
          if (weeklyInnerRef.current) {
            for (const anim of weeklyInnerRef.current.getAnimations()) anim.cancel();
            weeklyInnerRef.current.style.opacity = "";
            weeklyInnerRef.current.style.transform = "";
          }
          weeklyMascotSuppressedRef.current = false;
          weeklyMarkerRef.current.getElement().style.display = "block";
        }
      }
    });
    return unsubscribe;
  }, []);

  // 2.5 Auto-fit map camera ONLY when the user actively changes a map filter pill,
  // or on initial map load when landing on a filtered deep link (e.g. ?tab=popups).
  const activeFilterSig = `${mapCategory}|${selectedGroup ?? ""}|${selectedSpotKind ?? ""}|${spotTypeFilter ?? "all"}`;
  const prevFilterSigRef = useRef<string>("all|||all");
  useEffect(() => {
    if (!isMapReady) return;
    const map = mapInstance.current;
    if (!map) return;

    if (prevFilterSigRef.current === activeFilterSig) return;
    prevFilterSigRef.current = activeFilterSig;

    const storeState = useCityPulseStore.getState();
    // Skip camera auto-fit when a ?spot= deep link or full venue sheet owns the camera
    if (
      storeState.isVenueDetailModalOpen ||
      Date.now() < storeState.deepLinkLockUntil ||
      (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("spot"))
    ) {
      return;
    }

    const venues = storeState.venues;

    const isDefaultAll =
      mapCategory === "all" &&
      !selectedGroup &&
      !selectedSpotKind &&
      (!spotTypeFilter || spotTypeFilter === "all");

    if (isDefaultAll) {
      map.flyTo({
        center: [10.7485, 59.9145],
        zoom: 13.0,
        duration: 800,
        essential: true,
      });
      return;
    }

    const matching = venues.filter((v) => {
      if (getPopupStatus(v).hideMapPin) return false;
      if (selectedSpotKind === "popup" || spotTypeFilter === "popup") {
        return isPopupVenue(v);
      }
      if (selectedGroup) {
        return resolveEntityTaxonomy(v).group.id === selectedGroup;
      }
      if (mapCategory !== "all") {
        return v.food_category === mapCategory || resolveEntityTaxonomy(v).dishCategory === mapCategory;
      }
      return true;
    });

    const validSpots = matching.filter(
      (v) =>
        typeof v.longitude === "number" &&
        !isNaN(v.longitude) &&
        typeof v.latitude === "number" &&
        !isNaN(v.latitude)
    );

    if (validSpots.length === 0) return;

    if (validSpots.length === 1) {
      map.flyTo({
        center: [validSpots[0].longitude, validSpots[0].latitude],
        zoom: 15.5,
        duration: 800,
        essential: true,
      });
      return;
    }

    try {
      const bounds = new maplibregl.LngLatBounds(
        [validSpots[0].longitude, validSpots[0].latitude],
        [validSpots[0].longitude, validSpots[0].latitude]
      );
      for (let i = 1; i < validSpots.length; i++) {
        bounds.extend([validSpots[i].longitude, validSpots[i].latitude]);
      }

      const container = map.getContainer();
      const w = container?.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 360);
      const h = container?.clientHeight || (typeof window !== "undefined" ? window.innerHeight : 600);

      // Clear top header/filter pills and bottom dock/nav on mobile
      const padTop = Math.max(100, Math.min(140, Math.floor(h * 0.16)));
      const padBottom = Math.max(150, Math.min(220, Math.floor(h * 0.25)));
      const padSide = Math.max(36, Math.min(64, Math.floor(w * 0.11)));

      if (h - padTop - padBottom > 60 && w - padSide * 2 > 60) {
        map.fitBounds(bounds, {
          padding: { top: padTop, bottom: padBottom, left: padSide, right: padSide },
          maxZoom: 14.8,
          duration: 850,
        });
      } else {
        const center = bounds.getCenter();
        map.flyTo({
          center: [center.lng, center.lat],
          zoom: 13.0,
          duration: 800,
          essential: true,
        });
      }
    } catch (err) {
      console.warn("Map auto-fit failed gracefully:", err);
    }
  }, [isMapReady, activeFilterSig, mapCategory, selectedGroup, selectedSpotKind, spotTypeFilter]);

  // 3. Switch style safely on theme change
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    const styles = getMapStyles();
    const newStyle = styles[activeTheme];
    map.setStyle(newStyle);
  }, [activeTheme]);

  // 4. Synchronize MapLibre camera with store `mapCenter` & `mapZoom`
  useEffect(() => {
    console.info("[locate] mapCenter effect fired", {
      mapCenter: `${mapCenter[1].toFixed(6)}, ${mapCenter[0].toFixed(6)}`,
      mapZoom,
      hasStoredUserLocation: Boolean(userLocation),
    });
    flyToTarget(mapCenter[0], mapCenter[1], mapZoom, "mapCenter-effect");
  }, [mapCenter, mapZoom, flyToTarget]);

  // 4b. Synchronize User Avatar Geolocation Puck
  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !isMapReadyRef.current) return;

    if (!userLocation) {
      if (userLocationMarkerRef.current) {
        userLocationMarkerRef.current.remove();
        userLocationMarkerRef.current = null;
        lastAvatarSigRef.current = "";
      }
      return;
    }

    const { lat, lon } = userLocation;

    const isOfficial =
      currentUser?.role === "admin" || Boolean(currentUser?.is_official);
    const avatarSig = `${currentUser?.avatar_url || ""}:${currentUser?.role || ""}:${JSON.stringify(currentUser?.avatar_config || {})}:${JSON.stringify(mascotConfig || {})}`;

    // If marker already exists and avatar identity has not changed, just update position smoothly
    if (userLocationMarkerRef.current && lastAvatarSigRef.current === avatarSig) {
      userLocationMarkerRef.current.setLngLat([lon, lat]);
      renderWeeklyMarker();
      return;
    }

    if (userLocationMarkerRef.current) {
      userLocationMarkerRef.current.remove();
      userLocationMarkerRef.current = null;
    }

    lastAvatarSigRef.current = avatarSig;
    const hasCustomAvatar = Boolean(
      currentUser?.avatar_config ||
      (currentUser?.avatar_url && currentUser.avatar_url.startsWith("data:image/svg+xml"))
    );
    const el = buildUserAvatarPuckElement(
      currentUser?.avatar_url,
      currentUser?.avatar_config,
      mascotConfig,
      Boolean(isOfficial && !hasCustomAvatar)
    );
    applyPuckZoomScale(el, map.getZoom());

    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const latestLoc = useCityPulseStore.getState().userLocation;
      const targetLon = latestLoc ? latestLoc.lon : lon;
      const targetLat = latestLoc ? latestLoc.lat : lat;
      map.flyTo({
        center: [targetLon, targetLat],
        zoom: Math.max(map.getZoom(), 15.2),
        duration: 650,
        essential: true,
      });
    });

    const marker = new maplibregl.Marker({
      element: el,
      anchor: "bottom",
    })
      .setLngLat([lon, lat])
      .addTo(map);

    userLocationMarkerRef.current = marker;
    renderWeeklyMarker();
  }, [
    userLocation,
    currentUser?.avatar_url,
    currentUser?.avatar_config,
    currentUser?.handle,
    currentUser?.role,
    mascotConfig,
    isMapReady,
  ]);

  // 5. Weekly Pick mascot anchor (re-anchors + recolours on dispatch/config change)
  useEffect(() => {
    renderWeeklyMarker();
    const onBrandUpdate = () => renderWeeklyMarker();
    window.addEventListener("smakr:brand-mascot-updated", onBrandUpdate);
    return () => window.removeEventListener("smakr:brand-mascot-updated", onBrandUpdate);
  }, [weeklyPick, mascotConfig, renderWeeklyMarker]);

  // 6. Synchronize active venue popup card directly under marker pin (suppressed in Map Mode)
  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !isMapReady) return;

    if (venuePopupRef.current) {
      venuePopupRef.current.remove();
      venuePopupRef.current = null;
    }

    if (!selectedVenue || viewMode === "map") return;

    const popupNode = document.createElement("div");
    popupNode.className = "smakr-map-venue-card";

    const ratingVal = selectedVenue.google_rating != null
      ? selectedVenue.google_rating.toFixed(1)
      : "4.8";

    const isPopup = isPopupVenue(selectedVenue);
    const popupMeta = getPopupMeta(selectedVenue);
    const openStatus = getVenueLiveOpenStatus(selectedVenue);

    const distanceText = selectedVenue.distance_meters
      ? formatDistance(selectedVenue.distance_meters)
      : "";

    const addressText = formatVenueLocationLine(selectedVenue);
    const popupDormant =
      isPopup &&
      (popupMeta?.residency_status === "between_residencies" ||
        Boolean(popupMeta?.dates_label?.toLowerCase().includes("tba")) ||
        getPopupStatus(selectedVenue).status !== "active");
    const popupIgUrl = popupMeta?.instagram_url || null;
    const popupIgHandle = popupIgUrl
      ? popupIgUrl
          .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
          .replace(/\/.*$/, "")
          .replace(/^@/, "")
      : null;

    const curatedDishPhoto = useCityPulseStore
      .getState()
      .foodPosts.find((p) => p.spot_id === selectedVenue.id && p.image_url && !p.is_archived)?.image_url;
    const imageUrl =
      curatedDishPhoto || selectedVenue.cover_image_url || "/images/placeholder-venue.jpg";
    const googleMapsUrl = getDirectionsUrl(selectedVenue);

    const isWeeklyPickVenue = selectedVenue.id === weeklyPick.venue_id;
    const displayImage = isWeeklyPickVenue
      ? weeklyPick.dish_image || imageUrl
      : imageUrl;

    const taxonomy = resolveEntityTaxonomy(selectedVenue);
    const venueBadge = resolveVenueDisplayBadge(selectedVenue);
    const spotKindSvg = (FOOD_PIN_SVG_MAP[taxonomy.spotKind] || FOOD_PIN_SVG_MAP.restaurant)
      .replace('width="20" height="20"', 'width="18" height="18"');
    const matchingFoodPost = useCityPulseStore.getState().foodPosts.find(
      (p) => (p.spot_id === selectedVenue.id || p.spot_name === selectedVenue.name) && p.dish_name && !p.is_archived
    );
    const signatureDishName = isWeeklyPickVenue
      ? weeklyPick.dish_name
      : (selectedVenue.signature_dishes && selectedVenue.signature_dishes[0]) ||
        matchingFoodPost?.dish_name ||
        (selectedVenue.vibe_signals as any)?.signature_dish ||
        (selectedVenue.vibe_signals as any)?.dish_highlight ||
        taxonomy.dishCategory ||
        taxonomy.spotLabel ||
        "";
    const signaturePrice = isWeeklyPickVenue && weeklyPick.price_nok
      ? `${weeklyPick.price_nok} kr`
      : matchingFoodPost?.price_nok
      ? `${matchingFoodPost.price_nok} kr`
      : "";

    const dishIconKey = resolveDishIconKey(signatureDishName, selectedVenue.food_category);
    const dishIconDisplay = getIconDisplay(dishIconKey);
    const dishChipIconHtml =
      dishIconDisplay.type === "webp"
        ? `<img src="${escapeHtml(sanitizeSafeUrl(dishIconDisplay.value))}" width="16" height="16" style="object-fit:contain;display:inline-block;" alt="${escapeHtml(dishIconDisplay.label)}"/>`
        : `<span style="display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center;">${dishIconDisplay.value}</span>`;

    const safeVenueName = escapeHtml(selectedVenue.name);
    const safeMainTag = escapeHtml(venueBadge.mainTag);
    const safeFlag = venueBadge.flag ? escapeHtml(venueBadge.flag) : "";
    const safePriceLevel = selectedVenue.price_level ? escapeHtml(selectedVenue.price_level) : "";
    const safeDisplayImage = escapeHtml(sanitizeSafeUrl(displayImage));
    const safeSignaturePrice = signaturePrice ? escapeHtml(signaturePrice) : "";
    const safeRating = escapeHtml(String(ratingVal));
    const safePopupLabel = isPopup ? escapeHtml(resolvePopupLifecycle(selectedVenue).badgeLabel) : "";
    const safeStatusText = escapeHtml(openStatus.statusText);
    const safeDistance = distanceText ? escapeHtml(distanceText) : "";
    const safeSignatureDish = signatureDishName ? escapeHtml(signatureDishName) : "";
    const safeWeeklyDish = weeklyPick.dish_name ? escapeHtml(weeklyPick.dish_name) : "";
    const safeAddressText = escapeHtml(addressText);
    const safeActionHref = escapeHtml(sanitizeSafeUrl(popupDormant && popupIgUrl ? popupIgUrl : googleMapsUrl));
    const safeActionLabel = popupDormant && popupIgUrl ? (popupIgHandle ? `@${escapeHtml(popupIgHandle)}` : "@Instagram") : "Directions";

    popupNode.innerHTML = `
      <div style="
        width: 290px;
        max-width: 88vw;
        display: flex;
        flex-direction: column;
        gap: 6px;
        animation: smakrPopupEnter 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
      ">
        <style>
          @keyframes smakrPopupEnter {
            from { opacity: 0; transform: translateY(-6px) scale(0.95); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
        </style>

        <div style="
          background: rgba(250, 247, 242, 0.94);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid ${isWeeklyPickVenue ? "rgba(232, 74, 39, 0.35)" : "rgba(255, 255, 255, 0.65)"};
          border-radius: 18px;
          box-shadow: 0 12px 32px rgba(24, 22, 21, 0.16);
          padding: 10px;
          position: relative;
          font-family: inherit;
        ">
        <button id="smakr-popup-close-btn" style="
          position: absolute;
          top: 8px;
          right: 8px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: rgba(24, 22, 21, 0.07);
          border: none;
          color: #57534E;
          font-size: 11px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10;
        ">✕</button>

        <!-- Header: Pop-Up Ticket Badge for Pop-Ups, or Flag + ONE Main Tag for Regular Spots -->
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:7px;padding-bottom:5px;border-bottom:1px solid rgba(24,22,21,0.06);padding-right:24px;">
          ${isPopup ? `
            <span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex-shrink:0;">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" style="display:block;">
                ${SMAKR_ICON_SVG_BODIES.popup}
              </svg>
            </span>
            <span style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#e84a27;font-family:var(--font-comico, sans-serif);">
              Pop-Up
            </span>
          ` : `
            ${safeFlag ? `
              <span style="display:inline-flex;align-items:center;justify-content:center;font-size:14px;line-height:1;flex-shrink:0;">
                ${safeFlag}
              </span>
            ` : ""}
            <span style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#e84a27;font-family:var(--font-comico, sans-serif);">
              ${safeMainTag}
            </span>
          `}
          ${safePriceLevel ? `
            <span style="font-size:10px;color:#78716c;font-weight:700;">
              · ${safePriceLevel}
            </span>
          ` : ""}
        </div>

        <div style="display: flex; gap: 10px; align-items: center;">
          <div style="
            position: relative;
            width: 68px;
            height: 68px;
            border-radius: 13px;
            overflow: hidden;
            flex-shrink: 0;
            background: #e4d9c8;
            border: 1px solid rgba(24, 22, 21, 0.08);
          ">
            <img src="${safeDisplayImage}" alt="${safeVenueName}" style="width: 100%; height: 100%; object-fit: cover;" />
          </div>

          <div style="flex: 1; min-width: 0;">
            ${
              isWeeklyPickVenue
                ? `<div style="margin-bottom: 2px;">
                    <span style="
                      background: #E84A27;
                      color: #FFFFFF;
                      font-family: var(--font-comico, sans-serif);
                      font-size: 9px;
                      font-weight: bold;
                      letter-spacing: 0.04em;
                      text-transform: uppercase;
                      padding: 1.5px 6.5px;
                      border-radius: 999px;
                      display: inline-block;
                      border: none;
                    ">Smakr Pick</span>
                  </div>`
                : ""
            }

            <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px;">
              <span style="
                font-family: var(--font-pally), var(--font-jakarta), sans-serif;
                font-size: 15px;
                color: #181615;
                font-weight: 700;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
              ">
                ${safeVenueName}
              </span>
              ${
                safeSignaturePrice
                  ? `<span style="font-size: 11px; font-weight: 800; color: #e84a27; flex-shrink: 0; font-family: var(--font-comico, sans-serif);">${safeSignaturePrice}</span>`
                  : ""
              }
            </div>

            <div style="display: flex; align-items: center; gap: 4px; margin-top: 2px; flex-wrap: wrap;">
              <span style="
                background: #181615;
                color: #ffffff;
                font-size: 9.5px;
                font-weight: bold;
                padding: 1px 5px;
                border-radius: 5px;
                display: inline-flex;
                align-items: center;
                gap: 2px;
              ">
                <span style="color: #f59e0b;">★</span> ${safeRating}
              </span>
              ${isPopup ? `
                <span style="
                  background: rgba(232, 74, 39, 0.12);
                  color: #e84a27;
                  border: 1px solid rgba(232, 74, 39, 0.25);
                  font-size: 9px;
                  font-weight: 800;
                  padding: 1.5px 7px;
                  border-radius: 999px;
                  display: inline-flex;
                  align-items: center;
                  gap: 3.5px;
                  font-family: var(--font-comico, sans-serif);
                ">
                  <span style="width: 5px; height: 5px; border-radius: 50%; background: #e84a27;"></span>
                  ${safePopupLabel}
                </span>
              ` : `
                <span style="
                  background: ${
                    openStatus.isOpen === true
                      ? "rgba(236, 253, 245, 0.85)"
                      : openStatus.isOpen === false
                      ? "rgba(254, 242, 242, 0.85)"
                      : "rgba(244, 244, 245, 0.9)"
                  };
                  color: ${
                    openStatus.isOpen === true
                      ? "#047857"
                      : openStatus.isOpen === false
                      ? "#b91c1c"
                      : "#52525b"
                  };
                  border: 1px solid ${
                    openStatus.isOpen === true
                      ? "#a7f3d0"
                      : openStatus.isOpen === false
                      ? "#fecaca"
                      : "#e4e4e7"
                  };
                  font-size: 9px;
                  font-weight: 700;
                  padding: 1px 6px;
                  border-radius: 999px;
                  display: inline-flex;
                  align-items: center;
                  gap: 3px;
                ">
                  <span style="width: 5px; height: 5px; border-radius: 50%; background: ${
                    openStatus.isOpen === true
                      ? "#10b981"
                      : openStatus.isOpen === false
                      ? "#ef4444"
                      : "#a1a1aa"
                  };"></span>
                  ${safeStatusText}
                </span>
              `}
              ${safeDistance ? `<span style="font-size: 9.5px; color: #059669; font-weight: 600;">· ${safeDistance}</span>` : ""}
            </div>

            <!-- Signature Dish Chip -->
            ${
              safeSignatureDish
                ? `<div style="display:flex;align-items:center;gap:4px;margin-top:4px;padding:2px 6px;border-radius:8px;background:rgba(255,255,255,0.7);border:1px solid rgba(24,22,21,0.08);">
                    <span style="display:inline-flex;align-items:center;flex-shrink:0;">${dishChipIconHtml}</span>
                    <span style="font-size:10px;font-weight:700;color:#181615;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;">
                      ${safeSignatureDish}
                    </span>
                  </div>`
                : ""
            }
          </div>
        </div>

            <div style="
              font-size: 10.5px;
              color: #57534E;
              margin-top: 5px;
              line-height: 1.3;
              display: flex;
              align-items: center;
              gap: 4px;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            ">
              ${
                isWeeklyPickVenue && safeWeeklyDish
                  ? `<span style="overflow:hidden;text-overflow:ellipsis;">✦ ${safeWeeklyDish} · ${safeAddressText}</span>`
                  : `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#E84A27" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span style="overflow:hidden;text-overflow:ellipsis;">${safeAddressText}</span>`
              }
            </div>
        </div>

        <!-- Floating Action Buttons (Outside card, matching exact card width) -->
        <div style="display: flex; gap: 7px; width: 100%; box-sizing: border-box;">
          <a href="${safeActionHref}" target="_blank" rel="noopener noreferrer" style="
            flex: 1;
            height: 36px;
            padding: 0 10px;
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.94);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(24, 22, 21, 0.12);
            color: #181615;
            font-size: 11.5px;
            font-weight: 700;
            text-align: center;
            text-decoration: none;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            box-shadow: 0 4px 14px rgba(24, 22, 21, 0.08);
            box-sizing: border-box;
            cursor: pointer;
          ">
            <span>${safeActionLabel}</span> ↗
          </a>

          <button id="smakr-popup-menu-btn" style="
            flex: 1.25;
            height: 36px;
            padding: 0 12px;
            border-radius: 12px;
            background: #e84a27;
            border: none;
            color: #ffffff;
            font-family: var(--font-comico, sans-serif);
            font-size: 11.5px;
            font-weight: bold;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            box-shadow: 0 4px 14px rgba(232, 74, 39, 0.32);
            box-sizing: border-box;
          ">
            <span>Details</span> →
          </button>
        </div>
      </div>
    `;

    popupNode.querySelector("#smakr-popup-close-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setSelectedVenue(null);
    });

    popupNode.querySelector("#smakr-popup-menu-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setIsVenueDetailModalOpen(true);
    });

    const popup = new maplibregl.Popup({
      offset: isWeeklyPickVenue ? [0, 14] : [0, 22],
      anchor: "top",
      closeButton: false,
      closeOnClick: false,
      focusAfterOpen: false,
      className: "smakr-pin-card-popup",
    })
      .setLngLat([selectedVenue.longitude, selectedVenue.latitude])
      .setDOMContent(popupNode);

    venuePopupRef.current = popup;

    const resetContainerScroll = () => {
      const container = map.getContainer();
      let node: HTMLElement | null = container;
      while (node) {
        if (node.scrollLeft !== 0) node.scrollLeft = 0;
        node = node.parentElement;
      }
    };

    // Mount only once the camera has landed so the card never starts off-screen.
    const attach = () => {
      if (venuePopupRef.current !== popup) return;
      popup.addTo(map);
      const popupEl = popup.getElement();
      if (popupEl) {
        popupEl.style.zIndex = "120";
      }
      resetContainerScroll();
    };
    if (map.isMoving()) {
      map.once("moveend", attach);
    } else {
      requestAnimationFrame(() => (map.isMoving() ? map.once("moveend", attach) : attach()));
    }

    return () => {
      map.off("moveend", attach);
    };
  }, [selectedVenue, viewMode, isMapReady, setSelectedVenue, setIsVenueDetailModalOpen]);

  function cycleTheme() {
    if (activeTheme === "streets") setActiveTheme("dataviz");
    else if (activeTheme === "dataviz") setActiveTheme("aquarelle");
    else setActiveTheme("streets");
  }

  return (
    <div className="relative w-full h-full min-h-[500px] flex-1 overflow-hidden bg-[var(--background,#f6f3ee)]">
      {/* Map Canvas — kept mounted (opacity only) so MapLibre can measure it */}
      <div
        ref={mapContainer}
        className={`absolute inset-0 w-full h-full transition-opacity duration-[250ms] ease-out ${isMapReady ? "opacity-100" : "opacity-0"}`}
        style={{
          width: "100%",
          height: "100%",
          // NOTE: no transform/will-change here on purpose. A transform on this
          // wrapper creates a stacking context, trapping every marker below the
          // bottom dock card. The GPU layer is applied to the canvas itself in
          // globals.css instead, which keeps markers in the parent stack so the
          // selected pin can render on top of the card.
        }}
      />

      {/* Frosted Map Snowfall Canvas (pauses during boot, feed, pan/zoom, or active card swipe) */}
      {winter && (
        <MapSnowOverlay
          isBooting={Boolean(isBooting)}
          viewMode={viewMode}
          isDesktopViewport={isDesktopViewport}
          mapInstanceRef={mapInstance}
          isMapReady={isMapReady}
        />
      )}

      {/* Soft top & bottom page-cream hues feathering lightly into the floating
          header pills and bottom nav without obscuring map detail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[88px] sm:h-[96px] z-[5]"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--background, #FAF7F2) 68%, transparent) 0%, color-mix(in srgb, var(--background, #FAF7F2) 38%, transparent) 42%, color-mix(in srgb, var(--background, #FAF7F2) 12%, transparent) 74%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-[104px] sm:h-[116px] z-[5]"
        style={{
          background:
            "linear-gradient(to top, color-mix(in srgb, var(--background, #FAF7F2) 72%, transparent) 0%, color-mix(in srgb, var(--background, #FAF7F2) 40%, transparent) 44%, color-mix(in srgb, var(--background, #FAF7F2) 12%, transparent) 76%, transparent 100%)",
        }}
      />

      {/* Style Switcher Pills (Bottom-left on desktop only, completely clear of filters and feed) */}
      <div className="hidden lg:flex absolute left-4 bottom-6 z-20 items-center gap-1 p-1 rounded-xl bg-[#FAF7F2]/55 dark:bg-[#181615]/55 backdrop-blur-md border border-white/40 shadow-sm text-xs">
        <button
          onClick={() => setActiveTheme("streets")}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
            activeTheme === "streets"
              ? "bg-zinc-900 text-white shadow-xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          Streets
        </button>
        <button
          onClick={() => setActiveTheme("dataviz")}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
            activeTheme === "dataviz"
              ? "bg-zinc-900 text-white shadow-xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          Dataviz
        </button>
        <button
          onClick={() => setActiveTheme("aquarelle")}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
            activeTheme === "aquarelle"
              ? "bg-zinc-900 text-white shadow-xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          Aquarelle
        </button>
      </div>

      {/* Original Floating Controls (Find me + Plus/Minus in original top-right spot) */}
      <MapControls
        onZoomIn={() => mapInstance.current?.zoomIn()}
        onZoomOut={() => mapInstance.current?.zoomOut()}
        onLocate={handleLocateMe}
        onToggleTheme={cycleTheme}
        isDarkTheme={activeTheme === "aquarelle"}
      />
    </div>
  );
}
