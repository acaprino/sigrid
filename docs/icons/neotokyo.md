# Neo-Tokyo — Technical Specification Sheet

Default icon pack of `@acaprino/sigrid`. Sigrid's ultra-clean architectural editorial icon pack — inspired by Grand Seiko, Leica, and Linear precision with a quiet Japanese futuristic note: slender rounded strokes, generous airy padding, restrained quadratic curves, and a single discreet `45°` chamfer on select rectangular objects.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `neotokyo` · `Neo-Tokyo` |
| **Entry & Export** | `import { NEOTOKYO_ICONS } from '@acaprino/sigrid'` *(built-in default; no `IconProvider` required; also re-exported from `@acaprino/sigrid/icons-neotokyo`)* |
| **Source Module** | [`src/internal/NeoTokyoIcons/index.tsx`](../../src/internal/NeoTokyoIcons/index.tsx) · [`src/icons-neotokyo.ts`](../../src/icons-neotokyo.ts) |
| **Provenance & Licence** | Original Sigrid artwork (`266` unique drawings covering `261` `IconName` + `18` `ChromeGlyphName`; zero third-party assets) |
| **Rendering Model** | Pure slender outline stroke (`fill="none"`, `stroke="currentColor"`); tiny pinhole/status dots (`r ≤ 0.9`) permitted with `fill="currentColor"` |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live drawing area strictly inside `3..21` (primary body `4..20` for generous editorial air) |
| **Stroke Weight** | Native `1.3` (`stroke: 1.3` fallback); inherits `--font-icon-stroke` (`1.5` default) with `non-scaling-stroke` inside Sigrid `theme.css` |
| **Cap & Join** | `strokeLinecap="round"`, `strokeLinejoin="round"` |
| **DOM Markers** | `data-glyph=""` (standard) · `data-glyph="emphasis"` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, { stroke: 1.3 })` |
| **Built Bundle Size** | `36.7 KB` (`dist/icons-neotokyo.js`) |
| **Recommended `iconStroke`** | `1.3` (unlocks full slender editorial poise) or `1.4`–`1.5` (standard Instrument Sans pairing) |

## 2. Visual DNA & Graphic Principles

**Character:** Poised, refined, calm, and high-craft editorial. Built for finance, personal ledgers, writing/reading apps, executive dashboards, and calm minimalist interfaces where visual noise must approach zero.

1. **Airy `3..21` Proportions:** Compared to `Dreamdiver` (`2.5..21.5`) or `Lucide` (`2..22`), `Neo-Tokyo` sits roughly `0.5–1.0` unit further inside the `24×24` frame, giving every glyph calm breathing space beside typography.
2. **Restrained Curves + One Discreet Chamfer:** Standard containers use calm rounded corners (`rx = 1.6..2.0` or smooth quadratic `Q` bends). Select technical/paper containers (`terminal`, `file`, `copy`, `calculator`, `image`, `save`) replace **only the top-right corner** with a clean `45°` chamfer (`2.0–3.0` units), signalling modern Japanese architectural restraint without aggression.
3. **Pure Outline Poise (Zero Heavy Fills):** Never uses solid geometric blocks or filled heads/tabs. The only filled primitives in the entire set are tiny optical pinhole/indicator dots (`r = 0.5..0.9`, used in 14 icons such as `alert`, `info`, `help`, `lock`, `labels`, `tag`, `calculator`, `gateway`, `ai`, `gripVertical`).
4. **Softened Vertices (`Q` Transitions):** Even sharp directional forms (`home` roof, `back`/`chevron` apexes, `check` heel, `download`/`upload` arrowheads, `mail` envelope flap) round their peak gently with a compact `Q` quadratic arc (`~0.8–1.4` units) so every line feels precision-milled rather than stamped.
5. **Minimal Line Crossings & Open Interiors:** Prefer clean uninterrupted contours (`2–4` primitives per icon) with generous `≥ 2.2` unit clearances so slender lines stay crisp and effortless to scan for ADHD users.

## 3. Distinctive Signatures (Recurring Visual Vocabulary)

- **Quadratic-apex chevrons & arrows:** `back`, `chevron`, `chevronDown`, `chevronUp`, `moveUp`/`Down`/`Left`/`Right`, and `check` all soften their 90° turning point with a tight `Q` curve (`L13.7 11 Q14.7 12 13.7 13 L10 16.7`), creating a signature watchmaker smoothness distinct from Lucide's sharp-angle mitered `round` joins.
- **Single top-right architectural chamfer on rectangular sheets/frames:** `terminal` (`M5.5 4.5 H17.5 L20.5 7.5 V17.5...`), `file`, `fileText`, `copy`, `calculator`, `image`, `save` keep three rounded corners (`rx ≈ 1.8`) and slice one `45°` diagonal top-right.
- **Tiny precision indicator dots (`r = 0.5..0.6`):** `alert`, `info`, `help`, `lock`, `colors`, `gateway`, `calculator`, `print`, `labels`, `tag`, `ai` use tiny filled pinholes (`r: 0.5` or `0.6`) as jewel-like focal marks without adding heavy visual mass.
- **Compact atomic operators:** `plus` (`5.8..18.2`), `close` (`6.2..17.8`), and `minus` (`7..17`) stay optically restrained so toolbar actions never shout over labels.
- **Balanced circular `settings` & `search`:** `settings` uses a pure dial (`r = 6.8`), four delicate cardinal ticks (`2.2` units inside `3..21`), and an inner center ring (`r = 2.5`) — inspired by a mechanical watch crown rather than a heavy jagged gear.

## 4. Construction & Extension Guidelines

1. **Canvas & Keylines:**
   - Live area strictly inside `x: 3..21`, `y: 3..21` (prefer `4..20` for solid geometric containers).
   - Round coordinates to at most **1 decimal place**.
   - Circular keyline: `r = 7.7..8.0` for full badges (`clock`, `info`, `error`, `globe`); `r = 6.0..6.3` for lenses (`search`, `zoomIn`).
   - Horizontal rectangle keyline: `x: 3.9..20.1`, `y: 4.5..19.5` (height `12–15`, `rx: 1.8–2.0`).
2. **Curves & Chamfers:**
   - Standard corner radius: `1.6–2.0` (`rx` on `<rect>` or `Q` corner arcs in `<path>`).
   - Use **at most one** `45°` architectural chamfer (`2.0–3.0` units, top-right) on rectangular technical/document containers when it reinforces the set's Japanese-editorial character; never chamfer all four corners (that belongs to `Section 9`).
   - Soften acute/right directional peaks with a `0.8–1.2` unit `Q` curve.
3. **Primitive & Fill Budget:**
   - **2–4 SVG primitives** per icon (occasionally 5–6 for multi-dot keyboards/grips).
   - Minimum **`2.2` units** clear gap between parallel strokes so slender `1.3px` lines never blur at `14px`.
   - `fill: 'currentColor'` is allowed **only** on tiny circular pinhole dots (`r ≤ 0.9`, typically `0.5–0.6`). Never fill bars, tabs, arrowheads, or polygons.
4. **Factory Call:**
   - Standard icon: `svgGlyph('NeoTokyoName', nodes, { stroke: 1.3 })`
   - Emphasized check: `svgGlyph('NeoTokyoEmphasizedCheck', nodes, { weight: 'emphasis' })`
   - Never pass `sharp: true` or `solidFillNoStroke: true`.

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Quadratic-softened roof peak, rounded base, arched doorway
const Home = svgGlyph('NeoTokyoHome', [
  ['path', 'M4.2 11.4L10.6 5.3Q12 4 13.4 5.3L19.8 11.4'],
  ['path', 'M6 10V17.8Q6 19.8 8 19.8H16Q18 19.8 18 17.8V10'],
  ['path', 'M10 19.8V15.8Q10 14 12 14Q14 14 14 15.8V19.8'],
], { stroke: 1.3 })

// Three rounded corners + ONE discreet top-right 45° architectural chamfer
const Terminal = svgGlyph('NeoTokyoTerminal', [
  ['path', 'M5.5 4.5H17.5L20.5 7.5V17.5C20.5 18.6 19.6 19.5 18.5 19.5H5.5C4.4 19.5 3.5 18.6 3.5 17.5V6.5C3.5 5.4 4.4 4.5 5.5 4.5Z'],
  ['path', 'M7.5 9.8L10.3 12L7.5 14.2M12.5 14.2H16.2'],
], { stroke: 1.3 })

// Shared-skeleton state pair: Folder & FolderOpen
const Folder = svgGlyph('NeoTokyoFolder', [
  ['path', 'M3.5 7C3.5 5.9 4.4 5 5.5 5H9.6L11.6 7H18.5C19.6 7 20.5 7.9 20.5 9V17.5C20.5 18.6 19.6 19.5 18.5 19.5H5.5C4.4 19.5 3.5 18.6 3.5 17.5Z'],
], { stroke: 1.3 })
const FolderOpen = svgGlyph('NeoTokyoFolderOpen', [
  ['path', 'M3.5 17.5V7C3.5 5.9 4.4 5 5.5 5H9.6L11.6 7H18.5C19.6 7 20.5 7.9 20.5 9'],
  ['path', 'M6.9 11H20.5L18.1 18.1Q17.6 19.5 16.2 19.5H5.4Q3.5 19.5 3.5 17.5Z'],
], { stroke: 1.3 })

// Watch-crown precision dial + delicate cardinal ticks (strictly inside 3..21)
const Settings = svgGlyph('NeoTokyoSettings', [
  ['circle', { cx: 12, cy: 12, r: 6.8 }],
  ['path', 'M12 3V5.2M12 18.8V21M3 12H5.2M18.8 12H21'],
  ['circle', { cx: 12, cy: 12, r: 2.5 }],
], { stroke: 1.3 })

// Signature Q-softened apex on Check and Chevron
const Check = svgGlyph('NeoTokyoCheck', [
  ['path', 'M5.5 12.4L8.9 15.8Q9.7 16.6 10.5 15.8L18.5 7.8'],
], { stroke: 1.3 })
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Keep live geometry inside `3..21` with ≥ `2.2` units between parallel lines. | Push shapes out to `2..22` or crowd interior details (loses editorial lightness). |
| Soften directional peaks (`chevron`, `move*`, `check`, `home`) with tight `Q` curves. | Use sharp 90° miter corners or `sharp: true` (those belong to `Dreamdiver` and `Section 9`). |
| Limit `fill: 'currentColor'` strictly to tiny `r ≤ 0.9` pinhole/status dots. | Fill tabs, arrowheads, diamonds, or doors (that turns the icon into `Dreamdiver`). |
| Use at most **one** `45°` top-right chamfer on rectangular objects (`file`, `terminal`, `save`). | Chamfer all four corners into octagons (that belongs to `Section 9`). |
| Keep `plus`/`minus`/`close` compact (`7..17`) and optically balanced with slender outlines. | Oversize simple operators to `3..21` so they dominate adjacent icons. |

## 7. Pre-Ship QA Checklist

- [ ] Geometry stays within `3..21`, uses `stroke: 1.3` (no `sharp: true`), and keeps ≥ `2.2` unit stroke spacing.
- [ ] Any filled dots have `r ≤ 0.9`; no solid geometric masses exist.
- [ ] Tested at both `iconStroke: 1.3` and default `1.5` across `14px`, `16px`, `20px`, and `24px` (light & dark).
- [ ] Shared-skeleton state pairs reuse exact base paths; RTL-mirrored icons read cleanly in LTR.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass.

## 8. Refinement Lessons (For Future Expansion)

Concrete craft rules learned from full `14px`/`16px`/`40px` visual and geometric audits of all 170 `Neo-Tokyo` glyphs:

1. **Account for inherited stroke on pinhole dots:** Because `Neo-Tokyo` does not pass `solidFillNoStroke: true`, every `<circle r={R} fill="currentColor" />` also receives Sigrid's `1.5px` stroke, rendering at an apparent diameter of `2R + 1.5`. Cap interior/bullseye pinhole dots at **`r = 0.5–0.7`** (`r = 1.1` in `target` balloons into a heavy `3.7px` blob; `r ≤ 0.9` is reserved for standalone `gripVertical` dots). Conversely, always include `fill: 'currentColor'` on micro-dots (`more`, `bulletList`, `r = 0.55–0.65`) — hollow stroked `r = 0.7` circles fade out at `14px`.
2. **Use full-height pane dividers and explicit window titlebars:** A floating partial dash inside a box (`split`) reads as a power switch or capital "I" at `14px` — run pane dividers edge-to-edge (`5.5..18.5`). Give `windowMaximize` and `windowRestore` a quiet horizontal titlebar rule so they never collide with `stop`.
3. **Leverage the single top-right chamfer to separate look-alike shapes:** Two bare rounded vertical pills (`column`) look identical to `pause` at `14px`. Giving `column` Neo-Tokyo's discreet `45°` top-right chamfer plus a horizontal header rule distinguishes layout cards immediately while keeping `pause` pure rounded bars. Keep `file` blank (folded corner only) vs `fileText` (3 lines), and step `all`'s line lengths (`19.5, 17.5, 15.5`) vs `bulletList`'s uniform pinhole-bulleted rows.
4. **Open parallel channel pitch (`≥ 3.2` units) on multi-leg shapes:** Slender rounded outlines still blur together at `14px` when 4 concentric legs pack inside `8` units (`attach` paperclip, `bank` 4 pillars). Space `attach` legs `≥ 3.2` units apart (`x: 6.8..17.4`) and use 3 airy pillars in `bank` (`5.2`-unit pitch).
5. **Lock shared skeletons & watch `3..21` safe-box overhangs:** Keep `search`/`zoomIn`/`zoomOut` on the exact `(10.5, 10.5, r = 6.1)` lens + `(15, 15)→(20, 20)` handle, and `addUser`/`contacts`/`profile`/`verifiedUser` on the exact `(10, 7.2, r = 3.1)` primary head + `x = 4.2` shoulder start. Check ticks and cloud puffs (`settings`, `tip`, `offline`) via `getBBox()` so nothing crosses `3..21`. Use Neo-Tokyo's `Q`-softened checkmark inside `security` rather than an ambiguous vertical bar.
