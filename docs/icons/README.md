# Sigrid Icon Packs — Technical Specifications

Every Sigrid app chooses **one** official icon pack once at its root with `<IconProvider pack={…}>` (defaulting to `DREAMDIVER_ICONS`). Apps never mix icons from different sets, never import raw SVGs for interface chrome, and never expose a user picker for icon packs.

> **Axiom — No cross-pack fallback (owner's rule of 2026-12-08):** Once an app chooses icon pack X, **every** icon in `ICON_NAMES` and every chrome glyph in `CHROME_GLYPH_NAMES` MUST come from pack X itself. Packs NEVER fall back to `DREAMDIVER_ICONS` or any other pack. When an upstream dataset lacks a literal match for a semantic meaning, map that meaning to the **semantically or graphically closest icon from that same upstream pack**.

## Choosing a family, style and live rendering parameters

Use **Icons** in the showcase to compare the 15 families and tune their rendering parameters at `14px`, `16px`, `20px` and `24px`.
Under the sizes it says whether the family drew its icons for that size or resizes another drawing.
**Themes → Customize → Icons & sound** also exposes every style, corner, drawing and live rendering
setting supported by the selected family. The first value in each column is the default. Copy the setup from the showcase
or use `sigrid-catalog --packs` to inspect available entries and settings.

| Family | ID | Export | Styles | Corners | Drawn for | Live `IconProvider` settings | Technical sheet |
|---|---|---|---|---|---|---|---|
| Dreamdiver | `dreamdiver` | `DREAMDIVER_ICONS` | Default | Fixed | 24px | `strokeWidth`, `cap`, `join` | [Specification](dreamdiver.md) |
| Lucide | `lucide` | `LUCIDE_ICONS` | Default | Fixed | 24px | `strokeWidth`, `cap`, `join` | [Specification](lucide.md) |
| Tabler | `tabler` | `TABLER_ICONS` | regular, filled | Fixed | 24px | `strokeWidth`, `cap`, `join` | [Specification](tabler.md) |
| Phosphor | `phosphor` | `PHOSPHOR_ICONS` | regular, filled, thin, light, bold, duotone | Fixed | 256px | `secondaryOpacity`, `secondaryTone` | [Specification](phosphor.md) |
| Hugeicons | `hugeicons` | `HUGEICONS` | Default | Fixed | 24px | `strokeWidth`, `cap`, `join` | [Specification](hugeicons.md) |
| Remix Icon | `remix` | `REMIX_ICONS` | line, filled | Fixed | 24px | — | [Specification](remix.md) |
| Carbon | `carbon` | `CARBON_ICONS` | regular, filled | Fixed | 32px; 16, 20 and 24px for some icons | — | [Specification](carbon.md) |
| coolicons | `coolicons` | `COOLICONS` | line, filled, duotone, duocolor, bulk | sharp, regular, round | 24px | `strokeWidth`, `cap`, `join`, `secondaryOpacity`, `secondaryTone` | [Native styles](variants.md) |
| Keyline | `keyline` | `KEYLINE_ICONS` | stroke, filled, two-tone, duotone | sharp, round | 24px | `strokeWidth`, `cap`, `join`, `secondaryOpacity`, `secondaryTone` | [Native styles](variants.md) |
| TDesign | `tdesign` | `TDESIGN_ICONS` | regular, filled | Fixed | 24px | `strokeWidth`, `cap`, `join` | [Native styles](variants.md) |
| Siemens iX | `siemens-ix` | `SIEMENS_IX_ICONS` | regular, filled | Fixed | 512px | — | [Native styles](variants.md) |
| Iconaut | `iconaut` | `ICONAUT_ICONS` | line, filled, two-tone, duotone | Fixed | 24px | `strokeWidth`, `cap`, `join`, `secondaryOpacity`, `secondaryTone` | [Native styles](variants.md) |
| Fluent UI | `fluent` | `FLUENT_ICONS` | regular, filled | Fixed | 12, 16, 20, 24, 28, 32 and 48px | — | [Native styles](variants.md) |
| MingCute | `mingcute` | `MINGCUTE_ICONS` | regular, filled | Fixed | 24px | — | [Native styles](variants.md) |
| Omakase | `omakase` | `OMAKASE_ICONS` | stroke, filled, bold, two-tone, duotone | round, sharp | 16, 20 and 24px | `strokeWidth`, `cap`, `join`, `secondaryOpacity`, `secondaryTone` | [Native styles](variants.md) |

**Drawn for** is the size, in pixels, a family drew its icons for. A family with one value has one drawing, on a grid of
that many units, and Sigrid resizes it to every size. Omakase, Fluent UI and Carbon drew their icons more than once:
each glyph takes the drawing made for the size it is drawn at, and Omakase's stroke with it, as
[the rule in DESIGN.md](../../DESIGN.md#icons-drawn-for-their-size) says. An app does nothing for it: `<Icon name="home" />` at
16px and `<Icon name="home" className="size-6" />` are two drawings of the same pack. Between two drawings a glyph takes
the smaller one: draw icons at 16 or 20px beside text, since no family has a drawing for 14px.

Use `@acaprino/sigrid/icons-<id>` for the default drawing. Dreamdiver also ships in `@acaprino/sigrid`.
For a different style or corner use `@acaprino/sigrid/icon-variants/<id>-[<corner>-][<grid>-]<style>`.
Include any non-default corner before the style, even when keeping the default style. The export name stays the same.
`<grid>` is Omakase's alone (`16` or `20`): that one drawing, with its stroke, at every size, for an app that draws
every icon at that size and wants a lighter pack.

```tsx
import { IconProvider } from '@acaprino/sigrid'
import { OMAKASE_ICONS } from '@acaprino/sigrid/icon-variants/omakase-sharp-16-two-tone'

<IconProvider
  pack={OMAKASE_ICONS}
  secondaryTone="accent"
  secondaryOpacity={0.45}
>
  <App />
</IconProvider>
```

Live rendering parameters (`IconSettings`: `strokeWidth` 1–2.5px, `cap` `'round' | 'butt' | 'square'`, `join` `'round' | 'miter' | 'bevel'`, `secondaryOpacity` 0.1–0.8, `secondaryTone` `'current' | 'accent' | 'spot' | 'muted'`) can be passed directly on `<IconProvider>`, configured on a theme via `extendTheme(base, { iconSettings })`, or applied imperatively with `applyIconSettings(root, settings)`. Portaled overlays (`Select`, `DropdownMenu`, `Dialog`, `Tooltip`, `CommandPalette`) inherit them automatically, and solid fills (`.bg-primary`, `.bg-accent`, `.bg-destructive`, `.bg-spot`) reset secondary layers to `--on-solid` so contrast always holds.

For just one selected item use `<Icon name="favorite" filled />` with the base pack. A filled request keeps
the family's regular drawing wherever the upstream set has no matching solid variant. See the
[native styles sheet](variants.md) for the mapping and generation process.

**Migration.** The Neo-Tokyo theme now uses sharp coolicons. Replace imports of the retired Neo-Tokyo pack with
`COOLICONS` from `@acaprino/sigrid/icons-coolicons`. For a solid alternative to the retired Xiox pack, use
`PHOSPHOR_ICONS` from `@acaprino/sigrid/icon-variants/phosphor-filled`. Change the pack ID in saved selections too.

## Shared Toolkit Contract (Applies to Every Pack)

Every pack satisfies the same structural, rendering, accessibility, and ADHD-readability invariants defined in [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx), [`src/internal/icon-pack.tsx`](../../src/internal/icon-pack.tsx), and [`src/styles/theme.css`](../../src/styles/theme.css):

### 1. Coverage Contract
- **261 semantic meanings** (`ICON_NAMES` in [`src/icons.tsx`](../../src/icons.tsx)), partitioned into **11 theme areas** (`ICON_CATEGORIES` in [`src/icon-categories.ts`](../../src/icon-categories.ts)): `navigation`, `actions`, `files`, `communication`, `time`, `finance`, `charts`, `development`, `media`, `security`, `lifestyle`.
- **Zero cross-pack fallback (axiom):** Every one of the 15 packs is self-contained and maps **all 261 semantic meanings** from its own set — never importing or falling back to `DREAMDIVER_ICONS` or another pack. Where an upstream dataset has no literal icon for a meaning, pick the semantically or graphically closest icon from **that same upstream dataset**.
- **18 internal chrome glyphs** (`CHROME_GLYPH_NAMES` in [`src/internal/icon-pack.tsx`](../../src/internal/icon-pack.tsx)): `arrowDown`, `arrowRight`, `arrowUp`, `check`, `chevronDown`, `chevronLeft`, `chevronRight`, `chevronUp`, `circle`, `emphasizedCheck`, `fileText`, `gripVertical`, `link`, `mail`, `maximize`, `refresh`, `search`, `textAlignLeft`.
- Every glyph component is created via `svgGlyph()` or `fillGlyph()` so it registers with `isGlyph()` — `Button` uses `isGlyph()` to apply optical leading/trailing padding automatically.

### 2. Rendering & Theme CSS Coupling
- **Standard stroke packs (`data-glyph=""`)**:
  - **A set stays what it is.** Every stroke glyph is drawn with the stroke its author gave it, in units of the 24px grid: `2` for Lucide, Tabler, coolicons, Keyline and TDesign, `1.75` for Iconaut, `1.5` for Hugeicons, `1.35` for Dreamdiver, and for Omakase the one fitted to each drawing (`2.25` on the 16px drawing, `1.8` on the 20px one, `1.5` from 24px, `1.25` from 48px). The glyph writes it in `--glyph-stroke` and `theme.css` reads `stroke-width: var(--local-icon-stroke, var(--font-icon-stroke, var(--glyph-stroke)))`: the toolkit has no stroke of its own, and no measurement that favours another number changes how a set is shown ([DESIGN.md](../../DESIGN.md#icons-drawn-for-their-size)). `sigrid-catalog --packs` and the icon view list each set's stroke.
  - `theme.css` also sets `stroke-linecap: var(--icon-cap, round)` and `stroke-linejoin: var(--icon-join, round)`, **without** `vector-effect: non-scaling-stroke`: a stroke scales with the icon (Lucide's `2` is `~1.33px` at `16px` and `~1.67px` at `20px`), which avoids the half-pixel gray fringe and cramped interiors that `non-scaling-stroke` causes on 96 DPI desktop displays. Buttons render icons at full `opacity-100` (no alpha wash-out).
  - **A stroke the app or the person chooses** replaces the set's own on every stroke icon at once: `<IconProvider strokeWidth={…}>`, `extendTheme(..., { iconSettings: { strokeWidth } })` or `applyFont(root, id, { iconStroke })`. Leave it out to keep each set as drawn. `1.75` is a stroke like any other (it was once the toolkit's own, and a saved `1.75` was read as “no choice”).
  - `MorphIcon` draws its bars with the stroke the active set draws at its size, and with `1.75` beside a set of filled contours, which has no stroke to follow.
  - **How a glyph finds its drawing.** `svgGlyph` and `fillGlyph` take the drawings as `fits` ([`src/internal/glyph.tsx`](../../src/internal/glyph.tsx)). The glyph's size class gives the first guess (`size-4` is 16px), so the first paint and a server render are right wherever nothing else sizes the icon. One shared `ResizeObserver` ([`src/internal/glyph-fit.ts`](../../src/internal/glyph-fit.ts)) then reads the real box, in CSS pixels, and swaps the drawing before the frame is painted: touch scaling (`16px → 20px`) and an icon resized by its container get their own drawing too.
- **Sharp-corner & editorial-cap stroke packs (`data-glyph-sharp=""`, `data-glyph-sharp="square"`, `data-glyph-cap="butt"`)**:
  - Sharp coolicons, sharp Keyline and TDesign stroke glyphs emit `strokeLinecap="butt"`, `strokeLinejoin="miter"`, `strokeMiterlimit={3}`, and `data-glyph-sharp=""`. Sharp Omakase emits `strokeLinecap="square"`, `strokeLinejoin="miter"`, `strokeMiterlimit={3}`, and `data-glyph-sharp="square"`. `theme.css` pins each native cap/join while still letting `IconProvider` (`cap`, `join`) and `applyIconSettings` override them when requested.
  - `Dreamdiver` emits `strokeLinecap="butt"`, `strokeLinejoin="round"`, and `data-glyph-cap="butt"`. `theme.css` pins `svg[data-glyph=""][data-glyph-cap="butt"]` to `stroke-linecap: butt; stroke-linejoin: round;` by default so open terminals stay crisply flat while corners and organic curves stay calm and rounded. All stroke packs take a chosen `--local-icon-stroke` / `--font-icon-stroke` on the 24px grid, and their own stroke without one.
  - Omakase `-off` glyphs with a negative-space slash (`hide`, `offline`, `snooze`, `mute`) render an isolated React `useId()` `<mask>` (`data-glyph-slash-cut=""`) whose gap scales dynamically with the active stroke width, the set's own included (`calc(stroke + 3)` in 24px viewBox units).
- **Multi-layer secondary shapes (`data-glyph-sec="fill" | "stroke" | "both" | "opacity"`)**:
  - Two-tone, duotone, duocolor and bulk styles (`Omakase`, `Phosphor`, `coolicons`, `Keyline`, `Iconaut`) preserve their exact upstream secondary opacity and `currentColor` by default, while responding dynamically to `secondaryOpacity` and `secondaryTone` (`'current' | 'accent' | 'spot' | 'muted'`) from `IconProvider` or `applyIconSettings`.
- **Solid-accent stroke rule (`solidFillNoStroke: true`)**:
  - Used by `Dreamdiver`. Any child node with `fill: "currentColor"` and no explicit `stroke` receives `stroke: "none"` automatically so crisp focal dots (`r = 0.9..1.8`) render cleanly without stroke-width bloat.
- **Filled-contour & carved packs (`data-glyph="fill"`)**:
  - Siemens iX, Fluent UI, MingCute, Phosphor, Carbon and Remix render with `fill="currentColor"` and `stroke="none"`. They bypass `stroke-width` and `non-scaling-stroke` overrides so pre-baked contours and `evenodd` cutouts never distort. Fluent UI and Carbon change `viewBox` with the drawing (`0 0 16 16` at 16px), and Omakase's filled style takes its heavier contour at 16px.
- **Emphasized check (`data-glyph="emphasis"` / `"fill-emphasis"`)**:
  - Reserved exclusively for `emphasizedCheck` (selected choices and completion marks, R6). Stroke packs render at `strokeWidth={2.5}` unaffected by the `data-glyph=""` override and fill packs mark the check with `fill-emphasis`.
- **Coarse-pointer touch scaling**:
  - Both `svg[data-glyph=""]` and `svg[data-glyph="fill"]` step up `1.25×` under `@media (pointer: coarse)` and `[data-touch-text]` (`16px → 20px`, `14px → 17.5px`), matching the 16px coarse-pointer body text, and a family with a 20px drawing uses it there, without altering fixed-mark icons (`--glyph-step: 1`).

### 3. Automatic RTL Mirroring
`theme.css` automatically mirrors these **13 directional semantic icons** (`scale: -1 1`) inside `:dir(rtl)`:
`back`, `forward`, `reply`, `replyAll`, `undo`, `redo`, `send`, `external`, `signOut`, `moveLeft`, `moveRight`, `sidebarClose`, `sidebarOpen`.

When drawing any of these 13 icons, orient them strictly for **LTR** reading (left-to-right progress, forward right, back left) and avoid embedding non-mirrorable Latin letters or digits inside them.

Never add an `rtl:` flip to one of these names: the two cancel out and the arrow points the wrong way. `chevron` is not in the list, because it turns a quarter when its group opens. Its call site mirrors it with `rtl:-scale-x-100`, only while it points sideways (`open ? 'rotate-90' : 'rtl:-scale-x-100'`). The same class goes on the chrome glyphs that point left or right.

### 4. Shared-Skeleton State Families (ADHD Recognition Rule)
Icons that represent states or paired directions of the **same concept** MUST reuse identical base coordinates within each pack so only the semantic delta changes across UI transitions:

| Family | Required Shared-Skeleton Icons |
|---|---|
| Chevrons | `back`, `chevron`, `chevronDown`, `chevronUp` |
| Arrows | `moveUp`, `moveDown`, `moveLeft`, `moveRight` |
| Magnifier | `search`, `zoomIn`, `zoomOut` |
| Sidebar | `sidebarClose`, `sidebarOpen` |
| Auth doorway | `signIn`, `signOut` |
| Folder | `folder`, `folderOpen`, `newFolder`, `move` |
| Filter | `filter`, `clearFilter` |
| Transfer | `download`, `upload` |
| History / turns | `undo` ↔ `redo`, `rotate-left` ↔ `rotate-right` |
| Mail arrows | `reply`, `replyAll`, `forward` |
| People | `account`, `profile`, `addUser`, `verifiedUser`, `contacts` |
| Calendar | `date`, `addDate`, `dateTime`, `calendarDays`, `calendarRange` |
| Time & clocks | `clock`, `history`, `alarm`, `snooze`, `timer` |
| Visibility & audio | `show` / `hide`, `volume` / `mute` |
| Tags & files | `tag` / `labels`, `file` / `fileText` |
| Trends & reactions | `trendUp` / `trendDown`, `thumbUp` / `thumbDown` |

## Cross-Pack Visual Audit Lessons (14px Legibility & Expansion Rules)

These empirical rules come from full Chromium `getBBox()` + pixel-density audits and `40px`/`16px`/`14px` light/dark contact-sheet inspections. Apply them whenever adding or revising icons:

1. **Verify real `getBBox()` in Chromium — never trust endpoint math alone:** SVG elliptical arcs (`A rx ry`) silently auto-scale their radius whenever the chord length exceeds `2r`, and curved cloud puffs / domes / signal waves often bulge `0.2–1.5` units past their endpoints (`offline`, `service`, `gateway`, `bug`). Always measure the rendered SVG bounding box against the pack's native viewBox and Dreamdiver's `2..22` safe box on its 24px grid.
2. **Differentiate near-synonym pairs by outer structure, not fragile micro-details:** At `14px` on 100% DPI screens, subtle inner tweaks vanish. Every pack must keep these four pairs unmistakably distinct:
   - `file` (blank sheet + folded corner only) vs `fileText` (3 horizontal text lines).
   - `column` (cards with explicit header bars or carved card windows) vs `pause` (bare vertical bars).
   - `windowMaximize` (window frame with explicit titlebar separator or heavier solid header) vs `stop` (bare square).
   - `all` (stepped/varied line lengths) vs `bulletList` (uniform lines with distinct bullet markers).
3. **Prefer 3 generous bars/pillars over 4 cramped ones:** Parallel shapes (`attach` paperclip legs, `bank` pillars, `cutlery` fork prongs, `animations` filmstrip tracks) blur into solid mud at `14px` when pitch drops below `2.6–3.2` units in stroke packs or when negative channels drop below `1.6–2.0` units in fill packs. Use 3 columns in `bank` (`5.2–5.5` unit pitch) and open paperclip leg channels (`≥ 3.2` units in stroke packs, `≥ 2.0` units for solid silhouettes).
4. **Copy shared-skeleton coordinates verbatim across state siblings:** Never redraw a sibling by eye. Lock exact base coordinates across `search`/`zoomIn`/`zoomOut` (same lens shape, center, radius, handle), `date`/`addDate`/`dateTime` (same frame, header, rings), `account`/`addUser`/`contacts`/`profile`/`verifiedUser` (all 4 secondary people icons share identical shifted primary head/shoulder coordinates), `show`/`hide` (identical outer eye contour), and 4-way directional sets (`chevron*`, `move*`) optically centered within `±0.3` units of `(12, 12)`.
5. **Audit at `40px`, `16px`, and `14px` in both themes at 100% (96 DPI) with Sigrid's real CSS:** Always inspect new glyphs with Sigrid's `theme.css` active (the set's own stroke on the 24px grid, `data-glyph-sharp`, full `opacity-100` inside buttons) on a 1× display as well as HiDPI — `14px` and `16px` desktop rows expose subpixel softness, collapsed gaps, and hollow micro-dot fade-out that stay invisible at `40px` or `2×`.

## Adding a New Semantic Icon

Whenever a genuine missing function requires a new `IconName`:

1. Search first (`npm exec --no -- sigrid-catalog --search-icons "<meaning>"`) to verify no existing meaning covers it.
2. Add the name to `ICON_NAMES` in [`src/icons.tsx`](../../src/icons.tsx) and assign it to one of the 11 areas in [`src/icon-categories.ts`](../../src/icon-categories.ts) plus EN/IT search terms in [`bin/icon-terms.mjs`](../../bin/icon-terms.mjs).
3. Draw the glyph in Dreamdiver on its `2..22` grid. Map the exact or closest native equivalent in every upstream pack, including the [generated styles](variants.md).
4. Visually inspect the new glyph across **all 15 packs** at `14px`, `16px`, `20px`, and `24px` in light and dark mode on the showcase (`npm run showcase` → `?view=icons`). Verify that every pack renders exclusively its own native grammar with zero cross-pack fallback.
5. Run verification: `npm run agents`, `npm run typecheck`, `npm run typecheck:test`, `npm run showcase:typecheck`, `npm run build`, `npm run test:unit`.
