# Extending `SIGRID_GENERATIVE` and `Chat` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend Sigrid's streaming generative UI (`@acaprino/sigrid/generative`) and `Chat` Markdown diagram pipeline (`@acaprino/sigrid/graph`) with multi-choice and typed form inputs, 5 structured content/layout parts, 3 additional opt-in chart adapters, an opt-in `Diagram` generative adapter, and zoom/export/source controls on `diagramPlugin`. (Cross-surface catalog union fixes, docs, AI skills, showcase, and E2E sweeps are consolidated in `docs/superpowers/plans/2026-12-28-chat-docs-catalog-skills-showcase.md` after Block 2 so shared files are updated once without churn.)

**Architecture:** All new core generative parts compose existing Sigrid primitives and components inside `src/assemblies/generative-form.tsx` and `src/assemblies/generative-preset.tsx` with schema/normalization checks in `src/internal/generative-lang.ts` (zero React/DOM imports in `/generative/core`). Heavy visualization adapters (`ComboChart`, `Treemap`, `Heatmap`, `Diagram`) stay opt-in via component injection (`createGenerativeCharts`, `createGenerativeDiagrams`) using `import type` only, preserving `@acaprino/sigrid/generative` bundle isolation. `diagramPlugin` gains zero-dependency zoom, source toggle, and SVG/PNG export via `createDiagramPlugin` without pulling React Flow or requiring `graph.css` unless an app opts into interactive graph exploration.

**Tech Stack:** TypeScript 5.9, React 19, Vite 8, Ark UI, Tailwind CSS 4, Vitest + Testing Library, Playwright E2E, `scripts/agents.mjs` catalogue generator.

**Spec:** Conversation decisions (2026-12-28, Block 1) + existing toolkit contracts in `AGENTS.md`, `DESIGN.md`, `docs/ai-documents.md`, `docs/diagrams.md`, `test/layers.test.ts`, and `maintainers/testing.md`.

## Global Constraints

- Follow `AGENTS.md` Mandatory Coherence Review and Cross-page Coherence: update code, `src/words.tsx` + `src/words-it.ts` (EN + IT), JSDoc, `agents/catalog.json`, docs, agent skills, showcase, bench, and Playwright specs together.
- Layer contract (`test/layers.test.ts`): `src/generative/core.ts` imports only pure `.ts` modules; `src/generative.ts` and core entries must have zero static imports of `recharts`, `@xyflow/*`, `@dagrejs/*`, `motion`, or optional icon packs.
- Design rules (`DESIGN.md`, R3/R4/R14 + ADHD-first): at most one solid primary per standalone panel and zero solid primaries inline inside `Chat`; never stack raised surfaces (`bg-raised shadow-xs`); compact >5 choices to avoid working-memory overload; never treat `0` or `false` as missing values.
- `diagramPlugin` default path must remain usable without `@acaprino/sigrid/graph.css` and without React Flow; interactive graph exploration is opt-in.
- Local build/test rule (`Builds and CI`): do not run local compilers, bundlers, or test runners (`tsc`, `vitest`, `playwright`, `npm run build`) unless the user explicitly authorizes a local run; verify through CI on the branch or explicitly report unrun checks.

## Review Focus

1. **Sanitization of malformed or out-of-range defaults**: multi-choice `ChoiceField.defaultValues` with unknown/duplicate IDs, `NumberField`/`SliderField` with `min > max` or out-of-bounds `defaultValue`, and `DateField`/`DateRangeField` with invalid ISO dates or `defaultEnd < defaultStart` must sanitize cleanly without throwing or locking submission (pinned in Task 1).
2. **R4 raised-surface flattening for `ChangeSummary` inside `Card` and nested surfaces inside `Tabs`**: `ChangeSummary` inside a raised `Card` must switch to `variant="plain"`, and a `Card` inside `Tabs` inside a `Card` must flatten, keeping `__sigridSurfaces.conflicts()` at `0` (pinned in Task 2, with browser audit in Block 3 Task 5).
3. **Typed required validation and zero/empty handling inside nested containers (`Disclosure`, `Tabs`)**: `NumberField` with `0` passes `required=true`, while `ChoiceField multiple=true` with `[]`, `DateField` with `null`, and `DateRangeField` with `null` fail required validation, reveal errors inside `Disclosure` (`revealErrors`), and move focus to the invalid control (pinned in Task 1 & Task 2).
4. **Heavy-dependency and CSS isolation**: `@acaprino/sigrid/generative` keeps zero static runtime imports of `recharts`, `@xyflow/*`, or `@dagrejs/*`; `diagramPlugin` renders zoom, source toggle, and SVG/PNG export with zero React Flow imports and no `graph.css` requirement (pinned in Task 3 & Task 4).
5. **Hostile or incomplete diagram/chart inputs in streaming `Chat`**: unclosed ` ```sigrid-diagram ` fences, cyclic DAGs, duplicate IDs, and `__proto__` keys fall back cleanly to source without polluting prototypes or breaking surrounding turns (pinned in Task 4).

---

## File Structure

- `src/internal/generative-schema.ts`, `src/internal/generative-prompt.ts`, & `src/internal/generative-lang.ts` — Add `g.nullable(schema)` (emitting `T | null` in prompts and preserving `null` values in arrays/fields without dropping column positions) and add validation/normalization in `evalCall` for `ChoiceField.defaultValues`, `NumberField`/`SliderField` bounds, `DateField`/`DateRangeField` ISO dates, `ComparisonList` sides/values, and `Tabs` unique IDs.
- `src/assemblies/generative-form.tsx` — Recursive field collector supporting nested containers (`Disclosure`, `Tabs`), typed required validation (`0` valid, `[]`/`null` empty), multi-choice `GenerativeChoiceFieldBlock` (with >5 `Disclosure` folding), plus `GenerativeNumberFieldBlock`, `GenerativeSliderFieldBlock`, `GenerativeDateFieldBlock`, `GenerativeDateRangeFieldBlock`.
- `src/components/change-summary.tsx` — Add `variant?: 'raised' | 'plain'` (default `'raised'`) so `ChangeSummary` can flatten cleanly inside a raised `Card` (R4).
- `src/assemblies/generative-preset.tsx` — Extend `ChoiceField` schema (`multiple`, `defaultValues`) and add 9 core parts (`NumberField`, `SliderField`, `DateField`, `DateRangeField`, `ComparisonList`, `ChangeSummary`, `Progress`, `Disclosure`, `Tabs`), bringing `CORE_GENERATIVE_PARTS` from 27 to 36 parts.
- `src/assemblies/generative-charts.tsx` — Extend `createGenerativeCharts` with opt-in `ComboChart`, `Treemap`, and `Heatmap` adapters (`import type` only).
- `src/assemblies/generative-diagrams.tsx` — New file exporting `createGenerativeDiagrams({ Diagram })` using `import type { DiagramProps }` and pure `diagram-model.ts` constants/validators.
- `src/generative.ts` — Re-export `createGenerativeDiagrams` and `type GenerativeDiagramComponents`.
- `src/assemblies/diagram-markdown.tsx` — Add `createDiagramPlugin(options?: DiagramPluginOptions)` with zoom (`scale`), source toggle, SVG/PNG export (`exportDiagram` + optional `onExport`), and optional injected `Diagram` interactive mode; keep `diagramPlugin = createDiagramPlugin()`.
- `src/graph.ts` — Export `createDiagramPlugin` and `type DiagramPluginOptions`.
- `src/words.tsx` & `src/words-it.ts` — Add EN + IT strings for `diagram` (`showSource`, `hideSource`, `saveSvg`, `savePng`) and `generative` (`moreOptions`).
- `test/generative-lang.test.tsx`, `test/diagram.test.ts`, `test/layers.test.ts` — Unit, RTL, and layer isolation coverage for all Block 1 additions.

*(Catalog union fix, JSDoc/docs/skills alignment, showcase updates, and Playwright E2E coverage across Block 1 + Block 2 live in Block 3: `docs/superpowers/plans/2026-12-28-chat-docs-catalog-skills-showcase.md`.)*

---

### Task 1: Multi-choice & Typed Form Inputs in `SIGRID_GENERATIVE`

**Files:**
- Modify: `src/words.tsx`, `src/words-it.ts`
- Modify: `src/internal/generative-schema.ts`, `src/internal/generative-prompt.ts`, `src/internal/generative-lang.ts`
- Modify: `src/assemblies/generative-form.tsx`
- Modify: `src/assemblies/generative-preset.tsx`
- Test: `test/generative-lang.test.tsx`

**Interfaces:**
- Consumes: `NumberField` (`src/primitives/number-field.tsx`), `Slider` (`src/primitives/slider.tsx`), `DateField`, `DateRangeField`, `type DateRange` (`src/components/DateField.tsx`), `Disclosure` (`src/components/disclosure.tsx`), `Checkbox` (`src/primitives/checkbox.tsx`).
- Produces:
  - `g.nullable<Out>(schema: GenFieldSchema<Out>): GenFieldSchema<Out | null>` in `src/internal/generative-schema.ts` (rendered as `${type} | null` by `formatFieldType` in `src/internal/generative-prompt.ts`; `evalScalarOrData` returns `{ ok: true, value: null }` on `expr.kind === 'null'` when `schema.nullable === true` so array indices stay aligned).
  - `words.generative.moreOptions: (count: number) => string` (EN: `More options (${count})`, IT: `Altre opzioni (${count})`)
  - Extended `ChoiceField` generative part: `multiple?: boolean`, `defaultValues?: readonly string[]` (submits `string[]` when `multiple=true`, `string` otherwise; >5 options render first 5 checkboxes + closed `Disclosure` with `revealErrors`)
  - New `CORE_GENERATIVE_PARTS` form entries (bringing `SIGRID_GENERATIVE.partList` from 27 to 31):
    - `NumberField(name, label, min?=0, max?=Number.MAX_SAFE_INTEGER, step?=1, defaultValue?, help?, required?, intent?)` (positional: `['name', 'label']`) → submits `number`
    - `SliderField(name, label, min?=0, max?=100, step?=1, defaultValue?, unit?, help?, intent?)` (positional: `['name', 'label']`) → submits `number`
    - `DateField(name, label, defaultValue?, min?, max?, placeholder?, help?, required?, intent?)` (positional: `['name', 'label']`) → submits `string | null` (`YYYY-MM-DD`)
    - `DateRangeField(name, label, defaultStart?, defaultEnd?, min?, max?, rangeUnit?='days', placeholder?, help?, required?, intent?)` (positional: `['name', 'label']`) → submits `DateRange | null`
  - Recursive `collectFormFields(nodes: readonly GenResolvedNode[]): ExtractedFieldMeta[]` walking any nested `GenResolvedNode` array inside element props (`children`, `tabs`, etc.).

- [ ] **Step 1: Write failing unit & RTL tests in `test/generative-lang.test.tsx`**

Update `expect(SIGRID_GENERATIVE.partList).toHaveLength(27)` (line 158) to `31`, and add tests verifying:
1. `ChoiceField` with `multiple=true`: strips unknown/duplicate entries from `defaultValues`, submits `string[]`, fails `required=true` when `[]`, and folds options 6+ behind a closed `Disclosure` when >5 options are supplied (`adhd-choices-compacted`).
2. `NumberField`: `defaultValue=0` with `required=true` submits `{ count: 0 }` without error; `min > max` emits `invalid-prop` when `!streaming`; out-of-range `defaultValue` clamps to `[min, max]`.
3. `SliderField`: renders `role="slider"` with visible tabular readout and unit, updates value and submits numeric payload.
4. `DateField` and `DateRangeField`: malformed `defaultValue` (`"2026-99-99"`) or inverted range (`defaultEnd < defaultStart`) resolves to `null`; `required=true` blocks submit with `role="alert"` until filled.
5. `g.nullable`: `evalScalarOrData` preserves `null` inside `g.array(g.nullable(g.string()))` without dropping or shifting subsequent elements.

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally only if explicitly requested by user): `npx vitest run test/generative-lang.test.tsx`
Expected: FAIL with unknown parts `NumberField`/`SliderField`/`DateField`/`DateRangeField`, missing `g.nullable`, and unsupported `multiple` prop on `ChoiceField`.

- [ ] **Step 3: Add `generative.moreOptions` in `src/words.tsx` and `src/words-it.ts`**

Add `readonly moreOptions: (count: number) => string` to `Words['generative']`, `DEFAULT_WORDS.generative`, and `ITALIAN_WORDS.generative`.

- [ ] **Step 4: Add `g.nullable` and resolver sanitization in `src/internal/generative-schema.ts`, `src/internal/generative-prompt.ts`, and `src/internal/generative-lang.ts`**

- In `src/internal/generative-schema.ts`: add `readonly nullable?: boolean | undefined` to `GenFieldSchema` and export `g.nullable(schema)`.
- In `src/internal/generative-prompt.ts`: append ` | null` in `formatFieldType` when `schema.nullable` is true.
- In `src/internal/generative-lang.ts`:
  - In `evalScalarOrData`: before switching on `schema.type`, if `expr?.kind === 'null' && schema.nullable`, return `{ ok: true, value: null }` (and in `case 'array'`, push `itemRes.value` when `itemRes.ok && (itemRes.value !== undefined)` — note `null !== undefined` so index alignment is preserved).
  - In `evalCall`:
    - `ChoiceField`: when `resolvedProps.multiple === true`, deduplicate and filter `resolvedProps.defaultValues` against `values` (valid option values); delete single `defaultValue` if not in `values`.
    - `NumberField` and `SliderField`: if `min > max`, emit `invalid-prop` when `!ctx.streaming` and return `null`; clamp `defaultValue` into `[min, max]`.
    - `DateField` and `DateRangeField`: validate ISO `YYYY-MM-DD` via a pure calendar check (`isValidIsoDate(s)` using `Date.UTC` round-trip, zero external deps); drop invalid dates and drop inverted `defaultStart`/`defaultEnd` (`nights` requires `defaultStart < defaultEnd`, `days` requires `defaultStart <= defaultEnd`).

- [ ] **Step 5: Implement typed form blocks and recursive field collection in `src/assemblies/generative-form.tsx`**

- Update `collectFormFields` to recognize all 8 form field parts and recursively inspect any `GenResolvedNode` array inside `node.props` (including `children` and object arrays whose entries contain `GenResolvedNode[]`, e.g. `tabs`).
- Update `GenerativeFormBlock.handleSubmit` empty check: `current === undefined || current === null || current === false || (typeof current === 'string' && current.trim() === '') || (Array.isArray(current) && current.length === 0)` (note: `0` is NOT empty!).
- Extend `GenerativeChoiceFieldBlock` with `multiple?: boolean` and `defaultValues?: readonly string[]`: when `multiple`, render `Checkbox` rows in `role="group"`; when `compacted` (>5), show first 5 rows inline and remaining rows inside `<Disclosure label={words.generative.moreOptions(rest.length)} revealErrors>`.
- Export `GenerativeNumberFieldBlock`, `GenerativeSliderFieldBlock`, `GenerativeDateFieldBlock`, and `GenerativeDateRangeFieldBlock` following the same `GenerativeFormContext` + standalone `intent` contract as `GenerativeTextFieldBlock`.

- [ ] **Step 6: Register schemas in `src/assemblies/generative-preset.tsx`**

Update `ChoiceField` props with `multiple` and `defaultValues`, and append `NumberField`, `SliderField`, `DateField`, and `DateRangeField` to `CORE_GENERATIVE_PARTS`.

- [ ] **Step 7: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/generative-lang.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/words.tsx src/words-it.ts src/internal/generative-schema.ts src/internal/generative-prompt.ts src/internal/generative-lang.ts src/assemblies/generative-form.tsx src/assemblies/generative-preset.tsx test/generative-lang.test.tsx && git commit -m "feat(generative): add multi-choice and typed form inputs"`

---

### Task 2: Content & Layout Parts in `SIGRID_GENERATIVE` (`ComparisonList`, `ChangeSummary`, `Progress`, `Disclosure`, `Tabs`)

**Files:**
- Modify: `src/components/change-summary.tsx`
- Modify: `src/internal/generative-lang.ts`
- Modify: `src/assemblies/generative-preset.tsx`
- Test: `test/generative-lang.test.tsx`

**Interfaces:**
- Consumes: `ComparisonList` (`src/components/comparison-list.tsx`), `ChangeSummary` (`src/components/change-summary.tsx`), `Progress`, `ProgressRing`, `ProgressSegments` (`src/primitives/progress.tsx`), `Disclosure` (`src/components/disclosure.tsx`), `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` (`src/primitives/tabs.tsx`), and Task 1's `g.nullable` and recursive `collectFormFields`.
- Produces:
  - `ChangeSummaryProps.variant?: 'raised' | 'plain' | undefined` (default `'raised'`; `'plain'` omits `rounded-lg bg-raised shadow-xs` so it sits flush inside a `Card` without violating R4)
  - 5 new `CORE_GENERATIVE_PARTS` entries (bringing `SIGRID_GENERATIVE.partList` from 31 to 36):
    - `ComparisonList(label, sides, rows)` — `sides`: 2–3 strings, `rows`: `{ id, label, detail?, values: g.array(g.nullable(g.string())), difference?, differenceTone? }[]` preserving explicit `null` slots at their exact side index
    - `ChangeSummary(changes, title?, period?, icon?, variant?='raised')` — `isRaisedSurface: (props) => (props.variant ?? 'raised') !== 'plain'`; flattens to `variant="plain"` when `normalized.flattenedSurface || helpers.insideSurface`; optional `intent` per row triggers host action with `{ id, label }`
    - `Progress(label, value?, max?=100, valueText?, status?, display?='bar', showValue?=true, color?)` — `value: g.optional(g.nullable(g.number()))`, `display`: `'bar' | 'ring' | 'segments'`; omitted or `null` `value` renders indeterminate (`value={null}`)
    - `Disclosure(label, children, summary?, defaultOpen?=false)` — renders `<Disclosure revealErrors ...>` so required form errors inside a closed disclosure open automatically
    - `Tabs(label, tabs, defaultValue?)` — `tabs`: `{ id, label, children: g.nodes() }[]` (2–5 tabs; `TabsList scroll` on narrow widths; children inherit `insideSurface` from parent)

- [ ] **Step 1: Write failing unit & RTL tests in `test/generative-lang.test.tsx`**

Update `expect(SIGRID_GENERATIVE.partList).toHaveLength(31)` (line 158) to `36`, and add tests verifying:
1. `ComparisonList` renders 2–3 sides, preserves `null` at its exact column index (`["€132", null, "€120"]`) with localized unavailable wording, and rejects `sides.length < 2 || sides.length > 3` when `!streaming`.
2. `ChangeSummary` renders raised standalone and emits `r4-nested-surface` + renders `variant="plain"` (no `bg-raised shadow-xs`) when nested inside `Card`.
3. `Progress` renders `bar`, `ring`, `segments`, indeterminate (`value` omitted or `null`), and `status="error"`.
4. `Disclosure` starts closed (`defaultOpen=false`), opens on click, and opens automatically when a required `TextField` inside it fails `Form` submit (`revealErrors`).
5. `Tabs` switches visible panel on tab click, rejects duplicate/empty tab IDs when `!streaming`, and flattens a `Card` nested inside `Tabs` inside an outer `Card` (`r4-nested-surface`).

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/generative-lang.test.tsx`
Expected: FAIL with unknown parts `ComparisonList`, `ChangeSummary`, `Progress`, `Disclosure`, `Tabs`.

- [ ] **Step 3: Add `variant?: 'raised' | 'plain'` to `ChangeSummary` in `src/components/change-summary.tsx`**

Default `variant = 'raised'`. When `variant === 'plain'`, omit `'rounded-lg bg-raised shadow-xs'` and add `data-variant="plain"`, keeping full header/list layout and RTL/forced-colors support intact.

- [ ] **Step 4: Validate `ComparisonList` & `Tabs` in `src/internal/generative-lang.ts`**

In `evalCall`:
- `ComparisonList`: require `sides.length >= 2 && sides.length <= 3` when `!ctx.streaming`.
- `Tabs`: require `tabs.length >= 1` and unique non-empty `id` per tab when `!ctx.streaming`; if `defaultValue` is not among tab IDs, delete it.

- [ ] **Step 5: Register `ComparisonList`, `ChangeSummary`, `Progress`, `Disclosure`, and `Tabs` in `src/assemblies/generative-preset.tsx`**

Add a small controlled `GenerativeTabsBlock` wrapper holding active tab state (initialized to `defaultValue ?? tabs[0].id`) and rendering `<Tabs><TabsList aria-label={label} scroll>…</TabsList>{tabs.map(...)}</Tabs>`. Wire `ChangeSummary` with `isRaisedSurface` flattening to `variant="plain"`, `Disclosure` with `revealErrors`, `Progress` dispatching to `Progress` / `ProgressRing` / `ProgressSegments`, and `ComparisonList` mapping empty/missing side entries to `null`.

- [ ] **Step 6: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/generative-lang.test.tsx test/agent-patterns.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/components/change-summary.tsx src/internal/generative-lang.ts src/assemblies/generative-preset.tsx test/generative-lang.test.tsx && git commit -m "feat(generative): add ComparisonList, ChangeSummary, Progress, Disclosure, and Tabs"`

---

### Task 3: Extend `createGenerativeCharts` with `ComboChart`, `Treemap`, and `Heatmap`

**Files:**
- Modify: `src/assemblies/generative-charts.tsx`
- Test: `test/generative-lang.test.tsx`

**Interfaces:**
- Consumes: `import type { ComboChartProps, ChartComboSeries }` (`src/components/Chart.tsx`), `import type { TreemapProps, TreemapItem }` (`src/components/Treemap.tsx`), `import type { HeatmapProps, HeatmapDay }` (`src/components/Heatmap.tsx`).
- Produces:
  - Extended `GenerativeChartComponents`: adds optional `ComboChart`, `Treemap`, and `Heatmap` fields.
  - Three new opt-in generative parts when supplied to `createGenerativeCharts`:
    - `ComboChart(data, series, label, xKey, stacked?, percent?, connectNulls?, yDomain?='zero', height?)` where each series has `{ key, label, as?: 'bar' | 'line' | 'area', axis?: 'end', hue?, dashed? }`.
    - `Treemap(items, label, maxItems?, total?, height?, intent?)` where each item has `{ id, label, value, hue?, kind?, group?, detail? }`; `onSelect` dispatches `intent` with `{ id }` when permitted.
    - `Heatmap(data, label, year?, from?, to?, hue?, intent?)` where each day has `{ date, value, level?, label? }`; `onSelect` dispatches `intent` with `{ date }` when permitted.

- [ ] **Step 1: Write failing tests in `test/generative-lang.test.tsx`**

Add tests verifying:
1. `createGenerativeCharts({ ComboChart, Treemap, Heatmap })` registers all three parts via `extendGenerativeLibrary(SIGRID_GENERATIVE, ...)` and `library.prompt({ mode: 'fenced' })` documents `ComboChart`, `Treemap`, and `Heatmap`.
2. `GenerativeSurface` resolves and renders `ComboChart` (with `as="line"` and `axis="end"`), `Treemap` (dispatching `intent` on tile click), and `Heatmap` (dispatching `intent` on day click).
3. `test/layers.test.ts` continues to confirm zero static `recharts` imports reachable from `src/generative.ts`.

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/generative-lang.test.tsx`
Expected: FAIL (type/runtime error: `ComboChart`, `Treemap`, `Heatmap` not accepted by `createGenerativeCharts`).

- [ ] **Step 3: Add `ComboChart`, `Treemap`, and `Heatmap` adapters to `src/assemblies/generative-charts.tsx`**

Use `import type` exclusively for chart props. Validate hues with `isHueName` (and allow `'neutral'` on `TreemapItem.hue`). Gate `Treemap.onSelect` and `Heatmap.onSelect` behind `helpers.canTrigger(props.intent)`.

- [ ] **Step 4: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/generative-lang.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/assemblies/generative-charts.tsx test/generative-lang.test.tsx && git commit -m "feat(generative): add ComboChart, Treemap, and Heatmap adapters"`

---

### Task 4: `createGenerativeDiagrams` + `createDiagramPlugin` (Zoom, Export, Source Toggle)

**Files:**
- Create: `src/assemblies/generative-diagrams.tsx`
- Modify: `src/generative.ts`
- Modify: `src/words.tsx`, `src/words-it.ts`
- Modify: `src/assemblies/diagram-markdown.tsx`
- Modify: `src/graph.ts`
- Test: `test/diagram.test.ts`, `test/generative-lang.test.tsx`

**Interfaces:**
- Consumes: `DIAGRAM_TYPES`, `NODE_ROLES`, `RELATIONS`, `validateDiagram`, `type DiagramModel` (`src/assemblies/diagram-model.ts`), `exportDiagram` (`src/assemblies/diagram-export.ts`), `import type { DiagramProps }` (`src/assemblies/Diagram.tsx`).
- Produces:
  - `src/assemblies/generative-diagrams.tsx` (re-exported from `src/generative.ts`):
    - `export type GenerativeDiagramComponents = { readonly Diagram: React.ComponentType<DiagramProps> }`
    - `export function createGenerativeDiagrams(diagrams: GenerativeDiagramComponents): readonly AnyGenerativePart<React.ReactNode>[]`
    - Registers generative part `Diagram(type, label, nodes, edges, direction?, interactive?=false)` with full schema matching `DiagramModel` (bounded to ≤100 nodes, ≤200 edges); invalid models render localized status text instead of throwing.
  - `src/assemblies/diagram-markdown.tsx` (re-exported from `src/graph.ts`):
    - `export type DiagramPluginOptions = { readonly controls?: boolean; readonly export?: boolean; readonly onExport?: (blob: Blob, format: 'svg' | 'png', model: DiagramModel) => void; readonly diagram?: React.ComponentType<DiagramProps>; readonly interactive?: boolean }`
    - `export function createDiagramPlugin(options?: DiagramPluginOptions): MarkdownPlugin`
    - `export const diagramPlugin: MarkdownPlugin = createDiagramPlugin()` (default: `controls: true`, `export: true`, zero React Flow / zero `graph.css` imports).
  - `words.diagram`: adds `showSource`, `hideSource`, `saveSvg`, `savePng` in EN (`src/words.tsx`) and IT (`src/words-it.ts`).

- [ ] **Step 1: Write failing tests in `test/diagram.test.ts` and `test/generative-lang.test.tsx`**

Add tests verifying:
1. `createDiagramPlugin()` inside `Chat` / `MarkdownBlocks`: renders zoom controls (`Zoom in`, `Reset zoom`, `Zoom out`), toggles raw JSON `source` via `Show source` / `Hide source`, calls `onExport(blob, 'svg' | 'png', model)` when provided, leaves open/streaming fences as `source`, and rejects cyclic DAGs / `__proto__` keys back to `source`.
2. `createDiagramPlugin({ controls: false })` renders bare static SVG with no toolbar buttons.
3. `createGenerativeDiagrams({ Diagram })` registers `Diagram` in `extendGenerativeLibrary`, appears in `library.prompt({ mode: 'fenced' })`, renders inside `Chat` alongside `Note` and `Button`, and rejects invalid cyclic DAG models gracefully without breaking sibling parts.
4. `test/layers.test.ts` confirms `src/generative.ts` has zero static `@xyflow/*` or `@dagrejs/*` imports.

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/diagram.test.ts test/generative-lang.test.tsx`
Expected: FAIL (`createDiagramPlugin` and `createGenerativeDiagrams` not exported).

- [ ] **Step 3: Add `diagram` i18n keys to `src/words.tsx` and `src/words-it.ts`**

Add `showSource` («Show source» / «Mostra sorgente»), `hideSource` («Hide source» / «Nascondi sorgente»), `saveSvg` («Save SVG» / «Salva SVG»), `savePng` («Save PNG» / «Salva PNG»).

- [ ] **Step 4: Implement `src/assemblies/generative-diagrams.tsx` and export from `src/generative.ts`**

Validate incoming `nodes` and `edges` with `validateDiagram`; when valid, render `<DiagramComp type={props.type} aria-label={props.label} nodes={...} edges={...} direction={props.direction} interactive={props.interactive} />`; when invalid, render `<Note tone="warning" announce={false} title={words.diagram[issue]} />`.

- [ ] **Step 5: Implement `createDiagramPlugin` in `src/assemblies/diagram-markdown.tsx` and export from `src/graph.ts`**

In `DiagramFence`:
- Keep `svg` ref on `DiagramImage` + `zoom` state (`0.5`..`3`, step `0.25`) + `showSource` boolean state.
- When `controls !== false`, render a quiet top-end action row (`Zoom out`, `100%` reset, `Zoom in`, optional `Save SVG`/`Save PNG` triggering `exportDiagram` → `onExport` or browser blob download with safe filename `diagram-${model.type}.${format}`, and `Show source`/`Hide source` toggle showing `source`).
- When `options?.diagram && options.interactive`, delegate drawing to `<DiagramComp interactive ... />` alongside the `Show source` toggle.
- Keep `diagramPlugin = createDiagramPlugin()`. Never statically import `Diagram` or `DiagramExplorer` in `diagram-markdown.tsx`.

- [ ] **Step 6: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/diagram.test.ts test/generative-lang.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/assemblies/generative-diagrams.tsx src/generative.ts src/words.tsx src/words-it.ts src/assemblies/diagram-markdown.tsx src/graph.ts test/diagram.test.ts test/generative-lang.test.tsx && git commit -m "feat(chat,diagrams): add createGenerativeDiagrams and actionable diagramPlugin"`

---

**Next in sequence:** Execute Block 2 (`docs/superpowers/plans/2026-12-28-chat-new-widgets.md`), then Block 3 (`docs/superpowers/plans/2026-12-28-chat-docs-catalog-skills-showcase.md`) for unified catalog regeneration, docs, AI skills, showcase, and full Playwright E2E + CI verification.
