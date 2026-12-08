# Smakr Mascot SVG Reference & Visual Defect Rubric

## 1. Canonical Master Slots & Lineweight Hierarchy

- **Canonical Base:** `frontend/public/mascot/smakr-pick-pointing.svg` (Cocoa variations derive their pose/hands from `smakr-cocoa-sweater.svg` & `smakr-cocoa-hoodie.svg`).
- **Master `viewBox`:** `100 112 980 1280` (cocoa/studio standard) or `124.216 112.462 1060.270 1288.913` (`smakr-pick-pointing`). Keep slot transforms locked:
  - `Body`: `translate(147, 639) scale(1 1)`
  - `Head`: `translate(372, 180) scale(0.99789 1)`
  - `Face`: `translate(531, 366)`
  - `Accessories`: `translate(419, 421)`
- **Z-Order Split:**
  1. `Body` (back hood, torso, pockets, zipper, shoulders/waist) — behind jaw/neck.
  2. `HeadAssembly` (`Head` -> `Face` -> `Accessories`).
  3. `Foreground*` (bent forearms hugging chest/chin/mug, cuffs, hands, mug/prop, steam) — on top of torso & collar.

### Stroke Weights (`#181615`, `stroke-linecap="round"`, `stroke-linejoin="round"`)
| Element | `stroke-width` | Notes |
|---|---|---|
| Torso, hood & sleeve outer ink | `14`–`16.5` | Match Blush Pro boldness; avoid abrupt thickness jumps at splices |
| Cuffs outer border & seam | `9.5`–`11` | Cinched step-in transition cleanly bridges sleeve (`14–16.5`) and wrist |
| Hand outer & inner fingers | `10.5`–`11` | **Never** use `14–16px` arm strokes on fingers; inner thumb crease `7.5` |
| Ribbed cuff elastic lines | `4.5`–`4.8` | 4 radial axial lines inset cleanly inside cuff seam and wrist rim |
| Elbow bottom crease (`∪`) | `8` | Lower downward arc near elbow bend (`y ≈ 582–594` in Body coords) |
| Mug body & handle outer | `12.5`–`13` | Single dipped front rim line; never stack multiple `10px+` strokes at rim |
| Whipped cream contour / folds | `8.8`–`9.5` / `5.2`–`6.5` | Leave visible cocoa crescent (`#6B371E`) cleanly between cream & dipped lip |
| Wool fibers / zipper teeth | `2.8`–`4.5` | Anchor fuzz `3–5px` *inside* outer stroke |

### Colorizer Whitelisted IDs (`SmakrMascotRig.tsx`)
- Recolorable: `Skin` (`#ae5d29`), `Ink` (`#181615`), `Jacket`, `Clothes`, `Top`, `Bottom`, `SherpaBase`, `Seams`, `Squiggles`, `Hat`, `Shoes`, `Cup`, `Computer`.
- Theme-safe shading: always use `fill="#181615" opacity="0.06–0.14"` for cuff/elbow/ceramic shadows instead of tinted hexes.

---

## 2. Historical Defect -> Fix Lookup (From Past User Feedback)

| What Went Wrong Before | What the User Flagged | Permanent Rule / Fix |
|---|---|---|
| Straight thin forearm tubes | *"thin forearms; start larger, get smaller"* | Flare elbow/upper-arm `~2.2×–2.5×` wrist width using matched reversed Beziers |
| One arm/hand bigger than the other | *"right hand thicker than left; left arm very thin"* | Calibrate both forearms and both 5-digit hands 1:1 (~`150–155px` span, `~26px` fingers) |
| Tight pinched right shoulder/chest | *"congested, looks like tucking in right hand, move arm right"* | Push right shoulder & bent sleeve outward (`x ≈ 812`, waist `x ≈ 732`) |
| Flat sleeve cutoffs on hoodie | *"add elastic cone cuffs with lines, medium size"* | Add `~26px` cinched trapezoidal cone cuffs + 4 radial rib lines on both wrists |
| High upward `∩` elbow folds | *"flip upside down and move lower, symbolizes elbow"* | Draw gentle `∪` cradle curves near elbow bottom (`y ≈ 582–594`) on both arms |
| Stacked heavy rim ink on mug + overlapping hand dots | *"redo mug from inspo; don't look off because of hands/fingers"* | Fit left handle into `LeftHandOnHandle`, curve base to cupping pinky, place dots only in clear zones, use single front rim stroke revealing cocoa crescent |
| Unwanted extra nose / off expression | *"expression looks off; remove Rudolf stuff"* | Keep canonical nose locked; present `1–5` labeled visual sheets for expression picks |
| Deleting previous file when making "option" | *"when I say option I mean a copy"* | Preserve every prior option as its own `smakr-*.svg` registered in `mascotVariations.ts` |

---

## 3. Mandatory 12-Point Inspection Rubric (Run on All 4 `_vN.png` Files)

1. **Silhouette Match (`ghost`):** Torso width, head placement, shoulder slope, and sleeve thickness stay natural vs canonical Blush reference (zero linebacker shoulders or tiny torso).
2. **Arm Symmetry:** Left and right elbows, forearm tapers, and shoulder widths feel balanced side-to-side.
3. **Hand & Finger Fidelity (`closeup`):** Both hands clearly show thumb + 4 digits, uniform `~24–28px` finger widths, no stubby/clubbed digits, and smooth wrist-inside-cuff tuck.
4. **Cuffs:** Both cuffs match in length (`~24–28px`), taper inward like an elastic cone, and have crisp unobscured rib lines.
5. **Elbow Creases:** Both arms show clean downward `∪` folds near the lower elbow bend.
6. **Garment Joins & Clips:** Hood folds, neck collar V, shoulder curves, and torso clip seams merge smoothly with zero kinks, gaps, or double lines.
7. **Held Prop Lock (`closeup`):** Handle joins mug wall seamlessly behind handle fingers; cupping thumb hugs side wall; pinky cradles bottom corner; zero pattern motifs touch black finger strokes.
8. **Mug Rim & Toppings (`closeup`):** Clean single dipped front lip with visible cocoa window cleanly separating mug rim from swirled multi-tier whipped cream; peak clears chin (`y >= 54` Body coords).
9. **Expression & Glasses:** Centered round glasses stay aligned to eyes; expression matches Smakr warmth with canonical nose intact.
10. **Multi-Background QA (`qa_sheet`):** Edges stay crisp and contrast holds across Warm Oat (`#F7F2E8`), Espresso Dark (`#17120F`), and Alpha Checker with zero white halos or stray stray marks.
11. **Colorizer Check:** Every garment panel/sleeve uses matching `Jacket`/`Top` ID; mug & handle share `id="Cup"`; shadows use neutral translucent `#181615`.
12. **Verify & Registry Check:** `mascotVariations.ts` retains all variations; `npm run verify` passes (`tsc` + security + perf) with zero scratch artifacts left inside the git workspace.
