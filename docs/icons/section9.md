# Section 9 — Technical Specification Sheet

Sigrid's clinical industrial HUD original icon pack. Inspired by *Ghost in the Shell: Stand Alone Complex* instrumentation and Braun precision hardware: pure uniform `1.5px` sharp mitered strokes, `45°` chamfered octagons, zero solid fills, and intentional `1.5–2.5` unit breathing gaps at tight junctions.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `section9` · `Section 9` |
| **Entry & Export** | `import { SECTION9_ICONS } from '@acaprino/sigrid/icons-section9'` |
| **Source Module** | [`src/internal/Section9Icons/index.tsx`](../../src/internal/Section9Icons/index.tsx) · [`src/icons-section9.ts`](../../src/icons-section9.ts) |
| **Provenance & Licence** | Original Sigrid artwork (`244` unique drawings covering `239` `IconName` + `18` `ChromeGlyphName`; zero third-party assets) |
| **Rendering Model** | Pure uniform sharp outline stroke (`fill="none"`, `stroke="currentColor"`, **zero** filled primitives anywhere in the pack) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live drawing area strictly inside `2.5..21.5` (primary body `3.5..20.5`) |
| **Stroke Weight** | Native `1.5` (`stroke: 1.5` fallback); matches default `--font-icon-stroke: 1.5` with `non-scaling-stroke` inside Sigrid `theme.css` |
| **Cap & Join** | `strokeLinecap="butt"`, `strokeLinejoin="miter"`, `strokeMiterlimit={3}` *(enforced in `theme.css` via `data-glyph-sharp=""`)* |
| **DOM Markers** | `data-glyph=""` + `data-glyph-sharp=""` (standard) · `data-glyph="emphasis"` + `data-glyph-sharp=""` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, { stroke: 1.5, sharp: true })` |
| **Built Bundle Size** | `33.3 KB` (`dist/icons-section9.js` — lightest optional pack in Sigrid) |
| **Recommended `iconStroke`** | `1.5` (exact 1:1 native weight match) |

## 2. Visual DNA & Graphic Principles

**Character:** Clinical, technical, disciplined, and hyper-legible. Engineered for developer workspaces, terminals, node graphs, telemetry panels, system monitors, and precision instrument UIs.

1. **Zero Fills — Uniform Technical Line Weight:** Unlike `Dreamdiver` (which uses one solid focal core) or `Xiox` (solid silhouettes), `Section 9` has **zero** filled shapes across all 170 drawings. Visual clarity comes entirely from outer chamfered silhouettes and clean interior geometry.
2. **45° Chamfers Everywhere:** Rounded rectangles are replaced by crisp `45°`-chamfered polygons (`1.5–2.5` unit bevels). Even typically circular concepts (`clock`, `settings`, `info`, `error`, `help`, `globe`, `key` bow, `branch`/`graph`/`share` nodes, `coins`) become disciplined **octagons** (`M8.5 4 H15.5 L20 8.5 V15.5 L15.5 20 H8.5 L4 15.5 V8.5 Z`). Pure `<circle>` primitives are reserved strictly for true optical lenses and reticles (`search`, `camera`, `focus`, `circle`, `image` sun).
3. **Functional HUD Breathing Gaps (Signature Rule):** Where strokes would crowd or form a dense junction, `Section 9` inserts **at most one** intentional `1.5–2.5` unit open break in the contour — such as the open arc beside the handle in `search`, the detached top-right corner bracket in `terminal`, the segmented spine in `journal`, or the clean break around the `X`/slash in `clearFilter` and `hide`.
4. **Blunted / Truncated Peaks (`2.0`–`3.0` Unit Flat Flats):** To prevent ugly long miter spikes at sharp acute vertices (and to give the pack an unmistakable aerospace-HUD voice), directional tips and vertices flatten into crisp `2.0`–`3.0` unit flat bridges:
   - `back`/`chevron`/`chevronDown`/`chevronUp`: `M9 5 L14.5 10.5 V13.5 L9 19` (a `3.0`-unit flat nose optically centered at `(12, 12)` instead of a sharp point).
   - `check`: `M4 12.5 L8.5 17 H10.5 L20 7.5` (`2.0`-unit flat heel).
   - `home` roof: `M3.5 10.5 L10.5 3.5 H13.5 L20.5 10.5` (`3.0`-unit flat ridge).
   - `alert` triangle: `M11 4 H13 L20.5 18 L19.5 19.5 H4.5 L3.5 18 Z` (truncated apex & base corners).
5. **Minimalist Structural Economy:** Most icons require only **1–3 path primitives**, yielding Sigrid's smallest optional bundle (`33.3 KB`) and zero clutter at `14px`.

## 3. Distinctive Signatures (Recurring Visual Vocabulary)

- **Flat-nose chevrons & arrowheads:** Every directional indicator (`back`, `chevron*`, `download`, `upload`, `forward`, `reply`, `move*`, `importExport`) replaces razor-sharp apex points with a `2.0`–`3.0` unit flat horizontal/vertical cap so miters stay disciplined and readable.
- **Octagonal badges & nodes:** Status badges (`info`, `error`, `help`), time dials (`clock`, `dateTime`, `history`), `settings`, `globe`, `ai`, `branch`/`graph`/`share` nodes, and `coins` share the same 8-sided chamfered polygon language.
- **Detached corner indicator (`terminal`, `layout`):** `terminal` leaves a `2.0`-unit gap at top-right and places a crisp independent `2×2` corner L-bracket (`M18.5 4.5 H20.5 V6.5`) — an iconic Section 9 HUD signature.
- **Corner-tick list markers (`all`, `bulletList`):** Leading markers are crisp `1.5×1.5` open L-brackets (`M4 7.6 V6.1 H5.5`) rather than round dots.
- **Outline micro-squares (`more`, `gripVertical`, `cart` wheels, `delivery` wheels):** Tiny `1.5–3.0` unit sharp squares (`rx: 0`, outlined, never filled) maintain uniform stroke weight across the entire interface.
- **Technical line dashes for punctuation (`alert`, `info`, `help`):** Exclamation and question dots are crisp `1.4–1.5` unit vertical stroke dashes (`M12 15.8 V17.2`) with flat `butt` ends rather than filled circles.

## 4. Construction & Extension Guidelines

1. **Canvas & Coordinate Discipline:**
   - Live area strictly inside `x: 2.5..21.5`, `y: 2.5..21.5`, optically centered at `(12, 12)`.
   - Coordinates rounded to at most **1 decimal place** (integers and `.5` preferred).
2. **Angles, Chamfers & Miter Safety:**
   - Construct forms on `0° / 45° / 90°` angles.
   - Replace `90°` outer container corners with `1.5–2.5` unit `45°` chamfers (either symmetric on all 4 corners for octagonal containers, or diagonally opposite on asymmetric panels like `mail`, `column`, `animations`, `comment`).
   - **Miter-spike prevention:** Whenever two diagonal strokes would meet at an angle sharper than `90°` (chevrons, roofs, warning triangles, arrowheads, stars), truncate the vertex into a `1.5–3.0` unit flat bridge so `strokeMiterlimit={3}` never clips awkwardly and the HUD silhouette stays uniform.
3. **HUD Breathing Gaps:**
   - Place **at most ONE** deliberate `1.5–2.5` unit gap per icon where lines converge tightly or where an overlay mark (`X`, slash, badge) intersects a base frame. Never fragment a silhouette into tiny disconnected dashes.
4. **Primitive & Stroke Budget:**
   - **1–4 SVG primitives** per icon.
   - **Zero** `fill: 'currentColor'` nodes anywhere in the pack.
   - Maintain **≥ 2.0 units** between parallel strokes.
5. **Factory Call:**
   - Standard icon: `svgGlyph('Section9Name', nodes, { stroke: 1.5, sharp: true })`
   - Emphasized check: `svgGlyph('Section9EmphasizedCheck', nodes, { weight: 'emphasis', sharp: true })`
   - Never pass `solidFillNoStroke: true` or `fill: 'currentColor'`.

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Truncated flat roof ridge connected to chamfered walls + clean doorway
const Home = svgGlyph('Section9Home', [
  ['path', 'M3.5 11L10.5 4H13.5L20.5 11'],
  ['path', 'M6 9V18L7.5 19.5H10V14H14V19.5H16.5L18 18V9'],
], { stroke: 1.5, sharp: true })

// Open HUD frame + detached 2x2 top-right bracket
const Terminal = svgGlyph('Section9Terminal', [
  ['path', 'M16.5 4.5H5L3.5 6V18L5 19.5H19L20.5 18V8.5'],
  ['path', 'M7.5 9.5L10.5 12L7.5 14.5M12.5 14.5H16.5'],
  ['path', 'M18.5 4.5H20.5V6.5'],
], { stroke: 1.5, sharp: true })

// True optical lens with ONE functional HUD breathing gap beside the handle
const Search = svgGlyph('Section9Search', [
  ['path', 'M13.75 16.13A6.5 6.5 0 1 1 16.13 13.75'],
  ['path', 'M16.2 16.2L20.5 20.5'],
], { stroke: 1.5, sharp: true })

// Shared-skeleton state pair: chamfered Folder & FolderOpen
const Folder = svgGlyph('Section9Folder', [
  ['path', 'M3 6.5L4.5 5H9.5L11.5 7H19.5L21 8.5V17.5L19 19.5H4.5L3 18Z'],
], { stroke: 1.5, sharp: true })
const FolderOpen = svgGlyph('Section9FolderOpen', [
  ['path', 'M3 18V6.5L4.5 5H9.5L11.5 7H19.5L21 8.5V11'],
  ['path', 'M4.5 19.5H18L20.5 11.5H6.5L3 18Z'],
], { stroke: 1.5, sharp: true })

// Flat-nose chevron & flat-heel checkmark (signature Section 9 miter discipline)
const Chevron = svgGlyph('Section9Chevron', [
  ['path', 'M9 5L14.5 10.5V13.5L9 19'],
], { stroke: 1.5, sharp: true })
const Check = svgGlyph('Section9Check', [
  ['path', 'M4 12.5L8.5 17H10.5L20 7.5'],
], { stroke: 1.5, sharp: true })
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Keep every single primitive pure stroke (`fill="none"`, `stroke: 1.5, sharp: true`). | Add solid `fill: 'currentColor'` shapes or filled dots (those belong to `Dreamdiver` or `Neo-Tokyo`). |
| Use octagonal chamfers for circular concepts (`clock`, `settings`, `info`, `error`, `globe`, nodes). | Use generic circles or rounded `<rect rx="2">` containers (reserve circles strictly for lenses/reticles). |
| Truncate sharp tips (`chevron`, `check`, `home`, `alert`, arrowheads) with a `2–3` unit flat nose. | Let sharp acute diagonals spike out or clip against `strokeMiterlimit={3}`. |
| Add at most ONE `1.5–2.5` unit functional HUD gap where strokes converge tightly. | Break an icon's outer contour in 3+ places so it disintegrates at `14px`. |
| Render punctuation dots (`alert`, `info`, `help`) as short vertical `butt`-ended stroke ticks. | Draw tiny filled circles for exclamation/question/info dots. |

## 7. Pre-Ship QA Checklist

- [ ] Fits inside `2.5..21.5`, uses `stroke: 1.5, sharp: true`, and contains **zero** `fill` attributes.
- [ ] All containers use `45°` chamfers (`1.5–2.5` units); acute vertices use clean flat bridges.
- [ ] Any HUD breathing gap measures `1.5–2.5` units and remains open at `14px` on 100% DPI screens.
- [ ] Shared-skeleton state pairs align identically; RTL-mirrored icons read cleanly in LTR.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass.

## 8. Refinement Lessons (For Future Expansion)

Concrete craft rules learned from full `14px`/`16px`/`40px` visual and geometric audits of all 170 `Section 9` glyphs:

1. **Preserve optical lens continuity across Magnifier siblings:** Because `search` uses a true circular lens with Section 9's HUD breathing gap beside the handle (`M13.75 16.13A6.5 6.5 0 1 1 16.13 13.75`), `zoomIn` and `zoomOut` MUST inherit that exact circular lens + gap — never swap `zoomIn`/`zoomOut` to octagons.
2. **Enforce flat-nose truncation on every acute vertex — no exceptions:** Leaving sharp `60°–90°` tips on `play`, `animations` play triangle, `bank` pediment, or `signIn`/`signOut` arrows creates inconsistent miter spikes against flat-nose siblings (`skip`, `move*`, `chevron*`). Truncate every acute directional tip into a `1.2–3.0`-unit flat bridge.
3. **Keep HUD breathing gaps off primary silhouette walls:** Leaving a major outer wing edge open (`send`) reads as an accidental broken path at `14px`. Close the outer contour cleanly and place the single `1.5–2.5`-unit HUD gap on an interior line or overlay junction (`send` inner fold diagonal, `search` handle junction, `terminal` detached corner bracket).
4. **Optically center flat-nose chevrons and sidebar arrows:** Check `getBBox()` midpoint `(cx, cy)` on all directional glyphs (`back`/`chevron*` centered at `11.75..12.25`, `sidebarClose`/`sidebarOpen` frame spanning `y: 5..19` with chevron centered at `y: 8.5..15.5`) so arrows never drift off-axis in narrow menus or rail buttons.
5. **Lock state-family frames and separate look-alike containers:** Unify `date`/`addDate`/`dateTime` on the same top-left chamfered calendar (`4..20, 5.5..20`), `show`/`hide` on the same `3..21` hexagonal eye, and `addUser`/`contacts`/`profile`/`verifiedUser` on identical shifted primary head/shoulder geometry (`head x: 6.2..13.8`). Differentiate `column` (HUD header rule) from `pause`, `windowMaximize`/`windowRestore` (titlebar rule) from `stop`, `all` (stepped rows) from `bulletList`, and `file` (blank) from `fileText`. Open multi-leg outlines (`attach` `≥ 3.5u` leg spacing, `bank` 3 columns at `5.5u` pitch) and keep rays (`tip`) strictly inside `2.5..21.5`.
