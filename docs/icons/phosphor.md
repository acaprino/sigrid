# Phosphor — Technical Specification Sheet

Optional shadcn/ui-aligned icon pack powered by `@phosphor-icons/core` `2.1.1` (`regular` weight + `bold/check-bold` for `EmphasizedCheck`). Renders baked high-precision `256×256` vector contours via `fillGlyph` for warm, harmonious typographic consistency.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `phosphor` · `Phosphor` |
| **Entry & Export** | `import { PHOSPHOR_ICONS } from '@acaprino/sigrid/icons-phosphor'` |
| **Source Module** | [`src/internal/PhosphorIcons/index.tsx`](../../src/internal/PhosphorIcons/index.tsx) · [`src/icons-phosphor.ts`](../../src/icons-phosphor.ts) |
| **Provenance & Licence** | Extracted verbatim from `@phosphor-icons/core` `2.1.1` (MIT licence; see [`THIRD_PARTY.md`](../../THIRD_PARTY.md#icons) and [component-provenance.md](../component-provenance.md)) |
| **Glyph Definitions** | `259` definitions (`258` `regular` + `1` `bold/check-bold`) covering all `261` `IconName` + `18` `ChromeGlyphName` (zero cross-pack fallback) |
| **Rendering Model** | Pre-expanded filled vector contours (`fill="currentColor"`, `stroke="none"`) — visually appears as a refined rounded outline, but geometry is baked into closed paths |
| **Canvas & Safe Area** | `viewBox="0 0 256 256"` · live area `16..240` (primarily `24..232`, matching a `16px` grid scaled `16×`) |
| **Stroke Weight** | Baked into contours: `regular` = `16` units on `256` (`1.5px` equivalent at `24px`, `1.0px` at `16px`); `bold` check = `24` units on `256` (`2.25px` equivalent at `24px`). **Not** overridden by `--font-icon-stroke` |
| **Cap & Join** | Baked `r = 8` (`regular`) / `r = 12` (`bold`) circular end-caps and `r = 16` outer corners on the `256` grid |
| **DOM Markers** | `data-glyph="fill"` (standard) · `data-glyph="fill-emphasis"` (`EmphasizedCheck` from `bold/check-bold`) |
| **Factory Helper** | `fillGlyph(name, nodes, '0 0 256 256', weight?)` from [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx) |
| **Built Bundle Size** | `121.7 KB` (`dist/icons-phosphor.js`) |
| **Recommended `iconStroke`** | N/A (baked contour fill pack — optical weight is fixed at Phosphor `regular` and scales proportionally with icon size) |

## 2. Visual DNA & Graphic Principles

**Character:** Warm, tactile, humanist, and meticulously balanced. Ideal for consumer-grade productivity tools, collaborative workspaces, creative suites, and calm editorial apps seeking refined optical craft.

1. **`256×256` High-Precision Baked Contours:** Every Phosphor icon is expanded from a `16`-unit (`regular`) stroke on a `256×256` coordinate grid into a single closed filled `<path>`. Because contours are baked rather than dynamically stroked, intersections, sharp inner corners, and tapered joins remain exact at every scale.
2. **Harmonious Optical Weight (`16/256` = `1.5/24`):** Phosphor `regular` naturally equals `1.5px` at `24px` (Sigrid's exact target stroke ratio!) — though because `data-glyph="fill"` does not use `non-scaling-stroke`, icons appear slightly lighter and airier at `14px`–`16px` than stroke packs.
3. **True Weight Upgrade for `EmphasizedCheck`:** Rather than artificially thickening a stroke, `PhosphorEmphasizedCheck` swaps to Phosphor's native `bold/check-bold` contour (`24/256` thickness, `a12,12` caps), delivering authentic type-foundry weight contrast for selected choices and completion marks.
4. **Generous Friendly Proportions:** Circular shapes (`r = 72..96` on `256`) and soft `r = 16` outer corners paired with crisp inner junctions give Phosphor a calm, welcoming personality.
5. **Single-Path Atomicity:** Almost every Phosphor icon compiles into **1 single `<path>`** (even complex drawings like `House`, `FolderOpen`, `FunnelX`), minimizing DOM nodes.

## 3. Distinctive Signatures

- **Explicit `'0 0 256 256'` viewBox on every glyph:** The only official Sigrid pack operating on the `256×256` canvas instead of `24×24`.
- **Distinct crisp inner corners inside soft outer arcs:** Notice in `PhosphorFolder` and `PhosphorHouse` how exterior corners round to `r = 16` (`a16,16`) while interior walls meet cleanly at `90°` (`V200 H40 V88 H216 Z`), giving crisp structural clarity without looking mushy.
- **Native `bold` check vs `regular` check:** `Check` uses `a8,8` endcaps (`16`-unit ribbon); `EmphasizedCheck` uses `a12,12` endcaps (`24`-unit ribbon) directly from `@phosphor-icons/core/assets/bold/check-bold.svg`.
- **Smoothly flared `FolderOpen` and `Funnel`:** Angled perspective flaps (`FolderOpen`) and tapered necks (`Funnel`) preserve constant wall width across diagonals thanks to Phosphor's pre-expanded contours.

## 4. Extraction & Extension Guidelines

**Rule: Always extract verbatim from `@phosphor-icons/core` `2.1.1` (`assets/regular/*.svg`), using `assets/bold/*.svg` ONLY for `EmphasizedCheck`.**

1. **Source of Truth:** Extract from the pinned `@phosphor-icons/core` `2.1.1` package:
   - Standard semantic & chrome glyphs → `assets/regular/<name>.svg`.
   - `EmphasizedCheck` → `assets/bold/check-bold.svg`.
   - Never mix `thin`, `light`, `duotone`, or `fill` Phosphor styles into `PHOSPHOR_ICONS` — consistency depends on keeping all `258` standard glyphs strictly in `regular`.
2. **Node Extraction Contract:**
   - Extract the `<path d="...">` string verbatim into `fillGlyph('PhosphorPascalName', [['path', '...']], '0 0 256 256')`.
   - Always pass `'0 0 256 256'` as the third argument to `fillGlyph()` — omitting it defaults to `'0 0 24 24'` and clips the icon completely!
   - Never pass a Phosphor path to `svgGlyph()` (stroking an already-expanded outline produces hollow double-walled outlines!).
3. **Factory Call:**
   - Standard icon: `fillGlyph('PhosphorPascalName', [['path', '...']], '0 0 256 256')`
   - Emphasized check: `fillGlyph('PhosphorEmphasizedCheck', [['path', '...']], '0 0 256 256', 'emphasis')`
4. **State-Pair Selection:** Always pick Phosphor's official matched pairs (`folder` + `folder-open` + `folder-plus`, `funnel` + `funnel-x`, `eye` + `eye-slash`, `speaker-high` + `speaker-x`, `magnifying-glass` + `magnifying-glass-plus` + `magnifying-glass-minus`).
5. **No Cross-Pack Fallback (Axiom):** Never import or fall back to `DREAMDIVER_ICONS` or another pack. If a Sigrid semantic concept has no literal Phosphor icon, select the **semantically or graphically closest verbatim `regular` glyph from pinned `@phosphor-icons/core` `2.1.1`** (e.g., `candlestick` → `faders`, `feature` → `squares-four`) and document it in [`docs/component-provenance.md`](../component-provenance.md).

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Single-path expanded regular contour on 256x256 grid (r=16 outer corners, crisp inner wall)
const MagnifyingGlass = fillGlyph('PhosphorMagnifyingGlass', [
  ['path', 'M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z'],
], '0 0 256 256')

// Shared-skeleton state pair: Folder & FolderOpen
const Folder = fillGlyph('PhosphorFolder', [
  ['path', 'M216,72H131.31L104,44.69A15.86,15.86,0,0,0,92.69,40H40A16,16,0,0,0,24,56V200.62A15.4,15.4,0,0,0,39.38,216H216.89A15.13,15.13,0,0,0,232,200.89V88A16,16,0,0,0,216,72ZM40,56H92.69l16,16H40ZM216,200H40V88H216Z'],
], '0 0 256 256')

// Regular check (16-unit ribbon, a8,8 caps) vs Bold EmphasizedCheck (24-unit ribbon, a12,12 caps)
const Check = fillGlyph('PhosphorCheck', [
  ['path', 'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z'],
], '0 0 256 256')
const EmphasizedCheck = fillGlyph('PhosphorEmphasizedCheck', [
  ['path', 'M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z'],
], '0 0 256 256', 'emphasis')
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Always use `fillGlyph(..., '0 0 256 256')` with `assets/regular/*.svg` paths. | Pass Phosphor paths to `svgGlyph()` (creates broken double-stroked outlines) or forget `'0 0 256 256'`. |
| Keep all standard glyphs strictly in Phosphor `regular` weight (`bold` ONLY for `EmphasizedCheck`). | Mix `light`, `thin`, `bold`, `fill`, or `duotone` Phosphor assets into the pack. |
| Verify legibility at `14px` dense rows (where proportional `16/256` lines are finest). | Select overly intricate Phosphor icons when a simpler `regular` silhouette exists. |
| Keep zero runtime npm dependency on `@phosphor-icons/react` or `@phosphor-icons/core`. | Import `@phosphor-icons/*` at runtime. |

## 7. Pre-Ship QA Checklist

- [ ] Extracted verbatim from `@phosphor-icons/core` `2.1.1` `regular` (or `bold` for `EmphasizedCheck`) with `'0 0 256 256'` viewBox.
- [ ] Confirmed `data-glyph="fill"` (and `data-glyph="fill-emphasis"` on `EmphasizedCheck`) with clean rendering at `14px`, `16px`, `20px`, and `24px`.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass with `0` leaks in core bundles.
