# Tabler — Technical Specification Sheet

Optional shadcn/ui-aligned icon pack powered by `@tabler/icons` `3.55.0` (outline style). Combines pixel-crisp `24×24` technical clarity with airy `3..21` padding and clean, understated European-editorial proportions.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `tabler` · `Tabler` |
| **Entry & Export** | `import { TABLER_ICONS } from '@acaprino/sigrid/icons-tabler'` |
| **Source Module** | [`src/internal/TablerIcons/index.tsx`](../../src/internal/TablerIcons/index.tsx) · [`src/icons-tabler.ts`](../../src/icons-tabler.ts) |
| **Provenance & Licence** | Extracted verbatim from `@tabler/icons` `3.55.0` (`tabler-nodes-outline.json`, MIT licence; see [`THIRD_PARTY.md`](../../THIRD_PARTY.md#icons) and [component-provenance.md](../component-provenance.md)) |
| **Glyph Definitions** | `260` definitions covering all `261` `IconName` + `18` `ChromeGlyphName` (zero cross-pack fallback) |
| **Rendering Model** | Pure outline stroke (`fill="none"`, `stroke="currentColor"`, **zero** filled nodes) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live area `3..21` (`18×18` primary optical box, rare extremes `2..22`) |
| **Stroke Weight** | Upstream native `2` on the 24px grid (`stroke-width="2"` upstream), which Sigrid draws as it is: `~1.33px` at `16px`, scaling with the icon (no `non-scaling-stroke`) |
| **Cap & Join** | `strokeLinecap="round"`, `strokeLinejoin="round"` |
| **DOM Markers** | `data-glyph=""` (standard) · `data-glyph="emphasis"` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, weight?)` from [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx) |
| **Built Bundle Size** | `62.0 KB` (`dist/icons-tabler.js`) |
| **Recommended `iconStroke`** | None: leave it out and Tabler keeps its own `2`. An app that sets one changes every stroke icon |

## 2. Visual DNA & Graphic Principles

**Character:** Structured, airy, business-technical, and razor-predictable. Ideal for data tables, analytics dashboards, enterprise back-office apps, and dense toolbars where crisp horizontal/vertical alignment matters.

1. **Pixel-Grid Discipline (`3..21` Optical Box):** Most Tabler glyphs anchor neatly on integer grid coordinates inside `3..21`, producing slightly more breathing room around borders than Lucide (`2..22`) and razor-sharp alignment in tabular rows.
2. **Pure Path-Only Geometry (Zero Fills):** Extracted from `tabler-nodes-outline.json`, every drawing consists exclusively of clean outline `<path>` elements (`0` filled shapes), using `h.01` micro-dots with `strokeLinecap="round"` for punctuation (`AlertTriangle`: `M12 16h.01`).
3. **Strict `2px` Circular Corners (`a2 2`):** Standard containers (`Archive`, `Folder`, `Home` door, `Filter`) use uniform `2px` corner radii (`1px` on compact interior controls like `Barbell` plates or `FolderOpen` lip).
4. **Direct Geometric Literalism:** Tabler favors immediate, unmistakable technical silhouettes (e.g., explicit eaves on `Home` `M5 12l-2 0l9 -9l9 9l-2 0`, crisp 2-line arrow shafts, symmetrical 3-track `AdjustmentsHorizontal`).
5. **Lightweight Path Efficiency:** Simple relative `l` / `h` / `v` / `a` path commands keep the full `261`-icon bundle at `62.0 KB`.

## 3. Distinctive Signatures

- **Explicit roof overhangs & clean architectural bases (`Home`, `Archive`, `Bed`):** `Home` extends horizontal eaves outside the walls (`M5 12l-2 0l9 -9l9 9l-2 0`), giving Tabler a crisp blueprint quality.
- **Explicit `l0 ...` / `l... 0` axis strokes:** Tabler encodes many horizontal and vertical segments on integer coordinates (`M12 5l0 14`, `M5 12l14 0`), ensuring rock-solid crispness at `16px` and `24px`.
- **`h.01` rounded-cap dots:** Punctuation dots (`alert`, `info`, `more`) are drawn as zero-length stroked dots (`h.01`) rather than filled `<circle>` elements, so their apparent diameter follows the stroke (Tabler's own `2`, or one the app chooses).
- **Clean `Filter` / `FilterX` pair:** Identical funnel polygon (`M4 4h16v2.172...`) with `FilterX` carving a clean break at bottom-right for the `5×5` `X`.
- **Centered symmetrical `Check` (`M5 12l5 5l10 -10`):** Classic 5-unit downstroke + 10-unit upstroke at exact 45° diagonals; `EmphasizedCheck` reuses `CHECK_NODES` with `weight: 'emphasis'`.

## 4. Extraction & Extension Guidelines

**Rule: Always extract verbatim from `@tabler/icons` `3.55.0` (`tabler-nodes-outline.json`), never hand-invent if an upstream outline glyph exists.**

1. **Source of Truth:** Use the pinned `@tabler/icons` `3.55.0` outline node definitions (`outline` set ONLY — never mix in Tabler's `filled` variant).
2. **Node Extraction Contract:**
   - Convert Tabler's node array (`[["path", {"d": "..."}]]`) directly into Sigrid `GlyphNode[]` (`[["path", "..."]]`).
   - Drop any redundant invisible bounding-box path (`M0 0h24v24H0z` with `stroke="none"`) if present in standalone Tabler SVGs!
   - Preserve `h.01` dot paths intact — do not replace them with filled circles.
   - Keep `fill="none"` (zero `fill` attributes on child nodes) and never pass `sharp: true`.
3. **Factory Call:**
   - Standard icon: `svgGlyph('TablerPascalName', nodes)`
   - Emphasized check: `svgGlyph('TablerEmphasizedCheck', CHECK_NODES, 'emphasis')`
4. **State-Pair Selection:** Always choose upstream Tabler pairs sharing identical base skeletons (`folder` + `folder-open` + `folder-plus`, `filter` + `filter-x`, `eye` + `eye-off`, `volume` + `volume-3`, `arrow-back-up` + `arrow-forward-up`).
5. **No Cross-Pack Fallback (Axiom):** Never import or fall back to `DREAMDIVER_ICONS` or another pack. If a Sigrid semantic concept has no literal Tabler icon, select the **semantically or graphically closest verbatim outline glyph from pinned `@tabler/icons` `3.55.0`** and document it in [`docs/component-provenance.md`](../component-provenance.md).

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Crisp architectural eaves + 2px rounded base and doorway
const Home = svgGlyph('TablerHome', [
  ['path', 'M5 12l-2 0l9 -9l9 9l-2 0'],
  ['path', 'M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7'],
  ['path', 'M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6'],
])

// Shared-skeleton state pair: Folder & FolderOpen on 3..21 grid
const Folder = svgGlyph('TablerFolder', [
  ['path', 'M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2'],
])
const FolderOpen = svgGlyph('TablerFolderOpen', [
  ['path', 'M5 19l2.757 -7.351a1 1 0 0 1 .936 -.649h12.307a1 1 0 0 1 .986 1.164l-.996 5.211a2 2 0 0 1 -1.964 1.625h-14.026a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v2'],
])

// Shared-skeleton state pair: Filter & FilterX
const Filter = svgGlyph('TablerFilter', [
  ['path', 'M4 4h16v2.172a2 2 0 0 1 -.586 1.414l-4.414 4.414v7l-6 2v-8.5l-4.48 -4.928a2 2 0 0 1 -.52 -1.345v-2.227'],
])
const FilterX = svgGlyph('TablerFilterX', [
  ['path', 'M13.758 19.414l-4.758 1.586v-8.5l-4.48 -4.928a2 2 0 0 1 -.52 -1.345v-2.227h16v2.172a2 2 0 0 1 -.586 1.414l-4.414 4.414v1.5'],
  ['path', 'M22 22l-5 -5'],
  ['path', 'M17 22l5 -5'],
])

// Standard & emphasized check sharing CHECK_NODES
const CHECK_NODES: readonly GlyphNode[] = [['path', 'M5 12l5 5l10 -10']]
const Check = svgGlyph('TablerCheck', CHECK_NODES)
const EmphasizedCheck = svgGlyph('TablerEmphasizedCheck', CHECK_NODES, 'emphasis')
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Extract verbatim from `@tabler/icons` `3.55.0` outline nodes. | Mix Tabler `filled` icons into the outline pack. |
| Strip Tabler's invisible `M0 0h24v24H0z` bounding-box helper path during extraction. | Leave `M0 0h24v24H0z` inside `svgGlyph` (it would stroke a giant square border around every icon!). |
| Keep `h.01` stroke dots as-is so dot diameter tracks the stroke (Tabler's own `2`, or a chosen `--font-icon-stroke`). | Replace `h.01` with filled circles or hardcoded stroke widths. |
| Keep zero runtime npm dependency on `@tabler/icons-react`. | Add `@tabler/icons` to runtime `dependencies`. |

## 7. Pre-Ship QA Checklist

- [ ] Extracted verbatim from pinned `@tabler/icons` `3.55.0` outline set with no `M0 0h24v24H0z` path left behind.
- [ ] Renders cleanly at `14px`, `16px`, `20px`, and `24px` with its own `2` stroke (light & dark).
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass with `0` leaks in core bundles.
