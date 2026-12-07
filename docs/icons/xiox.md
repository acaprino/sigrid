# Xiox — Technical Specification Sheet

Sigrid's quiet solid-carved original icon pack. Built as cohesive filled silhouettes incised with crisp **`fillRule="evenodd"` negative-space cutouts** for maximum figure-ground contrast and instant ADHD silhouette recognition — especially on phones, dense sidebars, and dark surfaces.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `xiox` · `Xiox` |
| **Entry & Export** | `import { XIOX_ICONS } from '@acaprino/sigrid/icons-xiox'` |
| **Source Module** | [`src/internal/XioxIcons/index.tsx`](../../src/internal/XioxIcons/index.tsx) · [`src/icons-xiox.ts`](../../src/icons-xiox.ts) |
| **Provenance & Licence** | Original Sigrid artwork (`244` unique drawings covering `239` `IconName` + `18` `ChromeGlyphName`; zero third-party assets) |
| **Rendering Model** | Pure filled silhouette (`fill="currentColor"`, `stroke="none"`) with `fillRule="evenodd"` carved negative-space cutouts (`93` compound `evenodd` paths) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live silhouette area strictly inside `3..21` (primary body `3.5..20.5`) |
| **Stroke Weight** | None — filled geometry; **not** affected by `--font-icon-stroke` or `non-scaling-stroke`. Linear/bar forms use `2.4–3.0` unit optical slab thickness |
| **Cap & Join** | Baked directly into closed filled polygons and quadratic curves (`Q` outer rounding `1.5–2.0`, sharp rectilinear interior incisions) |
| **DOM Markers** | `data-glyph="fill"` (standard) · `data-glyph="fill-emphasis"` (`EmphasizedCheck`, heavier `3.6`-unit bar weight) |
| **Factory Helper** | `fillGlyph(name, nodes, '0 0 24 24', weight?)` |
| **Built Bundle Size** | `39.4 KB` (`dist/icons-xiox.js`) |
| **Recommended `iconStroke`** | N/A (fill pack — pairs naturally with Instrument Sans 400/500/600 as-is) |

## 2. Visual DNA & Graphic Principles

**Character:** Calm, sculptural, authoritative, and unmistakable at a glance — inspired by Japanese woodblock seals (*hanko*), carved typographic print plates, and high-legibility tactile signage. Designed for mobile apps, dark-first interfaces, navigation hubs, and users who scan solid silhouettes faster than thin outlines.

1. **Solid Mass + Carved Interior (`evenodd`):** Instead of tracing objects with thin wires, `Xiox` builds a calm, unified solid silhouette and carves functional details out of the interior using `fillRule="evenodd"` subpaths (`M...Z M...Z`).
2. **Soft Outer Poise, Crisp Inner Cuts:** Outer containers often soften corners subtly with `Q` curves (`1.5–2.0` units, e.g., `folder`, `mail`, `comment`, `layout`, `date`, `animations`) or crisp architectural chamfers (`file`, `column`), while interior negative-space incisions remain clean, rectilinear, and high-contrast (`mail` chevron fold, `alert` exclamation slot, `calculator` buttons, `file` text lines, `clock` hands).
3. **Optical Slab Weight (`2.4–3.0` Units):** Purely linear/structural icons that cannot be solid blocks (`plus`, `minus`, `close`, `check`, `back`/`chevron*`, `crop`, `maximize`, `code`, `attach`, `link`) are drawn as closed solid ribbons **`2.4–3.0` units thick** so their visual mass balances seamlessly beside solid silhouettes (`folder`, `mail`, `home`).
4. **Wide, Collapse-Proof Negative Cuts (`≥ 1.6–2.4` Units):** Every carved gap, inner slot, or separation channel between adjacent solid blocks (`archive` lid seam, `delete` bin gap, `folderOpen` flap gap, `device` screen cutout) is **`1.6–2.4` units wide** so the background never closes up on `14px` low-DPI screens.
5. **Optical Mass Calibration (No Heavy Blobs):** Avoid edge-to-edge `2..22` black bricks. Keep outer silhouettes inside `3.4..20.6` and carve generous interior windows whenever an area would exceed ~55–60% solid coverage (`layout`, `camera`, `globe`, `calculator`, `inbox`, `image`, `device`).

## 3. Distinctive Signatures (Recurring Visual Vocabulary)

- **Carved `evenodd` badges (`alert`, `info`, `error`, `help`, `clock`):** Solid `r = 8.4` circle or `3.2..19.8` triangle with bold `2.2–2.4` unit negative-space symbols punched cleanly out of the center.
- **Architectural block chevrons (`back`, `chevron`, `chevronDown`, `chevronUp`):** Thick `3.0–3.4` unit solid geometric chevrons with flat outer edges (`M7.8 4.5 L11.2 4.5 L17.5 10.8 V13.2 L11.2 19.5 H7.8 V16.5 L12.3 12 L7.8 7.5 Z`) — bold, sculptural, and readable at `12px–14px`.
- **Separated dog-ear `file` / `fileText` / `copy`:** Solid sheet with a crisp `1.6`-unit fold crease separating the top-right folded triangle (`M15 4 L19.2 8.2 H15 Z`) — zero hairline diagonal artifacts at `14px` — plus `1.6`-unit horizontal incised text bars on `fileText`.
- **Segmented solid seams (`archive`, `delete`, `folderOpen`, `data`, `layers`, `crown`):** Multi-part objects separate their lid, rim, or stacked plates with an explicit `1.6–2.0` unit clean gap rather than overlapping strokes.
- **Solid block bullets & grips (`all`, `bulletList`, `more`, `gripVertical`):** Evenly spaced `2.5–3.0` unit crisp squares (`M4.2 10.5 H7.2 V13.5 H4.2 Z`) that echo the pack's sculptural block geometry.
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
   - Standard icon: `fillGlyph('XioxName', nodes, '0 0 24 24')`
   - Emphasized check: `fillGlyph('XioxEmphasizedCheck', nodes, '0 0 24 24', 'emphasis')`

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Solid silhouette with crisp doorway notch carved from the base
const Home = fillGlyph('XioxHome', [
  ['path', { d: 'M3 10L11.1 3.6Q12 2.9 12.9 3.6L21 10V12.1H18.8V20H14.6V14.6H9.4V20H5.2V12.1H3Z', fillRule: 'evenodd' }],
], '0 0 24 24')

// Classic evenodd carving: solid box with incised prompt chevron + cursor bar
const Terminal = fillGlyph('XioxTerminal', [
  ['path', { d: 'M4 4.4H20V19.6H4ZM7.2 9.4L8.6 8L12.4 11.8L8.6 15.6L7.2 14.2L9.6 11.8ZM12.8 13.8H17.2V15.6H12.8Z', fillRule: 'evenodd' }],
], '0 0 24 24')

// Shared-skeleton state pair: Folder & FolderOpen with clean 2.0-unit seam between back tab & front flap
const Folder = fillGlyph('XioxFolder', [
  ['path', 'M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9Q20.6 7.2 20.6 8.9V17.5Q20.6 19.2 18.9 19.2H5.1Q3.4 19.2 3.4 17.5Z'],
], '0 0 24 24')
const FolderOpen = fillGlyph('XioxFolderOpen', [
  ['path', 'M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9V9.2H6.7L3.4 16.6Z'],
  ['path', 'M7.8 11.2H21L17.6 19.2H4.4Z'],
], '0 0 24 24')

// Carved soft-corner envelope with 2.4-unit negative-space V-flap incision
const Mail = fillGlyph('XioxMail', [
  ['path', { d: 'M5.5 5.8H18.5Q20.4 5.8 20.4 7.7V16.3Q20.4 18.2 18.5 18.2H5.5Q3.6 18.2 3.6 16.3V7.7Q3.6 5.8 5.5 5.8ZM5.5 7.7L12 12.7L18.5 7.7V10.1L12 15.1L5.5 10.1Z', fillRule: 'evenodd' }],
], '0 0 24 24')

// Standard vs emphasized solid ribbon check
const Check = fillGlyph('XioxCheck', [
  ['path', 'M3.7 12.5L5.7 10.5L9.6 14.4L18.4 5.6L20.4 7.6L9.6 18.4Z'],
], '0 0 24 24')
const EmphasizedCheck = fillGlyph('XioxEmphasizedCheck', [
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

## 8. Refinement Lessons (For Future Expansion)

Concrete craft rules learned from full `14px`/`16px`/`40px` visual and geometric audits of all 170 `Xiox` glyphs:

1. **Never carve a parallel hairline beside a 45° beveled edge (the dog-ear trap):** Putting an `evenodd` triangular hole inside a chamfered sheet (`file`, `fileText`, `copy`) leaves a `< 1.0`-unit diagonal thread that turns ragged at `14px`. Always draw folded corners as **two separate filled shapes separated by an explicit `1.6`-unit orthogonal crease** (`L`-shaped sheet body + solid corner triangle).
2. **Use open V-notches instead of narrow internal slits:** Inside pointed silhouettes like `send` (paper plane), an enclosed `< 1.2`-unit `evenodd` slit vanishes completely at `14px`. Carve an open V-notch (`≥ 2.4` units wide at the entry edge) cleanly into the outer silhouette instead.
3. **Watch arc overshoot on clouds, domes, and signal waves (`3..21` safe box):** Semi-circular puffs (`offline`, `service`), antenna waves (`gateway`), and head arcs (`bug`) easily bulge `0.2–1.4` units beyond their anchor endpoints — especially when chord length exceeds `2r` and SVG auto-scales the radius. Always confirm `getBBox()` stays inside `3.0..21.0`.
4. **Enforce `≥ 1.8–2.0`-unit minimum channels, prongs, and thresholds:** Sub-`1.0`-unit features (`door` `0.5u` threshold, `wallet` `1.0u` fold slot, `cutlery` `0.9u` fork prong gaps, `attach` `0.8u` inner loop, `print` `1.2u` indicator) fuse or fade to grey at `14px`. Keep every white channel, prong gap, and solid floor/threshold `≥ 1.6–2.0` units; build paperclips (`attach`) with **3 vertical bars** (`2.0u` ribbon, `2.0–3.2u` gaps) instead of 4 cramped walls.
5. **Encode structural hierarchy into solid containers:** A uniform-wall hollow square (`windowMaximize`) reads as a generic box — give windows a heavier `3.8–4.0`-unit solid titlebar over `2.2–2.4`-unit walls. Two bare vertical blocks (`column`) collide with `pause` — carve an interior card body window beneath a solid header inside each column. Keep `file` blank (dog-ear crease only) vs `fileText` (3 incised text bars).
6. **Keep micro-dots square and siblings unified:** Render ellipsis dots (`more`) as true `3.0×3.0` squares (not tall rectangles). Lock `date`/`addDate`/`dateTime` to one shared white-interior calendar frame (`4..20, 4..20`), and lock `addUser`/`contacts`/`profile`/`verifiedUser` to one shifted primary silhouette (`cx: 9.6, cy: 7, r: 3.3`).
