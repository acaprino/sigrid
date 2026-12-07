# Intaglio — Technical Specification Sheet

Sigrid's quiet solid-carved original icon pack. Built as cohesive filled silhouettes incised with crisp **`fillRule="evenodd"` negative-space cutouts** for maximum figure-ground contrast and instant ADHD silhouette recognition — especially on phones, dense sidebars, and dark surfaces.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `intaglio` · `Intaglio` |
| **Entry & Export** | `import { INTAGLIO_ICONS } from '@acaprino/sigrid/icons-intaglio'` |
| **Source Module** | [`src/internal/IntaglioIcons/index.tsx`](../../src/internal/IntaglioIcons/index.tsx) · [`src/icons-intaglio.ts`](../../src/icons-intaglio.ts) |
| **Provenance & Licence** | Original Sigrid artwork (`170` unique drawings covering `163` `IconName` + `18` `ChromeGlyphName`; zero third-party assets) |
| **Rendering Model** | Pure filled silhouette (`fill="currentColor"`, `stroke="none"`) with `fillRule="evenodd"` carved negative-space cutouts (`93` compound `evenodd` paths) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live silhouette area strictly inside `3..21` (primary body `3.5..20.5`) |
| **Stroke Weight** | None — filled geometry; **not** affected by `--font-icon-stroke` or `non-scaling-stroke`. Linear/bar forms use `2.4–3.0` unit optical slab thickness |
| **Cap & Join** | Baked directly into closed filled polygons and quadratic curves (`Q` outer rounding `1.5–2.0`, sharp rectilinear interior incisions) |
| **DOM Markers** | `data-glyph="fill"` (standard) · `data-glyph="fill-emphasis"` (`EmphasizedCheck`, heavier `3.6`-unit bar weight) |
| **Factory Helper** | `fillGlyph(name, nodes, '0 0 24 24', weight?)` |
| **Built Bundle Size** | `39.8 KB` (`dist/icons-intaglio.js`) |
| **Recommended `iconStroke`** | N/A (fill pack — pairs naturally with Instrument Sans 400/500/600 as-is) |

## 2. Visual DNA & Graphic Principles

**Character:** Calm, sculptural, authoritative, and unmistakable at a glance — inspired by Japanese woodblock seals (*hanko*), carved typographic intaglio plates, and high-legibility tactile signage. Designed for mobile apps, dark-first interfaces, navigation hubs, and users who scan solid silhouettes faster than thin outlines.

1. **Solid Mass + Carved Interior (`evenodd`):** Instead of tracing objects with thin wires, `Intaglio` builds a calm, unified solid silhouette and carves functional details out of the interior using `fillRule="evenodd"` subpaths (`M...Z M...Z`).
2. **Soft Outer Poise, Crisp Inner Cuts:** Outer containers often soften corners subtly with `Q` curves (`1.5–2.0` units, e.g., `folder`, `mail`, `comment`, `layout`, `date`, `animations`) or crisp architectural chamfers (`file`, `column`), while interior negative-space incisions remain clean, rectilinear, and high-contrast (`mail` chevron fold, `alert` exclamation slot, `calculator` buttons, `file` text lines, `clock` hands).
3. **Optical Slab Weight (`2.4–3.0` Units):** Purely linear/structural icons that cannot be solid blocks (`plus`, `minus`, `close`, `check`, `back`/`chevron*`, `crop`, `maximize`, `code`, `attach`, `link`) are drawn as closed solid ribbons **`2.4–3.0` units thick** so their visual mass balances seamlessly beside solid silhouettes (`folder`, `mail`, `home`).
4. **Wide, Collapse-Proof Negative Cuts (`≥ 1.6–2.4` Units):** Every carved gap, inner slot, or separation channel between adjacent solid blocks (`archive` lid seam, `delete` bin gap, `folderOpen` flap gap, `device` screen cutout) is **`1.6–2.4` units wide** so the background never closes up on `14px` low-DPI screens.
5. **Optical Mass Calibration (No Heavy Blobs):** Avoid edge-to-edge `2..22` black bricks. Keep outer silhouettes inside `3.4..20.6` and carve generous interior windows whenever an area would exceed ~55–60% solid coverage (`layout`, `camera`, `globe`, `calculator`, `inbox`, `image`, `device`).

## 3. Distinctive Signatures (Recurring Visual Vocabulary)

- **Carved `evenodd` badges (`alert`, `info`, `error`, `help`, `clock`):** Solid `r = 8.4` circle or `3.2..19.8` triangle with bold `2.2–2.4` unit negative-space symbols punched cleanly out of the center.
- **Architectural block chevrons (`back`, `chevron`, `chevronDown`, `chevronUp`):** Thick `3.0–3.4` unit solid geometric chevrons with flat outer edges (`M7.8 4.5 L11.2 4.5 L17.5 10.8 V13.2 L11.2 19.5 H7.8 V16.5 L12.3 12 L7.8 7.5 Z`) — bold, sculptural, and readable at `12px–14px`.
- **Carved `file` / `fileText` / `copy`:** Solid sheet with a crisp white triangular cutout for the folded corner (`M13.4 4.8 V9.6 H18.2 Z`) and `1.6–1.7` unit horizontal incised text bars.
- **Segmented solid seams (`archive`, `delete`, `folderOpen`, `data`, `layers`, `crown`):** Multi-part objects separate their lid, rim, or stacked plates with an explicit `1.6–2.0` unit clean gap rather than overlapping strokes.
- **Solid block bullets & grips (`all`, `bulletList`, `more`, `gripVertical`):** Evenly spaced `2.5–2.8` unit crisp squares (`M4.6 10.3 H7.4 V13.7 H4.6 Z`) that echo the pack's sculptural block geometry.
- **Heavier `EmphasizedCheck`:** Standard `Check` uses a `2.8`-unit thick solid tick (`data-glyph="fill"`); `EmphasizedCheck` widens the tick to `3.6` units spanning `3..21` (`data-glyph="fill-emphasis"`).

## 4. Construction & Extension Guidelines

1. **Canvas & Coordinate Discipline:**
   - Live silhouette inside `x: 3..21`, `y: 3..21` (solid blocks ideally `3.5..20.5` to prevent looking oversized next to outline text).
   - Round coordinates to at most **1 decimal place**.
2. **`evenodd` Carving Mechanics:**
   - Place the outer silhouette subpath AND every inner cutout subpath inside a **single `path` node** with `{ d: "<outer>Z <hole1>Z <hole2>Z", fillRule: "evenodd" }`.
   - Never rely on `nonzero` winding direction hacks when `fillRule: "evenodd"` expresses a hole cleanly — and never let two holes overlap inside an `evenodd` path (overlapping holes invert back to solid!).
   - Keep minimum cutout width **`≥ 1.6` units** (ideally `1.8–2.4` units) and minimum remaining solid wall thickness **`≥ 1.8–2.2` units** so neither the wall nor the cutout vanishes at `14px`.
3. **Closed Ribbon Geometry for Linear Glyphs:**
   - Every path MUST be a **closed filled shape** (`Z`). Never emit open stroked paths (`fillGlyph` sets `stroke="none"`, so an unclosed line is invisible!).
   - Standard ribbon width: `2.4–3.0` units (e.g., `Minus` is `3.0` units tall: `y: 10.5..13.5`; `Check` and `Close` arms are `~2.8` units thick).
4. **Primitive Budget:**
   - **1–3 SVG primitives** per icon (`path`, `circle`, `rect`).
   - Never emit `stroke`, `strokeWidth`, `opacity`, `mask`, `clipPath`, or `transform`.
5. **Factory Call:**
   - Standard icon: `fillGlyph('IntaglioName', nodes, '0 0 24 24')`
   - Emphasized check: `fillGlyph('IntaglioEmphasizedCheck', nodes, '0 0 24 24', 'emphasis')`

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Solid silhouette with crisp doorway notch carved from the base
const Home = fillGlyph('IntaglioHome', [
  ['path', { d: 'M3 10L11.1 3.6Q12 2.9 12.9 3.6L21 10V12.1H18.8V20H14.6V14.6H9.4V20H5.2V12.1H3Z', fillRule: 'evenodd' }],
], '0 0 24 24')

// Classic evenodd carving: solid box with incised prompt chevron + cursor bar
const Terminal = fillGlyph('IntaglioTerminal', [
  ['path', { d: 'M4 4.4H20V19.6H4ZM7.2 9.4L8.6 8L12.4 11.8L8.6 15.6L7.2 14.2L9.6 11.8ZM12.8 13.8H17.2V15.6H12.8Z', fillRule: 'evenodd' }],
], '0 0 24 24')

// Shared-skeleton state pair: Folder & FolderOpen with clean 2.0-unit seam between back tab & front flap
const Folder = fillGlyph('IntaglioFolder', [
  ['path', 'M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9Q20.6 7.2 20.6 8.9V17.5Q20.6 19.2 18.9 19.2H5.1Q3.4 19.2 3.4 17.5Z'],
], '0 0 24 24')
const FolderOpen = fillGlyph('IntaglioFolderOpen', [
  ['path', 'M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9V9.2H6.7L3.4 16.6Z'],
  ['path', 'M7.8 11.2H21L17.6 19.2H4.4Z'],
], '0 0 24 24')

// Carved soft-corner envelope with 2.4-unit negative-space V-flap incision
const Mail = fillGlyph('IntaglioMail', [
  ['path', { d: 'M5.5 5.8H18.5Q20.4 5.8 20.4 7.7V16.3Q20.4 18.2 18.5 18.2H5.5Q3.6 18.2 3.6 16.3V7.7Q3.6 5.8 5.5 5.8ZM5.5 7.7L12 12.7L18.5 7.7V10.1L12 15.1L5.5 10.1Z', fillRule: 'evenodd' }],
], '0 0 24 24')

// Standard vs emphasized solid ribbon check
const Check = fillGlyph('IntaglioCheck', [
  ['path', 'M3.7 12.5L5.7 10.5L9.6 14.4L18.4 5.6L20.4 7.6L9.6 18.4Z'],
], '0 0 24 24')
const EmphasizedCheck = fillGlyph('IntaglioEmphasizedCheck', [
  ['path', 'M3 12.4L5.6 9.8L9.6 13.8L18.4 5L21 7.6L9.6 19Z'],
], '0 0 24 24', 'emphasis')
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Use `fillGlyph(..., '0 0 24 24')` with closed polygons and `fillRule: "evenodd"` for interior holes. | Emit open stroked paths (they render invisible because `fillGlyph` sets `stroke="none"`). |
| Keep interior cutouts and multi-part seams `≥ 1.6` units wide so they stay open at `14px`. | Carve thin `< 1.2` unit hairline slits that collapse into a solid blob on standard displays. |
| Draw linear operators (`plus`, `minus`, `close`, `check`, chevrons) as `2.4–3.0` unit solid ribbons. | Draw ultra-thin `1.4`-unit ribbons that look frail next to solid silhouettes. |
| Carve balanced negative windows inside large solid rectangles (`layout`, `camera`, `calculator`, `image`). | Leave giant uncarved `18×18` solid squares that overpower adjacent text. |
| Ensure cutout subpaths inside a single `evenodd` path never intersect each other. | Overlap two cutout subpaths inside an `evenodd` path (causes inverted solid artifacts). |

## 7. Pre-Ship QA Checklist

- [ ] Every path is closed (`Z`), fits inside `3..21`, and uses `fillGlyph(..., '0 0 24 24')`.
- [ ] All `evenodd` cutouts are `≥ 1.6` units wide with zero unintended subpath intersections.
- [ ] Visual mass matches `Home`, `Mail`, and `Folder` at `14px`, `16px`, `20px`, and `24px` (light & dark).
- [ ] Shared-skeleton state siblings match outer silhouette coordinates; RTL-mirrored icons read cleanly in LTR.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass.
