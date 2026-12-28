# New Generic Chat & AI Widgets (`MatchReview`, `ActionChecklist`, `ArtifactCard`, `ActionReceipt`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Design and implement four reusable, domain-agnostic Sigrid widgets for AI chat and human-in-the-loop workflows — `MatchReview` (classification/mapping assembly), `ActionChecklist` (editable checklist/plan component), `ArtifactCard` (openable/downloadable generated artifact component), and `ActionReceipt` (host-owned autonomous action receipt with safe Undo) — usable standalone, inside `Chat.cards`, and (for the three safe declarative widgets) inside `SIGRID_GENERATIVE`.

**Architecture:** Classify each part by its job (`AGENTS.md`): `ActionChecklist`, `ArtifactCard`, and `ActionReceipt` live under `src/components/` (`@acaprino/sigrid/components`); `MatchReview` coordinates multi-row classification, search, filtering, per-row verification, and batch confirmation under `src/assemblies/` (`@acaprino/sigrid/assemblies`). All four compose existing Sigrid primitives (`Checkbox`, `Select`, `SearchableSelect`, `ToggleGroup`, `Button`, `Badge`, `Disclosure`, `CopyButton`, `SwapLabel`, `useDecision`), support `variant?: 'raised' | 'plain'` for R4 surface flattening, and respect R3 (`outline` actions, never stealing `PromptInput`'s solid primary). `MatchReview`, `Checklist`, and `ArtifactCard` are added to `SIGRID_GENERATIVE` (36 → 39 core parts); `ActionReceipt` stays host-only so a model can never forge a completed-action receipt or Undo.

**Tech Stack:** TypeScript 5.9, React 19, Ark UI (via existing Sigrid primitives), Tailwind CSS 4 tokens, Vitest + Testing Library.

**Spec:** Conversation decisions (2026-12-28, Block 2) + Sigrid rules in `AGENTS.md` (One base, Choose a part by its job), `DESIGN.md` (R1–R15), `docs/ai-documents.md`, `test/layers.test.ts`. Follows `docs/superpowers/plans/2026-12-28-generative-chat-extensions.md` (Block 1) and feeds `docs/superpowers/plans/2026-12-28-chat-docs-catalog-skills-showcase.md` (Block 3).

## Global Constraints

- Follow `AGENTS.md`: generic and domain-agnostic only (usable across finance, CRM, coding, ops, email, documents); zero custom app CSS; zero new npm dependencies; zero static `motion` imports in `src/components` or `src/assemblies`.
- Every new user-visible word lives in `src/words.tsx` (EN) and `src/words-it.ts` (IT).
- Layer order (`test/layers.test.ts`): `src/components/*` never imports from `src/layout` or `src/assemblies`; `src/assemblies/*` imports only from `src/primitives`, `src/components`, `src/layout`, `src/lib`, `src/internal`, `src/icons`, `src/words`.
- Trust boundary (`docs/ai-documents.md`): `ActionReceipt` is **never** added to `SIGRID_GENERATIVE`; only host/app code renders confirmed outcomes and Undo.
- Local build/test rule (`Builds and CI`): do not run local compilers, bundlers, or test runners (`tsc`, `vitest`, `playwright`, `npm run build`) unless the user explicitly authorizes a local run; verify via CI or report unrun checks.

## Review Focus

1. **Duplicate Undo or double batch confirmation on slow promises**: clicking Undo on `ActionReceipt` or Confirm on `MatchReview` / `ActionChecklist` while an async handler is pending must lock the action via `useDecision` so one press triggers one call, and a rejected/problem result restores interactivity with inline error text without discarding user edits (pinned in Task 1, Task 2, Task 4).
2. **Stale AI confidence after manual correction in `MatchReview`**: changing an item's target away from `item.suggested` must uncheck prior verification (if any) and swap the confidence percentage to localized «Corrected» (`SwapLabel`) so an edited mapping never displays the model's old confidence (pinned in Task 1).
3. **Large target lists and narrow containers (`390px`, RTL) in `MatchReview`**: when `targets.length > 12` (or `searchable` is true), `MatchReview` must switch each row's picker from `Select` to `SearchableSelect` so users can filter dozens/hundreds of categories by keyboard without endless scrolling, while stacking cleanly at `390px` (pinned in Task 1).
4. **Locked checklist items and empty selection in `ActionChecklist`**: a `locked` item cannot be unchecked via click or keyboard, always displays its `lockedReason` in visible text, and `ActionChecklist` inside a generative `Form` with `required=true` fails validation when zero items are checked (pinned in Task 2 & Task 5).
5. **No looping animations or forged receipts**: `ArtifactCard` with `status="drafting"` shows a still status mark + localized word (never a spinner or looping animation, per ADHD/R15 rules), and `SIGRID_GENERATIVE` explicitly rejects `ActionReceipt` as `unknown-part` (pinned in Task 3, Task 4, Task 5).

---

## File Structure

- `src/words.tsx` & `src/words-it.ts` — Add EN + IT word groups: `matchReview`, `actionChecklist`, `artifactCard`, `actionReceipt`.
- `src/assemblies/match-review.tsx` — New `MatchReview` assembly + types (`MatchItem`, `MatchTarget`, `MatchAssignment`, `MatchValues`, `MatchReviewProps`).
- `src/assemblies.ts` — Export `MatchReview` and its types.
- `src/components/action-checklist.tsx` — New `ActionChecklist` component + types (`ChecklistItem`, `ActionChecklistProps`).
- `src/components/artifact-card.tsx` — New `ArtifactCard` component + types (`ArtifactKind`, `ArtifactStatus`, `ArtifactCardProps`).
- `src/components/action-receipt.tsx` — New `ActionReceipt` component + types (`ActionReceiptStatus`, `ActionReceiptProps`).
- `src/components.ts` — Export `ActionChecklist`, `ArtifactCard`, `ActionReceipt`, and their types.
- `src/assemblies/generative-form.tsx` — Add `GenerativeChecklistBlock` and include `Checklist` in recursive `collectFormFields`.
- `src/assemblies/generative-preset.tsx` — Add `MatchReview`, `Checklist`, and `ArtifactCard` to `CORE_GENERATIVE_PARTS` (36 → 39 parts); keep `ActionReceipt` out of `SIGRID_GENERATIVE`.
- `test/chat-widgets.test.tsx` — Unit & RTL contract tests for all four new components/assembly.
- `test/generative-lang.test.tsx` — Unit & RTL tests for `MatchReview`, `Checklist`, and `ArtifactCard` inside `SIGRID_GENERATIVE`, plus negative test asserting `ActionReceipt` is unknown to the model.

---

### Task 1: `MatchReview` Assembly (AI Classification & Mapping)

**Files:**
- Modify: `src/words.tsx`, `src/words-it.ts`
- Create: `src/assemblies/match-review.tsx`
- Modify: `src/assemblies.ts`
- Test: `test/chat-widgets.test.tsx`

**Interfaces:**
- Consumes: `Select`, `SearchableSelect`, `Checkbox`, `ToggleGroup`, `ToggleGroupItem`, `Button`, `Badge`, `Note`, `SwapLabel` (`src/internal/swap-label.tsx`), `useDecision`, `type AnswerResult` (`src/internal/use-decision.ts`).
- Produces:
  - `export type MatchTarget = { readonly value: string; readonly label: string; readonly description?: string; readonly group?: string }`
  - `export type MatchItem = { readonly id: string; readonly label: string; readonly detail?: string; readonly meta?: string; readonly suggested?: string | null; readonly confidence?: number; readonly reason?: string }`
  - `export type MatchAssignment = { readonly target: string | null; readonly confirmed: boolean }`
  - `export type MatchValues = Readonly<Record<string, MatchAssignment>>`
  - `export type MatchReviewProps = { readonly title?: string; readonly label?: string; readonly items: readonly MatchItem[]; readonly targets: readonly MatchTarget[]; readonly value?: MatchValues; readonly onValueChange?: (next: MatchValues) => void; readonly onConfirm?: (values: MatchValues) => void | AnswerResult | Promise<void | AnswerResult>; readonly confirmLabel?: string; readonly allowUnmatched?: boolean; readonly searchable?: boolean; readonly variant?: 'raised' | 'plain'; readonly animated?: boolean; readonly className?: string }`
  - `export function MatchReview(props: MatchReviewProps): React.ReactElement`

- [ ] **Step 1: Write failing tests in `test/chat-widgets.test.tsx`**

Write RTL tests for `MatchReview`:
1. Initializes each row from `item.suggested`, displays formatted confidence %, and updates header progress (`matched / total` and `confirmed / total`).
2. Changing a row's target swaps confidence text to «Corrected» (`SwapLabel`) and clears `confirmed` on that row; filtering to «Needs review» hides confirmed rows.
3. With `targets.length > 12` (or `searchable`), renders `SearchableSelect` (`role="combobox"` with search input in popup) instead of plain `Select`.
4. Pressing Confirm while an async `onConfirm` promise is pending disables re-submission; returning `{ problem: 'Check category', fields: { 'row-1': 'Archived account' } }` displays both the banner and row-level error while preserving all edited assignments.
5. `variant="plain"` omits `bg-raised shadow-xs` for safe nesting inside `Card` / `Chat.cards`.

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx`
Expected: FAIL (`src/assemblies/match-review.tsx` does not exist).

- [ ] **Step 3: Add `matchReview` EN + IT words in `src/words.tsx` and `src/words-it.ts`**

Add keys: `defaultTitle` («Review matches» / «Controlla abbinamenti»), `all` («All» / «Tutti»), `needsReview` («Needs review» / «Da controllare»), `confirmed` («Confirmed» / «Confermati»), `unmatched` («Unmatched» / «Non abbinato»), `confirmRow` («Confirm» / «Conferma»), `confirmAll` («Confirm matches» / «Conferma abbinamenti»), `progress: (confirmed: number, total: number) => string`, `failed` («Could not save matches. Try again.» / «Impossibile salvare gli abbinamenti. Riprova.»).

- [ ] **Step 4: Implement `MatchReview` in `src/assemblies/match-review.tsx` and export in `src/assemblies.ts`**

- Start file with a descriptive head comment (read by `scripts/agents.mjs`).
- Single raised surface (`rounded-lg bg-raised shadow-xs`, omitted when `variant="plain"`) with header count + optional `ToggleGroup` filter (`All`, `Needs review`, `Confirmed`), hairline-separated rows (`divide-y divide-line`) showing `label`/`detail`/`meta`, target picker (`SearchableSelect` when `searchable || targets.length > 12`, else `Select`), confidence-to-«Corrected» `SwapLabel`, optional `reason`, and per-row confirm `Checkbox`.
- Footer uses `outline` Confirm button (R3: never solid primary inside chat/cards) gated by `useDecision` so duplicate clicks cannot double-submit; maps `AnswerResult.fields` errors beside their matching row.

- [ ] **Step 5: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/words.tsx src/words-it.ts src/assemblies/match-review.tsx src/assemblies.ts test/chat-widgets.test.tsx && git commit -m "feat(assemblies): add MatchReview classification and mapping assembly"`

---

### Task 2: `ActionChecklist` Component (Editable Plan / Checklist)

**Files:**
- Modify: `src/words.tsx`, `src/words-it.ts`
- Create: `src/components/action-checklist.tsx`
- Modify: `src/components.ts`
- Test: `test/chat-widgets.test.tsx`

**Interfaces:**
- Consumes: `Checkbox`, `Input`, `Button`, `Note`, `useDecision`, `type AnswerResult`.
- Produces:
  - `export type ChecklistItem = { readonly id: string; readonly label: string; readonly detail?: string; readonly meta?: string; readonly checked?: boolean; readonly locked?: boolean; readonly lockedReason?: string }`
  - `export type ActionChecklistProps = { readonly title?: string; readonly label?: string; readonly items: readonly ChecklistItem[]; readonly checkedIds?: readonly string[]; readonly onCheckedIdsChange?: (ids: string[]) => void; readonly onConfirm?: (checkedIds: readonly string[], added: readonly string[]) => void | AnswerResult | Promise<void | AnswerResult>; readonly confirmLabel?: string; readonly allowAdd?: boolean; readonly addPlaceholder?: string; readonly variant?: 'raised' | 'plain'; readonly disabled?: boolean; readonly animated?: boolean; readonly className?: string }`
  - `export function ActionChecklist(props: ActionChecklistProps): React.ReactElement`

- [ ] **Step 1: Write failing tests in `test/chat-widgets.test.tsx`**

Write RTL tests for `ActionChecklist`:
1. Initializes checked IDs from `item.checked !== false`, shows `selected / total` count in header, and toggles unchecked/checked items via click and Space.
2. A `locked` item cannot be unchecked, stays disabled with visible `lockedReason`, and remains in `checkedIds` submitted to `onConfirm`.
3. With `allowAdd`, entering a non-empty label and pressing Enter or Add appends a checked item and passes it in `added` on confirm; empty input is ignored.
4. Async `onConfirm` locks duplicate clicks and displays inline `Note` on `{ problem }` while preserving current checkmarks.

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx`
Expected: FAIL (`ActionChecklist` not exported).

- [ ] **Step 3: Add `actionChecklist` EN + IT words in `src/words.tsx` and `src/words-it.ts`**

Add keys: `defaultLabel`, `selectedCount: (selected: number, total: number) => string`, `addLabel` («Add item» / «Aggiungi voce»), `addPlaceholder` («Add a step…» / «Aggiungi un passo…»), `confirm` («Continue» / «Continua»), `failed`.

- [ ] **Step 4: Implement `ActionChecklist` in `src/components/action-checklist.tsx` and export in `src/components.ts`**

Start file with a descriptive head comment. Compose `Checkbox`, hairline rows, optional inline `Input` + `Button variant="ghost"` for `allowAdd`, and optional `outline` confirm button wired through `useDecision`. Omit raised card classes when `variant="plain"`.

- [ ] **Step 5: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/words.tsx src/words-it.ts src/components/action-checklist.tsx src/components.ts test/chat-widgets.test.tsx && git commit -m "feat(components): add ActionChecklist editable plan component"`

---

### Task 3: `ArtifactCard` Component (Openable / Downloadable Generated Artifact)

**Files:**
- Modify: `src/words.tsx`, `src/words-it.ts`
- Create: `src/components/artifact-card.tsx`
- Modify: `src/components.ts`
- Test: `test/chat-widgets.test.tsx`

**Interfaces:**
- Consumes: `Icon`, `Badge`, `Button`, `CopyButton`, `Text`.
- Produces:
  - `export type ArtifactKind = 'document' | 'code' | 'table' | 'diagram' | 'html' | 'file'`
  - `export type ArtifactStatus = 'drafting' | 'ready' | 'updated' | 'error'`
  - `export type ArtifactCardProps = { readonly title: string; readonly kind?: ArtifactKind; readonly summary?: string; readonly version?: string; readonly meta?: string; readonly status?: ArtifactStatus; readonly onOpen?: () => void; readonly openLabel?: string; readonly onDownload?: () => void | Promise<void>; readonly downloadLabel?: string; readonly copyText?: string; readonly variant?: 'raised' | 'plain'; readonly animated?: boolean; readonly className?: string }`
  - `export function ArtifactCard(props: ArtifactCardProps): React.ReactElement`

- [ ] **Step 1: Write failing tests in `test/chat-widgets.test.tsx`**

Write RTL tests for `ArtifactCard`:
1. Renders title, semantic kind icon, optional `version`/`meta`/`summary`, and explicit localized status text for `drafting`, `ready`, `updated`, and `error` (no looping animations; `drafting` disables `onDownload` while keeping `onOpen` available if supplied).
2. Clicking Open triggers `onOpen`; clicking Download triggers `onDownload`; supplying `copyText` renders `CopyButton`.
3. Renders no solid primary button (`data-variant="default"` count is `0`, adhering to R3 inside chat/cards) and omits raised surface classes when `variant="plain"`.

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx`
Expected: FAIL (`ArtifactCard` not exported).

- [ ] **Step 3: Add `artifactCard` EN + IT words in `src/words.tsx` and `src/words-it.ts`**

Add keys: `open` («Open» / «Apri»), `download` («Download» / «Scarica»), `statuses: { drafting, ready, updated, error }`, `kinds: { document, code, table, diagram, html, file }`.

- [ ] **Step 4: Implement `ArtifactCard` in `src/components/artifact-card.tsx` and export in `src/components.ts`**

Map each `ArtifactKind` to its exact Sigrid `IconName`: `{ document: 'fileText', code: 'code', table: 'data', diagram: 'graph', html: 'globe', file: 'file' }`. Use a single raised container (`bg-raised shadow-xs rounded-lg`, omitted when `variant="plain"`), `Badge` with explicit status word, `outline` Open button, and `ghost` Download (`icon={<Icon name="download" />}`) / `CopyButton`.

- [ ] **Step 5: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/words.tsx src/words-it.ts src/components/artifact-card.tsx src/components.ts test/chat-widgets.test.tsx && git commit -m "feat(components): add ArtifactCard component for generated outputs"`

---

### Task 4: `ActionReceipt` Component (Host-Owned Autonomous Action Receipt with Undo)

**Files:**
- Modify: `src/words.tsx`, `src/words-it.ts`
- Create: `src/components/action-receipt.tsx`
- Modify: `src/components.ts`
- Test: `test/chat-widgets.test.tsx`

**Interfaces:**
- Consumes: `Icon`, `Button`, `Disclosure`, `DescriptionList`, `Note`, `useDecision`, `type AnswerResult`.
- Produces:
  - `export type ActionReceiptStatus = 'done' | 'partial' | 'failed' | 'undone'`
  - `export type ActionReceiptProps = { readonly title: string; readonly status?: ActionReceiptStatus; readonly detail?: string; readonly facts?: readonly DescriptionItem[]; readonly at?: number; readonly by?: string; readonly onOpen?: () => void; readonly openLabel?: string; readonly onUndo?: () => void | AnswerResult | Promise<void | AnswerResult>; readonly undoLabel?: string; readonly variant?: 'quiet' | 'raised' | 'plain'; readonly animated?: boolean; readonly className?: string }`
  - `export function ActionReceipt(props: ActionReceiptProps): React.ReactElement`

- [ ] **Step 1: Write failing tests in `test/chat-widgets.test.tsx`**

Write RTL tests for `ActionReceipt`:
1. Renders title, explicit localized status word + semantic icon (`done`, `partial`, `failed`, `undone`), optional timestamp/actor, and expandable `facts` via `Disclosure`.
2. Clicking Undo calls `onUndo` once and locks while the promise is pending; a rejected promise or `{ problem }` displays inline recovery text and re-enables Undo; when `status="undone"`, the Undo button is omitted.
3. Clicking Open calls `onOpen` without affecting Undo state; renders zero solid primary buttons (R3).

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx`
Expected: FAIL (`ActionReceipt` not exported).

- [ ] **Step 3: Add `actionReceipt` EN + IT words in `src/words.tsx` and `src/words-it.ts`**

Add keys: `open` («Open» / «Apri»), `undo` («Undo» / «Annulla»), `details` («Details» / «Dettagli»), `undoFailed` («Could not undo this action. Try again.» / «Impossibile annullare l’azione. Riprova.»), `statuses: { done, partial, failed, undone }`.

- [ ] **Step 4: Implement `ActionReceipt` in `src/components/action-receipt.tsx` and export in `src/components.ts`**

Default `variant = 'quiet'` (`rounded-lg bg-paper-2`, matching settled `PermissionRequest` receipts; `'raised'` uses `bg-raised shadow-xs`; `'plain'` has no surface). Map each `ActionReceiptStatus` to its exact `IconName`: `{ done: 'checkCircle', partial: 'alert', failed: 'error', undone: 'undo' }`. Gate `onUndo` with `useDecision` so double-clicks never fire Undo twice. Format `at` with `Intl.DateTimeFormat(locale, { timeStyle: 'short' })`.

- [ ] **Step 5: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/chat-widgets.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/words.tsx src/words-it.ts src/components/action-receipt.tsx src/components.ts test/chat-widgets.test.tsx && git commit -m "feat(components): add host-owned ActionReceipt component"`

---

### Task 5: Expose `MatchReview`, `Checklist`, and `ArtifactCard` in `SIGRID_GENERATIVE` (Keep `ActionReceipt` Host-Only)

**Files:**
- Modify: `src/assemblies/generative-form.tsx`
- Modify: `src/assemblies/generative-preset.tsx`
- Test: `test/generative-lang.test.tsx`

**Interfaces:**
- Consumes: `MatchReview` (Task 1), `ActionChecklist` (Task 2), `ArtifactCard` (Task 3), Block 1's `SIGRID_GENERATIVE` (36 parts) and recursive `collectFormFields`.
- Produces:
  - 3 new `CORE_GENERATIVE_PARTS` entries (bringing `SIGRID_GENERATIVE.partList` from 36 to 39):
    - `MatchReview(items, targets, intent, title?, confirmLabel?, allowUnmatched?=false, searchable?=false)` (`role: 'action'`, `isRaisedSurface: () => true` flattening to `variant="plain"` inside `Card`; dispatches `intent` with `{ matches }` when permitted by `helpers.canTrigger(intent)`).
    - `Checklist(name, items, title?, allowAdd?=false, required?=false, intent?, confirmLabel?)` (`role: 'form'`, `isRaisedSurface: () => true` when standalone, `variant="plain"` inside `Card`/`Form`; integrates with `GenerativeFormContext` submitting `string[]` of checked IDs, or standalone with `intent`).
    - `ArtifactCard(title, kind?='document', summary?, version?, meta?, status?='ready', openIntent?, openLabel?, downloadIntent?, downloadLabel?, values?)` (`role: 'action'`, `isRaisedSurface: () => true` flattening to `variant="plain"` inside `Card`; triggers host `openIntent`/`downloadIntent` only when `helpers.canTrigger` allows).
  - Explicit negative guarantee: `ActionReceipt` is NOT in `SIGRID_GENERATIVE`.

- [ ] **Step 1: Write failing tests in `test/generative-lang.test.tsx`**

Update `expect(SIGRID_GENERATIVE.partList).toHaveLength(36)` to `39`, and add tests verifying:
1. `MatchReview` inside `GenerativeSurface` flattens when nested inside `Card` (`r4-nested-surface`), lets the user change a target, and dispatches `intent` with updated `matches`.
2. `Checklist` inside `Form` submits checked IDs (`string[]`), enforces `required=true` when empty, and works standalone with `intent`.
3. `ArtifactCard` inside `GenerativeSurface` dispatches `openIntent` / `downloadIntent` only when allowed in `actions`, and flattens inside `Card`.
4. `resolveGenerativeTree('root = ActionReceipt("Sent")', SIGRID_GENERATIVE)` emits `unknown-part` diagnostic (confirming model cannot forge receipts).

- [ ] **Step 2: Verify tests fail (RED)**

Run in CI (or locally if authorized): `npx vitest run test/generative-lang.test.tsx`
Expected: FAIL (`MatchReview`, `Checklist`, `ArtifactCard` unknown in `SIGRID_GENERATIVE`).

- [ ] **Step 3: Add `GenerativeChecklistBlock` in `src/assemblies/generative-form.tsx`**

Wire `Checklist` into `collectFormFields` (default value: array of item IDs where `checked !== false`) and `GenerativeFormContext`, rendering `<ActionChecklist variant={form || helpers.insideSurface ? 'plain' : 'raised'} ... />`.

- [ ] **Step 4: Register `MatchReview`, `Checklist`, and `ArtifactCard` in `src/assemblies/generative-preset.tsx`**

Import `MatchReview`, `ActionChecklist`, `ArtifactCard`, and `GenerativeChecklistBlock`; enforce `isRaisedSurface` R4 flattening on all three and `helpers.canTrigger` gating on all intents. Do NOT register `ActionReceipt`.

- [ ] **Step 5: Verify tests pass (GREEN) and commit**

Run in CI (or locally if authorized): `npx vitest run test/generative-lang.test.tsx test/chat-widgets.test.tsx test/layers.test.ts`
Expected: PASS.
Commit: `git add src/assemblies/generative-form.tsx src/assemblies/generative-preset.tsx test/generative-lang.test.tsx && git commit -m "feat(generative): expose MatchReview, Checklist, and ArtifactCard in SIGRID_GENERATIVE"`
