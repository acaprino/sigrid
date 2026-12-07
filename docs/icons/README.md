# Sigrid Icon Packs — Technical Specifications

Every Sigrid app chooses **one** official icon pack once at its root with `<IconProvider pack={…}>` (defaulting to `SIGRID_ICONS`). Apps never mix icons from different sets, never import raw SVGs for interface chrome, and never expose a user picker for icon packs.

This directory contains the canonical **technical specification sheet** for each of Sigrid's **10 official icon packs** — its exact rendering contract, visual DNA, distinctive geometric signatures, authoring guidelines, gold-standard reference glyphs, and consistency checklists — so any maintainer, designer, or coding agent can reproduce, review, or extend every pack without losing coherence or visual feel.

## The 10 Official Packs

### Sigrid Family (Default & Original Packs)

| Pack | ID | Import | Model | Grid / ViewBox | Native Stroke / Cap / Join | DOM Markers | Bundle Size | Spec Sheet |
|---|---|---|---|---|---|---|---|---|
| **SigridIcons** *(default)* | `sigrid` | `SIGRID_ICONS` (`@acaprino/sigrid`) | Outline stroke (MynaUI + 36 originals) | `24×24` (`3..21`–`4..20`) | `1.5` theme (`2` fallback) · `round` / `round` | `data-glyph=""` | Built-in | [sigrid.md](sigrid.md) |
| **Oni / Bungie** | `oni` | `ONI_ICONS` (`@acaprino/sigrid/icons-oni`) | Sharp miter outline + 1 solid focal core | `24×24` (`2.5..21.5`) | `1.4` native (`1.5` theme) · `butt` / `miter` (3) | `data-glyph=""` + `data-glyph-sharp=""` | `41.6 KB` | [oni.md](oni.md) |
| **Neo-Tokyo** | `neotokyo` | `NEOTOKYO_ICONS` (`@acaprino/sigrid/icons-neotokyo`) | Slender rounded editorial outline + subtle chamfer | `24×24` (`3..21`) | `1.3` native (`1.5` theme) · `round` / `round` | `data-glyph=""` | `36.7 KB` | [neotokyo.md](neotokyo.md) |
| **Section 9** | `section9` | `SECTION9_ICONS` (`@acaprino/sigrid/icons-section9`) | Pure sharp HUD outline + 45° chamfers & gaps | `24×24` (`2.5..21.5`) | `1.5` native · `butt` / `miter` (3) | `data-glyph=""` + `data-glyph-sharp=""` | `33.3 KB` | [section9.md](section9.md) |
| **Intaglio** | `intaglio` | `INTAGLIO_ICONS` (`@acaprino/sigrid/icons-intaglio`) | Solid silhouette + `evenodd` negative-space cuts | `24×24` (`3..21`) | Filled (`fill="currentColor"`, `stroke="none"`) | `data-glyph="fill"` | `39.8 KB` | [intaglio.md](intaglio.md) |

### Shadcn-Aligned Upstream Packs

| Pack | ID | Import | Model | Grid / ViewBox | Native Stroke / Cap / Join | DOM Markers | Bundle Size | Spec Sheet |
|---|---|---|---|---|---|---|---|---|
| **Lucide** | `lucide` | `LUCIDE_ICONS` (`@acaprino/sigrid/icons-lucide`) | Upstream 24px outline (`lucide-static` 1.88.0) | `24×24` (`2..22`) | `2` upstream (`1.5` theme) · `round` / `round` | `data-glyph=""` | `36.4 KB` | [lucide.md](lucide.md) |
| **Tabler** | `tabler` | `TABLER_ICONS` (`@acaprino/sigrid/icons-tabler`) | Upstream 24px outline (`@tabler/icons` 3.55.0) | `24×24` (`3..21`) | `2` upstream (`1.5` theme) · `round` / `round` | `data-glyph=""` | `36.0 KB` | [tabler.md](tabler.md) |
| **Phosphor** | `phosphor` | `PHOSPHOR_ICONS` (`@acaprino/sigrid/icons-phosphor`) | Upstream filled contour (`@phosphor-icons/core` 2.1.1) | `256×256` (`16..240`) | Filled contour (`regular` + `bold` check) | `data-glyph="fill"` | `69.6 KB` | [phosphor.md](phosphor.md) |
| **Hugeicons** | `hugeicons` | `HUGEICONS` (`@acaprino/sigrid/icons-hugeicons`) | Upstream 24px superellipse outline (`@hugeicons/core-free-icons` 4.4.0) | `24×24` (`2..22`) | `1.5`–`2` upstream (`1.5` theme) · `round` / `round` | `data-glyph=""` | `102.6 KB` | [hugeicons.md](hugeicons.md) |
| **Remix Icon** | `remix` | `REMIX_ICONS` (`@acaprino/sigrid/icons-remix`) | Upstream filled line contour (`remixicon` 4.9.1) | `24×24` (`2..22`) | Filled contour (`line` + `check-fill`) | `data-glyph="fill"` | `82.2 KB` | [remix.md](remix.md) |

## Shared Toolkit Contract (Applies to Every Pack)

Every pack satisfies the same structural, rendering, accessibility, and ADHD-readability invariants defined in [`src/internal/glyph.tsx`](../../src/internal/glyph.tsx), [`src/internal/icon-pack.tsx`](../../src/internal/icon-pack.tsx), and [`src/styles/theme.css`](../../src/styles/theme.css):

### 1. Coverage Contract
- **163 semantic meanings** (`ICON_NAMES` in [`src/icons.tsx`](../../src/icons.tsx)), partitioned into **11 theme areas** (`ICON_CATEGORIES` in [`src/icon-categories.ts`](../../src/icon-categories.ts)): `navigation`, `actions`, `files`, `communication`, `time`, `finance`, `charts`, `development`, `media`, `security`, `lifestyle`.
- **18 internal chrome glyphs** (`CHROME_GLYPH_NAMES` in [`src/internal/icon-pack.tsx`](../../src/internal/icon-pack.tsx)): `arrowDown`, `arrowRight`, `arrowUp`, `check`, `chevronDown`, `chevronLeft`, `chevronRight`, `chevronUp`, `circle`, `emphasizedCheck`, `fileText`, `gripVertical`, `link`, `mail`, `maximize`, `refresh`, `search`, `textAlignLeft`.
- Every glyph component is created via `glyph()`, `svgGlyph()`, or `fillGlyph()` so it registers with `isGlyph()` — `Button` uses `isGlyph()` to apply optical leading/trailing padding automatically.

### 2. Rendering & Theme CSS Coupling
- **Standard stroke packs (`data-glyph=""`)**:
  - `theme.css` sets `stroke-width: var(--font-icon-stroke, var(--icon-stroke, 1.5))`, `stroke-linecap: var(--icon-cap, round)`, `stroke-linejoin: var(--icon-join, round)`, and `vector-effect: non-scaling-stroke` on every child primitive (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`).
  - Because `non-scaling-stroke` holds stroke thickness steady across rendered sizes (`14px` dense rows, `16px` standard controls, `20px` coarse-pointer touch, `24px` previews), an app can tune the shared stroke once via `applyFont(root, id, { iconStroke })` to pair optically with its typeface.
- **Sharp-corner stroke packs (`data-glyph=""` + `data-glyph-sharp=""`)**:
  - `Oni` and `Section 9` emit `strokeLinecap="butt"`, `strokeLinejoin="miter"`, `strokeMiterlimit={3}`, and `data-glyph-sharp=""`.
  - `theme.css` pins `svg[data-glyph=""][data-glyph-sharp=""]` to `stroke-linecap: butt; stroke-linejoin: miter;` so theme defaults never round off their 45°/90° edges, while still inheriting `--font-icon-stroke` and `non-scaling-stroke`.
- **Solid-accent stroke rule (`solidFillNoStroke: true`)**:
  - Used by `Oni`. Any child node with `fill: "currentColor"` and no explicit `stroke` receives `stroke: "none"` automatically so the solid focal element renders crisp without stroke-width bloat.
- **Filled-contour & carved packs (`data-glyph="fill"`)**:
  - `Intaglio`, `Phosphor`, and `Remix` render with `fill="currentColor"` and `stroke="none"`. They bypass `stroke-width` and `non-scaling-stroke` overrides so pre-baked contours and `evenodd` cutouts never distort.
- **Emphasized check (`data-glyph="emphasis"` / `"fill-emphasis"`)**:
  - Reserved exclusively for `emphasizedCheck` (selected choices and completion marks, R6). Stroke packs render at `strokeWidth={2.5}` unaffected by the `data-glyph=""` override; fill packs supply a dedicated heavier glyph (`IntaglioEmphasizedCheck`, `PhosphorEmphasizedCheck` from `bold/check-bold`, `RemixCheckFill`).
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
| Calendar | `date`, `addDate`, `dateTime` |
| Visibility & audio | `show` / `hide`, `volume` / `mute` |
| Tags & files | `tag` / `labels`, `file` / `fileText` |
| Trends & reactions | `trendUp` / `trendDown`, `thumbUp` / `thumbDown` |

## Adding a New Semantic Icon Across All 10 Packs

Whenever a genuine missing function requires a new `IconName`:

1. Search first (`npx --no sigrid-catalog --search-icons "<meaning>"`) to verify no existing meaning covers it.
2. Add the name to `ICON_NAMES` in [`src/icons.tsx`](../../src/icons.tsx) and assign it to one of the 11 areas in [`src/icon-categories.ts`](../../src/icon-categories.ts) plus EN/IT search terms in [`bin/icon-search.mjs`](../../bin/icon-search.mjs).
3. Author or extract the glyph for **all 10 packs**, following each pack's technical specification sheet in this folder:
   - **Original packs** (`oni`, `neotokyo`, `section9`, `intaglio`): draw from scratch strictly obeying that pack's grid, angle/curve system, fill budget, and reference patterns.
   - **Default pack** (`sigrid`): select from bundled MynaUI outline SVGs first; if absent, draw an original and save both the standalone `.svg` and its path in `src/internal/SigridIcons/index.tsx`.
   - **Shadcn upstream packs** (`lucide`, `tabler`, `phosphor`, `hugeicons`, `remix`): extract verbatim geometry from the pinned upstream version documented in [component-provenance.md](../component-provenance.md) and [`THIRD_PARTY.md`](../../THIRD_PARTY.md).
4. Visually inspect the new glyph across all 10 packs at `14px`, `16px`, `20px`, and `24px` in light and dark mode on the showcase (`npm run showcase` → `?view=icons`).
5. Run verification: `npm run agents`, `npm run typecheck`, `npm run typecheck:test`, `npm run showcase:typecheck`, `npm run build`, `npm run test:unit`.
