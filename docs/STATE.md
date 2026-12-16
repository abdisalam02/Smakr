# STATE.md — CityPulse / Smakr (read first, keep <= 30 lines)

Updated: 2026-12-16

## Now
- Fixed winter UI contrast (`bg-[#FAF7F2]/95`, snow caps on Header/neighborhood pills), removed orange map-pin circles, switched Weekly Pick to `Mint on Wheels` (Dec 19–20 final drop at Mike's Corner), and updated `STATE.md` for deployment.
- Built Step 1–3 Automations Hub (`/admin/automations`, workers, `.github/workflows/smakr-automations.yml`, `enrich` + `vision-match-dishes` `gemini-decision-2` 3-tier waterfall, Seeding Lab UX, `create-icon`, `editorial_shelves`, `gelato.webp`).
- Seeded all 4 Winter Food Walk venues (`Freiabutikken`, `Tonios Churros & Waffles` as `food_truck`, `GRØD Grünerløkka`, `Haralds Vaffel`) + 6 dishes into live Supabase with 32 cached `google-cache/*.webp` photos & 20 Google reviews.
- Wired the 5 finalized `Oslo Winter Food Walk` slides (`public/ad-slides/winter-walk/`) into `/ad-reel` (`CarouselStoryDeck` Preset 8 default, mobile hub spotlight).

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
- Confirm `RESEND_API_KEY` in Vercel env vars for prod digest/Seeding Lab ready emails; disable remaining local `Smakr Spot Scout & Ad Radar` Antigravity toggle so GitHub Actions runs solo.
- TODO-VERIFY: confirm partner claim copy before launch.

## Recent (max 5, one line each)
- 2026-12-16 — Deployed UI polish (`Header`/dock cream translucent + snow, icon circles removed), Weekly Pick -> `Mint on Wheels` (Dec 19–20), Step 3 Automations + Decisions API
- 2026-12-16 — Built Step 3 Automations Hub: `/api/admin/automations/enrich`, Seeding Lab `Automations` queue, Seeding Lab Ready email, & live `editorial_shelves`
- 2026-12-15 — Hardened workers + added `.github/workflows/smakr-automations.yml`
- 2026-12-15 — Built & tested Step 2 automation workers, scheduled automations, mobile hub polish, & Resend digest API
- 2026-12-15 — Built Step 1 Automations Hub (`/admin/automations`, 4 API routes, `20261215_automations_hub.sql`)
