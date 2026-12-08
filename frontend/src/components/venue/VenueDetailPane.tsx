"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { PopupBrandWordmark } from "@/components/food/PopupBrandWordmark";
import { VenueBrandLogo } from "@/components/venue/VenueBrandLogo";
import { getVenueLogo } from "@/lib/venueLogos";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  MapPin,
  Star,
  Bookmark,
  Share2,
  Sparkles,
  Plus,
  Flame,
  CheckCircle2,
  Gauge,
  Armchair,
  Clock,
  Heart,
  Globe,
  Phone,
  ExternalLink,
  Instagram,
  Calendar,
  ZoomIn,
  X,
} from "lucide-react";
import { FoodPost, Neighborhood, Venue } from "@/types";
import { useCityPulseStore } from "@/store/useCityPulseStore";
import { useVenueDetail } from "@/hooks/useVenueDetail";
import { DietaryBadge } from "@/components/ui/DietaryBadge";
import { FOOD_CATEGORIES } from "@/lib/foodCategories";
import { DishDetailPopup } from "@/components/food/DishDetailPopup";
import {
  getPopupStatus,
  getPopupMeta,
  isPopupVenue,
  resolvePopupLifecycle,
  parsePopupScheduleDates,
} from "@/lib/popupUtils";
import { getVenueLiveOpenStatus } from "@/lib/openingHours";
import { formatOsloLocation } from "@/lib/location";
import { SmakrFoodIcon, isCustomFoodIcon, resolveCustomIconKey } from "@/components/food/FoodIcons";
import { resolveEntityTaxonomy, resolveVenueDisplayBadge } from "@/lib/taxonomy";
import { ExpandableReviewText } from "./ExpandableReviewText";
import { VenuePhotoStrip, useVenueHeroGallery } from "./VenuePhotoStrip";
import { VenueDishesGrid } from "./VenueDishesGrid";
import { FEED_BLUR_DARK } from "@/lib/feedImages";

const NEIGHBORHOOD_LABELS: Record<Neighborhood, string> = {
  all: "Oslo",
  grunerlokka: "Grünerløkka",
  torggata: "Torggata",
  toyen: "Tøyen",
  gronland: "Grønland",
  sentrum: "Sentrum",
  frogner: "Frogner",
  kampen: "Kampen",
  bjorvika: "Bjørvika",
  st_hanshaugen: "St. Hanshaugen",
  majorstuen: "Majorstuen",
  vulkan: "Vulkan",
  fredensborg: "Fredensborg",
  bislett: "Bislett",
  sorenga: "Sørenga",
  lillestrom: "Lillestrøm",
  gamlebyen: "Gamlebyen",
  hasle: "Hasle",
};

const VIBE_LABELS: Record<string, string> = {
  optimal: "Optimal",
  moderate: "Moderate",
  packed: "Packed",
};

interface VenueDetailPaneProps {
  venue: Venue | null;
  onBack: () => void;
}

function VibeStat({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone?: "default" | "success";
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--surface-border)] text-center">
      <Icon className="w-3.5 h-3.5 text-zinc-400" />
      <span className="text-[9px] uppercase font-mono tracking-wider text-zinc-400">
        {label}
      </span>
      <span
        className={`text-xs font-extrabold ${
          tone === "success" ? "text-emerald-600" : "text-[var(--foreground)]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function ReactionButton({
  active,
  onClick,
  activeClass,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: (e: React.MouseEvent) => void;
  activeClass: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold transition-all active:scale-95 ${
        active
          ? activeClass
          : "bg-[var(--surface-raised)] text-zinc-600 border-[var(--surface-border)] hover:bg-zinc-100"
      }`}
    >
      <Icon className="w-3 h-3" />
      <span>{label}</span>
    </button>
  );
}

export function VenueDetailPane({ venue, onBack }: VenueDetailPaneProps) {
  const [selectedDish, setSelectedDish] = useState<FoodPost | null>(null);
  const [heroImgReady, setHeroImgReady] = useState(false);
  const [loadedDishIds, setLoadedDishIds] = useState<Record<string, boolean>>({});
  const [zoomImage, setZoomImage] = useState<{ src: string; alt: string } | null>(null);
  const openCreateDish = useCityPulseStore((state) => state.openCreateDish);
  const showToast = useCityPulseStore((state) => state.showToast);

  useEffect(() => {
    setHeroImgReady(false);
    setZoomImage(null);
  }, [venue?.id]);

  const {
    recommendedMeals,
    reactions,
    handleReaction,
    likedPostIds,
    toggleLikePost,
    savedPostIds,
    toggleSavePost,
    googleMapsUrl,
  } = useVenueDetail(venue);

  const gallery = useVenueHeroGallery(venue);

  if (!venue) return null;

  const heroDisplayUrl = gallery.activePhotoUrl || venue.cover_image_url || null;

  const categoryDef = FOOD_CATEGORIES.find((c) => c.id === venue.food_category);
  const googleRating =
    typeof venue.google_rating === "number" && venue.google_rating > 0 ? venue.google_rating : null;
  const googleCount = venue.google_reviews_count ?? 0;
  const curatedReviews = venue.curated_reviews ?? [];

  const stars = (rating: number) => {
    const full = Math.max(0, Math.min(5, Math.round(rating)));
    return `${"★".repeat(full)}${"☆".repeat(5 - full)}`;
  };
  const neighborhoodLabel =
    venue.neighborhood && venue.neighborhood !== "all"
      ? NEIGHBORHOOD_LABELS[venue.neighborhood]
      : venue.city || "Oslo";

  const isBookmarked = savedPostIds.has(venue.id);
  const liveOpenStatus = getVenueLiveOpenStatus(venue);
  const isOpenNow = liveOpenStatus.isOpen;
  const vibe = venue.vibe;

  const isPopup = isPopupVenue(venue);
  const popupMeta = venue ? getPopupMeta(venue) : null;
  const popupLifecycle = isPopup ? resolvePopupLifecycle(venue) : null;
  const popupScheduleSessions = isPopup ? parsePopupScheduleDates(venue) : [];
  const isDormant =
    popupLifecycle?.state === "tba" || popupLifecycle?.state === "passed";
  const popupHostVenue =
    popupMeta?.host_venue_name &&
    !popupMeta.host_venue_name.toLowerCase().includes("tba") &&
    !popupMeta.host_venue_name.toLowerCase().includes("host")
      ? popupMeta.host_venue_name
      : null;
  const instagramUrl =
    popupMeta?.instagram_url ||
    (venue?.website_uri?.includes("instagram.com") ? venue.website_uri : null) ||
    ((venue?.vibe_signals as any)?.instagram_url ?? null) ||
    (venue?.description?.match(/https:\/\/(www\.)?instagram\.com\/[^\s"')]+/i)?.[0] ?? null);
  const instagramHandle = instagramUrl
    ? instagramUrl
        .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
        .replace(/\/$/, "")
        .replace(/^@/, "")
    : null;

  const handleLogDish = () => {
    openCreateDish();
  };

  const handleShare = async () => {
    const url =
      typeof window !== "undefined" ? `${window.location.origin}/?spot=${venue.id}` : "";
    const shareData = {
      title: `${venue.name} · Smakr Oslo`,
      text: `Check out ${venue.name} on Smakr`,
      url,
    };
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(shareData);
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        showToast("Venue link copied to clipboard 🔗");
      }
    } catch {
      // User dismissed the share sheet — no action required.
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[var(--background)]">
      {/* ================= STICKY HEADER ================= */}
      <div className="shrink-0 z-10 bg-[var(--surface)] border-b border-[var(--surface-border)] shadow-2xs">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5">
          <button
            onClick={onBack}
            className="group flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--surface-raised)] hover:bg-zinc-100 border border-[var(--surface-border)] text-[var(--foreground)] text-xs font-bold transition-all active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#e84a27] group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Food Feed</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleShare}
              className="p-2 rounded-xl bg-[var(--surface-raised)] hover:bg-zinc-100 border border-[var(--surface-border)] text-zinc-600 hover:text-[#e84a27] transition-colors"
              title="Share this venue"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => toggleSavePost(venue.id)}
              className={`p-2 rounded-xl border transition-colors ${
                isBookmarked
                  ? "bg-[#e84a27] border-[#e84a27] text-white"
                  : "bg-[var(--surface-raised)] hover:bg-zinc-100 border-[var(--surface-border)] text-zinc-600 hover:text-[#e84a27]"
              }`}
              title={isBookmarked ? "Saved" : "Bookmark venue"}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${isBookmarked ? "fill-current" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* ================= SCROLLABLE BODY ================= */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-5 space-y-5">
        {/* Hero image */}
        <div
          onClick={() =>
            heroDisplayUrl &&
            setZoomImage({ src: heroDisplayUrl, alt: venue.name })
          }
          className={`group/hero relative w-full h-52 rounded-3xl overflow-hidden border border-[var(--surface-border)] bg-[#181615] ${
            heroDisplayUrl ? "cursor-zoom-in" : ""
          }`}
        >
          {heroDisplayUrl ? (
            <>
              <AnimatePresence initial={false} mode="sync">
                <motion.div
                  key={heroDisplayUrl}
                  initial={{ opacity: 0, scale: 1.06, x: 14 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.98, x: -14 }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroDisplayUrl}
                    alt={venue.name}
                    fetchPriority="high"
                    decoding="async"
                    onLoad={() => setHeroImgReady(true)}
                    className={`w-full h-full object-cover object-center transition-all duration-300 group-hover/hero:scale-[1.03] ${
                      heroImgReady ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </motion.div>
              </AnimatePresence>
              <div
                aria-hidden="true"
                className={`smakr-shimmer absolute inset-0 pointer-events-none transition-opacity duration-500 ${
                  heroImgReady ? "opacity-0" : "opacity-100"
                }`}
              />
              <span className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-black/50 backdrop-blur-md text-white/90 text-[10px] font-semibold flex items-center gap-1 pointer-events-none">
                <ZoomIn className="w-3 h-3" />
                <span>Zoom</span>
              </span>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-4xl">
              {(() => {
                const venueBadge = resolveVenueDisplayBadge(venue);
                const customKey = resolveCustomIconKey(venueBadge.pinIcon) || resolveCustomIconKey(venue.icon) || resolveCustomIconKey(venue.food_category);
                if (customKey) {
                  return <SmakrFoodIcon name={customKey} className="w-16 h-16 object-contain" />;
                }
                return venue.icon || categoryDef?.emoji || "🍽️";
              })()}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent pointer-events-none" />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white pointer-events-none">
            <span className="text-xs font-semibold drop-shadow-sm">
              {venue.live_food_status || "Oslo Culinary Hotspot"}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-mono font-bold border border-white/20">
              {venue.price_level || "$$"}
            </span>
          </div>
        </div>

        {/* Google-style Horizontal Bento Gallery synced to Hero */}
        <VenuePhotoStrip
          photos={gallery.photos}
          activeIndex={gallery.activeIndex}
          onSelect={gallery.selectPhoto}
          onImageError={gallery.reportBroken}
          venueName={venue.name}
          variant="bento"
        />

        {/* Title + meta */}
        <div className="space-y-2">
          {isPopup && (
            <div className="flex items-center gap-1.5 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E84A27]/10 text-[#E84A27] text-[10px] font-bold uppercase tracking-wider">
                🎟️ Pop-Up Residency
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                  popupLifecycle?.state === "live"
                    ? "bg-[#E84A27] text-white"
                    : popupLifecycle?.state === "upcoming"
                    ? "bg-[#181615] text-[#FAF7F2]"
                    : "bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                }`}
              >
                {popupLifecycle?.badgeLabel || "Pop-Up"}
              </span>
            </div>
          )}

          {isPopup ? (
            <h1 className="leading-tight">
              <PopupBrandWordmark venueName={venue.name} size="lg" tone="light" />
            </h1>
          ) : getVenueLogo(venue.name) ? (
            <h1 className="leading-tight">
              <VenueBrandLogo venueName={venue.name} variant="detail" />
            </h1>
          ) : (
            <h1 className="font-display font-bold text-2xl xl:text-3xl text-[var(--foreground)] leading-tight">
              {venue.name}
            </h1>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            {isPopup ? (
              <span className="text-xs text-zinc-500 font-medium">
                {popupLifecycle?.state === "tba"
                  ? "Roaming Oslo · Dates & location TBA"
                  : popupLifecycle?.state === "passed"
                  ? `${popupLifecycle.badgeLabel}${popupHostVenue ? ` · Last hosted at ${popupHostVenue}` : ""}`
                  : popupHostVenue
                  ? `Hosted at ${popupHostVenue}`
                  : `${formatOsloLocation(venue.address, venue.city || neighborhoodLabel).neighborhood || "Oslo"} · Pop-Up Drop`}
              </span>
            ) : (
              <>
                <span className="flex items-center gap-1 text-xs text-zinc-500">
                  <MapPin className="w-3.5 h-3.5 text-[#e84a27] shrink-0" />
                  <span className="truncate">
                    {formatOsloLocation(venue.address, venue.city || neighborhoodLabel).fullClean}
                  </span>
                </span>
                <span
                  className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    liveOpenStatus.color === "green"
                      ? "text-emerald-700 bg-emerald-50 border-emerald-200/70"
                      : liveOpenStatus.color === "orange"
                      ? "text-amber-800 bg-amber-50 border-amber-200/70"
                      : "text-zinc-700 bg-zinc-100 border-zinc-200/70"
                  }`}
                >
                  <span>{liveOpenStatus.badgeText}</span>
                </span>
                {googleRating != null && (
                  <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span className="font-mono">{googleRating.toFixed(1)}</span>
                    {googleCount > 0 && (
                      <span className="font-normal text-amber-700/80">({googleCount} Google)</span>
                    )}
                  </span>
                )}
              </>
            )}
          </div>

          {/* Unified 4-State Pop-Up Schedule & Floating Handle */}
          {isPopup ? (
            <div className="space-y-3 pt-2">
              <div className="space-y-2 py-2 border-y border-[#181615]/10 dark:border-white/10 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                {popupLifecycle?.state === "tba" ? (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#E84A27]" />
                    <span>Next drop date TBA · Roaming Oslo</span>
                  </div>
                ) : popupLifecycle?.state === "passed" ? (
                  <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
                    <Clock className="w-3.5 h-3.5 text-[#E84A27]" />
                    <span>Last pop-up{popupLifecycle.dateDisplay ? ` · ${popupLifecycle.dateDisplay}` : ""}</span>
                  </div>
                ) : (
                  <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
                    {popupLifecycle?.dateDisplay && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#E84A27]" />
                        <span>{popupLifecycle.dateDisplay}</span>
                      </span>
                    )}
                    {popupLifecycle?.dateDisplay && popupLifecycle?.hoursDisplay && (
                      <span className="text-zinc-300">·</span>
                    )}
                    {popupLifecycle?.hoursDisplay && (
                      <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
                        <Clock className="w-3.5 h-3.5 text-[#E84A27]" />
                        <span>{popupLifecycle.hoursDisplay}</span>
                      </span>
                    )}
                  </div>
                )}

                {popupHostVenue && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#E84A27] shrink-0" />
                      <span className="text-zinc-500 font-medium shrink-0">
                        {popupLifecycle?.state === "passed" ? "Last host:" : "Host:"}
                      </span>
                      <span className="truncate">{popupHostVenue}</span>
                    </span>
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-full bg-[#EFE9DF] hover:bg-[#E5DDD0] dark:bg-white/10 text-[#181615] dark:text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <span>Directions</span>
                      <ExternalLink className="w-3 h-3 text-[#E84A27]" />
                    </a>
                  </div>
                )}

                {popupScheduleSessions.length > 0 && (
                  <div className="pt-1.5 flex flex-wrap gap-1.5">
                    {popupScheduleSessions.map((session) => {
                      const isToday = session.status === "today";
                      const isNext = session.status === "next";
                      const isPast = session.status === "past";
                      return (
                        <span
                          key={session.id}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                            isToday
                              ? "bg-[#E84A27] text-white shadow-xs"
                              : isNext
                              ? "bg-[#FAF7F2] dark:bg-white/10 text-[#181615] dark:text-white border border-[#E84A27]/60"
                              : isPast
                              ? "bg-[#EFE9DF]/50 dark:bg-white/5 text-[#181615]/40 dark:text-zinc-500 line-through"
                              : "bg-[#EFE9DF] dark:bg-white/8 text-[#181615]/85 dark:text-zinc-200"
                          }`}
                        >
                          {isToday && <span>Today ·</span>}
                          {isNext && <span className="text-[#E84A27]">Next ·</span>}
                          <span>{session.weekday} {session.shortDate}</span>
                          {session.hours && (
                            <span className={isToday ? "text-white/85 font-semibold" : "opacity-65 font-semibold"}>
                              · {session.hours}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {(instagramUrl || venue.website_uri || (popupMeta?.ticket_url && !isDormant)) && (
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 flex-wrap">
                    {instagramUrl && (
                      <a
                        href={instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 py-0.5 text-xs text-[#181615] dark:text-white hover:text-[#E84A27] transition-colors group"
                      >
                        <Instagram className="w-4 h-4 text-[#E84A27] shrink-0" />
                        <span className="font-comico tracking-wide underline-offset-4 group-hover:underline">
                          {instagramHandle ? `@${instagramHandle}` : "Instagram"}
                        </span>
                        <ExternalLink className="w-3 h-3 opacity-50 shrink-0" />
                      </a>
                    )}
                    {venue.website_uri && (
                      <a
                        href={venue.website_uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 py-0.5 text-xs font-semibold text-[#181615]/75 dark:text-zinc-300 hover:text-[#E84A27] transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5 text-[#E84A27] shrink-0" />
                        <span>{venue.website_uri.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}</span>
                      </a>
                    )}
                  </div>
                  {popupMeta?.ticket_url && !isDormant && (
                    <a
                      href={popupMeta.ticket_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-1.5 px-3.5 rounded-full bg-[#E84A27] hover:bg-[#D43D1C] text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <span>RSVP / Tickets</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {venue.description && (
                <div className="pt-1 space-y-1">
                  <div className="text-[10px] font-display font-bold uppercase tracking-wider text-zinc-400">
                    ✦ STORY
                  </div>
                  <p className="text-[13.5px] sm:text-[14.5px] text-[#181615]/90 dark:text-zinc-200 leading-relaxed font-normal">
                    {venue.description}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-wrap pt-1">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] hover:bg-zinc-100 dark:hover:bg-white/10 border border-[var(--surface-border)] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#e84a27]" />
                <span>Directions</span>
                <ExternalLink className="w-3 h-3 text-zinc-400" />
              </a>

              {venue.website_uri && (
                <a
                  href={venue.website_uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] hover:bg-zinc-100 dark:hover:bg-white/10 border border-[var(--surface-border)] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Website / Menu</span>
                  <ExternalLink className="w-3 h-3 text-zinc-400" />
                </a>
              )}

              {venue.phone_number && (
                <a
                  href={`tel:${venue.phone_number}`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] hover:bg-zinc-100 dark:hover:bg-white/10 border border-[var(--surface-border)] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-zinc-500" />
                  <span>{venue.phone_number}</span>
                </a>
              )}
            </div>
          )}
        </div>

          {/* Food Truck schedule callout */}
          {venue.spot_type === "food_truck" && venue.location_schedule && (
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-900 dark:text-emerald-200">
              <span className="text-xl">🚚</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold">Food Truck Schedule</p>
                <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                  {venue.location_schedule}
                </p>
              </div>
            </div>
          )}

        {/* Live vibe indicators (Restaurants only) */}
        {!isPopup && (
          <div className="grid grid-cols-3 gap-2">
            <VibeStat
              icon={Gauge}
              label="Speed"
              value={
                vibe?.avg_download_mbps != null
                  ? `${Math.round(vibe.avg_download_mbps)} Mbps`
                  : "Fast"
              }
            />
            <VibeStat
              icon={Armchair}
              label="Seating"
              value={vibe?.seat_label || "Plenty"}
            />
            <VibeStat
              icon={Clock}
              label="Best Time"
              value={
                vibe?.overall_status
                  ? VIBE_LABELS[vibe.overall_status] || vibe.overall_status
                  : "Optimal"
              }
              tone="success"
            />
          </div>
        )}

        {/* ================= CURATED DINER REVIEWS (Restaurants only) ================= */}
        {!isPopup && curatedReviews.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-1.5">
                <Star className="w-4 h-4 text-[#e84a27]" />
                <span>What Diners Say</span>
              </h2>
              {googleRating != null && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span className="font-mono">{googleRating.toFixed(1)}</span>
                  {googleCount > 0 && <span className="font-normal">({googleCount})</span>}
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {curatedReviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-[var(--surface)] border border-[var(--surface-border)] p-3 shadow-xs"
                >
                  <ExpandableReviewText text={r.text} className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed italic" />
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    <span className="text-amber-500 font-mono text-[11px]">{stars(r.rating)}</span>
                    <span className="text-[11px] font-semibold text-zinc-700">{r.author_name}</span>
                    <span className="text-[10px] text-zinc-400">· {r.relative_time}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ================= DISHES SECTION ================= */}
        {(!isPopup || recommendedMeals.length > 0) && (
          <section className="space-y-3">
            {!isPopup ? (
              <button
                onClick={handleLogDish}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#e84a27] hover:bg-[#d23e1d] text-white font-bold text-xs shadow-md shadow-[#e84a27]/25 transition-all active:scale-[0.99]"
              >
                <Plus className="w-4 h-4" />
                <span>Log a Dish Here</span>
              </button>
            ) : (
              <button
                onClick={handleLogDish}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold text-xs border border-zinc-200/80 dark:border-white/10 transition-colors shadow-2xs active:scale-[0.99]"
              >
                <Plus className="w-3.5 h-3.5 text-[#e84a27]" />
                <span>Log a Dish for this Pop-Up</span>
              </button>
            )}

            {recommendedMeals.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-8">
                No dishes logged here yet — be the first foodie to add one.
              </p>
            ) : (
              <VenueDishesGrid
                dishes={recommendedMeals}
                title={isPopup ? "Pop-Up Drop Dishes" : "Dishes You Can't Miss"}
                savedPostIds={savedPostIds}
                onToggleSave={toggleSavePost}
                onSelectDish={setSelectedDish}
              />
            )}
          </section>
        )}

      {/* Directions (Only when location is confirmed) */}
      {!isDormant && (
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[var(--surface)] border border-[var(--surface-border)] text-[var(--foreground)] font-semibold text-xs hover:bg-[var(--surface-raised)] transition-colors"
        >
          <MapPin className="w-3.5 h-3.5 text-[#e84a27]" />
          <span>Open in Google Maps</span>
        </a>
      )}
      </div>

      {/* Dish Detail Popup */}
      <DishDetailPopup
        dish={selectedDish}
        venue={venue}
        isOpen={Boolean(selectedDish)}
        onClose={() => setSelectedDish(null)}
        activeReaction={selectedDish ? reactions[selectedDish.id] : null}
        onReaction={handleReaction}
      />

      {/* Fullscreen Smooth Image Zoom Lightbox */}
      <AnimatePresence>
        {zoomImage && (
          <motion.div
            key="venue-pane-zoom-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setZoomImage(null)}
            className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out select-none"
          >
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              aria-label="Close zoom"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.img
              src={zoomImage.src}
              alt={zoomImage.alt}
              initial={{ scale: 0.82, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.82, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 30, mass: 0.65 }}
              className="max-w-full max-h-[85dvh] rounded-2xl object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
