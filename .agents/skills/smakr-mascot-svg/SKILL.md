---
name: smakr-mascot-svg
description: >-
  Create, edit, and visually QA-verify Smakr mascot and prop SVGs (poses, expressions,
  outfits, cuffs, hands, and mugs) aligned to Open Peeps lineweight and the user's exact
  craft standards. Use whenever creating a new mascot variation, modifying an existing SVG
  in frontend/public/mascot/, responding to visual comments on SVG renders, or redesigning
  garments, hands, expressions, or held props.
---

# Smakr Mascot & Prop SVG Skill

Follow this workflow whenever authoring or editing any Smakr SVG in `frontend/public/mascot/`. It encodes the user's explicit craft preferences and every recurring visual pitfall caught across live reviews.

> Low-level reference docs already in this repo: [MASCOT_SVG_EDITING_PLAYBOOK.md](file:///c:/xampp/htdocs/CityPulse/docs/MASCOT_SVG_EDITING_PLAYBOOK.md) and [MASCOT_SVG_FIX_GUIDE.md](file:///c:/xampp/htdocs/CityPulse/docs/MASCOT_SVG_FIX_GUIDE.md). Use [anatomy-and-checklist.md](./references/anatomy-and-checklist.md) for exact coordinates, IDs, and the 12-point inspection rubric.

---

## Non-Negotiable User Rules

1. **"Option" Means a Preserved Copy — Never Delete or Clobber**
   - Adding a variation (e.g., hoodie vs sweater, expression option, new prop) always means creating a **new copy** (`frontend/public/mascot/smakr-*.svg`) and registering it in `frontend/src/lib/mascotVariations.ts`.
   - Never delete or overwrite another approved variation unless explicitly asked to sync changes across copies.
2. **Real Reference / User Inspo First, Visuals Always Shown in Chat**
   - Break down real reference photos or user-uploaded inspo (silhouette, seam joins, cuff taper, rim curvature, swirl tiers) *before* writing paths.
   - Because the user works remotely, always embed final close-ups, 3-background QA sheets, or side-by-side labeled option grids (`1–5`) inline in chat (`![caption](file:///C:/...)`).
3. **Strict Proportion & Symmetry Lock (Zero Skinny Limbs or Deformed Hands)**
   - **Match Left & Right Forearms**: Both bent forearms must have matching mass and authentic Open Peeps convex cone taper (~`2.2×–2.5×` from ~`160–180px` rounded elbow down to ~`74–88px` cuffed wrist) — never thin parallel pipes.
   - **Match Left & Right Hands & Fingers 1:1**: Equal palm scale (~`150–155px` span), balanced slim fingers (`~24–28px` width, `10.5–11px` ink), full 5-digit clarity (thumb + 4 fingers), and wrist width always cleanly nested *inside* its cuff opening (~`74–78px` wrist inside `~80–106px` cuff).
   - **Uncongested Open Shoulders**: Keep chest, pockets, and arms balanced outward (`x_right_elbow ≈ 812`) with natural Open Peeps sloping shoulders — never pinch one shoulder inward or compress pockets against seams.
   - **Flat Pure Skin**: Keep bare skin `#ae5d29` completely flat with zero muddy shading strips.
4. **Hoodie, Knitwear, Cuff & Elbow Standards**
   - **Hoodie Cuffs**: Medium length (`~24–28px`), subtly cinched inward at the sleeve-to-cuff seam, tapered cone shape narrowing toward the wrist, with **4 radial axial elastic rib lines** (`stroke="#181615"`, `stroke-width="4.5"`).
   - **Sweater Cuffs & Knit**: Chunky rolled collar, bloused sleeve ease, wool fuzz anchored `3–5px` *inside* outer ink contours (never floating like lint), and repeating V-stitches/flecks merged into compact compound `<path d="M... M...">` elements.
   - **Elbow Creases**: Always orient bent elbow creases as gentle **downward-cradling `∪` arcs lower toward the elbow bottom** (`y ≈ 582–594`) on **both** arms — never upward `∩` arches high up the forearm.
5. **Props Fit Around Hands (Never Force Hands Onto Bad Geometry)**
   - Keep `LeftHandOnHandle` and `RightHandCuppingMug` coordinates locked unless deliberately editing anatomy, and shape the mug/prop around them:
     - Join handles seamlessly behind the mug's left outer wall so fingers wrap the spine cleanly.
     - Curve the mug base so the cupping pinky cradles the bottom-right corner and thumb hugs the right wall.
     - Keep decorative patterns (dots, speckles, logos) strictly in unobstructed open zones so motifs never collide with dark `#181615` finger outlines.
6. **Theme-Safe Colorizer Contracts**
   - Put whitelisted IDs (`Jacket`, `Top`, `Cup`, `Skin`, `Ink`) on every matching garment/prop piece (including added sleeves and mug handles).
   - **Never hardcode colored shadows** (e.g., `#82BFCF` on a cyan hoodie); use translucent dark overlays (`fill="#181615" opacity="0.08–0.14"`) and warm cream highlights (`#FFFDF8`) so runtime recoloring works across every palette.

---

## Step-by-Step Build & Edit Workflow

1. **Inspect Before Coding**
   - Lock from the canonical base (`smakr-pick-pointing.svg` or the approved active variation in `frontend/public/mascot/`). Never use `smakr-jacket-pockets.svg`.
   - Read exact `viewBox`, slot transforms (`Body 147,639`, `Head 372,180`, `Face 531,366`, `Accessories 419,421`), and neighboring hand/torso coordinates before drafting paths.
2. **Build via Scratch Script Outside Repo**
   - Write or update a generator script in `<Artifact Directory Path>/scratch/` (never commit scratch scripts or debug PNGs inside the repo) that emits:
     1. The updated SVG in `frontend/public/mascot/smakr-*.svg`.
     2. Four **version-busted (`_vN.png`)** `sharp` QA renders in `<Artifact Directory Path>/`:
        - `*_grid_vN.png` (`100px` body-local coordinate grid)
        - `*_ghost_vN.png` (`Canonical Reference` | `New Draft` | `30% Ghost Overlay`)
        - `*_closeup_vN.png` (tight crop on hands, cuffs, mug/prop, elbows, and expression)
        - `*_qa_sheet_vN.png` (`Warm Oat #F7F2E8` | `Espresso #17120F` | `Alpha Checker`)
   - **AI-Reference Hybrid Extraction (Optional for Organic Shapes/Curls/props):** When matching fine raster AI concept shapes (like Nano Banana 3 sherpa textures, 4A curls, fluted mugs, or fingers), use the Section 4E workflow in `docs/MASCOT_SVG_EDITING_PLAYBOOK.md`: ECC-align to canonical `Face`/`Glasses`, resample `4×` into slot-local space, strip anti-aliased border noise from skin/color masks (`MORPH_OPEN` + CC area filter >= `600` px) and widen outer ink search past interior props so thick strokes never split into halos, keep solid `RETR_EXTERNAL` base silhouettes behind toppings/chips, exclude warm liquid fills (`gray >= 42 & R-B >= 16`) from dark rim ink, guard canonical `Ear` / `Glasses 2` / cuffs, and fit closed Chaikin + Catmull-Rom `C` cubic Beziers with `fill-rule="evenodd"`.
3. **Mandatory Deep Visual Inspection (Read ALL 4 PNGs)**
   - Open all four `_vN.png` files with `read_file` and run every check in [anatomy-and-checklist.md](./references/anatomy-and-checklist.md).
   - Specifically verify there are zero thin/unmatched forearms, zero tiny/clubbed fingers, zero cuff flares, zero `∩` elbow arches, zero stacked-stroke ink smudges (e.g., rim vs liquid vs cream), zero floating seam notches, and zero dark-mode halos.
   - Iterate `v(N+1)` until every defect is resolved.
4. **Register & Verify**
   - Register any *new* variation in `frontend/src/lib/mascotVariations.ts` (preserving all existing entries).
   - From `frontend/`, run `npm run verify` (`npx tsc --noEmit && npm run test:security && npm run test:perf`) and confirm exit code `0`.
   - Add a 1-line summary to `docs/STATE.md` (keeping `<= 30` lines / max 5 recent entries).
   - Reply concisely with clickable links, embedded final close-up + 3-background QA sheet images, and note any next option/sync choice.
