import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/admin/_auth";

export const dynamic = "force-dynamic";

const CANONICAL_NEIGHBORHOODS: Array<{ slug: string; label: string }> = [
  { slug: "sentrum", label: "Sentrum" },
  { slug: "grunerlokka", label: "Grünerløkka" },
  { slug: "bjorvika", label: "Bjørvika" },
  { slug: "gronland", label: "Grønland" },
  { slug: "st_hanshaugen", label: "St. Hanshaugen" },
  { slug: "torggata", label: "Torggata" },
  { slug: "frogner", label: "Frogner" },
  { slug: "majorstuen", label: "Majorstuen" },
  { slug: "toyen", label: "Tøyen" },
  { slug: "torshov", label: "Torshov" },
  { slug: "kampen", label: "Kampen" },
  { slug: "vulkan", label: "Vulkan" },
  { slug: "hasle", label: "Hasle" },
  { slug: "bislett", label: "Bislett" },
  { slug: "sagene", label: "Sagene" },
  { slug: "aker_brygge", label: "Aker Brygge" },
  { slug: "tjuvholmen", label: "Tjuvholmen" },
  { slug: "sorenga", label: "Sørenga" },
  { slug: "vika", label: "Vika" },
];

function normalizeNeighborhoodSlug(raw: string | null | undefined): string {
  const s = (raw || "").trim().toLowerCase().replace(/\s+/g, "_").replace(/-/g, "_");
  if (s === "grønland") return "gronland";
  if (s === "grünerløkka" || s === "grunerløkka") return "grunerlokka";
  if (s === "bjørvika") return "bjorvika";
  if (s === "tøyen") return "toyen";
  if (s === "sørenga") return "sorenga";
  if (s === "st._hanshaugen" || s === "st_hans_haugen") return "st_hanshaugen";
  return s || "other";
}

function isMissingRelationError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = err.code || "";
  const msg = (err.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { adminClient } = auth;

  const [
    venuesRes,
    postsRes,
    weeklyPickRes,
    claimsRes,
    feedbackRes,
    candidatesRes,
    suggestionsRes,
    pitchesRes,
    runsRes,
    shelvesRes,
  ] = await Promise.all([
    adminClient
      .from("venues")
      .select(
        "id, name, neighborhood, spot_type, popup_end_date, google_place_id, opening_hours, current_opening_hours_text, category"
      ),
    adminClient
      .from("food_posts")
      .select(
        "id, venue_id, dish_name, dish_image, price_nok, review_text, created_at, is_published, venue:venues!food_posts_venue_id_fkey(id, name, neighborhood)"
      )
      .order("created_at", { ascending: false })
      .limit(40),
    adminClient
      .from("weekly_picks")
      .select("id, venue_id, dish_name, dish_image, price_nok, speech_bubble, week_label, is_active, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    adminClient.from("partner_claims").select("id, status").eq("status", "pending"),
    adminClient.from("beta_feedback").select("id", { count: "exact", head: true }),
    adminClient
      .from("scout_candidates")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(60),
    adminClient
      .from("ad_pitch_suggestions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40),
    adminClient
      .from("ad_pitches")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40),
    adminClient
      .from("automation_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(20),
    adminClient
      .from("editorial_shelves")
      .select("*")
      .order("sort_order", { ascending: true }),
  ]);

  const migrationMissing = [
    candidatesRes.error,
    suggestionsRes.error,
    pitchesRes.error,
    runsRes.error,
    shelvesRes.error,
  ].some((err) => isMissingRelationError(err));

  const venues = venuesRes.data ?? [];
  const countsBySlug = new Map<string, number>();
  for (const c of CANONICAL_NEIGHBORHOODS) countsBySlug.set(c.slug, 0);

  const nowMs = Date.now();
  const expiredPopups: Array<{
    id: string;
    name: string;
    neighborhood: string;
    popup_end_date: string;
  }> = [];
  const missingGooglePlace: Array<{ id: string; name: string; neighborhood: string }> = [];
  let missingOpeningHoursCount = 0;

  for (const v of venues) {
    const slug = normalizeNeighborhoodSlug(v.neighborhood);
    if (countsBySlug.has(slug)) {
      countsBySlug.set(slug, (countsBySlug.get(slug) || 0) + 1);
    }
    const isPopup = v.spot_type === "popup" || Boolean(v.popup_end_date);
    if (isPopup && v.popup_end_date) {
      const endMs = Date.parse(String(v.popup_end_date));
      if (!Number.isNaN(endMs) && endMs < nowMs) {
        expiredPopups.push({
          id: v.id,
          name: v.name,
          neighborhood: v.neighborhood || "oslo",
          popup_end_date: String(v.popup_end_date),
        });
      }
    }
    if (!v.google_place_id) {
      missingGooglePlace.push({
        id: v.id,
        name: v.name,
        neighborhood: v.neighborhood || "oslo",
      });
    }
    const hasHoursObj =
      v.opening_hours &&
      typeof v.opening_hours === "object" &&
      Object.keys(v.opening_hours as Record<string, unknown>).length > 0;
    const hasHoursText = Boolean(v.current_opening_hours_text && String(v.current_opening_hours_text).trim());
    if (!hasHoursObj && !hasHoursText) {
      missingOpeningHoursCount += 1;
    }
  }

  const coverage = CANONICAL_NEIGHBORHOODS.map((n) => {
    const count = countsBySlug.get(n.slug) || 0;
    return {
      slug: n.slug,
      label: n.label,
      count,
      isGap: count < 3,
    };
  });

  const recentPostsRaw = (postsRes.data ?? []).filter((p) => p.venue_id && p.dish_name);
  const recentPosts = recentPostsRaw.slice(0, 14).map((p) => {
    const venueObj = Array.isArray(p.venue) ? p.venue[0] : p.venue;
    return {
      id: p.id,
      venue_id: p.venue_id,
      dish_name: p.dish_name,
      dish_image: p.dish_image,
      price_nok: p.price_nok,
      created_at: p.created_at,
      venue_name: venueObj?.name || "Oslo Spot",
      neighborhood: venueObj?.neighborhood || "sentrum",
    };
  });

  return NextResponse.json({
    migrationMissing,
    coverage,
    health: {
      totalVenues: venues.length,
      totalPosts: recentPostsRaw.length >= 40 ? "40+" : String(recentPostsRaw.length),
      expiredPopups,
      missingGooglePlaceCount: missingGooglePlace.length,
      missingGooglePlace: missingGooglePlace.slice(0, 8),
      missingOpeningHoursCount,
      pendingClaimsCount: (claimsRes.data ?? []).length,
      feedbackCount: feedbackRes.count ?? 0,
      activeWeeklyPick: weeklyPickRes.data ?? null,
    },
    candidates: candidatesRes.error ? [] : candidatesRes.data ?? [],
    suggestions: suggestionsRes.error ? [] : suggestionsRes.data ?? [],
    pitches: pitchesRes.error ? [] : pitchesRes.data ?? [],
    runs: runsRes.error ? [] : runsRes.data ?? [],
    shelves: shelvesRes.error ? [] : shelvesRes.data ?? [],
    recentPosts,
  });
}
