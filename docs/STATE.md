# STATE.md — CityPulse / Smakr (read first, keep <= 30 lines)

Updated: 2026-12-15

## Now
- Wired the 5 finalized `Oslo Winter Food Walk` 2.5D Haralds-style slides (`slide-01-cover.png`–`slide-05-haralds.png`) into `/ad-reel` (`CarouselStoryDeck` Preset 8 default, lossless full-res PNG mobile export + mobile hub spotlight).
- Finalized `Oslo Food Radar · Dec 11–20` (`v34_`, `Preset 7`): zero logo tilts, Comico `SMAKR` header, side-only Mjøl burst ticks, and clean `Comment below.` footer CTA.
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
- 2026-12-15 — Added 5-slide `Oslo Winter Food Walk` (`public/ad-slides/winter-walk/`, Preset 8 default in `CarouselStoryDeck.tsx`) & mobile PNG downloads to `/ad-reel`
- 2026-12-11 — Redesigned `Oslo Food Radar` 2-slide preset (`adPosterTemplates.ts` `v31_`, `u-wan-sam-logo.svg`, `mjol-logo.webp`) matching Smakr map/`softMist` aesthetic with reused `mint.` assets, `U WAN' SAM?` logo, scribbled Dec calendar, & 2 user Mjøl cutouts
- 2026-12-11 — Built 2-slide `OSLO FOOD DROP · DEC 11–13` ad preset (`FoodDropSlideCanvas.tsx`, `adPosterTemplates.ts` `v30_`, `CarouselStoryDeck.tsx` `Preset 7`) with real photo cutouts (`public/ad-slides/food-drop-dec11/`), presenting-palm mascot WebP, and Pinterest marker calendar/lines
- 2026-12-09 — Added `smakr-cocoa-hoodie-hat-v2-orange.svg` (NB3 bouclé hat + 4A curls + fluted marshmallow mug + refined hands), updated Slide 1/Slide 5 in `adPosterTemplates.ts` (`v27_`) & `mascotVariations.ts`, and documented Section 4E halo/fill/liquid guards in `SKILL.md` + `MASCOT_SVG_EDITING_PLAYBOOK.md`
- 2026-12-03 — Fixed map swipe & nav drag (`MapSnowOverlay` pauses on pan/selection, throttled `WinterSnowCanvas` `28fps`/DPR `1`, stripped `backdrop-blur-xl` + per-swipe reflows in `MapNeighborhoodDock`, suspended hidden mobile `HomeView` Feed + off-screen popup ticks); 29/29 perf checks
