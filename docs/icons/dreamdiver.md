# Dreamdiver — Technical Specification Sheet

Sigrid's flagship cyber-editorial original icon pack. Swiss-Japanese industrial minimalism: razor-sharp `butt`/`miter` geometry anchored by **at most one purposeful solid geometric focal core** for instant ADHD silhouette recognition.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `dreamdiver` · `Dreamdiver` |
| **Entry & Export** | `import { DREAMDIVER_ICONS } from '@acaprino/sigrid/icons-dreamdiver'` |
| **Source Module** | [`src/internal/DreamdiverIcons/index.tsx`](../../src/internal/DreamdiverIcons/index.tsx) · [`src/icons-dreamdiver.ts`](../../src/icons-dreamdiver.ts) |
| **Provenance & Licence** | Original Sigrid artwork (`260` unique drawings covering `255` `IconName` + `18` `ChromeGlyphName`; zero third-party assets) |
| **Rendering Model** | Sharp outline stroke (`fill="none"`) + **0 or 1** solid geometric focal element (`fill="currentColor"`, `stroke="none"`) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live drawing area strictly inside `2.5..21.5` (primary body `3.5..20.5`) |
| **Stroke Weight** | Native `1.4` (`stroke: 1.4` fallback); inherits `--font-icon-stroke` (`1.5` default) with `non-scaling-stroke` inside Sigrid `theme.css` |
| **Cap & Join** | `strokeLinecap="butt"`, `strokeLinejoin="miter"`, `strokeMiterlimit={3}` *(enforced in `theme.css` via `data-glyph-sharp=""`)* |
| **DOM Markers** | `data-glyph=""` + `data-glyph-sharp=""` (standard) · `data-glyph="emphasis"` + `data-glyph-sharp=""` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, { stroke: 1.4, sharp: true, solidFillNoStroke: true })` |
| **Built Bundle Size** | `43.1 KB` (`dist/icons-dreamdiver.js`) |
| **Recommended `iconStroke`** | `1.4` (optimal native crispness) or `1.5` (default Instrument Sans pairing) |

## 2. Visual DNA & Graphic Principles

**Character:** Authoritative, razor-sharp, asymmetrically balanced, and enterprise-clean. Futuristic without neon clutter — built for flagship productivity suites, command workspaces, AI/agent tools, and desktop shells (`Shinatama`, `Daodan`, `Muro`, `Mukade`, `Xiox`, `Imago`).

1. **The One-Focal-Core Contrast Rule:** Most object and domain icons combine a crisp outline skeleton with **exactly one** solid `fill="currentColor"` geometric accent (a solid folder tab, a 45° diamond core, a solid door threshold, a solid directional arrowhead, a solid document dog-ear, or a solid top-bar header). That single dark mass gives an ADHD eye an instant anchor at `14px`.
2. **Pure Strokes for Atomic Utility Chrome:** Micro-utilities and bare directional grammar (`plus`, `minus`, `close`, `check`, `back`, `chevron`, `chevronDown`, `chevronUp`, `crop`, `maximize`, `windowMinimize`, `delete`, `error`) stay **pure strokes with zero solid fill**, preventing visual noise in dense rows and menus.
3. **Disciplined `0° / 45° / 90°` Geometry:** Shapes are constructed from crisp orthogonals and deliberate `45°` chamfers (`1.5–2.5` units). Pure circles are reserved strictly for optical lenses (`search`, `zoomIn`, `camera`), clock dials (`clock`, `dateTime`), graph/share secondary nodes, and status rings (`info`, `error`, `help`).
4. **Controlled Asymmetry:** Rather than symmetrical rounded boxes, containers frequently chamfer **one** corner (typically top-right, e.g., `H17.5 L20.5 7.5`) or use staggered open bracket frames (`terminal`, `home`'s open right wall), creating an unmistakable Japanese-Swiss industrial poise.
5. **No Stroke Bleed on Solid Cores:** Every solid primitive receives `stroke="none"` automatically via `solidFillNoStroke: true`, keeping solid wedges, diamonds, and tabs razor-sharp instead of bloated by an outer stroke.

## 3. Distinctive Signatures (Recurring Visual Vocabulary)

Every new icon in `Dreamdiver` must draw from this shared geometric lexicon:

- **Solid 45° diamond core (`3×3` to `6.6×6.6`):** Used as the focal point in `settings`, `location`, `focus`, `lock`, `camera`, `key`, `coins`, `graph` root node, `branch` head node, `share` source node, `feed` origin, `sliders` first knob, and exclamation/info/help punctuation dots (`alert`, `info`, `help`).
- **Solid chamfered tab / header bar:** Used at the top edge of `folder`, `folderOpen`, `newFolder`, `move`, `layout`, `column`, `windowMaximize`, `windowRestore`, `delivery`, `device`, `appearance`.
- **Solid triangular / notched arrowheads:** `moveUp`/`Down`/`Left`/`Right` use a bold notched arrowhead (`M12 3.5 L18 9.5 L14 9.5 L12 7.5 L10 9.5 L6 9.5 Z`) on a clean stroke shaft; `download`/`upload`, `forward`/`reply`, `signIn`/`signOut`, `external`, and `terminal`'s prompt chevron use solid triangular wedges.
- **Tail-extended chevrons (`back`, `chevron`, `chevronDown`, `chevronUp`):** Chevrons end with a crisp `2.0`-unit orthogonal serif foot (`M9.5 5.5 L16 12 L9.5 18.5 L7.5 18.5`), optically centered and giving even tiny `14px` tree/disclosure chevrons unmistakable crisp industrial character.
- **Solid folded dog-ear (`file`, `fileText`, `copy`):** Top-right `4.5×4.5` solid triangle (`M14.5 4 V8.5 H19 Z`) inside a sharp rectangular sheet.
- **Square micro-dots (`more`, `gripVertical`, `bulletList`):** Replace round bullets with crisp sharp rectangles (`rx: 0`).
- **Faceted organic silhouettes:** Human heads (`account`, `contacts`), shields (`security`), hearts (`love`), and speech bubbles (`comment`) translate curves into clean 45°-chamfered polygons.

## 4. Construction & Extension Guidelines

1. **Canvas & Coordinate Discipline:**
   - Strictly inside `x: 2.5..21.5`, `y: 2.5..21.5`, optically centered at `(12, 12)`.
   - Round coordinates to at most **1 decimal place** (prefer integer and `.5` grid points).
2. **Primitive & Fill Budget:**
   - **2–5 SVG primitives** per icon (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`).
   - **At most 1 solid focal element** (or one coherent multi-dot pattern like `gripVertical` / `bulletList` where all bullets are tiny `≤ 2.2` unit squares). Never exceed ~25–30% total solid area on the canvas — if an icon becomes mostly solid, it crosses into `Xiox`'s territory.
   - Maintain **≥ 2.0 units** of breathing room between parallel strokes and between a solid core and its enclosing outline so shapes never bleed together at `14px` on 100% DPI Windows displays.
3. **Chamfer Scale:**
   - Container chamfers: `1.5–3.0` units at `45°` (most commonly `2.0` or `2.5` units, typically on top-right or diagonally opposite corners).
   - Never apply `rx > 0` rounded corners on rectangles (`rx: 0` or polygonal `path`).
4. **Factory Call:**
   - Standard icon: `svgGlyph('DreamdiverName', nodes, { stroke: 1.4, sharp: true, solidFillNoStroke: true })`
   - Emphasized check: `svgGlyph('DreamdiverEmphasizedCheck', nodes, { weight: 'emphasis', sharp: true, solidFillNoStroke: true })`
5. **Allowed Attributes Only:**
   - Geometry attributes (`d`, `cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`, `width`, `height`, `x1`, `y1`, `x2`, `y2`, `points`) plus optional `fill: 'currentColor'` on the single focal primitive.
   - Never emit `strokeWidth`, `transform`, `opacity`, `clipPath`, `mask`, `<g>`, or hardcoded colors.

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Closed walls meeting roof + single solid door anchor
const Home = svgGlyph('DreamdiverHome', [
  ['path', 'M3 11L12 3.5L21 11'],
  ['path', 'M6 9.5V19.5H18V9.5'],
  ['path', { d: 'M10.2 14H13.8V19.5H10.2Z', fill: 'currentColor' }],
], { stroke: 1.4, sharp: true, solidFillNoStroke: true })

// Split tactical ring + cardinal ticks + signature 45° diamond core
const Settings = svgGlyph('DreamdiverSettings', [
  ['path', 'M12 4.5A7.5 7.5 0 0 1 19.5 12M12 19.5A7.5 7.5 0 0 1 4.5 12'],
  ['path', 'M12 2.5V5.8M12 18.2V21.5M2.5 12H5.8M18.2 12H21.5'],
  ['path', { d: 'M12 8.7L15.3 12L12 15.3L8.7 12Z', fill: 'currentColor' }],
], { stroke: 1.4, sharp: true, solidFillNoStroke: true })

// Shared-skeleton state pair: Folder & FolderOpen keep identical solid chamfered tab
const Folder = svgGlyph('DreamdiverFolder', [
  ['path', { d: 'M3 4.5H9.6L11.6 7H3Z', fill: 'currentColor' }],
  ['path', 'M3 7V19.5H19L21 17.5V7H11.6'],
], { stroke: 1.4, sharp: true, solidFillNoStroke: true })
const FolderOpen = svgGlyph('DreamdiverFolderOpen', [
  ['path', { d: 'M3 4.5H9.6L11.6 7H3Z', fill: 'currentColor' }],
  ['path', 'M3 7V19.5H18L21 11.5H6.5L3 19.5M11.6 7H19V11.5'],
], { stroke: 1.4, sharp: true, solidFillNoStroke: true })

// Open diagonal L-bracket frame + solid faceted prompt wedge
const Terminal = svgGlyph('DreamdiverTerminal', [
  ['path', 'M3.5 10.5V5.5L5 4H14.5M20.5 13.5V18.5L19 20H9.5'],
  ['path', { d: 'M7.5 8.8L12 12L7.5 15.2V13.3L9.4 12L7.5 10.7Z', fill: 'currentColor' }],
  ['path', 'M13 14.5H17'],
], { stroke: 1.4, sharp: true, solidFillNoStroke: true })

// Pure-stroke atomic utility: tail-extended chevron with zero solid fill
const Chevron = svgGlyph('DreamdiverChevron', [
  ['path', 'M9.5 5.5L16 12L9.5 18.5L7.5 18.5'],
], { stroke: 1.4, sharp: true, solidFillNoStroke: true })
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Use **one** purposeful solid accent (`fill: 'currentColor'`) on domain/object icons to anchor the eye. | Add 2+ competing solid masses or fill >30% of the icon area (that breaks hierarchy and drifts into `Xiox`). |
| Leave atomic utility glyphs (`plus`, `minus`, `close`, `check`, chevrons) pure sharp strokes. | Put solid fills on simple UI punctuation or rounded corners on boxes. |
| Keep `sharp: true` and `solidFillNoStroke: true` on every glyph in the file. | Omit `sharp: true` (causes `theme.css` to round the caps and joins) or omit `solidFillNoStroke: true` (causes blurry stroke bloat around solid cores). |
| Replace round punctuation dots and list bullets with crisp diamonds or `rx: 0` squares. | Use soft rounded `Q`/`C` container corners (those belong to `Neo-Tokyo`). |
| Share identical base coordinates across state pairs (`folder`/`folderOpen`, `filter`/`clearFilter`, `account`/`addUser`). | Redraw the container at a different size or shift the chamfer position between states. |

## 7. Pre-Ship QA Checklist

- [ ] Fits within `2.5..21.5`, uses `0°/45°/90°` geometry, and passes `stroke: 1.4, sharp: true, solidFillNoStroke: true`.
- [ ] Solid focal accent is crisp (no stroke bleed, ≥ `2.0` units separation from adjacent strokes).
- [ ] Renders sharply at `14px`, `16px`, `20px`, and `24px` in both light and dark modes without closing gaps.
- [ ] Shared-skeleton state siblings match base coordinates exactly; RTL-mirrored icons read cleanly in LTR.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass.

## 8. Refinement Lessons (For Future Expansion)

Concrete craft rules learned from full `14px`/`16px`/`40px` visual and geometric audits of all 170 `Dreamdiver` glyphs:

1. **Strict single-solid-primitive rule (`solidCount ≤ 1`):** When a glyph has symmetrical paired solid marks (`pause` bars, `refresh` arrowheads, `more` dots, `workout` weights, `bulletList` squares), merge them into **one** compound `<path fill="currentColor">`. Never place a second unrelated solid dot inside a glyph that already has a solid anchor (e.g., `search` uses only its solid beveled handle — no center lens dot — so it shares an exact skeleton with `zoomIn` and `zoomOut`).
2. **Zero smooth `C`/`Q` curves anywhere:** Even curved metaphors (`help` `?` hook, `lightbulb`/`tip` glass bulb, `moon` crescent) must be built strictly from `0°/45°/90°` facets or clean circular arcs (`A`). Never make an entire icon a solid curved silhouette (`moon` uses an outlined crescent + one crisp solid 45° star-diamond accent so its visual weight matches `sun`).
3. **Cap solid focal mass around `≤ 17%` raster ink:** Large interior solid fills (`door` filled slab, overly tall `layout` bar) cross `19–21%` ink and read as heavy `Xiox` silhouettes at `14px`. Anchor large objects with a lighter focal mass: a crisp outline panel + small solid doorknob diamond (`door`), a slimmer `3.3`-unit solid top header (`layout`), or a single solid horizontal message bar (`comment`, echoing `threads`).
4. **Always fill micro-squares (`≤ 2.4` units):** Never draw tiny rectangles (`more`, `gripVertical`, `bulletList`) as stroke-only `<rect>` primitives — under `non-scaling-stroke` at `1.5px`, hollow micro-boxes collapse into faint fuzzy dashes at `14px`. Always emit one `fill: 'currentColor'` compound path (`2.0–2.4` unit squares).
5. **Compensate optical center on tail-extended chevrons:** The `2.0`-unit orthogonal serif foot pulls visual mass to one side. Center all four 90° rotations (`back`, `chevron`, `chevronDown`, `chevronUp`) around `(12, 12)` (`cx/cy` within `11.75..12.25`, e.g., `M9.5 5.5L16 12L9.5 18.5L7.5 18.5`).
6. **Lock container headers & shifted people skeletons:** Calendar icons (`date`, `addDate`, `dateTime`) share the identical solid chamfered top bar (`M4 6H17.8L20 8.2V9.8H4Z`), and all four secondary people glyphs (`addUser`, `contacts`, `profile`, `verifiedUser`) share exact shifted head/shoulder coordinates (`head x: 6.4..13.6, y: 4..10`). Keep `file` blank (dog-ear only) so it stays distinct from `fileText`.
