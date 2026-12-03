# PERFORMANCE_LOG.md — Smakr Performance Ledger & Regression Rules

> **Mandatory workflow rule:** Read this before modifying boot, map, canvas, feed scroll, or sheets. After every major code change, seasonal theme update, or new dependency, add a dated note here and pass `npm run verify` (`tsc --noEmit` + `test:security` + `test:perf`) from `frontend/`.

---

## 1. Hard Performance Invariants (Checked by `frontend/scripts/check-performance.mjs`)

1. **Single-Canvas Boot (`PeepsBootScreen.tsx`)**
   - Boot runs **one** `<canvas>` and **one** `requestAnimationFrame` loop. Never mount `<WinterSnowCanvas />` or a second rAF loop over boot.
   - Pre-baked crowd atlas (`public/boot/peeps-atlas-baked.webp`) stays `<= 450 KB`; seasonal boot map backdrops (`oslo-map-backdrop.webp`, `oslo-map-backdrop-winter.webp`) stay `<= 65 KB`.
   - Zero runtime CSS `filter` (`hue-rotate`, `saturate`, `blur`) on full-viewport boot images — bake seasonal palettes statically into the WebP asset.
   - Zero CSS `maskImage` on live animated `<canvas>` elements — use static side edge fade `<div>` overlays instead.
   - Guard canvas resize callbacks (`applyStageSize`) so unchanged pixel dimensions never clear or reallocate the GPU backing store.

2. **Canvas Animation Effects (`WinterSnowCanvas.tsx`)**
   - Never include transient state flags like `paused` inside the canvas-setup `useEffect` dependency array; toggle rAF via refs and a tiny pause/resume `useEffect` so crystal sprites and `ResizeObserver` are never torn down mid-animation.
   - Avoid per-sprite `ctx.save()` / `ctx.restore()` inside 60fps loops — use direct affine `ctx.setTransform(...)`.

3. **Boot Isolation for MapLibre (`HomeView.tsx`, `MapRadarView.tsx`)**
   - When active boot plays (`!hasPlayedBootThisLoad && !bypassBoot`), yield at least `160ms` after `onAtlasReady` before mounting `MapRadarView` so WebGL shader compilation does not stall `SMAKR` pop-in or frame 1 of the crowd march.
   - Never attach DOM map markers (`markerPoolRef` / `weeklyMarkerRef`) while `isBooting` is `true` — queue `pendingMarkerAttachRef` and flush on `!isBooting` instead of firing mid-boot timers.
   - Dedupe `applyWinterMapPalette(map)` once per loaded style object; **never** call `map.triggerRepaint()` inside `map.on("styledata")` (causes cascading paint-property repaint storms).
   - Keep `marker` badges free of 40+ simultaneous blurred `box-shadow` halos during pan/zoom; use crisp borders/fills.

4. **Mobile Feed / Sheet Responsiveness & Map Card Swipes**
   - Keep mobile Feed mounted when switching to Map, suspend off-screen painting (`contentVisibility: "hidden"`) after slide-out finishes, skip background auto-shuffle when `[aria-hidden="true"]`, and call `map.stop()` when hidden behind Feed.
   - Avoid `backdrop-blur-xl` / stacked `maskImage` + `clipPath` filters inside swiping spotlight cards, map dock filter chips, and fixed floating `Header` capsules over panning WebGL canvases.
   - Never trigger `measureCarouselMetrics()` reflows or animate the hidden resting carousel on every `selectedVenue?.id` swipe; pause ambient `WinterSnowCanvas` (`targetFps={28}`, mobile DPR `1`) during map moves and active card selections.
   - Open `VenueBottomSheet` synchronously on tap, avoid `backdrop-blur` on full-screen sheet scrims, and never block vertical pull-down over horizontal carousels.
   - Never use `100vh` / `min-h-screen` on core mobile surfaces (`100dvh` only).

---

## 2. Dated Performance Audit Log

### 2026-12-03 — Map Card Swiping & Navigation Smoothness Audit
- **Symptoms reported**: Janky mobile Feed ↔ Map transitions, heavy drag when panning/zooming, and hitching when swiping spotlight cards on the map.
- **Root causes found**:
  1. `WinterSnowCanvas` ran at full DPR (`1.5×`) & 60fps right behind translucent `backdrop-blur-xl` / `backdrop-blur-md` cards, filter chips, and floating `Header` capsules — forcing continuous full-screen GPU backdrop readback + blur recomputation even while panning or swiping.
  2. `MapNeighborhoodDock` re-ran `measureCarouselMetrics()` synchronously on every `selectedVenue?.id` swipe (causing `getBoundingClientRect` / `offsetLeft` layout reflows), animated the hidden `opacity-0` carousel concurrently with mobile cover-flow swipes, and wrote `zIndex`/`pointerEvents` every drag frame.
  3. Off-screen mobile Feed remained composited while viewing Map (running `PopupFannedStack` 4.2s intervals off-screen), and `mobileTopVeilRef` combined `backdrop-blur-[4px]` + CSS `mask-image` over the scroll container.
- **Fixes applied**:
  - Throttled `WinterSnowCanvas` (`targetFps = 28`, mobile DPR `1`), and isolated `MapSnowOverlay` in `MapRadarView.tsx` so snowfall pauses immediately on `movestart` (`220ms` idle resume) and whenever `selectedVenue` is open.
  - Removed `backdrop-blur-xl`/`backdrop-blur-md`/`maskImage` from `SpotlightCard`, dock filter chips, `Header` pills, and `mobileTopVeilRef` (and removed winter SVG `drop-shadow` filters in `Header` & `FoodViewSlider`).
  - Removed `selectedVenue?.id` from `measureCarouselMetrics` deps, skipped hidden-carousel swipe rAF on mobile, guarded unchanged `zIndex`/`pointerEvents` writes in `applyStageFrame`, suspended mobile Feed `contentVisibility` after slide-out, and paused off-screen `PopupFannedStack` ticks.
- **Measured / verified**: `npm run verify` (`tsc --noEmit`, `70/70` security checks, `29/29` perf checks).

### 2026-11-28 — Boot & Mobile Snappiness Boost (`1ec4808`, `37dae4e`)
- **What changed**: Pre-baked 48-peep WebP boot atlas (`peeps-atlas-baked.webp`) + `<link rel="preload">`, kept mobile Feed mounted during Feed ↔ Map transitions, paused hidden WebGL with `map.stop()`, opened `VenueBottomSheet` synchronously, trimmed boot hold to `1.30s`, and created `scripts/check-performance.mjs`.
- **Result**: Eliminated cold SVG colorization stall, eliminated Feed re-mount flicker, and locked asset/layout budgets in CI verification.

### 2026-12-03 — Dec 1 Winter Edit Boot Regression Audit & Fix (`65e4ea1` -> fixed)
- **Symptoms reported**: Warm summer boot map mismatched winter MapLibre palette; boot crowd/dismiss animation stuttered and stopped twice.
- **Root causes found**:
  1. `HomeView` set `mapMountReady = true` unconditionally on initial mount -> MapLibre + WebGL compiled shaders immediately on boot frame 0.
  2. `MapRadarView` called `applyWinterMapPalette` on both `style.load` and `load`, and attached `map.on("styledata", () => map.triggerRepaint())` -> synchronous style/paint thrashing across ~70 layers mid-boot (**Freeze #1**).
  3. `MapRadarView` `scheduleMarkerAttachment` only deferred `300ms` (plus `useEffect` mounted markers immediately), injecting 44 DOM markers with blurred `box-shadow` winter halos mid-boot (**Freeze #2**).
  4. `WinterSnowCanvas` listed `paused` in its setup `useEffect` deps -> when boot set `dismissing=true`, snow sprites (`shadowBlur`), flakes, and `ResizeObserver` tore down and rebuilt at the exact start of fade-out.
  5. `PeepsBootScreen` ran 2 overlapping 2D rAF loops (`Peeps` + `WinterSnowCanvas`), applied CSS `saturate`/`brightness`/`hue-rotate` filters to the summer backdrop image, and applied CSS `maskImage` over the live `<canvas>`.
- **Fixes applied**:
  - Baked static `public/boot/oslo-map-backdrop-winter.webp` (`48.1 KB`) matching `#ECEFF2` / `#B4C8DC` / `#DDE6E3` winter palette; preloaded seasonally in `layout.tsx` and matched `MapRadarView` fallback (`#ECEFF2`).
  - Removed `<WinterSnowCanvas>` from `PeepsBootScreen`; drew 22 cached flakes inside the single Peeps rAF loop via `ctx.setTransform`, replaced `maskImage` with static edge divs, and early-returned unchanged `applyStageSize`.
  - Fixed `WinterSnowCanvas` (`[variant]` only effect deps + zero `save()/restore()`).
  - Deferred `mapMountReady` (`160ms` yield after `onAtlasReady`), queued marker attachment until `!isBooting`, deduped `applyWinterMapPalette` once per style, removed `styledata -> triggerRepaint()`, and simplified pin glow rings.

---

## 3. Template for Future Major Changes

```md
### YYYY-MM-DD — <Short Title> (<commit-or-PR>)
- **Surface touched**: (boot / map / feed / sheet / icon pipeline / deps)
- **Perf risks checked**: (bundle size, rAF loops, WebGL repaint/markers, image size <= 120 KB, CSS blur/filters)
- **Measured / verified**: `npm run verify` (<X>/<Y> perf checks passing)
```
