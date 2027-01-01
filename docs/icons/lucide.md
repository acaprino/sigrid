# Lucide — Technical Specification Sheet

Optional shadcn/ui-aligned icon pack powered by `lucide-static` `1.88.0`. Delivers the familiar, clean geometric outline grammar of shadcn/ui apps while inheriting Sigrid's theme stroke, coarse-pointer touch scaling, and root-only `IconProvider` contract.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `lucide` · `Lucide` |
| **Entry & Export** | `import { LUCIDE_ICONS } from '@acaprino/sigrid/icons-lucide'` |
| **Source Module** | [`src/internal/LucideIcons/index.tsx`](../../src/internal/LucideIcons/index.tsx) · [`src/icons-lucide.ts`](../../src/icons-lucide.ts) |
| **Provenance & Licence** | Extracted verbatim from `lucide-static` `1.88.0` (ISC licence; Feather-derived icons MIT; see [`THIRD_PARTY.md`](../../THIRD_PARTY.md#icons) and [component-provenance.md](../component-provenance.md)) |
| **Glyph Definitions** | `259` definitions covering all `261` `IconName` + `18` `ChromeGlyphName` (zero cross-pack fallback) |
| **Rendering Model** | Pure outline stroke (`fill="none"`, `stroke="currentColor"`); `3` icons (`KeyRound`, `Tag`, `Tags`) retain upstream `fill="currentColor"` pinhole circles (`r = 0.5`) |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live area `2..22` (full 20×20 keyline with `2px` outer margin) |
| **Stroke Weight** | Upstream native `2` on the 24px grid (`stroke-width="2"` in every `lucide-static` SVG), which Sigrid draws as it is: `~1.33px` at `16px`, scaling with the icon (no `non-scaling-stroke`) |
| **Cap & Join** | `strokeLinecap="round"`, `strokeLinejoin="round"` |
| **DOM Markers** | `data-glyph=""` (standard) · `data-glyph="emphasis"` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, weight?)` from [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx) |
| **Built Bundle Size** | `63.8 KB` (`dist/icons-lucide.js`) |
| **Recommended `iconStroke`** | None: leave it out and Lucide keeps its own `2`. An app that sets one changes every stroke icon |

## 2. Visual DNA & Graphic Principles

**Character:** Universal, crisp, neutral modern web UI. Familiar to every React/shadcn developer — works cleanly across SaaS dashboards, admin tools, documentation portals, and productivity apps without imposing a strong stylistic theme.

1. **Strict `2px` Padding & Full `20×20` Presence:** Lucide pushes silhouettes cleanly to `2..22`, giving strong optical presence at `16px` without excessive whitespace around the icon.
2. **Consistent `2px` Corner Radii:** Rectangular containers (`folder`, `calendar`, `mail`, `terminal`) standardize on exact `rx="2"` / `a2 2` circular arcs (`1px` on small interior features), producing clean geometric predictability.
3. **Minimal Primitive Economy:** Every glyph is distilled into the fewest possible geometric SVG primitives (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`), keeping paths short and bundle size compact (`63.8 KB` for all `261` icons).
4. **Pure Circular Curves & Orthogonal Grids:** Built on integer/half-integer pixel coordinates with circular `a` arcs rather than organic freehand Bezier curves, keeping strokes crisp at `16px` and `24px`.
5. **Uniform Line-Weight Readability:** Zero heavy filled masses; tiny `r = 0.5` solid pinhole dots appear only where Lucide upstream explicitly uses them (`KeyRound`, `Tag`, `Tags`).

## 3. Distinctive Signatures

- **Explicit circular `a2 2` corners:** Unlike `Dreamdiver` (editorial curves + `butt` caps) or `Hugeicons` (continuous cubic superellipses), Lucide uses crisp straight edges meeting exact `r = 2` quarter-circle arcs.
- **Full-frame `House`, `Folder`, `Funnel` silhouettes:** Objects span `x: 2..22` or `3..21`, `y: 3..21`, matching Sigrid's `2..22` optical keyline.
- **Clean `Funnel` / `FunnelX` state pair:** Both share the exact left/bottom funnel contour while `FunnelX` clips the top-right lip cleanly behind a crisp `5×5` `X`.
- **Single-stroke crisp `Check` (`M20 6 9 17l-5-5`):** Sharp 90° diagonal bend softened solely by `strokeLinejoin="round"`; `EmphasizedCheck` shares `CHECK_NODES` at `strokeWidth={2.5}`.

## 4. Extraction & Extension Guidelines

**Rule: Never hand-draw a Lucide glyph when `lucide-static` has a matching icon.**

1. **Source of Truth:** Always extract SVG primitives verbatim from the pinned `lucide-static` version recorded in [`THIRD_PARTY.md`](../../THIRD_PARTY.md#icons) (`1.88.0`).
2. **Icon Selection Priority:**
   - Match the exact semantic metaphor used in `ICON_NAMES` and verify parity with sibling state pairs (e.g., `folder` + `folder-open` + `folder-plus` + `folder-input`, `funnel` + `funnel-x`, `eye` + `eye-off`).
   - Prefer Lucide's canonical single-concept glyph over overly ornate compound variants so `14px` dense rows stay uncluttered.
3. **Node Extraction Contract:**
   - Extract only child geometry primitives (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`) into `GlyphNode[]`.
   - Strip `<svg>` wrapper attributes (`xmlns`, `width`, `height`, `viewBox`, `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `class`).
   - Preserve explicit per-child `fill: 'currentColor'` only if present upstream on tiny pinhole circles (e.g., `KeyRound`, `Tag`, `Tags`).
   - Never apply `sharp: true` or `solidFillNoStroke: true`.
4. **Factory Call:**
   - Standard icon: `svgGlyph('LucidePascalName', nodes)`
   - Emphasized check: `svgGlyph('LucideEmphasizedCheck', CHECK_NODES, 'emphasis')`
5. **No Cross-Pack Fallback (Axiom):** Never import or fall back to `DREAMDIVER_ICONS` or another pack. If a new Sigrid semantic concept has no literal Lucide icon, pick the **semantically or graphically closest verbatim glyph from pinned `lucide-static` `1.88.0`** (e.g., `bread` → `croissant`, `queue` → `list-end`) and record the mapping in [`docs/component-provenance.md`](../component-provenance.md).

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Full 3..21 house with 2px outer arcs and 1px door arch
const House = svgGlyph('LucideHouse', [
  ['path', 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'],
  ['path', 'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
])

// Shared-skeleton state pair: Folder & FolderOpen on 2..22 grid
const Folder = svgGlyph('LucideFolder', [
  ['path', 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z'],
])
const FolderOpen = svgGlyph('LucideFolderOpen', [
  ['path', 'm6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2'],
])

// Shared-skeleton state pair: Funnel & FunnelX
const Funnel = svgGlyph('LucideFunnel', [
  ['path', 'M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z'],
])
const FunnelX = svgGlyph('LucideFunnelX', [
  ['path', 'M12.531 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14v6a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341l.427-.473'],
  ['path', 'm16.5 3.5 5 5'],
  ['path', 'm21.5 3.5-5 5'],
])

// Standard & emphasized check sharing CHECK_NODES
const CHECK_NODES: readonly GlyphNode[] = [['path', 'M20 6 9 17l-5-5']]
const Check = svgGlyph('LucideCheck', CHECK_NODES)
const EmphasizedCheck = svgGlyph('LucideEmphasizedCheck', CHECK_NODES, 'emphasis')
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Pull geometry verbatim from the pinned `lucide-static` `1.88.0` release. | Mix icons from different Lucide major versions or hand-restyle Lucide curves. |
| Let the glyph's own stroke (`svgGlyph`'s default `2`) and a chosen `--font-icon-stroke` govern rendered weight via `data-glyph=""`. | Hardcode per-node `strokeWidth` inside `GlyphNode` attributes. |
| Keep zero runtime dependency on `lucide-react` or `lucide-static` in `package.json`. | Import `lucide-react` at runtime. |
| Update [`docs/component-provenance.md`](../component-provenance.md) and [`THIRD_PARTY.md`](../../THIRD_PARTY.md) if bumping the pinned upstream version. | Silently mix upgraded icons without recording the version pin. |

## 7. Pre-Ship QA Checklist

- [ ] Geometry extracted verbatim from pinned `lucide-static` `1.88.0` with no wrapper attributes or transforms.
- [ ] Renders crisply at `14px`, `16px`, `20px`, and `24px` with its own `2` stroke (light & dark).
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass with `0` leaks in core bundles.
