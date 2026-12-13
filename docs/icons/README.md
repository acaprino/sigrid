# Sigrid Icon Packs — Technical Specifications

Every Sigrid app chooses **one** official icon pack once at its root with `<IconProvider pack={…}>` (defaulting to `DREAMDIVER_ICONS`). Apps never mix icons from different sets, never import raw SVGs for interface chrome, and never expose a user picker for icon packs.

> **Axiom — No cross-pack fallback (owner's rule of 2026-12-08):** Once an app chooses icon pack X, **every** icon in `ICON_NAMES` and every chrome glyph in `CHROME_GLYPH_NAMES` MUST come from pack X itself. Packs NEVER fall back to `DREAMDIVER_ICONS` or any other pack. When an upstream dataset lacks a literal match for a semantic meaning, map that meaning to the **semantically or graphically closest icon from that same upstream pack**.

This directory contains the canonical **technical specification sheet** for each of Sigrid's **9 official icon packs** — its exact rendering contract, visual DNA, distinctive geometric signatures, authoring guidelines, gold-standard reference glyphs, and consistency checklists — so any maintainer, designer, or coding agent can reproduce, review, or extend every pack without losing coherence or visual feel.

## The 9 Official Packs

### Sigrid Original Packs (Default & Custom Packs)

| Pack | ID | Import | Model | Grid / ViewBox | Native Stroke / Cap / Join | DOM Markers | Bundle Size | Spec Sheet |
|---|---|---|---|---|---|---|---|---|
| **Dreamdiver** *(default)* | `dreamdiver` | `DREAMDIVER_ICONS` (`@acaprino/sigrid` or `/icons-dreamdiver`) | Quiet editorial outline + `butt` caps & focal dots | `24×24` (`2..22`) | `1.35` native (`1.5` theme) · `butt` / `round` | `data-glyph=""` + `data-glyph-cap="butt"` | Built-in | [dreamdiver.md](dreamdiver.md) |
| **Neo-Tokyo** | `neotokyo` | `NEOTOKYO_ICONS` (`@acaprino/sigrid/icons-neotokyo`) | Pure sharp HUD outline + 45° chamfers & gaps | `24×24` (`2..22`) | `1.5` native · `butt` / `miter` (3) | `data-glyph=""` + `data-glyph-sharp=""` | `58.6 KB` | [neotokyo.md](neotokyo.md) |
| **Xiox** | `xiox` | `XIOX_ICONS` (`@acaprino/sigrid/icons-xiox`) | Solid silhouette + `evenodd` negative-space cuts | `24×24` (`2..22`) | Filled (`fill="currentColor"`, `stroke="none"`) | `data-glyph="fill"` | `72.3 KB` | [xiox.md](xiox.md) |

### Upstream Packs

| Pack | ID | Import | Model | Grid / ViewBox | Native Stroke / Cap / Join | DOM Markers | Bundle Size | Spec Sheet |
|---|---|---|---|---|---|---|---|---|
| **Lucide** | `lucide` | `LUCIDE_ICONS` (`@acaprino/sigrid/icons-lucide`) | Upstream 24px outline (`lucide-static` 1.88.0) | `24×24` (`2..22`) | `2` upstream (`1.5` theme) · `round` / `round` | `data-glyph=""` | `63.8 KB` | [lucide.md](lucide.md) |
| **Tabler** | `tabler` | `TABLER_ICONS` (`@acaprino/sigrid/icons-tabler`) | Upstream 24px outline (`@tabler/icons` 3.55.0) | `24×24` (`3..21`) | `2` upstream (`1.5` theme) · `round` / `round` | `data-glyph=""` | `62.0 KB` | [tabler.md](tabler.md) |
| **Phosphor** | `phosphor` | `PHOSPHOR_ICONS` (`@acaprino/sigrid/icons-phosphor`) | Upstream filled contour (`@phosphor-icons/core` 2.1.1) | `256×256` (`16..240`) | Filled contour (`regular` + `bold` check) | `data-glyph="fill"` | `121.7 KB` | [phosphor.md](phosphor.md) |
| **Hugeicons** | `hugeicons` | `HUGEICONS` (`@acaprino/sigrid/icons-hugeicons`) | Upstream 24px superellipse outline (`@hugeicons/core-free-icons` 4.4.0) | `24×24` (`2..22`) | `1.5`–`2` upstream (`1.5` theme) · `round` / `round` | `data-glyph=""` | `171.9 KB` | [hugeicons.md](hugeicons.md) |
| **Carbon** | `carbon` | `CARBON_ICONS` (`@acaprino/sigrid/icons-carbon`) | IBM Carbon (`@carbon/icons` 11.92.0) | `32×32` | Filled contour | `data-glyph="fill"` | `101.4 KB` | [carbon.md](carbon.md) |
| **Remix Icon** | `remix` | `REMIX_ICONS` (`@acaprino/sigrid/icons-remix`) | Upstream filled line contour (`remixicon` 4.9.1) | `24×24` (`2..22`) | Filled contour (`line` + `check-fill`) | `data-glyph="fill"` | `139.8 KB` | [remix.md](remix.md) |

## Shared Toolkit Contract (Applies to Every Pack)

Every pack satisfies the same structural, rendering, accessibility, and ADHD-readability invariants defined in [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx), [`src/internal/icon-pack.tsx`](../../src/internal/icon-pack.tsx), and [`src/styles/theme.css`](../../src/styles/theme.css):

### 1. Coverage Contract
- **261 semantic meanings** (`ICON_NAMES` in [`src/icons.tsx`](../../src/icons.tsx)), partitioned into **11 theme areas** (`ICON_CATEGORIES` in [`src/icon-categories.ts`](../../src/icon-categories.ts)): `navigation`, `actions`, `files`, `communication`, `time`, `finance`, `charts`, `development`, `media`, `security`, `lifestyle`.
- **Zero cross-pack fallback (axiom):** Every one of the 9 packs is self-contained and maps **all 261 semantic meanings** from its own set — never importing or falling back to `DREAMDIVER_ICONS` or another pack. Where an upstream dataset has no literal icon for a meaning, pick the semantically or graphically closest icon from **that same upstream dataset**.
- **18 internal chrome glyphs** (`CHROME_GLYPH_NAMES` in [`src/internal/icon-pack.tsx`](../../src/internal/icon-pack.tsx)): `arrowDown`, `arrowRight`, `arrowUp`, `check`, `chevronDown`, `chevronLeft`, `chevronRight`, `chevronUp`, `circle`, `emphasizedCheck`, `fileText`, `gripVertical`, `link`, `mail`, `maximize`, `refresh`, `search`, `textAlignLeft`.
- Every glyph component is created via `svgGlyph()` or `fillGlyph()` so it registers with `isGlyph()` — `Button` uses `isGlyph()` to apply optical leading/trailing padding automatically.

### 2. Rendering & Theme CSS Coupling
- **Standard stroke packs (`data-glyph=""`)**:
  - `theme.css` sets `stroke-width: var(--font-icon-stroke, var(--icon-stroke, 1.5))`, `stroke-linecap: var(--icon-cap, round)`, `stroke-linejoin: var(--icon-join, round)`, and `vector-effect: non-scaling-stroke` on every child primitive (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`).
  - Because `non-scaling-stroke` holds stroke thickness steady across rendered sizes (`14px` dense rows, `16px` standard controls, `20px` coarse-pointer touch, `24px` previews), an app can tune the shared stroke once via `applyFont(root, id, { iconStroke })` to pair optically with its typeface.
- **Sharp-corner & editorial-cap stroke packs (`data-glyph-sharp=""`, `data-glyph-cap="butt"`)**:
  - `Neo-Tokyo` emits `strokeLinecap="butt"`, `strokeLinejoin="miter"`, `strokeMiterlimit={3}`, and `data-glyph-sharp=""`. `theme.css` pins `svg[data-glyph=""][data-glyph-sharp=""]` to `stroke-linecap: butt; stroke-linejoin: miter;` so theme defaults never round off its 45°/90° edges.
  - `Dreamdiver` emits `strokeLinecap="butt"`, `strokeLinejoin="round"`, and `data-glyph-cap="butt"`. `theme.css` pins `svg[data-glyph=""][data-glyph-cap="butt"]` to `stroke-linecap: butt; stroke-linejoin: round;` so open terminals stay crisply flat while corners and organic curves stay calm and rounded. Both still inherit `--font-icon-stroke` and `non-scaling-stroke`.
- **Solid-accent stroke rule (`solidFillNoStroke: true`)**:
  - Used by `Dreamdiver`. Any child node with `fill: "currentColor"` and no explicit `stroke` receives `stroke: "none"` automatically so crisp focal dots (`r = 0.9..1.8`) render cleanly without stroke-width bloat.
- **Filled-contour & carved packs (`data-glyph="fill"`)**:
  - `Xiox`, `Phosphor`, `Carbon` and `Remix` render with `fill="currentColor"` and `stroke="none"`. They bypass `stroke-width` and `non-scaling-stroke` overrides so pre-baked contours and `evenodd` cutouts never distort.
- **Emphasized check (`data-glyph="emphasis"` / `"fill-emphasis"`)**:
  - Reserved exclusively for `emphasizedCheck` (selected choices and completion marks, R6). Stroke packs render at `strokeWidth={2.5}` unaffected by the `data-glyph=""` override; fill packs supply a dedicated heavier glyph (`XioxEmphasizedCheck`, `PhosphorEmphasizedCheck` from `bold/check-bold`, `RemixCheckFill`, `CarbonEmphasizedCheck`).
- **Coarse-pointer touch scaling**:
  - Both `svg[data-glyph=""]` and `svg[data-glyph="fill"]` step up `1.25×` under `@media (pointer: coarse)` and `[data-touch-text]` (`16px → 20px`, `14px → 17.5px`), matching the 16px coarse-pointer body text without altering fixed-mark icons (`--glyph-step: 1`).

### 3. Automatic RTL Mirroring
`theme.css` automatically mirrors these **13 directional semantic icons** (`scale: -1 1`) inside `:dir(rtl)`:
`back`, `forward`, `reply`, `replyAll`, `undo`, `redo`, `send`, `external`, `signOut`, `moveLeft`, `moveRight`, `sidebarClose`, `sidebarOpen`.

When drawing any of these 13 icons, orient them strictly for **LTR** reading (left-to-right progress, forward right, back left) and avoid embedding non-mirrorable Latin letters or digits inside them.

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

These empirical rules come from full Chromium `getBBox()` + pixel-density audits and `40px`/`16px`/`14px` light/dark contact-sheet inspections across all 4 original packs (680 glyphs). Apply them whenever adding or revising icons:

1. **Verify real `getBBox()` in Chromium — never trust endpoint math alone:** SVG elliptical arcs (`A rx ry`) silently auto-scale their radius whenever the chord length exceeds `2r`, and curved cloud puffs / domes / signal waves often bulge `0.2–1.5` units past their endpoints (`offline`, `service`, `gateway`, `bug`). Always measure the rendered SVG bounding box against the `2..22` safe box used across all three original packs (`Dreamdiver`, `Neo-Tokyo`, `Xiox`) to match Lucide and upstream sets optically.
2. **Differentiate near-synonym pairs by outer structure, not fragile micro-details:** At `14px` on 100% DPI screens, subtle inner tweaks vanish. Every pack must keep these four pairs unmistakably distinct:
   - `file` (blank sheet + folded corner only) vs `fileText` (3 horizontal text lines).
   - `column` (cards with explicit header bars or carved card windows) vs `pause` (bare vertical bars).
   - `windowMaximize` (window frame with explicit titlebar separator or heavier solid header) vs `stop` (bare square).
   - `all` (stepped/varied line lengths) vs `bulletList` (uniform lines with distinct bullet markers).
3. **Prefer 3 generous bars/pillars over 4 cramped ones:** Parallel shapes (`attach` paperclip legs, `bank` pillars, `cutlery` fork prongs, `animations` filmstrip tracks) blur into solid mud at `14px` when pitch drops below `2.6–3.2` units in stroke packs or when negative channels drop below `1.6–2.0` units in fill packs. Use 3 columns in `bank` (`5.2–5.5` unit pitch) and open paperclip leg channels (`≥ 3.2` units in stroke packs, `≥ 2.0` units in `Xiox`).
4. **Copy shared-skeleton coordinates verbatim across state siblings:** Never redraw a sibling by eye. Lock exact base coordinates across `search`/`zoomIn`/`zoomOut` (same lens shape, center, radius, handle), `date`/`addDate`/`dateTime` (same frame, header, rings), `account`/`addUser`/`contacts`/`profile`/`verifiedUser` (all 4 secondary people icons share identical shifted primary head/shoulder coordinates), `show`/`hide` (identical outer eye contour), and 4-way directional sets (`chevron*`, `move*`) optically centered within `±0.3` units of `(12, 12)`.
5. **Audit at `40px`, `16px`, and `14px` in both themes with Sigrid's real CSS:** Always inspect new glyphs with Sigrid's `theme.css` active (`vector-effect: non-scaling-stroke`, `stroke-width: 1.5`, `data-glyph-sharp`) — `14px` dense rows and dark surfaces expose stroke bloat, collapsed gaps, and hollow micro-dot fade-out that look invisible at `40px`.

## Adding a New Semantic Icon

Whenever a genuine missing function requires a new `IconName`:

1. Search first (`npm exec --no -- sigrid-catalog --search-icons "<meaning>"`) to verify no existing meaning covers it.
2. Add the name to `ICON_NAMES` in [`src/icons.tsx`](../../src/icons.tsx) and assign it to one of the 11 areas in [`src/icon-categories.ts`](../../src/icon-categories.ts) plus EN/IT search terms in [`bin/icon-terms.mjs`](../../bin/icon-terms.mjs).
3. Draw the glyph in the **three original packs** (`dreamdiver` default, `neotokyo`, `xiox`), following each pack's `2..22` grid, angle and curve rules, and fill budget — **and** map it in all **five upstream packs** (`lucide`, `tabler`, `phosphor`, `hugeicons`, `remix`) using their pinned dataset's exact match or, if absent upstream, the semantically or graphically closest glyph from **that same upstream pack** (never falling back to `DREAMDIVER_ICONS`).
4. Visually inspect the new glyph across **all 9 packs** at `14px`, `16px`, `20px`, and `24px` in light and dark mode on the showcase (`npm run showcase` → `?view=icons`). Verify that every pack renders exclusively its own native grammar with zero cross-pack fallback.
5. Run verification: `npm run agents`, `npm run typecheck`, `npm run typecheck:test`, `npm run showcase:typecheck`, `npm run build`, `npm run test:unit`.
