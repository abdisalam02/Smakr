-- Smakr Automations Hub schema (Step 1)
-- Tables: scout_candidates, ad_pitch_suggestions, ad_pitches, automation_runs, editorial_shelves

create table if not exists public.scout_candidates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  neighborhood text not null,
  address text,
  lat double precision,
  lng double precision,
  category text not null default 'cafe',
  is_popup boolean not null default false,
  popup_start_date timestamptz,
  popup_end_date timestamptz,
  summary text,
  why_smakr text,
  source_url text,
  source_label text,
  google_maps_url text,
  instagram_url text,
  website_url text,
  google_place_id text,
  google_rating numeric(3,2),
  google_review_count integer,
  photo_urls jsonb not null default '[]'::jsonb,
  suggested_dishes jsonb not null default '[]'::jsonb,
  neighborhood_gap_score integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'seeded', 'dismissed')),
  reviewer_note text,
  seeded_venue_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_scout_candidates_status_created
  on public.scout_candidates (status, created_at desc);

create table if not exists public.ad_pitch_suggestions (
  id uuid primary key default gen_random_uuid(),
  topic text not null,
  neighborhood text,
  notes text,
  status text not null default 'queued' check (status in ('queued', 'researched', 'archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ad_pitch_suggestions_status_created
  on public.ad_pitch_suggestions (status, created_at desc);

create table if not exists public.ad_pitches (
  id uuid primary key default gen_random_uuid(),
  suggestion_id uuid references public.ad_pitch_suggestions(id) on delete set null,
  kind text not null default 'trend' check (kind in ('trend', 'suggestion')),
  title text not null,
  hook text not null,
  angle text,
  format text not null default 'carousel',
  slide_count integer not null default 5,
  slides_outline jsonb not null default '[]'::jsonb,
  spots jsonb not null default '[]'::jsonb,
  source_links jsonb not null default '[]'::jsonb,
  trend_signal text,
  status text not null default 'new' check (status in ('new', 'saved', 'produced', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ad_pitches_status_created
  on public.ad_pitches (status, created_at desc);

create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  job_name text not null,
  status text not null default 'ok' check (status in ('ok', 'warning', 'error', 'running')),
  summary text,
  items_found integer not null default 0,
  items_written integer not null default 0,
  details jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists idx_automation_runs_started
  on public.automation_runs (started_at desc);

create table if not exists public.editorial_shelves (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  season_tag text,
  venue_ids jsonb not null default '[]'::jsonb,
  post_ids jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security on every hub table
alter table public.scout_candidates enable row level security;
alter table public.ad_pitch_suggestions enable row level security;
alter table public.ad_pitches enable row level security;
alter table public.automation_runs enable row level security;
alter table public.editorial_shelves enable row level security;

-- Admin policies (profiles.role = 'admin')
drop policy if exists "Admins manage scout_candidates" on public.scout_candidates;
create policy "Admins manage scout_candidates"
  on public.scout_candidates for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Admins manage ad_pitch_suggestions" on public.ad_pitch_suggestions;
create policy "Admins manage ad_pitch_suggestions"
  on public.ad_pitch_suggestions for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Admins manage ad_pitches" on public.ad_pitches;
create policy "Admins manage ad_pitches"
  on public.ad_pitches for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Admins manage automation_runs" on public.automation_runs;
create policy "Admins manage automation_runs"
  on public.automation_runs for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Admins manage editorial_shelves" on public.editorial_shelves;
create policy "Admins manage editorial_shelves"
  on public.editorial_shelves for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Public read active editorial_shelves" on public.editorial_shelves;
create policy "Public read active editorial_shelves"
  on public.editorial_shelves for select
  using (is_active = true);

-- Normalize Grønland neighborhood key to canonical slug
update public.venues
  set neighborhood = 'gronland'
  where lower(neighborhood) = 'grønland';

-- Seed initial draft seasonal shelf (inactive until toggled live in Upkeep tab)
insert into public.editorial_shelves (slug, title, subtitle, season_tag, venue_ids, post_ids, is_active, sort_order)
values (
  'christmas-specials-oslo',
  'Oslo Winter Warmers',
  'Warm porridge, fresh waffles, cocoa and crisp churros across Sentrum & Løkka',
  'Winter 2026',
  '[]'::jsonb,
  '[]'::jsonb,
  false,
  1
)
on conflict (slug) do nothing;

-- Baseline hub initialization run log
insert into public.automation_runs (job_name, status, summary, items_found, items_written, details, started_at, finished_at)
select
  'automations_hub_init',
  'ok',
  'Step 1 Automations Hub schema & initial seasonal shelf provisioned.',
  0,
  1,
  '{"step": 1, "tables": ["scout_candidates", "ad_pitch_suggestions", "ad_pitches", "automation_runs", "editorial_shelves"]}'::jsonb,
  now(),
  now()
where not exists (
  select 1 from public.automation_runs where job_name = 'automations_hub_init'
);
