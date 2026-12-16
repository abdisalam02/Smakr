import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import {
  DEFAULT_WEEKLY_PICK,
  type FoodPost,
  type MascotConfig,
  type UserProfile,
  type Venue,
  type WeeklyPick,
} from "@/types";
import { INITIAL_FOOD_SPOTS, INITIAL_FOOD_POSTS } from "@/lib/foodSeeds";
import type { OnboardingAvatarConfig } from "@/types/onboarding";
import { getSupabaseServerClient } from "./server";
import {
  mapFoodPostRow,
  mapVenueRow,
  type FoodPostRow,
  type VenueRow,
  type WeeklyPickRow,
} from "./mappers";

/**
 * Server-only read layer used to prefetch the initial page payload.
 *
 * Prefetching here removes the client-side data waterfall: the first HTML
 * response already contains the venues / dishes / weekly pick, so the feed and
 * map pins are present on the very first paint instead of appearing after a
 * post-hydration network round-trip.
 *
 * Uses `unstable_cache` (60s TTL + tag invalidation from `/api/admin/*`) so
 * SSR resolves in <50ms on warm cache while admin edits reflect immediately.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Prefer the least-privileged publishable key (mirrors the browser client's RLS
// context); fall back to the server secret if the public key is absent.
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SECRET_KEY;

let cachedClient: SupabaseClient | null | undefined;

function getServerClient(): SupabaseClient | null {
  if (cachedClient !== undefined) return cachedClient;
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    cachedClient = null;
    return cachedClient;
  }
  cachedClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedClient;
}

const getCachedVenues = unstable_cache(
  async (): Promise<Venue[]> => {
    const supabase = getServerClient();
    if (!supabase) return INITIAL_FOOD_SPOTS;
    try {
      const { data, error } = await supabase
        .from("venues")
        .select(
          "id, name, address, latitude, longitude, category, image_url, google_place_id, google_rating, google_reviews_count, price_level, neighborhood, spot_type, vibe_signals, is_official_pick, signature_dishes, description, opening_hours, current_opening_hours_text, website_uri, popup_start_date, popup_end_date, location_schedule, created_at, updated_at"
        )
        .order("name", { ascending: true });
      if (error || !data || data.length === 0) return INITIAL_FOOD_SPOTS;
      return (data as VenueRow[])
        .map(mapVenueRow)
        .filter((v) => Number.isFinite(v.latitude) && Number.isFinite(v.longitude) && v.latitude !== 0);
    } catch (err) {
      console.warn("[serverData] fetchVenuesServer failed — returning INITIAL_FOOD_SPOTS:", err);
      return INITIAL_FOOD_SPOTS;
    }
  },
  ["venues-server-data-v3"],
  { revalidate: 60, tags: ["venues"] }
);

/** Live Oslo venues (server prefetch, cached 60s + tag-invalidated on admin writes). */
export async function fetchVenuesServer(): Promise<Venue[]> {
  return getCachedVenues();
}

const getCachedFoodPosts = unstable_cache(
  async (): Promise<FoodPost[]> => {
    const supabase = getServerClient();
    if (!supabase) return INITIAL_FOOD_POSTS;
    try {
      const { data, error } = await supabase
        .from("food_posts")
        .select(
          "id, venue_id, author_id, dish_name, dish_image, review_text, price_nok, rating, dietary_tags, taste_tags, is_official_pick, likes_count, saves_count, diner_quotes, created_at, category, drop_badge, item_availability, price_tier, is_published, is_archived, venue:venues!food_posts_venue_id_fkey(id, name, address, neighborhood, latitude, longitude, category, image_url, price_level, google_rating, google_reviews_count, spot_type, vibe_signals, opening_hours, website_uri, current_opening_hours_text, popup_start_date, popup_end_date, location_schedule), author:profiles!food_posts_author_id_fkey(handle, name, avatar_url, is_official)"
        )
        .order("created_at", { ascending: false });
      if (error || !data || data.length === 0) return INITIAL_FOOD_POSTS;
      return (data as unknown as FoodPostRow[]).map(mapFoodPostRow);
    } catch (err) {
      console.warn("[serverData] fetchFoodPostsServer failed — returning INITIAL_FOOD_POSTS:", err);
      return INITIAL_FOOD_POSTS;
    }
  },
  ["food-posts-server-data-v3"],
  { revalidate: 60, tags: ["food_posts"] }
);

/** Live dish feed (server prefetch, cached 60s + tag-invalidated on admin writes). */
export async function fetchFoodPostsServer(): Promise<FoodPost[]> {
  return getCachedFoodPosts();
}

const getCachedActiveWeeklyDrop = unstable_cache(
  async (): Promise<WeeklyPick> => {
    const supabase = getServerClient();
    if (!supabase) return DEFAULT_WEEKLY_PICK;
    try {
      const { data, error } = await supabase
        .from("weekly_picks")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error || !data) return DEFAULT_WEEKLY_PICK;
      const row = data as WeeklyPickRow;
      return {
        id: row.id,
        venue_id: row.venue_id,
        dish_name: row.dish_name ?? DEFAULT_WEEKLY_PICK.dish_name,
        dish_image: row.dish_image ?? DEFAULT_WEEKLY_PICK.dish_image,
        speech_bubble: row.speech_bubble ?? DEFAULT_WEEKLY_PICK.speech_bubble,
        coords: [
          row.longitude ?? DEFAULT_WEEKLY_PICK.coords[0],
          row.latitude ?? DEFAULT_WEEKLY_PICK.coords[1],
        ],
        price_nok: row.price_nok ?? DEFAULT_WEEKLY_PICK.price_nok,
        week_label: row.week_label ?? DEFAULT_WEEKLY_PICK.week_label,
        active: Boolean(row.is_active),
      };
    } catch (err) {
      console.warn("[serverData] fetchActiveWeeklyDropServer failed — default pick:", err);
      return DEFAULT_WEEKLY_PICK;
    }
  },
  ["weekly-drop-server-data-v3"],
  { revalidate: 60, tags: ["weekly_picks", "weekly_drop"] }
);

/** Active Weekly Drop (server prefetch, cached 60s + tag-invalidated). */
export async function fetchActiveWeeklyDropServer(): Promise<WeeklyPick> {
  return getCachedActiveWeeklyDrop();
}

/**
 * SSR session read — the signed-in user + profile, or `null` when logged out.
 * Fast-skips when no Supabase auth cookie is present so anonymous visitors incur 0ms auth latency.
 */
export async function fetchCurrentUserServer(): Promise<UserProfile | null> {
  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
    if (!hasAuthCookie) return null;

    const supabase = await getSupabaseServerClient();
    if (!supabase) return null;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    const p = (profile ?? {}) as Record<string, unknown>;

    const fallback = (user.email ?? "foodie").split("@")[0];
    const rawHandle = typeof p.handle === "string" && p.handle.trim() ? p.handle : fallback;
    const cleaned = rawHandle.replace(/^[@_\s]+/, "") || fallback;

    return {
      id: user.id,
      email: user.email,
      handle: `@${cleaned}`,
      name: typeof p.name === "string" ? p.name : undefined,
      role: p.role === "admin" ? "admin" : "foodie",
      is_official: Boolean(p.is_official),
      avatar_url: typeof p.avatar_url === "string" ? p.avatar_url : undefined,
      avatar_config: (p.avatar_config as OnboardingAvatarConfig) ?? null,
      mascot_config: (p.mascot_config as MascotConfig) ?? null,
      onboarding_completed: Boolean(p.onboarding_completed),
    };
  } catch (err) {
    console.warn("[serverData] fetchCurrentUserServer failed:", err);
    return null;
  }
}

export interface ActiveEditorialShelf {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  season_tag: string | null;
  venue_ids: string[];
  post_ids: string[];
  sort_order: number;
}

const getCachedActiveEditorialShelves = unstable_cache(
  async (): Promise<ActiveEditorialShelf[]> => {
    const supabase = getServerClient();
    if (!supabase) return [];
    try {
      const { data, error } = await supabase
        .from("editorial_shelves")
        .select("id, slug, title, subtitle, season_tag, venue_ids, post_ids, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error || !Array.isArray(data)) return [];
      return data.map((row) => ({
        id: String(row.id),
        slug: String(row.slug),
        title: String(row.title),
        subtitle: row.subtitle ? String(row.subtitle) : null,
        season_tag: row.season_tag ? String(row.season_tag) : null,
        venue_ids: Array.isArray(row.venue_ids) ? row.venue_ids.map(String) : [],
        post_ids: Array.isArray(row.post_ids) ? row.post_ids.map(String) : [],
        sort_order: typeof row.sort_order === "number" ? row.sort_order : 0,
      }));
    } catch {
      return [];
    }
  },
  ["editorial-shelves-server-v1"],
  { revalidate: 60, tags: ["editorial_shelves"] }
);

/** Active editorial shelves for horizontal seasonal feed rails. */
export async function fetchActiveEditorialShelvesServer(): Promise<ActiveEditorialShelf[]> {
  return getCachedActiveEditorialShelves();
}
