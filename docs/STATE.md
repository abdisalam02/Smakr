# STATE.md — CityPulse / Smakr (read first, keep <= 30 lines)

Updated: 2026-12-03

## Now
- Preset 5 `"Oslo Biscoff Guide"` (`biscoff-oslo`, `BiscoffOsloSlideCanvas.tsx` in `/ad-reel`) ready: Slide 1 frosted map + floating Biscoff jar/drip over `i` in `For the Biscoff Lovers`, and unified Slides 2–3 (dimmed Oslo map backdrop, 5 transparent spot logos, closer-to-dish alignment, Pally dish titles, & right-middle mascot CTA) synced 1:1 to Poster Editing Lab (`oslo-biscoff-slide2-v2` & `oslo-biscoff-slide3-v2`).
- Security & verification checks current (`npm run verify` clean); awaiting live review at `/ad-reel` and earlier sign-off before seeding `Palate`, `Haralds Vaffel`, and `Crêperie de Mari`.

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
- TODO-VERIFY: confirm partner claim copy before launch.

## Recent (max 5, one line each)
- 2026-12-03 — Fixed map swipe & nav drag (`MapSnowOverlay` pauses on pan/selection, throttled `WinterSnowCanvas` `28fps`/DPR `1`, stripped `backdrop-blur-xl` + per-swipe reflows in `MapNeighborhoodDock`, suspended hidden mobile `HomeView` Feed + off-screen popup ticks); 29/29 perf checks
- 2026-12-03 — Eliminated Dec 1 Winter boot hitches (unified single-canvas `PeepsBootScreen`, baked `48.1 KB` `oslo-map-backdrop-winter.webp`, fixed `WinterSnowCanvas` `paused` teardown, deferred `MapRadarView` mount & marker attachment until `!isBooting`, removed `styledata -> triggerRepaint`), added `docs/PERFORMANCE_LOG.md` + 23/23 `check-performance.mjs` guards (`npm run verify` clean)
- 2026-12-03 — Generated & cut out `belgian_waffle.webp` (`69.5 KB`) for `Amora Society` & `acai_bowl.webp` (`62.9 KB`) for `Smoothie Zone` via `cutout-food-icon.mjs`, registered in `FoodIcons.tsx`/`iconRegistry.ts`/`taxonomy.ts`, & updated `staged_candidates.json`; `npm run verify` clean
- 2026-12-03 — Staged `Amora Society` (`Biscoff Belgian Waffle`) & `Smoothie Zone` (`Biscoff Crunch Açaí`) in `staged_candidates.json` with cached Supabase Storage photos; verified & ready for `/admin/seeding-lab`
- 2026-12-03 — Cleaned up Slide 1 footer (borderless Warm Oat dots & text directly on cream pool) & thickened Comico `SMAKR` wordmark via `0.042em` stroke-fill across slides, Poster Lab, & `SmakrLogo.tsx`; `npm run verify` clean
