# Remix Icon — Technical Specification Sheet

Optional shadcn/ui-aligned icon pack powered by `remixicon` `4.9.1` (`line` style + `check-fill` for `EmphasizedCheck`). Renders crisp architectural `24×24` baked-line contours via `fillGlyph` — sharp, structured, and high-contrast at every UI size.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `remix` · `Remix Icon` |
| **Entry & Export** | `import { REMIX_ICONS } from '@acaprino/sigrid/icons-remix'` |
| **Source Module** | [`src/internal/RemixIcons/index.tsx`](../../src/internal/RemixIcons/index.tsx) · [`src/icons-remix.ts`](../../src/icons-remix.ts) |
| **Provenance & Licence** | Extracted verbatim from `remixicon` `4.9.1` (**Remix Icon License v1.0** — UI icon use only; **never** as brand marks, logos, or standalone icon sales; see [`THIRD_PARTY.md`](../../THIRD_PARTY.md#icons) and [component-provenance.md](../component-provenance.md)) |
| **Glyph Definitions** | `256` definitions (`255` `*-line` + `check-fill`) covering all `261` `IconName` + `18` `ChromeGlyphName` (zero cross-pack fallback) |
| **Rendering Model** | Pre-expanded baked line contours (`fill="currentColor"`, `stroke="none"`) on a `24×24` grid |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live area `2..22` (primary containers `2..22` or `3..21`, `1px`–`2px` crisp outer margins) |
| **Stroke Weight** | Baked `2.0`-unit ribbon thickness on `24×24` (`~1.33px` at `16px`, `~1.17px` at `14px`). **Not** overridden by `--font-icon-stroke` |
| **Cap & Join** | Baked flat square ends (`butt`-like) with crisp `90°` interior corners and tiny `r = 1` outer corner rounding |
| **DOM Markers** | `data-glyph="fill"` (standard) · `data-glyph="fill-emphasis"` (`CheckFill` / `emphasizedCheck`) |
| **Factory Helper** | `fillGlyph(name, nodes, '0 0 24 24', weight?)` from [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx) |
| **Built Bundle Size** | `139.8 KB` (`dist/icons-remix.js`) |
| **Recommended `iconStroke`** | N/A (baked contour fill pack — optical weight is fixed at Remix `line` 2/24 thickness) |

## 2. Visual DNA & Graphic Principles

**Character:** Crisp, architectural, confident, and editorial-modern. Sits visually between `Lucide` (soft rounded outline) and `Neo-Tokyo` (sharp chamfered HUD) — ideal for structured enterprise apps, developer portals, and crisp Chinese/international design-system interfaces.

1. **Baked `2.0`-Unit Flat-End Line Contours:** Unlike Lucide and Tabler (round-capped dynamic strokes), Remix Icon expands every line into a closed filled polygon with **flat square terminals** (`M11 11 V5 H13 V11 H19 V13...`) and exact `2.0`-unit bar thickness on the `24×24` grid.
2. **Micro `r = 1` Outer Rounding + Sharp `90°` Inner Corners:** Containers (`FolderLine`, `TerminalBoxLine`, `ArchiveLine`) apply a tight `1px` outer radius (`C21.5523 3 22 3.44772 22 4`) while interior walls stay razor-sharp `90°` (`M4 5 V19 H20 V5 H4 Z`), yielding ultra-clean screen rendering with zero softness blur.
3. **Single-Path Compound Geometry:** Almost every icon compiles into a single closed filled `<path>` using opposing subpath winding (`nonzero` fill rule), keeping DOM overhead minimal.
4. **Bold, Unmistakable Weight at `16px` & `20px`:** Because the baked `2/24` contour weight is thicker than Phosphor's `16/256` (`1.5/24`), Remix icons carry strong contrast on both light and dark surfaces and pair cleanly with medium/semibold controls.
5. **Strict Licence Boundary (UI Icons Only):** Remix Icon License v1.0 permits unrestricted UI icon usage in apps, but forbids using Remix glyphs as brand marks, app logos, or reselling them as standalone assets. Sigrid enforces this naturally (app marks are always separate from `IconProvider`).

## 3. Distinctive Signatures

- **Square-ended linear operators (`AddLine`, `AlignLeft`, `ArrowDownLine`, `CheckLine`):** Straight bars terminate cleanly at `90°` (`V5 H13`) rather than circular round caps, giving toolbars and menus crisp typographic alignment.
- **Exact `1px` outer corner radius on boxes (`TerminalBoxLine`, `FolderLine`):** Visually tighter and more architectural than Lucide's `2px` or Hugeicons' squircle corners.
- **`45°` faceted arrowheads & ticks:** Chevrons (`ArrowDownSLine`), arrows (`ArrowDownLine`), and `CheckLine` use sharp 45° rotated ribbons (`L18.364 10.808 L19.778 12.222 L12 20...`) with crisp mitered points.
- **`CheckLine` & `CheckFill`:** In Remix `4.9.1`, `check-line` and `check-fill` share identical crisp `2.0`-unit diagonal ribbon geometry; `CheckFill` is registered as `emphasizedCheck` with `'emphasis'` (`data-glyph="fill-emphasis"`).

## 4. Extraction & Extension Guidelines

**Rule: Always extract verbatim from `remixicon` `4.9.1` (`*-line.svg`), never mix in `*-fill.svg` variants (except `check-fill` for `emphasizedCheck`).**

1. **Source of Truth:** Extract `<path d="...">` verbatim from the pinned `remixicon` `4.9.1` package (`icons/*/*-line.svg`).
   - Do **not** mix `*-fill.svg` icons into regular semantic slots — keep the whole pack uniformly in Remix's `line` style.
2. **Node Extraction Contract:**
   - Wrap the extracted path(s) in `fillGlyph('RemixPascalName', [['path', '...']], '0 0 24 24')`.
   - Never pass Remix paths to `svgGlyph()` (stroking expanded contours produces double-outlined artifacts).
   - Verify no `<path fill="none" d="M0 0h24v24H0z"/>` helper rectangle is included (older Remix versions had one; `4.9.1` omits it, but always double-check on extraction).
3. **Factory Call:**
   - Standard icon: `fillGlyph('RemixPascalName', [['path', '...']], '0 0 24 24')`
   - Emphasized check: `fillGlyph('RemixCheckFill', [['path', '...']], '0 0 24 24', 'emphasis')`
4. **State-Pair Selection:** Always select matched Remix `*-line` pairs (`folder-line` + `folder-open-line` + `folder-add-line`, `filter-line` + `filter-off-line`, `eye-line` + `eye-off-line`, `volume-up-line` + `volume-mute-line`, `zoom-in-line` + `zoom-out-line`).
5. **No Cross-Pack Fallback (Axiom):** Never import or fall back to `DREAMDIVER_ICONS` or another pack. If a Sigrid semantic concept has no literal Remix icon, select the **semantically or graphically closest verbatim `*-line` glyph from pinned `remixicon` `4.9.1`** (e.g., `grains` → `plant-line`, `cheese` → `cookie-line`, `egg` → `bowl-line`, `queue` → `order-play-line`, `feature` → `apps-2-add-line`) and document it in [`docs/component-provenance.md`](../component-provenance.md).
6. **Licence Reminder:** Never promote or export a Remix glyph as an app logo or brand icon.

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Crisp square-ended bar geometry (2.0-unit ribbon on 24x24)
const AddLine = fillGlyph('RemixAddLine', [
  ['path', 'M11 11V5H13V11H19V13H13V19H11V13H5V11H11Z'],
], '0 0 24 24')

// Tight 1px outer corner radius + sharp 90° interior walls
const FolderLine = fillGlyph('RemixFolderLine', [
  ['path', 'M4 5V19H20V7H11.5858L9.58579 5H4ZM12.4142 5H21C21.5523 5 22 5.44772 22 6V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V4C2 3.44772 2.44772 3 3 3H10.4142L12.4142 5Z'],
], '0 0 24 24')

const TerminalBoxLine = fillGlyph('RemixTerminalBoxLine', [
  ['path', 'M3 3H21C21.5523 3 22 3.44772 22 4V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V4C2 3.44772 2.44772 3 3 3ZM4 5V19H20V5H4ZM12 15H18V17H12V15ZM8.66685 12L5.83842 9.17157L7.25264 7.75736L11.4953 12L7.25264 16.2426L5.83842 14.8284L8.66685 12Z'],
], '0 0 24 24')

// Crisp 45° diagonal ribbon Check & EmphasizedCheck
const CheckLine = fillGlyph('RemixCheckLine', [
  ['path', 'M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z'],
], '0 0 24 24')
const CheckFill = fillGlyph('RemixCheckFill', [
  ['path', 'M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z'],
], '0 0 24 24', 'emphasis')
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Extract verbatim from `remixicon` `4.9.1` `*-line` SVGs using `fillGlyph(..., '0 0 24 24')`. | Mix `*-fill` Remix variants into standard semantic slots or pass paths to `svgGlyph()`. |
| Strip any `fill="none"` bounding-box rect if encountered. | Leave invisible `0 0 24 24` box paths inside `fillGlyph` (they turn the entire icon into a solid black square!). |
| Respect Remix Icon License v1.0 (UI interface icons only, never brand marks). | Use any Remix glyph as a product logo or standalone downloadable asset. |
| Keep zero runtime npm dependency on `remixicon`. | Import `remixicon` CSS or font files at runtime. |

## 7. Pre-Ship QA Checklist

- [ ] Extracted verbatim from `remixicon` `4.9.1` `*-line` with `fillGlyph(..., '0 0 24 24')` and no stray `0 0 24 24` box path.
- [ ] Verified crisp rendering at `14px`, `16px`, `20px`, and `24px` (light & dark) with `data-glyph="fill"`.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass with `0` leaks in core bundles.
