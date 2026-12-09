# Neo-Tokyo — Technical Specification Sheet

Sigrid's clinical industrial HUD original icon pack. Inspired by *Ghost in the Shell: Stand Alone Complex* instrumentation and Braun precision hardware: pure uniform `1.5px` sharp mitered strokes, `45°` chamfered octagons, zero solid fills, and intentional `1.5–2.5` unit breathing gaps at tight junctions.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `neotokyo` · `Neo-Tokyo` |
| **Entry & Export** | `import { NEOTOKYO_ICONS } from '@acaprino/sigrid/icons-neotokyo'` |
| **Source Module** | [`src/internal/NeoTokyoIcons/index.tsx`](../../src/internal/NeoTokyoIcons/index.tsx) · [`src/icons-neotokyo.ts`](../../src/icons-neotokyo.ts) |
| **Provenance & Licence** | Original Sigrid artwork (`266` unique drawings covering `261` `IconName` + `18` `ChromeGlyphName`; zero third-party assets) |
| **Rendering Model** | Pure uniform sharp outline stroke (`fill="none"`, `stroke="currentColor"`, **zero** filled primitives anywhere in the pack) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live drawing area strictly inside `2..22` (optically matched to Lucide / upstream sets) |
| **Stroke Weight** | Native `1.5` (`stroke: 1.5` fallback); matches default `--font-icon-stroke: 1.5` with `non-scaling-stroke` inside Sigrid `theme.css` |
| **Cap & Join** | `strokeLinecap="butt"`, `strokeLinejoin="miter"`, `strokeMiterlimit={3}` *(enforced in `theme.css` via `data-glyph-sharp=""`)* |
| **DOM Markers** | `data-glyph=""` + `data-glyph-sharp=""` (standard) · `data-glyph="emphasis"` + `data-glyph-sharp=""` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, { stroke: 1.5, sharp: true })` |
| **Built Bundle Size** | `58.6 KB` (`dist/icons-neotokyo.js`) |
| **Recommended `iconStroke`** | `1.5` (exact 1:1 native weight match) |

## 2. Visual DNA & Graphic Principles

**Character:** Clinical, technical, disciplined, and hyper-legible. Engineered for developer workspaces, terminals, node graphs, telemetry panels, system monitors, and precision instrument UIs.

1. **Zero Fills — Uniform Technical Line Weight:** Unlike `Dreamdiver` (which uses crisp focal dots) or `Xiox` (solid silhouettes), `Neo-Tokyo` has **zero** filled shapes across all 266 drawings. Visual clarity comes entirely from outer chamfered silhouettes and clean interior geometry.
2. **45° Chamfers Everywhere:** Rounded rectangles are replaced by crisp `45°`-chamfered polygons (`1.5–2.5` unit bevels). Even typically circular concepts (`clock`, `settings`, `info`, `error`, `help`, `globe`, `key` bow, `branch`/`graph`/`share` nodes, `coins`) become disciplined **octagons**. Pure `<circle>` primitives are reserved strictly for true optical lenses and reticles (`search`, `camera`, `focus`, `circle`, `image` sun).
3. **Functional HUD Breathing Gaps (Signature Rule):** Where strokes would crowd or form a dense junction, `Neo-Tokyo` inserts **at most one** intentional `1.5–2.5` unit open break in the contour — such as the open arc beside the handle in `search`, the detached top-right corner bracket in `terminal`, the segmented spine in `journal`, or the clean break around the `X`/slash in `clearFilter` and `hide`.
4. **Blunted / Truncated Peaks (`2.0`–`3.3` Unit Flat Bridges):** To prevent ugly long miter spikes at sharp acute vertices (and to give the pack an unmistakable aerospace-HUD voice), directional tips and vertices flatten into crisp flat bridges (`back`/`chevron*`, `check`, `home` roof, `alert` triangle).
5. **Minimalist Structural Economy:** Most icons require only **1–3 path primitives**, yielding zero clutter at `14px`–`16px`.

## 3. Distinctive Signatures (Recurring Visual Vocabulary)

- **Flat-nose chevrons & arrowheads:** Every directional indicator (`back`, `chevron*`, `download`, `upload`, `forward`, `reply`, `move*`, `importExport`) replaces razor-sharp apex points with a flat horizontal/vertical cap so miters stay disciplined and readable.
- **Octagonal badges & nodes:** Status badges (`info`, `error`, `help`), time dials (`clock`, `dateTime`, `history`), `settings`, `globe`, `ai`, `branch`/`graph`/`share` nodes, and `coins` share the same 8-sided chamfered polygon language.
- **Detached corner indicator (`terminal`, `layout`):** `terminal` leaves a clean gap at top-right and places a crisp independent corner L-bracket — an iconic Neo-Tokyo HUD signature.
- **Corner-tick list markers (`all`, `bulletList`):** Leading markers are crisp open L-brackets rather than round dots.
- **Outline micro-squares (`more`, `gripVertical`, `cart` wheels, `delivery` wheels):** Sharp outlined squares (`rx: 0`, never filled) maintain uniform stroke weight across the entire interface.
- **Technical line dashes for punctuation (`alert`, `info`, `help`):** Exclamation and question dots are short vertical stroke dashes with flat `butt` ends rather than filled circles.

## 4. Construction & Extension Guidelines

1. **Canvas & Coordinate Discipline:**
   - Live area strictly inside `x: 2..22`, `y: 2..22`, optically centered at `(12, 12)`.
   - Coordinates rounded to at most **1 decimal place** (up to 2 decimal places on elliptical `A` arc endpoints).
2. **Angles, Chamfers & Miter Safety:**
   - Construct forms on `0° / 45° / 90°` angles.
   - Replace `90°` outer container corners with `45°` chamfers (symmetric on all 4 corners for octagonal containers, or diagonally opposite on asymmetric panels like `mail`, `column`, `animations`, `comment`).
   - **Miter-spike prevention:** Whenever two diagonal strokes would meet at an angle sharper than `90°` (chevrons, roofs, warning triangles, arrowheads, stars), truncate the vertex into a flat bridge so `strokeMiterlimit={3}` never clips awkwardly and the HUD silhouette stays uniform.
3. **HUD Breathing Gaps:**
   - Place **at most ONE** deliberate `1.5–2.5` unit gap per icon where lines converge tightly or where an overlay mark (`X`, slash, badge) intersects a base frame. Never fragment a silhouette into tiny disconnected dashes.
4. **Primitive & Stroke Budget:**
   - **1–4 SVG primitives** per icon.
   - **Zero** `fill: 'currentColor'` nodes anywhere in the pack.
   - Maintain **≥ 2.0 units** between parallel strokes.
5. **Factory Call:**
   - Standard icon: `svgGlyph('NeoTokyoName', nodes, { stroke: 1.5, sharp: true })`
   - Emphasized check: `svgGlyph('NeoTokyoEmphasizedCheck', nodes, { weight: 'emphasis', sharp: true })`
   - Never pass `solidFillNoStroke: true` or `fill: 'currentColor'`.

## 5. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Keep every single primitive pure stroke (`fill="none"`, `stroke: 1.5, sharp: true`) strictly inside `2..22`. | Add solid `fill: 'currentColor'` shapes or filled dots (those belong to `Dreamdiver` or `Xiox`). |
| Use octagonal chamfers for circular concepts (`clock`, `settings`, `info`, `error`, `globe`, nodes). | Use generic circles or rounded `<rect rx="2">` containers (reserve circles strictly for lenses/reticles). |
| Truncate sharp tips (`chevron`, `check`, `home`, `alert`, arrowheads) with a flat nose bridge. | Let sharp acute diagonals spike out or clip against `strokeMiterlimit={3}`. |
| Add at most ONE `1.5–2.5` unit functional HUD gap where strokes converge tightly. | Break an icon's outer contour in 3+ places so it disintegrates at `14px`. |
| Render punctuation dots (`alert`, `info`, `help`) as short vertical `butt`-ended stroke ticks. | Draw tiny filled circles for exclamation/question/info dots. |

## 6. Pre-Ship QA Checklist

- [ ] Fits inside `2..22` (verified via Chromium `getBBox()`), uses `stroke: 1.5, sharp: true`, and contains **zero** `fill` attributes.
- [ ] All containers use `45°` chamfers; acute vertices use clean flat bridges.
- [ ] Any HUD breathing gap remains open at `14px` on 100% DPI screens.
- [ ] Shared-skeleton state pairs align identically; RTL-mirrored icons read cleanly in LTR.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass.

## 7. Refinement Lessons (For Future Expansion)

Concrete craft rules learned from full `14px`/`16px`/`40px` visual and geometric audits across `Neo-Tokyo`:

1. **Preserve optical lens continuity across Magnifier siblings:** Because `search` uses a true circular lens with Neo-Tokyo's HUD breathing gap beside the handle, `zoomIn` and `zoomOut` MUST inherit that exact circular lens + gap — never swap `zoomIn`/`zoomOut` to octagons.
2. **Enforce flat-nose truncation on every acute vertex — no exceptions:** Leaving sharp `60°–90°` tips on `play`, `animations` play triangle, `bank` pediment, or `signIn`/`signOut` arrows creates inconsistent miter spikes against flat-nose siblings (`skip`, `move*`, `chevron*`). Truncate every acute directional tip into a clean flat bridge.
3. **Keep HUD breathing gaps off primary silhouette walls:** Leaving a major outer wing edge open (`send`) reads as an accidental broken path at `14px`. Close the outer contour cleanly and place the single HUD gap on an interior line or overlay junction (`send` inner fold diagonal, `search` handle junction, `terminal` detached corner bracket).
4. **Optically center flat-nose chevrons and sidebar arrows:** Check `getBBox()` midpoint `(cx, cy)` on all directional glyphs so arrows never drift off-axis in narrow menus or rail buttons.
5. **Lock state-family frames and separate look-alike containers:** Unify `date`/`addDate`/`dateTime` on the same top-left chamfered calendar, `show`/`hide` on the same hexagonal eye, and `addUser`/`contacts`/`profile`/`verifiedUser` on identical shifted primary head/shoulder geometry. Differentiate `column` (HUD header rule) from `pause`, `windowMaximize`/`windowRestore` (titlebar rule) from `stop`, `all` (stepped rows) from `bulletList`, and `file` (blank) from `fileText`.
