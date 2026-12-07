# SigridIcons — Technical Specification Sheet

Default icon pack of `@acaprino/sigrid`. Built on a curated subset of MynaUI outline geometry paired with 36 Sigrid original drawings, tuned for calm, approachable ADHD-first legibility alongside Instrument Sans.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `sigrid` · `SigridIcons` |
| **Entry & Export** | `import { SIGRID_ICONS } from '@acaprino/sigrid'` *(built-in default; no `IconProvider` required)* |
| **Source Module** | [`src/internal/SigridIcons/index.tsx`](../../src/internal/SigridIcons/index.tsx) + standalone SVGs in [`src/internal/SigridIcons/`](../../src/internal/SigridIcons/) |
| **Provenance & Licence** | 115 adapted upstream glyphs from `@mynaui/icons` `0.4.12` (MIT) + 36 original Sigrid drawings (`168` glyph definitions covering `163` `IconName` + `18` `ChromeGlyphName`) |
| **Rendering Model** | Pure outline stroke (`fill="none"`, `stroke="currentColor"`) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live optical bounds `3..21` (primary box `4..20`, vertical/horizontal extensions up to `2.5..21.5`) |
| **Stroke Weight** | Theme-controlled (`1.5px` default via `--font-icon-stroke` / `--icon-stroke`, `non-scaling-stroke`); standalone fallback attribute `strokeWidth={2}` |
| **Cap & Join** | `strokeLinecap="round"`, `strokeLinejoin="round"` |
| **DOM Markers** | `data-glyph=""` (standard) · `data-glyph="emphasis"` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `glyph(name, paths, weight?)` from [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx) |
| **Recommended `iconStroke`** | `1.5` (default for Instrument Sans, IBM Plex Sans, and Inter) |

## 2. Visual DNA & Graphic Principles

**Character:** Quiet, friendly, modern-neutral clarity. Neither sterile nor playful — designed to recede behind labels and content while staying immediately scannable at `14px` and `16px`.

1. **Continuous soft-corner contours:** Rectangular containers use generous `2px`–`4px` rounded corners or smooth cubic squircle transitions (`c0-2.24 0-3.36.436-4.216...`), matching Sigrid's soft default surface radii (`4/6/10px`).
2. **Open breathing interiors:** Single-weight open paths with zero solid fills (`0` filled nodes in the entire set). Negative space carries the silhouette rather than contrast fills.
3. **Organic human curves over mechanical rigidity:** Diagonal strokes, checkmarks, and roof lines soften at their apex (`a2.09 2.09` on `Home`, subtle curved bend on `Check`), avoiding harsh needle points.
4. **Uniform stroke density:** Keep inner details minimal so `1.5px` non-scaling strokes never fuse at `14px` dense rows (`size-3.5`).
5. **Dual-source parity:** Every standalone SVG in `src/internal/SigridIcons/` and its compiled `glyph()` entry in `index.tsx` stay synchronized.

## 3. Distinctive Signatures

- **Squircle-like containers (`Terminal`, `Calendar`, `Mail`):** Many MynaUI-derived containers ease softly out of straight edges with continuous cubic corner curves rather than abrupt circular arcs.
- **Stepped-bar `Filter` vs funnel `FilterX`:** `Filter` uses three descending centered bars (`M4.5 7h15M7 12h10m-7 5h4`), while `FilterX` uses the funnel silhouette with a top-right `X`.
- **Curved-heel `Check` & `EmphasizedCheck`:** Both reuse `CHECK_PATHS`, featuring a gently rounded heel at the bottom vertex; `EmphasizedCheck` increases only `strokeWidth` to `2.5` (`data-glyph="emphasis"`).
- **Minimal original drawings (`Receipt`, `Wallet`, `Coins`, `Bed`, `PiggyBank`, `Calculator`, `Crown`):** Drawn with clean `1–2` path arrays, `2px` rounded corners, and `0.5`-step coordinates so they match the visual weight of the MynaUI glyphs seamlessly.

## 4. Construction & Extension Guidelines

### Step 1 — Check Upstream Bundled Library First
Before drawing a new glyph from scratch, search the 1,311 bundled outline SVGs in `src/internal/SigridIcons/outline/` using:
```bash
npx --no sigrid-catalog --search-icons "<concept in EN or IT>"
```
If an upstream MynaUI outline SVG fits cleanly and passes optical weight review at `14px`/`16px`, extract its `d` paths into `src/internal/SigridIcons/index.tsx` and record it in [`docs/component-provenance.md`](../component-provenance.md).

### Step 2 — Authoring a Sigrid Original (When Absent Upstream)
1. **Canvas & Keylines:**
   - Canvas: `24×24`, optically centered at `(12, 12)`.
   - Square / rounded container keyline: `3..21` (`18×18`) or `4..20` (`16×16`) depending on interior density.
   - Circular keyline: `r = 7.5..8.5` (diameter `15..17`).
   - Portrait / document keyline: `x: 5..19` or `6..18`, `y: 3..21`.
2. **Corners & Caps:**
   - Standard corner radius `r = 2` (small sub-parts `r = 1..1.5`).
   - Always `round` cap and `round` join — never use `sharp: true` or mitered corners.
3. **Path Format & Primitives:**
   - Pass compact `string[]` path definitions to `glyph('Name', [...])` (1–3 path strings per icon).
   - Zero filled elements (`fill` is always `none`).
   - Minimum `2.0` units gap between parallel strokes so lines never merge at `14px`.
4. **Asset Synchronization:**
   - Save the standalone SVG to `src/internal/SigridIcons/<kebab-name>.svg` using identical `d` paths, `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.5"`, `stroke-linecap="round"`, `stroke-linejoin="round"`.
   - Document the original drawing in [`docs/component-provenance.md`](../component-provenance.md).

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Smooth rounded roof + door arch (upstream MynaUI contour)
export const Home = glyph('Home', [
  'M6.133 21C4.955 21 4 20.02 4 18.81v-8.802c0-.665.295-1.295.8-1.71l5.867-4.818a2.09 2.09 0 0 1 2.666 0l5.866 4.818c.506.415.801 1.045.801 1.71v8.802c0 1.21-.955 2.19-2.133 2.19z',
  'M9.5 21v-5.5a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2V21',
])

// Shared-skeleton state pair: Folder & FolderOpen keep identical top tab and left spine
export const Folder = glyph('Folder', [
  'M3 6a2 2 0 0 1 2-2h1.745a2 2 0 0 1 1.322.5l2.272 2a2 2 0 0 0 1.322.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
])
export const FolderOpen = glyph('FolderOpen', [
  'M5 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1.745a2 2 0 0 1 1.322.5l2.272 2a2 2 0 0 0 1.322.5H18a2 2 0 0 1 2 2v4',
  'M5 20l1.56-5.54A2 2 0 0 1 8.49 13h11.2a1.5 1.5 0 0 1 1.44 1.93l-1.1 3.65A2 2 0 0 1 18.1 20z',
])

// Sigrid original drawing: clean 2px radii + simple 0.5-grid inner strokes
export const Wallet = glyph('Wallet', [
  'M20 9V7a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V8',
  'M21 13.5h-4a1.5 1.5 0 0 0 0 3h4',
])

// Standard vs emphasized check sharing one path constant
const CHECK_PATHS = ['m6 13.626 1.606 1.722c.886.95 1.329 1.424 1.825 1.574.436.131.9.096 1.315-.1.473-.224.852-.761 1.612-1.836L18 7']
export const Check = glyph('Check', CHECK_PATHS)
export const EmphasizedCheck = glyph('EmphasizedCheck', CHECK_PATHS, 'emphasis')
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Reuse an existing MynaUI outline SVG from `outline/` when the metaphor matches cleanly. | Draw a redundant custom icon without checking `sigrid-catalog --search-icons` first. |
| Keep every glyph pure stroke (`fill="none"`) with `round` caps and joins. | Add solid `fill="currentColor"` accents or sharp 45° chamfers (those belong to `Oni` or `Section 9`). |
| Match visual density to `Home`, `Search`, and `Wallet` at `16px` beside `Instrument Sans` 14px. | Pack tiny interior details closer than `2.0` units apart. |
| Keep the standalone `.svg` file and `src/internal/SigridIcons/index.tsx` paths identical. | Edit a path in `index.tsx` without updating its `.svg` counterpart. |

## 7. Pre-Ship QA Checklist

- [ ] Verified optically beside `label-md` (`14px` weight 500) at `16px` and `14px` in light and dark schemes.
- [ ] Shared-skeleton parity verified against sibling states (e.g., `Folder` / `FolderOpen`).
- [ ] Standalone `.svg` added/updated in `src/internal/SigridIcons/` and documented in `docs/component-provenance.md`.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass cleanly.
