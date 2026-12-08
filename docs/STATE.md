# STATE.md — CityPulse / Smakr (read first, keep <= 30 lines)

Updated: 2026-12-09

## Now
- Added `smakr-cocoa-hoodie-hat.svg` + 10 hoodie colorway options (`smakr-cocoa-hoodie-hat-*.svg`, including Smakr Orange `#E84A27`) preserving `smakr-cocoa-hoodie.svg`, all registered in `mascotVariations.ts` and selectable in the expanded `AdPosterEditorLab.tsx` Mascot Style picker.
- Aligned Slides 2–5 onto unified rails (`y: 36` SMAKR, `cy: 216` logos, `y: 324` `26px` `softMist` addresses), synced `smakr-cocoa-hoodie-hat-v2-orange.svg` onto Slide 1 (`p1-mascot`) & Slide 5 (`p5-mascot`), enlarged Slide 1 CTA (`27px` + outline) & removed `softMist` blur on Slide 5 CTA (`smakr_poster_editor_v29_`).
- Staged `Papegøye`, `KUMI Oslobukta`, & `Happis` (with cached Google/drink photos, `Cocoa Café` already live) in `staged_candidates.json`, and wired `venueLogos.ts`/`VenueBrandLogo.tsx` into `VenueBottomSheet` & `VenueDetailPane`.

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
- 2026-12-09 — Added `smakr-cocoa-hoodie-hat-v2-orange.svg` (NB3 bouclé hat + 4A curls + fluted marshmallow mug + refined hands), updated Slide 1/Slide 5 in `adPosterTemplates.ts` (`v27_`) & `mascotVariations.ts`, and documented Section 4E halo/fill/liquid guards in `SKILL.md` + `MASCOT_SVG_EDITING_PLAYBOOK.md`
- 2026-12-06 — Redesigned `smakr-cocoa-hoodie.svg` mug (`#E84A27` + 4-tier cream) locked to hands, preserved `smakr-cocoa-sweater.svg`, & added `.agents/skills/smakr-mascot-svg/` workspace skill encoding SVG craft & QA rules
- 2026-12-03 — Fixed map swipe & nav drag (`MapSnowOverlay` pauses on pan/selection, throttled `WinterSnowCanvas` `28fps`/DPR `1`, stripped `backdrop-blur-xl` + per-swipe reflows in `MapNeighborhoodDock`, suspended hidden mobile `HomeView` Feed + off-screen popup ticks); 29/29 perf checks
- 2026-12-03 — Eliminated Dec 1 Winter boot hitches (unified single-canvas `PeepsBootScreen`, baked `48.1 KB` `oslo-map-backdrop-winter.webp`, fixed `WinterSnowCanvas` `paused` teardown, deferred `MapRadarView` mount & marker attachment until `!isBooting`, removed `styledata -> triggerRepaint`), added `docs/PERFORMANCE_LOG.md` + 23/23 `check-performance.mjs` guards (`npm run verify` clean)
- 2026-12-03 — Generated & cut out `belgian_waffle.webp` (`69.5 KB`) for `Amora Society` & `acai_bowl.webp` (`62.9 KB`) for `Smoothie Zone` via `cutout-food-icon.mjs`, registered in `FoodIcons.tsx`/`iconRegistry.ts`/`taxonomy.ts`, & updated `staged_candidates.json`; `npm run verify` clean
