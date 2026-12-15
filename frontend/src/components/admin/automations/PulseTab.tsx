"use client";

import React, { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, ChevronDown, Clock } from "lucide-react";
import type { AutomationRun, CoverageArea, HealthSummary } from "./types";

interface PulseTabProps {
  coverage: CoverageArea[];
  health: HealthSummary;
  runs: AutomationRun[];
}

export function PulseTab({ coverage, health, runs }: PulseTabProps) {
  const [showRuns, setShowRuns] = useState(false);
  const maxCount = Math.max(1, ...coverage.map((c) => c.count));
  const gapAreas = coverage.filter((c) => c.isGap);
  const latestRun = runs[0] || null;

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-black/[0.08]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
              Radar Health
            </p>
            <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
              Live Oslo inventory status
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F2E8] border border-black/[0.08] px-3 py-1 text-xs font-semibold text-[#2B1810]">
            <Activity className="w-3.5 h-3.5 text-[#e84a27]" />
            <span>{gapAreas.length} underserved zones</span>
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-3.5 py-3">
            <dt className="text-[11px] font-semibold text-[#6E5C52]">Live Spots</dt>
            <dd className="mt-1 text-2xl font-extrabold text-[#2B1810]">{health.totalVenues}</dd>
          </div>
          <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-3.5 py-3">
            <dt className="text-[11px] font-semibold text-[#6E5C52]">Recent Dishes</dt>
            <dd className="mt-1 text-2xl font-extrabold text-[#2B1810]">{health.totalPosts}</dd>
          </div>
          <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-3.5 py-3">
            <dt className="text-[11px] font-semibold text-[#6E5C52]">Expired Pop-Ups</dt>
            <dd
              className={`mt-1 text-2xl font-extrabold ${
                health.expiredPopups.length > 0 ? "text-[#e84a27]" : "text-[#2B1810]"
              }`}
            >
              {health.expiredPopups.length}
            </dd>
          </div>
          <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-3.5 py-3">
            <dt className="text-[11px] font-semibold text-[#6E5C52]">No Place ID</dt>
            <dd
              className={`mt-1 text-2xl font-extrabold ${
                health.missingGooglePlaceCount > 0 ? "text-[#e84a27]" : "text-[#2B1810]"
              }`}
            >
              {health.missingGooglePlaceCount}
            </dd>
          </div>
          <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-3.5 py-3">
            <dt className="text-[11px] font-semibold text-[#6E5C52]">Missing Hours</dt>
            <dd className="mt-1 text-2xl font-extrabold text-[#2B1810]">
              {health.missingOpeningHoursCount}
            </dd>
          </div>
          <div className="rounded-2xl bg-[#FFFCF6] border border-black/[0.08] px-3.5 py-3">
            <dt className="text-[11px] font-semibold text-[#6E5C52]">Claims / Beta Notes</dt>
            <dd className="mt-1 text-2xl font-extrabold text-[#2B1810]">
              {health.pendingClaimsCount} / {health.feedbackCount}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2 pb-4 border-b border-black/[0.08]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
              Neighborhood Coverage
            </p>
            <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
              Oslo districts needing spots outside Sentrum
            </h2>
          </div>
          <p className="text-xs font-medium text-[#6E5C52]">
            Orange marks districts under 3 spots
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          {coverage.map((area) => {
            const pct = Math.max(4, Math.round((area.count / maxCount) * 100));
            return (
              <div key={area.slug} className="min-w-0">
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="truncate text-[#2B1810]">{area.label}</span>
                  <span
                    className={
                      area.isGap ? "text-[#e84a27] font-bold" : "text-[#6E5C52] font-semibold"
                    }
                  >
                    {area.count} {area.count === 1 ? "spot" : "spots"}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFE7D8] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      area.isGap ? "bg-[#e84a27]" : "bg-[#2B1810]"
                    }`}
                    style={{ width: `${area.count === 0 ? 4 : pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-[26px] bg-[#FAF7F2] border border-black/[0.08] p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setShowRuns((v) => !v)}
          aria-expanded={showRuns}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e84a27]">
              Worker Log
            </p>
            <h2 className="text-lg font-extrabold tracking-tight text-[#2B1810]">
              Recent automation runs ({runs.length})
            </h2>
            {!showRuns && latestRun && (
              <p className="mt-1 truncate text-xs font-medium text-[#6E5C52]">
                Latest: {latestRun.job_name} ·{" "}
                {new Date(latestRun.started_at).toLocaleString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#FFFCF6] border border-black/[0.08] text-[#2B1810]">
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showRuns ? "rotate-180" : ""}`}
            />
          </span>
        </button>

        {showRuns &&
          (runs.length === 0 ? (
            <p className="mt-4 pt-4 border-t border-black/[0.08] text-sm text-[#6E5C52]">
              No automation runs logged yet. Runs appear here as scheduled jobs report in.
            </p>
          ) : (
            <ul className="mt-4 pt-4 border-t border-black/[0.08] divide-y divide-black/[0.06]">
              {runs.map((run) => (
                <li
                  key={run.id}
                  className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {run.status === "ok" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : run.status === "running" ? (
                        <Clock className="w-4 h-4 text-[#e84a27] shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#e84a27] shrink-0" />
                      )}
                      <span className="text-sm font-bold text-[#2B1810] truncate">
                        {run.job_name}
                      </span>
                      <span className="rounded-full bg-[#EFE7D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2B1810]">
                        {run.items_found} found / {run.items_written} written
                      </span>
                    </div>
                    {run.summary && (
                      <p className="mt-1 text-xs text-[#6E5C52] pl-6">{run.summary}</p>
                    )}
                  </div>
                  <time className="text-[11px] font-medium text-[#6E5C52] pl-6 sm:pl-0">
                    {new Date(run.started_at).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </li>
              ))}
            </ul>
          ))}
      </section>
    </div>
  );
}
