"use client";

import React, { useRef, useState } from "react";
import {
  Archive,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Megaphone,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { AdPitch, AdPitchSpot, AdPitchSuggestion } from "./types";

interface AdRadarTabProps {
  suggestions: AdPitchSuggestion[];
  pitches: AdPitch[];
  onCreateSuggestion: (payload: {
    topic: string;
    neighborhood: string;
    notes: string;
  }) => Promise<void>;
  onUpdateSuggestion: (id: string, status: AdPitchSuggestion["status"]) => Promise<void>;
  onUpdatePitch: (id: string, status: AdPitch["status"]) => Promise<void>;
  onStageMissingSpot: (spot: AdPitchSpot, pitchTitle: string) => Promise<void>;
}

export function AdRadarTab({
  suggestions,
  pitches,
  onCreateSuggestion,
  onUpdateSuggestion,
  onUpdatePitch,
  onStageMissingSpot,
}: AdRadarTabProps) {
  const [topic, setTopic] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [stagingKey, setStagingKey] = useState<string | null>(null);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  function scrollCarousel(dir: -1 | 1) {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.min(460, Math.round(el.clientWidth * 0.85));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }

  const queuedSuggestions = suggestions.filter((s) => s.status === "queued");
  const pastSuggestions = suggestions.filter((s) => s.status !== "queued");
  const activePitches = pitches.filter((p) => p.status === "new" || p.status === "saved");
  const archivedPitches = pitches.filter(
    (p) => p.status === "produced" || p.status === "dismissed"
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim()) return;
    setSubmitting(true);
    try {
      await onCreateSuggestion({
        topic: topic.trim(),
        neighborhood: neighborhood.trim(),
        notes: notes.trim(),
      });
      setTopic("");
      setNeighborhood("");
      setNotes("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStageSpot(spot: AdPitchSpot, pitchId: string, pitchTitle: string) {
    const key = `${pitchId}-${spot.name}`;
    setStagingKey(key);
    try {
      await onStageMissingSpot(spot, pitchTitle);
    } finally {
      setStagingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6">
        <div className="pb-4 border-b border-black/[0.08]">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
            Request Research
          </p>
          <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
            Add a topic for the next ad pitch run
          </h2>
          <p className="mt-1 text-xs text-[#6E5C52]">
            Every run returns an Oslo trend pitch plus dedicated options for each queued suggestion.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-1">
                Topic or food trend
              </label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Pistachio croissants or best late-night ramen"
                className="w-full rounded-2xl bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#6E5C52]/60 focus:outline-none focus:border-[#e84a27]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-1">
                Area focus (optional)
              </label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g. Grønland or Torshov"
                className="w-full rounded-2xl bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#6E5C52]/60 focus:outline-none focus:border-[#e84a27]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-1">
              Angle notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Walkable route format, weekend opening hours, compare 3 stops"
              className="w-full rounded-2xl bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#6E5C52]/60 focus:outline-none focus:border-[#e84a27]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !topic.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-[#e84a27] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#d23f1e] disabled:opacity-50 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Queueing..." : "Queue Suggestion"}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.08]">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#2B1810]">
            Queued Suggestions ({queuedSuggestions.length})
          </h3>
          <span className="text-xs text-[#6E5C52]">Picked up in the next research cycle</span>
        </div>

        {queuedSuggestions.length === 0 ? (
          <p className="mt-3 text-xs text-[#6E5C52]">
            No suggestions queued yet. Add any food craving, street, or Oslo neighborhood above.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {queuedSuggestions.map((s) => (
              <li
                key={s.id}
                className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-4 py-3 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#2B1810]">{s.topic}</span>
                    {s.neighborhood && (
                      <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2B1810]">
                        {s.neighborhood}
                      </span>
                    )}
                  </div>
                  {s.notes && <p className="mt-1 text-xs text-[#6E5C52]">{s.notes}</p>}
                </div>
                {confirmArchiveId === s.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmArchiveId(null);
                        void onUpdateSuggestion(s.id, "archived");
                      }}
                      className="rounded-full bg-[#e84a27] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#d23f1e]"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmArchiveId(null)}
                      className="rounded-full bg-[#FAF7F2] border border-black/[0.1] px-3 py-1 text-[11px] font-bold text-[#6E5C52] hover:text-[#2B1810]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmArchiveId(s.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-black/[0.1] px-3 py-1 text-[11px] font-bold text-[#6E5C52] hover:text-[#2B1810]"
                  >
                    <Archive className="w-3 h-3" />
                    <span>Archive</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
              Ad Inbox
            </p>
            <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
              Latest Carousel &amp; Reel Pitches ({activePitches.length})
            </h2>
          </div>
          {activePitches.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#6E5C52]">
                Swipe to compare options
              </span>
              <button
                type="button"
                aria-label="Scroll pitches left"
                onClick={() => scrollCarousel(-1)}
                className="grid h-8 w-8 place-items-center rounded-full bg-[#FAF7F2] border border-black/[0.08] text-[#2B1810] hover:border-[#e84a27] hover:text-[#e84a27]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll pitches right"
                onClick={() => scrollCarousel(1)}
                className="grid h-8 w-8 place-items-center rounded-full bg-[#FAF7F2] border border-black/[0.08] text-[#2B1810] hover:border-[#e84a27] hover:text-[#e84a27]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {activePitches.length === 0 ? (
          <div className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-8 text-center">
            <Megaphone className="w-6 h-6 text-[#e84a27] mx-auto mb-2" />
            <h3 className="text-base font-extrabold text-[#2B1810]">No active pitches yet</h3>
            <p className="mt-1 text-xs text-[#6E5C52] max-w-md mx-auto">
              Once automated trend checks or your queued suggestions finish researching, structured slide outlines land here.
            </p>
          </div>
        ) : (
          <div
            ref={carouselRef}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-1 px-1 no-scrollbar"
          >
            {activePitches.map((pitch) => (
              <article
                key={pitch.id}
                className="w-[88vw] max-w-[440px] sm:w-[440px] shrink-0 snap-start rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          pitch.kind === "suggestion"
                            ? "bg-[#e84a27] text-white"
                            : "bg-[#2B1810] text-[#FAF7F2]"
                        }`}
                      >
                        {pitch.kind === "suggestion" ? "Your Suggestion" : "Oslo Trend"}
                      </span>
                      <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2B1810]">
                        {pitch.format} · {pitch.slide_count} slides
                      </span>
                      {pitch.status === "saved" && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                          Saved
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-[#2B1810]">{pitch.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-[#e84a27]">
                      Hook: {pitch.hook}
                    </p>
                    {pitch.angle && (
                      <p className="mt-1 text-xs text-[#6E5C52]">{pitch.angle}</p>
                    )}
                  </div>
                </div>

                {Array.isArray(pitch.slides_outline) && pitch.slides_outline.length > 0 && (
                  <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-2">
                      Slide Outline
                    </p>
                    <ol className="space-y-1.5 text-xs text-[#2B1810] list-decimal list-inside">
                      {pitch.slides_outline.map((line, idx) => (
                        <li key={`${pitch.id}-slide-${idx}`} className="leading-relaxed">
                          {line}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {Array.isArray(pitch.spots) && pitch.spots.length > 0 && (
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-2">
                      Featured Oslo Spots
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {pitch.spots.map((spot, idx) => {
                        const isStaged = stagingKey === `${pitch.id}-${spot.name}`;
                        return (
                          <div
                            key={`${pitch.id}-spot-${idx}`}
                            className="inline-flex flex-wrap items-center gap-2 rounded-full bg-[#FFFCF6] border border-black/[0.08] pl-3 pr-2 py-1 text-xs"
                          >
                            <span className="font-bold text-[#2B1810]">{spot.name}</span>
                            {spot.neighborhood && (
                              <span className="text-[#6E5C52]">({spot.neighborhood})</span>
                            )}
                            {spot.in_smakr ? (
                              <span className="rounded-full bg-[#2B1810] px-2 py-0.5 text-[10px] font-bold text-[#FAF7F2]">
                                In Smakr
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isStaged}
                                onClick={() => handleStageSpot(spot, pitch.id, pitch.title)}
                                className="inline-flex items-center gap-1 rounded-full bg-[#e84a27] px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#d23f1e] disabled:opacity-50"
                              >
                                <Plus className="w-3 h-3" />
                                <span>{isStaged ? "Sending..." : "Send Missing to Spot Scout"}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {Array.isArray(pitch.source_links) && pitch.source_links.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pitch.source_links.map((src, idx) => (
                      <a
                        key={`${pitch.id}-src-${idx}`}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6E5C52] hover:text-[#e84a27]"
                      >
                        <span>{src.label || "Reference"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center gap-2">
                  {pitch.status !== "saved" && (
                    <button
                      type="button"
                      onClick={() => onUpdatePitch(pitch.id, "saved")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#2B1810] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:opacity-90"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Save Pitch</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdatePitch(pitch.id, "produced")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e84a27] px-4 py-2 text-xs font-bold text-white hover:bg-[#d23f1e]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mark Produced</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdatePitch(pitch.id, "dismissed")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#FFFCF6] px-4 py-2 text-xs font-bold text-[#6E5C52] hover:text-[#2B1810]"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Dismiss</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {(pastSuggestions.length > 0 || archivedPitches.length > 0) && (
        <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5">
          <button
            type="button"
            onClick={() => setShowArchive((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#2B1810]"
          >
            <span>
              Past Suggestions &amp; Archive ({pastSuggestions.length + archivedPitches.length})
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showArchive ? "rotate-180" : ""}`}
            />
          </button>

          {showArchive && (
            <div className="mt-4 space-y-3 border-t border-black/[0.06] pt-4 text-xs">
              {pastSuggestions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFFCF6] border border-black/[0.06] px-3.5 py-2.5"
                >
                  <span className="font-semibold text-[#2B1810]">Suggestion: {s.topic}</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E5C52]">
                      {s.status}
                    </span>
                    {s.status === "archived" && (
                      <button
                        type="button"
                        onClick={() => onUpdateSuggestion(s.id, "queued")}
                        className="inline-flex items-center gap-1 rounded-full border border-black/[0.1] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#2B1810] hover:border-[#e84a27] hover:text-[#e84a27]"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restore</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {archivedPitches.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFFCF6] border border-black/[0.06] px-3.5 py-2.5"
                >
                  <span className="font-semibold text-[#2B1810]">Pitch: {p.title}</span>
                  <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E5C52]">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
