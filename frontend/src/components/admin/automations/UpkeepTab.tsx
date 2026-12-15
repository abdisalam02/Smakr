"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CalendarClock, Flame, Layers, Sparkles } from "lucide-react";
import type { EditorialShelf, HealthSummary, RecentPostItem } from "./types";

interface UpkeepTabProps {
  health: HealthSummary;
  shelves: EditorialShelf[];
  recentPosts: RecentPostItem[];
  onSetWeeklyPick: (payload: {
    postId: string;
    weekLabel: string;
    speechBubble: string;
  }) => Promise<void>;
  onToggleShelf: (shelfId: string, isActive: boolean) => Promise<void>;
}

export function UpkeepTab({
  health,
  shelves,
  recentPosts,
  onSetWeeklyPick,
  onToggleShelf,
}: UpkeepTabProps) {
  const [selectedPostId, setSelectedPostId] = useState<string>(recentPosts[0]?.id || "");
  const [weekLabel, setWeekLabel] = useState("Winter Drop");
  const [speechBubble, setSpeechBubble] = useState("Fresh on the Oslo radar this week");
  const [updatingPick, setUpdatingPick] = useState(false);
  const [togglingShelfId, setTogglingShelfId] = useState<string | null>(null);

  async function handlePublishPick(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPostId) return;
    setUpdatingPick(true);
    try {
      await onSetWeeklyPick({
        postId: selectedPostId,
        weekLabel: weekLabel.trim() || "This Week's Drop",
        speechBubble: speechBubble.trim() || "Oslo pick of the week",
      });
    } finally {
      setUpdatingPick(false);
    }
  }

  async function handleShelfToggle(shelf: EditorialShelf) {
    setTogglingShelfId(shelf.id);
    try {
      await onToggleShelf(shelf.id, !shelf.is_active);
    } finally {
      setTogglingShelfId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-black/[0.08]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
              Pop-Up Hygiene
            </p>
            <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
              Expired dates &amp; missing metadata
            </h2>
          </div>
          <Link
            href="/admin"
            className="rounded-full bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-1.5 text-xs font-bold text-[#2B1810] hover:border-[#e84a27] hover:text-[#e84a27] transition-colors"
          >
            Open Control Center
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {health.expiredPopups.length === 0 ? (
            <p className="text-sm text-[#6E5C52]">
              No pop-ups currently past their scheduled end date.
            </p>
          ) : (
            <ul className="space-y-2">
              {health.expiredPopups.map((pop) => (
                <li
                  key={pop.id}
                  className="rounded-2xl bg-[#FFFCF6] border border-[#e84a27]/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarClock className="w-4 h-4 text-[#e84a27] shrink-0" />
                    <span className="text-sm font-bold text-[#2B1810] truncate">{pop.name}</span>
                    <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E5C52]">
                      {pop.neighborhood}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#e84a27]">
                    Ended {new Date(pop.popup_end_date).toLocaleDateString("en-GB")}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {health.missingGooglePlace.length > 0 && (
            <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2B1810] mb-2">
                <AlertCircle className="w-4 h-4 text-[#e84a27]" />
                <span>
                  Spots without Google Place ID ({health.missingGooglePlaceCount})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {health.missingGooglePlace.map((spot) => (
                  <span
                    key={spot.id}
                    className="rounded-full bg-[#EFE7D8] px-2.5 py-1 text-[11px] font-semibold text-[#2B1810]"
                  >
                    {spot.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6 space-y-4">
        <div className="pb-4 border-b border-black/[0.08]">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
            Weekly Drop
          </p>
          <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
            Rotate the live Weekly Pick
          </h2>
        </div>

        {health.activeWeeklyPick && (
          <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Flame className="w-4 h-4 text-[#e84a27] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-[#e84a27]">
                  Currently Live · {health.activeWeeklyPick.week_label || "Weekly Drop"}
                </p>
                <p className="text-sm font-extrabold text-[#2B1810] truncate">
                  {health.activeWeeklyPick.dish_name}
                </p>
              </div>
            </div>
            {health.activeWeeklyPick.speech_bubble && (
              <span className="text-xs italic text-[#6E5C52]">
                “{health.activeWeeklyPick.speech_bubble}”
              </span>
            )}
          </div>
        )}

        <form onSubmit={handlePublishPick} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-1">
              Select dish from recent posts
            </label>
            <select
              value={selectedPostId}
              onChange={(e) => setSelectedPostId(e.target.value)}
              className="w-full rounded-2xl bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-2.5 text-sm text-[#2B1810] focus:outline-none focus:border-[#e84a27]"
            >
              {recentPosts.map((post) => (
                <option key={post.id} value={post.id}>
                  {post.dish_name} — {post.venue_name} ({post.neighborhood})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-1">
                Drop badge label
              </label>
              <input
                type="text"
                value={weekLabel}
                onChange={(e) => setWeekLabel(e.target.value)}
                className="w-full rounded-2xl bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-2.5 text-sm text-[#2B1810] focus:outline-none focus:border-[#e84a27]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6E5C52] mb-1">
                Mascot speech bubble
              </label>
              <input
                type="text"
                value={speechBubble}
                onChange={(e) => setSpeechBubble(e.target.value)}
                className="w-full rounded-2xl bg-[#FFFCF6] border border-black/[0.1] px-3.5 py-2.5 text-sm text-[#2B1810] focus:outline-none focus:border-[#e84a27]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updatingPick || !selectedPostId}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#e84a27] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#d23f1e] disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{updatingPick ? "Publishing..." : "Publish Weekly Pick"}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6">
        <div className="pb-4 border-b border-black/[0.08]">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
            Seasonal Rails
          </p>
          <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
            Editorial feed shelves
          </h2>
          <p className="mt-1 text-xs text-[#6E5C52]">
            Curated horizontal scrolls queued for the main feed. Toggle active when ready to show users.
          </p>
        </div>

        {shelves.length === 0 ? (
          <p className="mt-4 text-sm text-[#6E5C52]">No seasonal shelves staged yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {shelves.map((shelf) => (
              <div
                key={shelf.id}
                className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Layers className="w-4 h-4 text-[#e84a27]" />
                    <span className="text-sm font-extrabold text-[#2B1810]">{shelf.title}</span>
                    {shelf.season_tag && (
                      <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2B1810]">
                        {shelf.season_tag}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        shelf.is_active
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {shelf.is_active ? "Active" : "Draft"}
                    </span>
                  </div>
                  {shelf.subtitle && (
                    <p className="text-xs text-[#6E5C52]">{shelf.subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={togglingShelfId === shelf.id}
                  onClick={() => handleShelfToggle(shelf)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                    shelf.is_active
                      ? "bg-[#2B1810] text-[#FAF7F2] hover:opacity-90"
                      : "bg-[#e84a27] text-white hover:bg-[#d23f1e]"
                  } disabled:opacity-50`}
                >
                  {shelf.is_active ? "Pause Shelf" : "Activate Shelf"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
