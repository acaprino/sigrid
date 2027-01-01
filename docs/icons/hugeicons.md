# Hugeicons — Technical Specification Sheet

Optional shadcn/ui-aligned icon pack powered by `@hugeicons/core-free-icons` `4.4.0` (stroke-rounded style). Distinguished by continuous cubic **superellipse / squircle curves**, expressive friendly proportions, and plush tactile geometry.

## 1. Identity & Technical Parameters

| Parameter | Specification |
|---|---|
| **Pack ID / Label** | `hugeicons` · `Hugeicons` |
| **Entry & Export** | `import { HUGEICONS } from '@acaprino/sigrid/icons-hugeicons'` |
| **Source Module** | [`src/internal/HugeiconsIcons/index.tsx`](../../src/internal/HugeiconsIcons/index.tsx) · [`src/icons-hugeicons.ts`](../../src/icons-hugeicons.ts) |
| **Provenance & Licence** | Extracted verbatim from `@hugeicons/core-free-icons` `4.4.0` (MIT licence; see [`THIRD_PARTY.md`](../../THIRD_PARTY.md#icons) and [component-provenance.md](../component-provenance.md)) |
| **Glyph Definitions** | `260` definitions covering all `261` `IconName` + `18` `ChromeGlyphName` (zero cross-pack fallback) |
| **Rendering Model** | Pure outline stroke (`fill="none"`, `stroke="currentColor"`); `1` icon (`Router`) preserves an upstream tiny `fill="currentColor"` indicator node |
| **Canvas & Safe Area** | `viewBox="0 0 24 24"` · live area `2..22` (primary containers `3..21`) |
| **Stroke Weight** | Upstream native `1.5` on the 24px grid (`strokeWidth: "1.5"` in every icon of the package), passed to `svgGlyph` as `{ stroke: 1.5 }` and drawn as it is: `1px` at `16px`, scaling with the icon (no `non-scaling-stroke`) |
| **Cap & Join** | `strokeLinecap="round"`, `strokeLinejoin="round"` |
| **DOM Markers** | `data-glyph=""` (standard) · `data-glyph="emphasis"` (`EmphasizedCheck`, `strokeWidth={2.5}`) |
| **Factory Helper** | `svgGlyph(name, nodes, { stroke: 1.5 })` from [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx) |
| **Built Bundle Size** | `171.9 KB` (`dist/icons-hugeicons.js` — largest pack due to high-precision cubic Bezier superellipse curves) |
| **Recommended `iconStroke`** | None: leave it out and Hugeicons keeps its own `1.5`. An app that sets one changes every stroke icon |

## 2. Visual DNA & Graphic Principles

**Character:** Soft, contemporary, friendly, and organic-geometric — inspired by Apple/iOS squircle smoothing. Best suited for consumer mobile apps, lifestyle/wellness products, onboarding flows, and modern SaaS apps using Sigrid's `soft` or `round` corner shapes.

1. **Continuous Superellipse / Squircle Corners:** Rather than circular `a2 2` arcs (Lucide/Tabler), Hugeicons draws corners with continuous cubic Bezier splines (`C20.2426 20.5 18.8284 20.5 16 20.5...`), creating soft curvature acceleration that matches modern Apple/consumer design language.
2. **Fluid Curved Chevrons & Arrows:** Even chevrons (`ArrowDown01`: `M18 9C18 9 13.58 15 12 15C10.42 15 6 9 6 9`) and `Check` (`Tick02`: `M5 14.5C5 14.5 6.5 14.5 8.5 18C8.5 18 14.06 8.83 19 7`) use graceful S/C Bezier curves instead of rigid straight segments, giving Hugeicons an unmistakable organic fluidity.
3. **Native `1.5px` Optical Design Density:** Hugeicons Free was authored at `1.5` on `24×24`, and Sigrid draws every glyph with that stroke: its intended optical weight, with no thinning or thickening by the toolkit.
4. **Full Rounded Presence (`2..22`):** Generous silhouette footprint ensures icons read comfortably at `16px` and `20px` touch sizes without looking pinched.
5. **Trade-Off Awareness (Bundle Size):** Because cubic Bezier superellipse paths carry 4-decimal coordinates, `dist/icons-hugeicons.js` is `171.9 KB` for all `261` icons (still zero bytes for apps not importing it, and well-compressed under gzip/brotli).

## 3. Distinctive Signatures

- **Signature curved `Tick02` check & `Arrow*01` chevrons:** Instantly distinguishable from every other pack — checkmarks swoop cleanly through a soft curve, and chevrons bend organically through cubic `C` curves rather than V-angles.
- **Squircle container silhouette (`Archive`, `Alert02`, `Folder01`, `Home01`, `Filter`):** Every box, triangle, and folder tapers continuously into rounded sides with zero abrupt tangents.
- **Subtle rounded `Alert02` triangle:** Corners blend with broad sweeping curves (`C1.42 17.99 2.61 15.99 4.98 12...`), softening warning iconography for calm ADHD interfaces.
- **Per-node `fill` preservation where upstream specifies it:** `GlyphNode` supports `['path', { d, fill }]` so any tiny solid dot specified by Hugeicons upstream (e.g., `Router`) renders faithfully without affecting surrounding strokes.

## 4. Extraction & Extension Guidelines

**Rule: Always extract verbatim from `@hugeicons/core-free-icons` `4.4.0` (`stroke-rounded` style), never substitute hand-drawn circular-arc icons.**

1. **Source of Truth:** Extract definitions verbatim from `@hugeicons/core-free-icons` `4.4.0` (the MIT free stroke-rounded package — never use paid Hugeicons Pro assets).
2. **Node Extraction Contract:**
   - Hugeicons icons ship as `[tag, attrs]` tuples in JS. Convert each entry cleanly into Sigrid `GlyphNode[]`:
     - Pure `<path>` with only `d` (plus default stroke attrs) → `['path', d]`.
     - Primitives with extra geometry or explicit `fill: 'currentColor'` → `[tag, { ...geometryAttrs }]`.
   - Strip wrapper/default stroke attributes (`stroke`, `strokeWidth`, `strokeLinecap`, `strokeLinejoin`, `key`, `xmlns`) so Sigrid's `svgGlyph` and `theme.css` own stroke styling.
   - Never pass `sharp: true` or `solidFillNoStroke: true`.
3. **Factory Call:**
   - Standard icon: `svgGlyph('HugeiconsPascalName', nodes)`
   - Emphasized check: `svgGlyph('HugeiconsEmphasizedCheck', CHECK_NODES, 'emphasis')`
4. **State-Pair Selection:** Match Hugeicons' numbered families cleanly (`Folder01` + `FolderOpen` + `FolderAdd`, `Filter` + `FilterRemove`, `View` + `ViewOff`, `VolumeHigh` + `VolumeX`, `ArrowLeft01`/`Right01`/`Up01`/`Down01`).
5. **No Cross-Pack Fallback (Axiom):** Never import or fall back to `DREAMDIVER_ICONS` or another pack. If a Sigrid semantic concept has no literal Hugeicons Free icon, select the **semantically or graphically closest verbatim `stroke-rounded` glyph from pinned `@hugeicons/core-free-icons` `4.4.0`** (e.g., `queue` → `GalleryHorizontalEnd`) and document it in [`docs/component-provenance.md`](../component-provenance.md).

## 5. Gold-Standard Reference Glyphs (From Source)

```ts
// Signature squircle Home01 & Folder01 with continuous cubic Bezier corner easing
const Home01 = svgGlyph('HugeiconsHome01', [
  ['path', 'M3 11.9896V14.5C3 17.7998 3 19.4497 4.02513 20.4749C5.05025 21.5 6.70017 21.5 10 21.5H14C17.2998 21.5 18.9497 21.5 19.9749 20.4749C21 19.4497 21 17.7998 21 14.5V11.9896C21 10.3083 21 9.46773 20.6441 8.74005C20.2882 8.01237 19.6317 7.49628 18.3186 6.46411L16.3186 4.89186C14.2368 3.25537 13.1959 2.43712 12 2.43712C10.8041 2.43712 9.76321 3.25537 7.68139 4.89186L5.68139 6.46411C4.36831 7.49628 3.71177 8.01237 3.35588 8.74005C3 9.46773 3 10.3083 3 11.9896Z'],
  ['path', 'M15 17C14.2005 17.6224 13.1502 18 12 18C10.8498 18 9.79952 17.6224 9 17'],
])

// Signature organic curved chevron & curved checkmark
const ArrowDown01 = svgGlyph('HugeiconsArrowDown01', [
  ['path', 'M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9'],
])
const CHECK_NODES: readonly GlyphNode[] = [
  ['path', 'M5 14.5C5 14.5 6.5 14.5 8.5 18C8.5 18 14.0588 8.83333 19 7'],
]
const Tick02 = svgGlyph('HugeiconsTick02', CHECK_NODES)
const EmphasizedCheck = svgGlyph('HugeiconsEmphasizedCheck', CHECK_NODES, 'emphasis')
```

## 6. Do / Don't Consistency Rules

| Do | Don't |
|---|---|
| Extract verbatim from `@hugeicons/core-free-icons` `4.4.0` (MIT free stroke-rounded set). | Pull assets from Hugeicons Pro or mix non-rounded Hugeicons styles (`sharp`, `solid`, `bulk`, `duotone`). |
| Strip upstream `stroke`, `strokeWidth`, `strokeLinecap`, `strokeLinejoin`, and `key` attrs on extraction. | Leave hardcoded `strokeWidth: 1.5` on child nodes (breaks `applyFont(..., { iconStroke })`): the set's `1.5` goes in the glyph's options (`OPT`). |
| Keep `data-glyph=""` so a chosen stroke and touch step-up work uniformly. | Wrap Hugeicons in `fillGlyph()` or add `@hugeicons/*` as a runtime dependency. |
| Watch `14px` legibility on dense icons (choose the cleanest `01`/`02` free variant when multiple exist). | Pick complex decorative variants with overlapping strokes that blur at `14px`. |

## 7. Pre-Ship QA Checklist

- [ ] Extracted verbatim from `@hugeicons/core-free-icons` `4.4.0` (MIT) with stroke attrs stripped cleanly.
- [ ] Verified optically at `14px`, `16px`, `20px`, and `24px` (light & dark) alongside Instrument Sans.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run agents`, and `npm run build` pass with `0` leaks in core bundles.
