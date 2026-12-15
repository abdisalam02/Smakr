export interface CoverageArea {
  slug: string;
  label: string;
  count: number;
  isGap: boolean;
}

export interface ExpiredPopupItem {
  id: string;
  name: string;
  neighborhood: string;
  popup_end_date: string;
}

export interface MissingGoogleItem {
  id: string;
  name: string;
  neighborhood: string;
}

export interface WeeklyPickSummary {
  id: string;
  venue_id: string;
  dish_name: string;
  dish_image: string;
  price_nok: number | null;
  speech_bubble: string | null;
  week_label: string | null;
  is_active: boolean;
  created_at: string;
}

export interface HealthSummary {
  totalVenues: number;
  totalPosts: string;
  expiredPopups: ExpiredPopupItem[];
  missingGooglePlaceCount: number;
  missingGooglePlace: MissingGoogleItem[];
  missingOpeningHoursCount: number;
  pendingClaimsCount: number;
  feedbackCount: number;
  activeWeeklyPick: WeeklyPickSummary | null;
}

export interface SuggestedDishItem {
  name: string;
  price_nok?: number | null;
  category?: string;
}

export interface ScoutCandidate {
  id: string;
  name: string;
  neighborhood: string;
  address: string | null;
  category: string;
  is_popup: boolean;
  popup_start_date: string | null;
  popup_end_date: string | null;
  summary: string | null;
  why_smakr: string | null;
  source_url: string | null;
  source_label: string | null;
  google_maps_url: string | null;
  instagram_url: string | null;
  website_url: string | null;
  google_place_id: string | null;
  google_rating: number | null;
  google_review_count: number | null;
  photo_urls: string[];
  suggested_dishes: SuggestedDishItem[];
  neighborhood_gap_score: number;
  status: "pending" | "approved" | "seeded" | "dismissed";
  reviewer_note: string | null;
  seeded_venue_id: string | null;
  created_at: string;
}

export interface AdPitchSuggestion {
  id: string;
  topic: string;
  neighborhood: string | null;
  notes: string | null;
  status: "queued" | "researched" | "archived";
  created_at: string;
}

export interface AdPitchSpot {
  name: string;
  neighborhood?: string;
  in_smakr?: boolean;
  venue_id?: string | null;
  address?: string | null;
  google_maps_url?: string | null;
  source_url?: string | null;
}

export interface AdPitchSource {
  label?: string;
  url: string;
}

export interface AdPitch {
  id: string;
  suggestion_id: string | null;
  kind: "trend" | "suggestion";
  title: string;
  hook: string;
  angle: string | null;
  format: string;
  slide_count: number;
  slides_outline: string[];
  spots: AdPitchSpot[];
  source_links: AdPitchSource[];
  trend_signal: string | null;
  status: "new" | "saved" | "produced" | "dismissed";
  created_at: string;
}

export interface AutomationRun {
  id: string;
  job_name: string;
  status: "ok" | "warning" | "error" | "running";
  summary: string | null;
  items_found: number;
  items_written: number;
  started_at: string;
  finished_at: string | null;
}

export interface EditorialShelf {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  season_tag: string | null;
  venue_ids: string[];
  post_ids: string[];
  is_active: boolean;
  sort_order: number;
  updated_at: string;
}

export interface RecentPostItem {
  id: string;
  venue_id: string;
  dish_name: string;
  dish_image: string | null;
  price_nok: number | null;
  created_at: string;
  venue_name: string;
  neighborhood: string;
}

export interface AutomationsDashboardData {
  migrationMissing: boolean;
  coverage: CoverageArea[];
  health: HealthSummary;
  candidates: ScoutCandidate[];
  suggestions: AdPitchSuggestion[];
  pitches: AdPitch[];
  runs: AutomationRun[];
  shelves: EditorialShelf[];
  recentPosts: RecentPostItem[];
}
