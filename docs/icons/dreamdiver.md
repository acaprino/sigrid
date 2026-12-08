# Dreamdiver — Technical Specification Sheet

Default icon pack of `@acaprino/sigrid`. Sigrid's quiet editorial & poetic focus original icon pack — designed for calm, intimate, human-scale apps (*Ethel*, *Qamille*, journals, nutrition, wellness, reading, and personal finance). Built on slender, concrete, zero-smear vector strokes (`1.35px` native, crisp `butt` terminals paired with calm `round` joins), uncluttered ADHD-first silhouettes on the `2..22` live grid, and delicate focal dots (`r = 1.0..1.8`, `stroke="none"`) instead of heavy fills or cyber-industrial spikes.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `dreamdiver` · `Dreamdiver` |
| **Entry & Export** | `import { DREAMDIVER_ICONS } from '@acaprino/sigrid'` *(built-in default; no `IconProvider` required; also re-exported from `@acaprino/sigrid/icons-dreamdiver`)* |
| **Source Module** | [`src/internal/DreamdiverIcons/index.tsx`](../../src/internal/DreamdiverIcons/index.tsx) · [`src/icons-dreamdiver.ts`](../../src/icons-dreamdiver.ts) |
| **Provenance & Licence** | Original Sigrid artwork (`266` unique drawings covering `261` `IconName` + `18` `ChromeGlyphName`; zero third-party assets) |
| **Rendering Model** | Pure slender editorial stroke (`fill="none"`, `stroke="currentColor"`) + optional single crisp solid focal dot (`fill="currentColor"`, `stroke="none"`, `r ≤ 1.8`) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live drawing area strictly inside `2..22` (optically matched to Lucide / upstream sets) |
| **Stroke Weight** | Native `1.35` (`stroke: 1.35` fallback); inherits `--font-icon-stroke` (`1.5` default) with `non-scaling-stroke` inside Sigrid `theme.css` |
| **Cap & Join** | `strokeLinecap="butt"`, `strokeLinejoin="round"` *(enforced in `theme.css` via `data-glyph-cap="butt"`)* |
| **DOM Markers** | `data-glyph=""` + `data-glyph-cap="butt"` (standard) · `data-glyph="emphasis"` + `data-glyph-cap="butt"` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, { stroke: 1.35, cap: 'butt', solidFillNoStroke: true })` |
| **Recommended `iconStroke`** | `1.35` (native editorial crispness) or `1.5` (default Instrument Sans pairing) |

## 2. Visual DNA & Graphic Principles

**Character:** Classy, poetic, concise, direct, and ADHD-calm. Zero cybernetic clutter, zero heavy black blocks, zero decorative frills. Every line is concrete and grounded — combining the warmth of classic editorial illustration (*Monocle*, *Kinfolk*, *Aesop*, quiet architectural arches and natural profiles) with razor-clean technical precision.

1. **Crisp `butt` Terminals + Calm `round` Joins:** Open stroke ends (`home` eaves, `key` wards, `cat` tail tip, `settings` ticks, `plus`/`minus`/`close`, chevrons) slice cleanly with `butt` caps so every mark feels milled and concrete rather than rubbery, while all corners and curves stay `round` so there are zero aggressive miter spikes (those belong exclusively to `Neo-Tokyo`).
2. **ADHD-First Focus Economy (Zero Decorative Noise):** Every single primitive must carry meaning. Never tack decorative sparkles, ornamental stars, or extra ticks onto unrelated icons (the 4-point star belongs strictly to `ai`). Prefer 1–3 crisp, unmistakable primitives with generous `≥ 2.2`-unit clearances so an ADHD eye parses any row in under 50 ms at `14px`–`16px`.
3. **Poetic Editorial Metaphors (Distinct from Neo-Tokyo & Xiox):** Rather than tracing generic office clip-art with a different pen, `Dreamdiver` chooses timeless, poised forms that stay instantly recognizable:
   - `home`: Italian architectural villa with a pure semicircular Roman arch doorway.
   - `cat`: Graceful seated profile cat with a single sweeping curved tail (no symmetrical emoji face).
   - `key`: Vertical heirloom library key with a pure geometric circle bow and crisp horizontal wards.
   - `ai`: Pure mathematically symmetric 4-point astronomical star + 1 clean dot (never a boxy toy robot).
   - `cheese`: Clean rounded-rind tasting wedge with 1 crisp open eye ring + 1 concrete dot.
   - `settings`: Calm watchmaker/compass ring with 4 crisp cardinal `butt` ticks + 1 solid center pivot dot.
4. **Delicate Solid Focal Dots Only (No Heavy Slabs):** `solidFillNoStroke: true` keeps solid dots (`r = 1.0..1.8`) crisp without stroke-width bloat. Never fill large headers, tabs, bars, roofs, or silhouettes (those belong to `Xiox`).
5. **No Technical 45° Corner Chamfers:** Rectangular containers use soft, warm rounded corners (`rx = 1.8..2.5` or smooth `C`/`Q` curves), keeping `Dreamdiver` unmistakably distinct from `Neo-Tokyo`'s sharp HUD octagons and chamfers.

## 3. Distinctive Signatures (Recurring Visual Vocabulary)

- **Flat-cut `butt` open terminals:** Chevrons (`back`, `chevron*`), arrows (`move*`), `check`, `plus`, `minus`, `close`, clock hands, roof eaves, and calendar ticks all end in clean flat `butt` slices with calm `round` vertices.
- **Semicircular Roman arches:** `home`, `door`, `windowMaximize` accents, `bed` headboard, and `lock` shackle favor pure semicircular `A` arches for classical architectural poise.
- **Crisp unbloated focal dots (`r = 0.85..1.55`, `stroke="none"`):** Used sparingly as true functional pivots or punctuation (`settings` pivot `r = 1.55`, `clock`/`alarm` pivot `r = 1.05`, `notifications` clapper `r = 1.15`, `cheese` eye `r = 0.9`, `ai` star dot `r = 1.05`, `alert`/`info`/`help` dots `r = 0.95`, `more`/`bulletList`/`gripVertical` `r = 1.05`).
- **Warm organic profiles:** Everyday life icons (`cat`, `dog`, `bird`, `fish`, `apple`, `bread`, `cheese`, `coffee`, `wine`, `leaf`, `sprout`, `flame`, `droplet`) use smooth continuous cubic Bézier contours (`C`) with zero jagged segments.
- **Grounded baselines:** Architectural and standing objects (`home`, `bank`, `building`, `door`, `bed`, `sofa`, `cat`, `trophy`, `lamp`) sit squarely on a clean, quiet horizontal baseline.

## 4. Construction & Extension Guidelines

1. **Canvas & Coordinate Discipline:**
   - Live geometry strictly inside `x: 2..22`, `y: 2..22`, optically centered at `(12, 12)`.
   - Round coordinates to at most **1 decimal place** (up to 2 decimal places on elliptical `A` arc endpoints and small focal dot radii).
2. **Curves & Corners:**
   - Standard container corner radius: `2.0–2.5` (`rx` or smooth `C`/`Q`).
   - Never add `45°` bevel chamfers to containers (those belong to `Neo-Tokyo`).
   - Never split a continuous closed silhouette into two touching open paths (under `cap: 'butt'`, abutting endpoints can leave a hairline seam at large sizes — close continuous outlines in a single `Z` path).
3. **Primitive & Solid-Dot Budget:**
   - **1–4 SVG primitives** per icon (up to 6 for multi-dot grids like `gripVertical` or `calculator`).
   - Maintain **≥ 2.2 units** clear gap between parallel strokes so `1.35px`–`1.5px` strokes never merge at `14px`.
   - `fill: 'currentColor'` is allowed **only** on crisp circular focal dots (`r ≤ 1.8`, rendered with `stroke="none"` via `solidFillNoStroke: true`). Never fill bars, headers, triangles, or tabs.
4. **Factory Call:**
   - Standard icon: `svgGlyph('DreamdiverName', nodes, { stroke: 1.35, cap: 'butt', solidFillNoStroke: true })`
   - Emphasized check: `svgGlyph('DreamdiverEmphasizedCheck', nodes, { weight: 'emphasis', cap: 'butt', solidFillNoStroke: true })`
   - Never pass `sharp: true`.

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Architectural villa with crisp butt eaves and pure semicircular Roman arch doorway
const Home = svgGlyph('DreamdiverHome', [
  ['path', 'M3.8 11.2L12 4.4L20.2 11.2'],
  ['path', 'M6.2 9.2V19.2H17.8V9.2'],
  ['path', 'M9.7 19.2V14.4A2.3 2.3 0 0 1 14.3 14.4V19.2'],
], { stroke: 1.35, cap: 'butt', solidFillNoStroke: true })

// Seated profile cat in one closed contour + clean curved tail (zero emoji clutter)
const Cat = svgGlyph('DreamdiverCat', [
  ['path', 'M6.3 4.4L9.3 6.3C10.1 6 10.9 6 11.7 6.3L14.7 4.4L14.3 8.8C14.2 9.9 13.8 10.8 13.3 11.8C14.3 13 15.2 14.8 15.2 17C15.2 18.5 14.4 19.4 13.2 19.4H8C7 19.4 6.3 18.9 6.1 18C5.7 16 6.1 14 7.3 12.4C7.1 11.6 6.5 10.6 6.7 8.8Z'],
  ['path', 'M15.2 17.8C17.6 17.8 18.7 16 18.3 13.8C18 12.4 16.9 12 16.4 12.9'],
], { stroke: 1.35, cap: 'butt', solidFillNoStroke: true })

// Vertical heirloom key: pure circle bow + crisp butt-ended wards
const Key = svgGlyph('DreamdiverKey', [
  ['circle', { cx: 12, cy: 7.6, r: 3.7 }],
  ['path', 'M12 11.3V19.6M12 15.4H15.6M12 18.4H14.8'],
], { stroke: 1.35, cap: 'butt', solidFillNoStroke: true })

// Pure symmetric 4-point star + 1 crisp unbloated dot (never a boxy robot)
const Ai = svgGlyph('DreamdiverAi', [
  ['path', 'M11.3 4.4C11.7 9.8 13.7 11.8 19.1 12.2C13.7 12.6 11.7 14.6 11.3 20C10.9 14.6 8.9 12.6 3.5 12.2C8.9 11.8 10.9 9.8 11.3 4.4Z'],
  ['circle', { cx: 18.2, cy: 5.8, r: 1.05, fill: 'currentColor' }],
], { stroke: 1.35, cap: 'butt', solidFillNoStroke: true })

// Watchmaker ring + crisp cardinal butt ticks + solid center pivot dot
const Settings = svgGlyph('DreamdiverSettings', [
  ['circle', { cx: 12, cy: 12, r: 6.4 }],
  ['path', 'M12 3.2V5.6M12 18.4V20.8M3.2 12H5.6M18.4 12H20.8'],
  ['circle', { cx: 12, cy: 12, r: 1.55, fill: 'currentColor' }],
], { stroke: 1.35, cap: 'butt', solidFillNoStroke: true })
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Keep live geometry inside `2..22` with `stroke: 1.35, cap: 'butt', solidFillNoStroke: true`. | Use `sharp: true`, miter corners, or 45° tech chamfers (those belong to `Neo-Tokyo`). |
| Limit `fill: 'currentColor'` strictly to crisp circular focal dots (`r = 1.0..1.8`). | Fill solid bars, tabs, roofs, arrowheads, or heavy geometric blocks (those belong to `Xiox`). |
| Close continuous silhouettes in a single `Z` path so `butt` caps never create seam notches. | Split one silhouette into two open paths that meet end-to-end. |
| Keep every glyph concise and ADHD-calm (zero decorative stars or ornamental clutter). | Add floating decorative sparkles or busy inner hatches to everyday objects. |
| Lock exact base coordinates across all 16 shared-skeleton state families. | Shift frames, circles, or handles across sibling state icons (`date`/`addDate`, `search`/`zoomIn`, `account`/`addUser`). |

## 7. Pre-Ship QA Checklist

- [ ] Fits within `2..22`, uses `stroke: 1.35, cap: 'butt', solidFillNoStroke: true`, and keeps ≥ `2.2` unit stroke spacing.
- [ ] Every filled primitive is a crisp circular dot (`r ≤ 1.8`) rendered with `stroke="none"`.
- [ ] Visually inspected in Chromium at `32px`, `16px`, and `14px` (light & dark) with Sigrid's real `theme.css` active.
- [ ] Shared-skeleton state siblings match base coordinates exactly; all 4 near-synonym pairs stay distinct at `14px`; RTL icons read cleanly in LTR.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass.
