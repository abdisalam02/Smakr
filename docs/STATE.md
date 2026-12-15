# STATE.md — CityPulse / Smakr (read first, keep <= 30 lines)

Updated: 2026-12-15

## Now
- Built Step 1 Automations Hub (`/admin/automations`, `AutomationsHubClient.tsx` with Pulse, Spot Scout, Ad Radar, Upkeep tabs, `api/admin/automations/**`, and `Header.tsx` admin menu link).
- Seeded all 4 Winter Food Walk venues (`Freiabutikken`, `Tonios Churros & Waffles` as `food_truck`, `GRØD Grünerløkka`, `Haralds Vaffel`) + 6 dishes into live Supabase with 32 cached `google-cache/*.webp` photos & 20 Google reviews.
- Wired the 5 finalized `Oslo Winter Food Walk` slides (`public/ad-slides/winter-walk/`) into `/ad-reel` (`CarouselStoryDeck` Preset 8 default, mobile hub spotlight).
- Staged `Papegøye`, `KUMI Oslobukta`, & `Happis` in `staged_candidates.json`, and wired `venueLogos.ts`/`VenueBrandLogo.tsx`.

## Next (max 3)
1. User to review & confirm KFC Storo storefront, VEKTER guard, spot logos/photos, and rendered 60fps motion preview (`kfc_ad_assets_and_motion_preview.md`).
2. User to curate & seed `Hot Temper` + `Down South Deli` (and verify PAN's `149 kr` dish price) in `/admin/seeding-lab`.
3. Add voiceover / beat audio track + any user motion tweaks in `video-studio/`, then export final cut.

## Decisions (don't reopen)
- Product is Smakr; the app lives in `frontend/`.
- `backend/` is retired FastAPI: never scan, edit, or revive it.
- Weekly drop is stored in `weekly_picks`, not `weekly_drop`.
- Docs: `GEMINI.md` router, `AGENT_BRIEF.md` contract, `DESIGN_SYSTEM.md` visual source.

## Open / TODO
- Apply `frontend/supabase/migrations/20261215_automations_hub.sql` in Supabase SQL Editor (`psql` password failed).
- TODO-VERIFY: confirm partner claim copy before launch.

## Recent (max 5, one line each)
- 2026-12-15 — Built Step 1 Automations Hub (`/admin/automations`, 4 `requireAdmin()` API routes, `20261215_automations_hub.sql` RLS schema, `Header.tsx` link)
- 2026-12-15 — Seeded 4 Winter Food Walk spots + 6 dishes into Supabase and generated `tonios_truck.webp` & `porridge.webp` map icons (`FoodIcons.tsx`, `taxonomy.ts`)
- 2026-12-15 — Added 5-slide `Oslo Winter Food Walk` (`public/ad-slides/winter-walk/`, Preset 8 default in `CarouselStoryDeck.tsx`) & mobile PNG downloads to `/ad-reel`
- 2026-12-11 — Redesigned `Oslo Food Radar` 2-slide preset (`adPosterTemplates.ts` `v31_`, `u-wan-sam-logo.svg`, `mjol-logo.webp`) matching Smakr map/`softMist` aesthetic with reused `mint.` assets, `U WAN' SAM?` logo, scribbled Dec calendar, & 2 user Mjøl cutouts
- 2026-12-11 — Built 2-slide `OSLO FOOD DROP · DEC 11–13` ad preset (`FoodDropSlideCanvas.tsx`, `adPosterTemplates.ts` `v30_`, `CarouselStoryDeck.tsx` `Preset 7`) with real photo cutouts (`public/ad-slides/food-drop-dec11/`), presenting-palm mascot WebP, and Pinterest marker calendar/lines
