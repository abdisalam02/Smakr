"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Compass,
  FlaskConical,
  Mail,
  Megaphone,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { PulseTab } from "./PulseTab";
import { ScoutTab } from "./ScoutTab";
import { AdRadarTab } from "./AdRadarTab";
import { UpkeepTab } from "./UpkeepTab";
import type {
  AdPitch,
  AdPitchSpot,
  AdPitchSuggestion,
  AutomationsDashboardData,
  ScoutCandidate,
} from "./types";

type HubTab = "pulse" | "scout" | "ads" | "upkeep";

export function AutomationsHubClient() {
  const [tab, setTab] = useState<HubTab>("pulse");
  const [data, setData] = useState<AutomationsDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sendingDigest, setSendingDigest] = useState(false);
  const [enrichingKey, setEnrichingKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/automations", { cache: "no-store" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `Failed to load hub (${res.status})`);
      }
      const json = (await res.json()) as AutomationsDashboardData;
      setData(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load Automations Hub");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  async function handleUpdateCandidate(
    id: string,
    patch: { status?: ScoutCandidate["status"]; reviewer_note?: string }
  ) {
    const res = await fetch("/api/admin/automations/candidates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(body.error || "Could not update spot");
      return;
    }
    const { candidate } = (await res.json()) as { candidate: ScoutCandidate };
    setData((prev) =>
      prev
        ? {
            ...prev,
            candidates: prev.candidates.map((c) => (c.id === id ? candidate : c)),
          }
        : prev
    );
    showToast(`Spot marked ${candidate.status}`);
  }

  async function handleCreateSuggestion(payload: {
    topic: string;
    neighborhood: string;
    notes: string;
  }) {
    const res = await fetch("/api/admin/automations/suggestions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(body.error || "Could not queue suggestion");
      return;
    }
    const { suggestion } = (await res.json()) as { suggestion: AdPitchSuggestion };
    setData((prev) =>
      prev ? { ...prev, suggestions: [suggestion, ...prev.suggestions] } : prev
    );
    showToast("Suggestion queued for next Ad Radar run");
  }

  async function handleUpdateSuggestion(id: string, status: AdPitchSuggestion["status"]) {
    const res = await fetch("/api/admin/automations/suggestions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: "suggestion", id, status }),
    });
    if (!res.ok) {
      showToast("Failed to update suggestion");
      return;
    }
    const { suggestion } = (await res.json()) as { suggestion: AdPitchSuggestion };
    setData((prev) =>
      prev
        ? {
            ...prev,
            suggestions: prev.suggestions.map((s) => (s.id === id ? suggestion : s)),
          }
        : prev
    );
  }

  async function handleUpdatePitch(id: string, status: AdPitch["status"]) {
    const res = await fetch("/api/admin/automations/suggestions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: "pitch", id, status }),
    });
    if (!res.ok) {
      showToast("Failed to update pitch");
      return;
    }
    const { pitch } = (await res.json()) as { pitch: AdPitch };
    setData((prev) =>
      prev ? { ...prev, pitches: prev.pitches.map((p) => (p.id === id ? pitch : p)) } : prev
    );
    showToast(`Pitch marked ${pitch.status}`);
  }

  async function handleStageMissingSpot(spot: AdPitchSpot, pitchTitle: string) {
    const res = await fetch("/api/admin/automations/candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: spot.name,
        neighborhood: spot.neighborhood || "sentrum",
        address: spot.address || null,
        google_maps_url: spot.google_maps_url || null,
        source_url: spot.source_url || null,
        source_label: "Ad Radar Pitch",
        why_smakr: `Missing spot from pitch: ${pitchTitle}`,
      }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(body.error || "Could not send spot to Scout");
      return;
    }
    const { candidate } = (await res.json()) as { candidate: ScoutCandidate };
    setData((prev) =>
      prev ? { ...prev, candidates: [candidate, ...prev.candidates] } : prev
    );
    showToast(`${spot.name} added to Spot Scout`);
  }

  async function handleSetWeeklyPick(payload: {
    postId: string;
    weekLabel: string;
    speechBubble: string;
  }) {
    const res = await fetch("/api/admin/automations/upkeep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_weekly_pick", ...payload }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(body.error || "Could not update Weekly Pick");
      return;
    }
    await loadDashboard(true);
    showToast("Weekly Drop updated across Smakr");
  }

  async function handleToggleShelf(shelfId: string, isActive: boolean) {
    const res = await fetch("/api/admin/automations/upkeep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_shelf", shelfId, isActive }),
    });
    if (!res.ok) {
      showToast("Could not update shelf state");
      return;
    }
    await loadDashboard(true);
    showToast(isActive ? "Editorial shelf activated" : "Editorial shelf paused");
  }

  async function handleEnrichToSeedingLab(
    candidateId?: string,
    customIconCandidateIds?: string[]
  ) {
    if (enrichingKey) return;
    setEnrichingKey(candidateId || "all");
    try {
      const payload: {
        candidateId?: string;
        customIconCandidateIds?: string[];
      } = {};
      if (candidateId) payload.candidateId = candidateId;
      if (customIconCandidateIds && customIconCandidateIds.length > 0) {
        payload.customIconCandidateIds = customIconCandidateIds;
      }

      const res = await fetch("/api/admin/automations/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as {
        enrichedCount?: number;
        emailSent?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        showToast(body.error || `Enrichment failed (${res.status})`);
        return;
      }
      await loadDashboard(true);
      if (body.enrichedCount && body.enrichedCount > 0) {
        showToast(
          `Enriched ${body.enrichedCount} spot${body.enrichedCount === 1 ? "" : "s"} to Seeding Lab${
            body.emailSent ? " and sent review email" : ""
          }`
        );
      } else {
        showToast(body.message || "Approved spots already in Seeding Lab");
      }
    } catch {
      showToast("Failed to enrich spot into Seeding Lab");
    } finally {
      setEnrichingKey(null);
    }
  }

  async function handleSendDigest() {
    if (sendingDigest) return;
    setSendingDigest(true);
    try {
      const res = await fetch("/api/admin/automations/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const body = (await res.json().catch(() => ({}))) as {
        sent?: boolean;
        to?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast(body.error || `Digest failed (${res.status})`);
        return;
      }
      showToast(body.to ? `Digest sent to ${body.to}` : "Review digest sent");
      await loadDashboard(true);
    } catch {
      showToast("Failed to send review digest");
    } finally {
      setSendingDigest(false);
    }
  }

  const pendingSpotsCount =
    data?.candidates.filter((c) => c.status === "pending").length || 0;
  const activePitchesCount =
    data?.pitches.filter((p) => p.status === "new" || p.status === "saved").length || 0;
  const upkeepAlertsCount =
    (data?.health.expiredPopups.length || 0) + (data?.health.pendingClaimsCount || 0);

  return (
    <div className="min-h-dvh w-full bg-[#F7F2E8] text-[#2B1810]">
      {/* Soft fade mask behind the global floating header so scrolled content never collides with it */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[92px] bg-[#F7F2E8] [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)]" />

      <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 pt-[84px] sm:pt-24 pb-20 space-y-6">
        <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              title="Back to Smakr"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FAF7F2] border border-black/[0.08] text-[#2B1810] transition-colors hover:border-[#e84a27] hover:text-[#e84a27]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-comico text-2xl sm:text-3xl leading-none tracking-wide text-[#2B1810]">
                Automations Hub
              </h1>
              <p className="mt-1 truncate text-xs font-medium text-[#6E5C52]">
                Oslo spot radar, ad pitches, and live upkeep
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/seeding-lab?from=automations"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] border border-black/[0.08] px-3.5 py-2 text-xs font-bold text-[#2B1810] hover:border-[#e84a27] hover:text-[#e84a27] transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#e84a27]" />
              <span>Seeding Lab</span>
            </Link>
            <button
              type="button"
              onClick={handleSendDigest}
              disabled={sendingDigest}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] border border-black/[0.08] px-3.5 py-2 text-xs font-bold text-[#2B1810] hover:border-[#e84a27] hover:text-[#e84a27] disabled:opacity-50 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#e84a27]" />
              <span>{sendingDigest ? "Sending..." : "Send Digest"}</span>
            </button>
            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2B1810] px-3.5 py-2 text-xs font-bold text-[#FAF7F2] hover:opacity-90 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
        {toast && (
          <div className="rounded-full bg-[#2B1810] text-[#FAF7F2] px-4 py-2 text-xs font-bold inline-flex items-center gap-2">
            <span>{toast}</span>
          </div>
        )}

        {data?.migrationMissing && (
          <div className="rounded-[26px] bg-[#FFFCF6] border border-[#e84a27] p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#e84a27] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-[#2B1810]">
              <p className="font-extrabold">Database migration pending</p>
              <p className="mt-0.5 text-[#6E5C52]">
                Run{" "}
                <code className="rounded bg-[#EFE7D8] px-1.5 py-0.5 font-mono text-[11px] text-[#2B1810]">
                  frontend/supabase/migrations/20261215_automations_hub.sql
                </code>{" "}
                in your Supabase SQL Editor to activate Spot Scout queues, Ad Radar pitches, and Editorial Shelves.
              </p>
            </div>
          </div>
        )}

        <nav
          aria-label="Automations sections"
          className="flex flex-wrap items-center gap-2 border-b border-black/[0.08] pb-4"
        >
          {[
            { id: "pulse" as HubTab, label: "Pulse", icon: Activity, badge: 0 },
            {
              id: "scout" as HubTab,
              label: "Spot Scout",
              icon: Compass,
              badge: pendingSpotsCount,
            },
            {
              id: "ads" as HubTab,
              label: "Ad Radar",
              icon: Megaphone,
              badge: activePitchesCount,
            },
            {
              id: "upkeep" as HubTab,
              label: "Upkeep",
              icon: Wrench,
              badge: upkeepAlertsCount,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors border ${
                  active
                    ? "bg-[#e84a27] text-white border-[#e84a27]"
                    : "bg-[#FAF7F2] text-[#2B1810] border-black/[0.08] hover:border-[#2B1810]/30"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-[#e84a27]/15 text-[#e84a27]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {loading && !data ? (
          <div className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-10 text-center text-sm font-semibold text-[#6E5C52]">
            Loading Oslo radar intelligence...
          </div>
        ) : errorMsg ? (
          <div className="rounded-[26px] bg-[#FAF7F2] border border-[#e84a27]/40 p-6 text-sm font-semibold text-[#e84a27]">
            {errorMsg}
          </div>
        ) : data ? (
          <>
            {tab === "pulse" && (
              <PulseTab
                coverage={data.coverage}
                health={data.health}
                runs={data.runs}
              />
            )}
            {tab === "scout" && (
              <ScoutTab
                candidates={data.candidates}
                onUpdateCandidate={handleUpdateCandidate}
                onEnrichToSeedingLab={handleEnrichToSeedingLab}
                enrichingKey={enrichingKey}
              />
            )}
            {tab === "ads" && (
              <AdRadarTab
                suggestions={data.suggestions}
                pitches={data.pitches}
                onCreateSuggestion={handleCreateSuggestion}
                onUpdateSuggestion={handleUpdateSuggestion}
                onUpdatePitch={handleUpdatePitch}
                onStageMissingSpot={handleStageMissingSpot}
              />
            )}
            {tab === "upkeep" && (
              <UpkeepTab
                health={data.health}
                shelves={data.shelves}
                recentPosts={data.recentPosts}
                onSetWeeklyPick={handleSetWeeklyPick}
                onToggleShelf={handleToggleShelf}
              />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
