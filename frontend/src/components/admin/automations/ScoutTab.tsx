"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  MapPin,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type { ScoutCandidate } from "./types";

interface ScoutTabProps {
  candidates: ScoutCandidate[];
  onUpdateCandidate: (
    id: string,
    patch: { status?: ScoutCandidate["status"]; reviewer_note?: string }
  ) => Promise<void>;
  onEnrichToSeedingLab: (
    candidateId?: string,
    customIconCandidateIds?: string[]
  ) => Promise<void>;
  enrichingKey: string | null;
}

const FILTERS: Array<{ id: ScoutCandidate["status"]; label: string }> = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "seeded", label: "Seeded" },
  { id: "dismissed", label: "Dismissed" },
];

export function ScoutTab({
  candidates,
  onUpdateCandidate,
  onEnrichToSeedingLab,
  enrichingKey,
}: ScoutTabProps) {
  const [filter, setFilter] = useState<ScoutCandidate["status"]>(() => {
    const hasPending = candidates.some((c) => c.status === "pending");
    if (hasPending) return "pending";
    const hasApproved = candidates.some((c) => c.status === "approved");
    return hasApproved ? "approved" : "pending";
  });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState<Record<string, number>>({});
  const [customIconIds, setCustomIconIds] = useState<Record<string, boolean>>({});

  const selectedCustomIconList = Object.keys(customIconIds).filter((id) => customIconIds[id]);

  function toggleCustomIcon(id: string) {
    setCustomIconIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const visible = candidates.filter((c) => c.status === filter);
  const approvedReadyCount = candidates.filter(
    (c) => c.status === "approved" && !c.seeded_venue_id?.startsWith("seeding-lab:")
  ).length;

  async function handleAction(
    candidate: ScoutCandidate,
    nextStatus: ScoutCandidate["status"]
  ) {
    setBusyId(candidate.id);
    try {
      const noteValue = notes[candidate.id] ?? candidate.reviewer_note ?? "";
      await onUpdateCandidate(candidate.id, {
        status: nextStatus,
        reviewer_note: noteValue,
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const count = candidates.filter((c) => c.status === f.id).length;
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors border ${
                  active
                    ? "bg-[#2B1810] text-[#FAF7F2] border-[#2B1810]"
                    : "bg-[#FAF7F2] text-[#2B1810] border-black/[0.08] hover:border-[#2B1810]/30"
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {approvedReadyCount > 0 && (
            <button
              type="button"
              disabled={enrichingKey !== null}
              onClick={() => void onEnrichToSeedingLab(undefined, selectedCustomIconList)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#e84a27] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#d23f1e] disabled:opacity-50 transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>
                {enrichingKey === "all"
                  ? "Enriching all..."
                  : `Send All Approved to Seeding Lab (${approvedReadyCount})`}
              </span>
            </button>
          )}
          <p className="text-xs font-medium text-[#6E5C52]">
            Approve spots you want finished and seeded to Smakr
          </p>
        </div>
      </div>

      {visible.length === 0 ? (
        <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-8 text-center">
          <Sparkles className="w-6 h-6 text-[#e84a27] mx-auto mb-2" />
          <h3 className="text-base font-extrabold text-[#2B1810]">
            No {filter} spots in the queue
          </h3>
          <p className="mt-1 text-xs text-[#6E5C52] max-w-md mx-auto">
            New Oslo spots discovered by Spot Scout or promoted from Ad Radar appear here for quick review.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((item) => {
            const photos = Array.isArray(item.photo_urls)
              ? item.photo_urls.filter(Boolean).slice(0, 4)
              : [];
            const activePhotoIdx = Math.min(photoIndex[item.id] || 0, Math.max(0, photos.length - 1));
            const cover = photos[activePhotoIdx] || null;
            const noteValue = notes[item.id] ?? item.reviewer_note ?? "";
            const isBusy = busyId === item.id;
            const links = [
              item.google_maps_url ? { label: "Google Maps", href: item.google_maps_url } : null,
              item.instagram_url ? { label: "Instagram", href: item.instagram_url } : null,
              item.website_url ? { label: "Website", href: item.website_url } : null,
              item.source_url
                ? { label: item.source_label || "Source", href: item.source_url }
                : null,
            ].filter(Boolean) as Array<{ label: string; href: string }>;

            return (
              <article
                key={item.id}
                className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] overflow-hidden flex flex-col"
              >
                {cover && (
                  <div className="bg-[#EFE7D8]">
                    <div className="relative h-48 w-full overflow-hidden">
                      <img
                        src={cover}
                        alt={item.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                      {photos.length > 1 && (
                        <>
                          <span className="absolute top-3 right-3 rounded-full bg-[#2B1810]/80 px-2.5 py-0.5 text-[10px] font-bold text-[#FAF7F2]">
                            {activePhotoIdx + 1} / {photos.length}
                          </span>
                          <button
                            type="button"
                            aria-label="Previous spot photo"
                            onClick={() =>
                              setPhotoIndex((prev) => ({
                                ...prev,
                                [item.id]: (activePhotoIdx - 1 + photos.length) % photos.length,
                              }))
                            }
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-full bg-[#FAF7F2]/90 border border-black/[0.08] text-[#2B1810] hover:bg-white"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Next spot photo"
                            onClick={() =>
                              setPhotoIndex((prev) => ({
                                ...prev,
                                [item.id]: (activePhotoIdx + 1) % photos.length,
                              }))
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-full bg-[#FAF7F2]/90 border border-black/[0.08] text-[#2B1810] hover:bg-white"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                    {photos.length > 1 && (
                      <div className="grid grid-cols-4 gap-1.5 p-2 bg-[#F7F2E8] border-b border-black/[0.06]">
                        {photos.map((url, idx) => (
                          <button
                            key={`${item.id}-thumb-${idx}`}
                            type="button"
                            onClick={() =>
                              setPhotoIndex((prev) => ({ ...prev, [item.id]: idx }))
                            }
                            className={`h-14 w-full overflow-hidden rounded-xl border-2 transition-all ${
                              idx === activePhotoIdx
                                ? "border-[#e84a27]"
                                : "border-transparent opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={url}
                              alt={`${item.name} view ${idx + 1}`}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#2B1810]">
                          {item.neighborhood}
                        </span>
                        <span className="rounded-full border border-black/[0.08] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E5C52]">
                          {item.category}
                        </span>
                        {item.is_popup && (
                          <span className="rounded-full bg-[#e84a27]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#e84a27]">
                            Pop-Up
                          </span>
                        )}
                        {item.neighborhood_gap_score >= 3 && (
                          <span className="rounded-full bg-[#e84a27] px-2.5 py-0.5 text-[11px] font-bold text-white">
                            Gap Fill
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-extrabold text-[#2B1810] leading-snug">
                        {item.name}
                      </h3>
                      {item.address && (
                        <p className="mt-0.5 text-xs text-[#6E5C52] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#e84a27]" />
                          <span className="truncate">{item.address}</span>
                        </p>
                      )}
                    </div>

                    {item.google_rating && (
                      <span className="rounded-full bg-[#FFFCF6] border border-black/[0.08] px-2.5 py-1 text-xs font-bold text-[#2B1810]">
                        {item.google_rating} ★
                      </span>
                    )}
                  </div>

                  {item.summary && (
                    <p className="text-sm text-[#2B1810]/90 leading-relaxed">{item.summary}</p>
                  )}
                  {item.why_smakr && (
                    <p className="rounded-2xl bg-[#FFFCF6] border border-black/[0.06] px-3 py-2 text-xs font-medium text-[#6E5C52]">
                      Fit: {item.why_smakr}
                    </p>
                  )}

                  {Array.isArray(item.suggested_dishes) && item.suggested_dishes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.suggested_dishes.map((dish, idx) => (
                        <span
                          key={`${item.id}-dish-${idx}`}
                          className="rounded-full bg-[#EFE7D8] px-2.5 py-1 text-[11px] font-semibold text-[#2B1810]"
                        >
                          {dish.name}
                          {dish.price_nok ? ` · ${dish.price_nok} kr` : ""}
                        </span>
                      ))}
                    </div>
                  )}

                  {links.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {links.map((link) => (
                        <a
                          key={`${item.id}-${link.label}`}
                          href={link.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFFCF6] border border-black/[0.08] px-3 py-1 text-[11px] font-bold text-[#2B1810] hover:border-[#e84a27] hover:text-[#e84a27] transition-colors"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-black/[0.06] space-y-2.5">
                    <input
                      type="text"
                      value={noteValue}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Reviewer note (optional)..."
                      className="w-full rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-3 py-2 text-xs text-[#2B1810] placeholder:text-[#6E5C52]/60 focus:outline-none focus:border-[#e84a27]"
                    />

                    {item.status === "approved" && !item.seeded_venue_id?.startsWith("seeding-lab:") && (
                      <label className="flex items-center gap-2 text-xs font-semibold text-[#2B1810] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Boolean(customIconIds[item.id])}
                          onChange={() => toggleCustomIcon(item.id)}
                          className="h-4 w-4 rounded border-black/20 accent-[#e84a27]"
                        />
                        <span>Create custom icon on enrich</span>
                      </label>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== "approved" && item.status !== "seeded" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction(item, "approved")}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#e84a27] px-4 py-2 text-xs font-bold text-white hover:bg-[#d23f1e] disabled:opacity-50 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                      {item.status === "approved" &&
                        (item.seeded_venue_id?.startsWith("seeding-lab:") ? (
                          <div className="flex-1 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-900">
                              <Check className="w-3 h-3" />
                              <span>In Seeding Lab</span>
                            </span>
                            <Link
                              href="/admin/seeding-lab?from=automations&queue=automations"
                              className="inline-flex items-center gap-1 rounded-full bg-[#2B1810] px-3.5 py-1.5 text-xs font-bold text-[#FAF7F2] hover:opacity-90 transition-opacity"
                            >
                              <span>Open in Seeding Lab &rarr;</span>
                            </Link>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={enrichingKey !== null}
                            onClick={() =>
                              void onEnrichToSeedingLab(
                                item.id,
                                customIconIds[item.id] ? [item.id] : []
                              )
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#e84a27] px-4 py-2 text-xs font-bold text-white hover:bg-[#d23f1e] disabled:opacity-50 transition-colors"
                          >
                            <FlaskConical className="w-3.5 h-3.5" />
                            <span>
                              {enrichingKey === item.id ? "Enriching..." : "Send to Seeding Lab"}
                            </span>
                          </button>
                        ))}
                      {item.status !== "dismissed" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction(item, "dismissed")}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FFFCF6] border border-black/[0.1] px-4 py-2 text-xs font-bold text-[#2B1810] hover:bg-[#EFE7D8] disabled:opacity-50 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Dismiss</span>
                        </button>
                      )}
                      {item.status !== "pending" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction(item, "pending")}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-2 text-xs font-bold text-[#6E5C52] hover:text-[#2B1810] disabled:opacity-50 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Back to Pending</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
