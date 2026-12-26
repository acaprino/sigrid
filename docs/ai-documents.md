# AI tools and document review

Start with [Document desk](../agents/examples/document-desk.tsx) for a working five-screen app. Its
**Assistant** screen is a [chat as wide as the page](#a-chat-as-wide-as-the-page).
In the showcase, open **Components → AI and documents** for parts such as `PromptInput`, `Conversation`, `Inquiry` and `ChainOfThought`.
Open **Assemblies → AI and documents** for `Chat`, `ResponseStream`, `GenerativeSurface`, `PromptTemplate`, `AgentSteering`, `AgentTrail` and document reviews.
Use **Assemblies → Workflows and communication** for `DecisionInbox`. In Sigrid Canvas choose **Document desk** and use **Interact** to try a screen.

For feedback on a design in Sigrid Canvas, follow the [canvas handoff](design-canvas.md#agent-handoff).
It scopes a local MCP session to an exported selection. The app’s own chat and tools are independent.

The running example keeps drafts, selected passages, the last answer, verified fields and revision decisions in app state.
Switching tabs preserves them. Reloading the app discards changes made while it was running.

## Search and verify

Supply one `DocumentSource` per passage with a unique, stable ID. A title names the document and an optional location names the page or heading. Keep the text short enough to inspect alongside the answer.

```tsx
import { DocumentAssistant } from '@acaprino/sigrid/assemblies'

const sources = [
  { id: 'estimate-2', title: 'Print estimate', location: 'p. 2', text: 'The print budget is €4,800.' },
  { id: 'delivery-1', title: 'Delivery note', location: 'p. 1', text: 'Shipping costs €320.' },
]

export function Brief() {
  return <DocumentAssistant sources={sources} defaultQuestion="budget" />
}
```

With no provider, `searchPassages(question, sources, limit = 3)` returns matching passages verbatim.
It counts distinct words shared with the title or passage, ignoring case and accents. Ties follow source order.
Empty or unmatched queries return an empty array. There is no network request, model inference, file parsing or OCR.
The host supplies extracted text from documents it can access.

Local search starts with the initial passages selected. Passing `onAsk` connects a provider and starts with an empty selection.
Choose sources before sending. Use `defaultSelectedIds` to initialize an explicit selection, for example when restoring an earlier choice.
Keep credentials and document authorization on the server.
This example sends the selected IDs to a service that already holds the passages.

```tsx
import type { DocumentQuestion } from '@acaprino/sigrid/assemblies'
import type { AnswerPart } from '@acaprino/sigrid/components'

async function ask({ question, sources, signal }: DocumentQuestion): Promise<AnswerPart[]> {
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({ question, sourceIds: sources.map(source => source.id) }),
  })
  if (!response.ok) throw new Error('Request failed')
  return response.json()
}

// In Brief
// <DocumentAssistant sources={sources} onAsk={ask} />
```

Return an array like `[{ text: 'Printing costs €4,800.', cite: ['estimate-2'] }]`.
Each item becomes a paragraph. A blank list means no matches. A thrown error offers a retry without displaying the server error.
Stop aborts the request. Late replies are ignored even if a provider disregards the signal.
Adding a passage keeps the draft and existing choices. The new passage starts unchecked.
Changing the selection or changing a selected passage cancels pending work and clears answers tied to the old selection.
Editing an excluded passage leaves the current answer alone. Use immutable passage objects and a new ID for a different document.
Change `revision` to invalidate an answer when the provider or document version changes. Offer only authorized sources and start a fresh session per user.

To keep work across screens, hold these pairs of props in the parent, as in [Document desk](../agents/examples/document-desk.tsx).

| State in the parent | Props on the assembly |
| --- | --- |
| Current question | `DocumentAssistant` with `draft` and `onDraftChange` |
| Chosen passage IDs | `DocumentAssistant` with `selectedIds` and `onSelectedIdsChange` |
| Completed answer and its source snapshot | `DocumentAssistant` with `result` and `onResultChange`, initially `null` |
| Decisions keyed by edit ID | `RevisionReview` with `decisions` and `onDecisionsChange` |
| Reviewed file paths | [`FileChangesReview`](reference.md#review-file-changes) from `/code` with `reviewed` and `onReviewedChange` |
| Values and verification flags by field ID | `ExtractionReview` with `value` and `onChange` |
| Original text, exact terms and both detection switches | `RedactionReview` with `value` and `onValueChange` |

Reset controlled values when switching users or documents. A `DocumentResult` contains the selected text and a
`RedactionDraft` contains the unmasked original. Keep both out of logs and persistent storage unless your app explicitly needs to retain them.

`CitedAnswer` resolves IDs against the passages for that request. It flags missing, ambiguous or absent citations.
A matching ID only identifies a passage. The reader still needs to check whether the passage supports the claim.
Use `Citation` for one preview, `SourceExcerpt` for a visible quote and `SourceList` for the numbered collection.
Give the answer and list the same source array in the same order. Supply `onOpenSource` to navigate to a document or page.
Copying an answer copies its paragraphs as plain text. Preserve the structured response separately if attribution is required.

## Compose prompts and compare answers

| Control | Host responsibility |
| --- | --- |
| `ModelSelector` | Provide unique model values and optional reasoning efforts ordered from low to high. Up to five choices appear directly, with radios for descriptions. Store `{ model, effort }` from `onValueChange`. The control keeps a matching effort or the closest relative level. |
| `ContextPicker` | Store the selected passage IDs and include only those passages in the request. |
| `ContextMeter` | Pass the model limit and token counts per segment, including any reserved output. Measure with the provider’s tokenizer. The meter shows an overrun and delegates compaction to `onCompact`. Enforce limits in your request code. |
| `PromptTemplate` | Write names in double braces, for example `Summarize {{Document}} for {{Audience}}.` Repeated names share a field. Substitution runs once and treats values as literal text. Use `onUse` to fill a draft. |
| `ResponseBranches` | Store sibling replies by ID, the selected ID and any per-branch votes. `ResponseFeedback` shares the `Message` vote contract of `up`, `down` or `null`. |
| `TokenAlternatives` | Supply literal strings and named slots with candidate words. The first choice is the original. Optional probabilities are fractions from 0 to 1. `onValueChange` returns the chosen indices and composed text. Include spaces in the pieces. |

For a streamed response, use [ResponseStream](reference.md#a-conversation-with-an-assistant) while writing and show the cited parts when your provider finishes.

## Agent chat: thinking, Chain of Thought, live steering and human-in-the-loop inputs

`Chat` coordinates multi-turn agent loops by composing Sigrid's existing conversation and workflow parts without duplicating controls:

| Capability | Part in `@acaprino/sigrid` | Role inside `Chat` (or standalone) |
| --- | --- | --- |
| Prose thinking | `Reasoning` (`/components`) | Collapsible Markdown reasoning disclosure (`busy` → «Thought for N s»). |
| Step-by-step CoT | `ChainOfThought` (`/components`) | Composes `Disclosure` and `Steps` (`ChatMessage.thoughtSteps`) with consulted query/source badges, auto-folding once prose begins. |
| Phased trail & gates | `AgentTrail` (`/assemblies`) | Embedded flush (`variant="plain"`) via `ChatMessage.trail` with expandable substeps and inline approval gates. |
| Live steering & queue | `PromptInput` (`/components`), `ResponseStream`, `AgentSteering` (`/assemblies`) | While `busy`, `Stop` stays anchored at the end of `PromptInput` (R14) while `onQueue` (`Enter`) queues follow-ups and `onSteer` (`Ctrl/Cmd+Enter` or «Now») redirects the active turn in flight (`Chat.steer` chips and `ChatMessage.steers` bend markers). Pair with `<AgentSteering composer={false} />` when displaying a dedicated plan and waiting-queue panel beside `Chat` without adding a second composer (R3). |
| HIL text & choices | `Inquiry` (`/components`) | Pauses a turn (`ChatMessage.inquiries`) for free-text answers (controlled `value` / `onValueChange`, optional quick-fill `suggestions` or `multiline`) or single/multiple choices (controlled `selected` / `onSelectedChange`, compacting >5 single choices into `Select` and supporting `allowCustom` «Other…»), settling into a status row with optional «Change». In ordered parts this row stays in place. Legacy turns show it above the resumed prose. |
| HIL rights & scopes | `PermissionRequest` (`/components`) | Pauses a turn (`ChatMessage.permissions`) for scoped Allow / Deny decisions, settling into a compact receipt. |

Wire `onAnswerInquiry`, `onAllowPermission` and `onDenyPermission` for the decisions the app supports.
Missing handlers disable their controls. A single-choice inquiry keeps only the first valid default.

### A chat as wide as the page

`Chat` keeps the messages, the suggestions and the field in one centred column, so their edges line up in a wide window
and in a narrow pane. Give the title of the screen the same column with `Column width="page" pad="lg"`, or it stands at
the edge of the page, away from the conversation. With `PageHead`, which has its own padding, use `Column width="page"` alone.

```tsx
<Column fill gap="xs">
  <Column width="page" pad="lg" gap="xs">
    <Heading size="page">Ask about the launch</Heading>
    <Text variant="muted">Reads the print brief and the delivery note.</Text>
  </Column>
  <Chat messages={messages} onSend={ask} placeholder="Ask, or say what to change" />
  <Column pad="sm" align="center">
    <Text variant="caption">Nothing changes until you allow it.</Text>
  </Column>
</Column>
```

The caption also keeps the field off the foot of the window. An app that puts `Conversation` and `PromptInput` together
itself holds the field, and the suggestions above it, in `Column width="page" pad="lg"` too.

## Feedback in generated interfaces

Keep the condition and next action visible. A generated `Note` accepts `detailsLabel` and `details`
together for a secondary explanation. A titled `ItemList` can opt in to `collapsible=true`,
`defaultOpen=false` and a short `summary` for historical records. Keep approvals and errors in sight.
In React, use `summaryWhen="closed"` on `ToolCall` or `ToolCallCard` to avoid repeating the open
result. See [Summaries and secondary actions](patterns.md#summaries-and-secondary-actions).
Follow the [shared rules](../DESIGN.md#how-to-apply-the-rules) in generated panels.
Use the active library’s text variants, section titles and spacing steps. The host supplies
typography, icon pack, motion, density and accessibility preferences. Avoid relying on colour,
animation or a hover hint to convey meaning. Keep essential values and consequences visible.
A standalone panel has at most one primary. An inline Chat panel leaves that role to the composer.
A form submission counts toward the same limit. Give up to five primary choices per group.

Apply the [same eight choices](screen-rules.md#feedback-and-overlays) in a panel and a conversation.
The model describes the content. The person chooses when to see more. The app owns the action,
the permissions and the result.

| What changed | Who shows it |
|---|---|
| An icon needs a name | The host supplies the accessible name and `Tooltip`. Use visible labels in generated controls. |
| A reader might want the calculation | Generate `Popover(label, body)`. A press opens plain text beside the button or in a bottom `Sheet` on a phone. It accepts no nested controls, intent or opening flag. |
| A condition affects the task | Generate an inline `Note` for the reported state. Keep essential consequences visible. The host tracks live problems and removes its banner when the cause clears. |
| A write finished | The host updates the item after success. Use `Toasts` for a receipt or Undo when useful. Never announce success merely because the stream ended. |
| A task needs navigation or focused input | Use a permitted intent. The app chooses `Drawer` for side navigation or `FullscreenMenu` for a full-window chooser, `Sheet` for a short phone task or `Dialog` for focused work. Keep ordinary inputs in the generated `Form`. |
| The agent lacks an answer or access | The host adds an inline `Inquiry` for the answer or `PermissionRequest` for the requested scope. Keep the decision with the turn. |
| A person initiates a sensitive or permanent operation | The app sets `actions[intent].confirm` with trusted wording. `GenerativeSurface` opens one `ConfirmDialog` before dispatch. The host still checks permissions. |

For example, the warning and consequence below remain visible even if the person never opens the
details. The explanation works without `onAction`. The button below the warning requires a handler.

```sigrid-ui
root = Column([warning, details, retry])
warning = Note("Upload paused", "The draft is saved on this device only.", tone="warning")
details = Popover("Upload details", "The connection dropped after 3 of 5 files.")
retry = Button("Retry upload", "upload.retry")
```

In the default preset, `Popover` is a text-only binding. It stays closed during streaming. The
React components `Toasts`, `Drawer`, `Sheet`, `Dialog` and `ConfirmDialog` live outside the model's
vocabulary. Generate the prompt from the active library to see what the installed version supports.

## Stream interactive interfaces (`@acaprino/sigrid/generative`)

Choose the output format before sending the system prompt. For a panel on its own, use
`SIGRID_GENERATIVE.prompt()` and pass the accumulated program to `GenerativeSurface`. For a conversation,
use `mode: 'fenced'` and append tokens to the last assistant message. A complete block looks like this.

````text
Here is your draft.

```sigrid-ui
root = Column([count, form])
count = Metric("Drafts", "1")
form = Form([note], intent="draft.save", submit="Save draft")
note = TextField("note", "Note", required=true)
```
````

Pass the same action rules to both renderers. In this example, assume the app keeps earlier revisions so the person can
keep writing. The app chooses the destination and can offer Undo after the save succeeds.

```tsx
import { Chat, type ChatProps } from '@acaprino/sigrid/assemblies'
import {
  GenerativeSurface, SIGRID_GENERATIVE, generativePlugin, type GenerativeActionOptions,
} from '@acaprino/sigrid/generative'

const instructions = 'Use only draft.save with one required text field named note (1–500 characters). Saving is reversible. Omit confirm and destructive.'
export const chatPrompt = SIGRID_GENERATIVE.prompt({ mode: 'fenced', instructions })
export const panelPrompt = SIGRID_GENERATIVE.prompt({ instructions })

function draftActions(save: (note: string) => Promise<void>): GenerativeActionOptions {
  return {
    actions: {
      'draft.save': {
        validate: ({ note }) => typeof note === 'string' && note.trim().length > 0 && note.length <= 500,
      },
    },
    onAction: ({ intent, values }) => {
      const note = values['note']
      if (intent !== 'draft.save' || typeof note !== 'string') throw new Error('Invalid draft')
      return save(note.trim())
    },
  }
}

type DraftHost = { save: (note: string) => Promise<void> }

export function DraftChat({ save, ...chat }: DraftHost & ChatProps) {
  return <Chat {...chat} plugins={[generativePlugin(draftActions(save))]} />
}

export function DraftPanel({ save, code, streaming }: DraftHost & { code: string, streaming: boolean }) {
  return <GenerativeSurface code={code} streaming={streaming} {...draftActions(save)} />
}
```

For permanent deletion, bind the decision to the exact draft the app is showing. Derive the
title from trusted data. Recheck the ID and permission in the host when the action runs.

```ts
import type { GenerativeActions } from '@acaprino/sigrid/generative'

function deleteDraftActions(draft: { id: string, title: string }): GenerativeActions {
  return {
    'draft.delete': {
      validate: values => values['id'] === draft.id,
      confirm: {
        title: `Delete “${draft.title}” permanently?`,
        description: 'This also removes all earlier revisions.',
        confirmLabel: 'Delete draft',
        destructive: true,
      },
    },
  }
}
```

Set `Chat.busy` while the response is growing. Open fences stay read-only and show source if the
response stops before the closing fence. A closed fence can accept input while subsequent prose arrives.
For a standalone panel, set `streaming` to false only when the program is complete. A new complete
program clears old fields and dialogs. Give distinct messages distinct React keys.

- Supplying `actions` denies unlisted intents. Without it, `onAction` must filter every intent.
  Without `onAction` the panel cannot send actions. A `confirm` or `destructive` flag on a button or
  form also opens `ConfirmDialog`. **Require sensitive confirmations in app code** because model flags
  can be omitted. Repeat authorization and validation in your server or Tauri command. Never use
  `event.intent` directly as an IPC command name or pass through an unchecked payload.
- Return the host promise. Sigrid blocks repeat dispatch until it settles. A rejected promise shows
  a localized error and keeps the inputs available for retry. Make host operations idempotent.
- Use `onDiagnostics` to inspect repairs and errors. Nested raised cards and metrics flatten, extra
  primary buttons become secondary, and more than five choices collapse into a `Select`. Inline panels
  leave the solid action to `PromptInput`. An incomplete or invalid final program offers a source view.
- Add charts with `extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeCharts({ BarChart }))`.
  Import `BarChart` from `@acaprino/sigrid/chart`. Give the resulting library to the renderer and use
  its `prompt` so the model sees the same components. The base preset adds no chart dependency.
- For workers and servers, import `parseGenerativeProgram`, `resolveGenerativeTree`, `g` and library
  builders from `@acaprino/sigrid/generative/core`. This entry has no React or DOM dependency.
  Parsing checks syntax. Resolution requires your part library and checks references and props.

Try **Assemblies → GenerativeSurface → Replay stream**. Open the revenue explanation and check that
no intent fired. In Chat, open Worker logs, then cancel the simulated rollback. Only a confirmed rollback
produces an event. Map each allowed intent to an explicit action in the host.
Verify that unlisted intents stay disabled. Use sample data when displaying submitted values.

## Review a document

`DocumentSearch` finds literal, case-insensitive matches. Enter and Shift+Enter cycle through them.
`onMatch` gives the original string’s start and exclusive end offsets, or `null` when a typed query has no result.
`TextDiff` compares drafts with semantic insertions and deletions. A large rewrite falls back to one replacement between the shared ends to bound memory.

```tsx
import { RevisionReview } from '@acaprino/sigrid/assemblies'

const original = 'Launch on 14 May.'
const edits = [
  { id: 'date', start: original.indexOf('14'), before: '14', after: '16', reason: 'Confirm the event date.' },
]

export function Review() {
  return <RevisionReview original={original} edits={edits} />
}
```

All offsets are UTF-16 indices in the same immutable original. Keep IDs unique and starts distinct.
`applyDocumentEdits(original, edits, decisions)` validates every suggestion before returning the text with accepted changes.
It returns `null` for stale, overlapping or out-of-range edits and for offsets that split a surrogate pair.
Keep the original immutable while reviewing. `onChange(text, decisions)` reports a draft after each decision, including Undo.
Persist it only when the user commits. Replacing the original or changing edit IDs, offsets or replacement text resets local decisions.
Rebuilding equivalent data preserves local work. Pass a new `revision` to `RevisionReview` or `ExtractionReview` to reset local state even for identical inputs.

`ExtractionField` pairs a value with its optional evidence and confidence. `ExtractionReview` collects fields with unique IDs.
A correction clears verification, and the original confidence is hidden for a changed value. Verify every non-empty field to enable JSON copy.
The JSON object maps field IDs to strings, preserving currency symbols, leading zeros and original formatting.
The app receives interim values and verification flags through `onChange`.

## Prepare text for sharing

`RedactionReview` keeps an editable original beside a separate preview. `RedactionPreview` and
`redactText(text, { email, phone, terms })` replace common email addresses, international phone numbers beginning with + and exact case-sensitive terms.
The helper returns `{ text, count }`. Equal values share a numbered placeholder. Overlaps merge.
The copy button uses only the resulting string. Changing the text clears the previous copy confirmation.
Dots can separate number groups. A full stop followed by a space ends the number, so a date in the next sentence stays intact.

Detection is heuristic. Check missed spellings, local number formats and identifying details manually.
The original remains in the input and application memory. The tool does not modify a file, PDF layers, metadata or images.
Never forward the original to a model when the user chose to share a masked copy.

## Accessibility and language

Escape closes an open citation and returns focus to its button. Votes are toggle buttons.
At either end of a set of replies, focus moves to the reverse arrow. Compacting context moves focus to the token total.
Each verification checkbox includes its field name in the accessible label.
The document actions use the host theme and `WordsProvider` for English and Italian. Translate application content such as titles, reasons, model names and field labels separately.
See [sources and licensing](component-provenance.md#code-and-assets-adapted-into-sigrid) for the Kokonut UI adaptations.

## If a turn stalls

Return the promise from an inquiry or a trail gate. The buttons share one lock until the promise settles.
A synchronous handler has a 400 ms guard. Keep longer waits in app state. A rejected approval needs
reconciliation. Read its status before replacing the waiting step. For a skipped question with no reason
use `{ answered: false, text: '' }` to get the localised label.

Each Markdown plugin has its own error fallback and retry. A fence keeps its place among fences of
the same language when surrounding prose changes. Use this for diagrams and formulae.

## Application cards

| Content | Host choice |
|---|---|
| A price, calendar, attachment or interactive record | An app component registered in `Chat.cards` |
| A question or approval | A host-created `inquiry` or `permission` part |
| A model-composed panel | `generativePlugin` with allowlisted actions |
| A formula or diagram in prose | A Markdown plugin |

A model may suggest a lookup. Build the card from validated application data and recheck all
side effects on the server. Never parse an approval, destination or component name from Markdown.
The app supplies the surface and uses outline or ghost actions. Only the composer has a solid button.

```tsx
import { createContext, useContext, useState } from 'react'
import { Button, Card } from '@acaprino/sigrid/primitives'
import { Note } from '@acaprino/sigrid/components'
import { Chat, defineChatCard, type ChatMessage } from '@acaprino/sigrid/assemblies'

type Quote = { room: string, price: string }
const Prepare = createContext<((id: string) => Promise<void>) | null>(null)
const cards = {
  quote: defineChatCard<Quote>({
    label: 'Quote',
    copyText: q => q.room + ' · ' + q.price,
    component: function QuoteCard({ id, data }) {
      const prepare = useContext(Prepare)
      const [error, setError] = useState('')
      return <Card title={data.room} description={data.price}>
        {error && <Note tone="error" title={error} />}
        <Button variant="outline" disabled={!prepare} onAction={async () => {
          setError('')
          try { await prepare!(id) }
          catch { setError('Could not load the offer. Check availability again.'); return false }
        }}>Prepare booking</Button>
      </Card>
    },
  }),
}

const messages: ChatMessage[] = [{
  from: 'assistant', id: 'm1', text: '', parts: [
    { type: 'text', id: 'intro', text: 'Available on Friday' },
    { type: 'card', id: 'q1', card: 'quote', data: { room: 'Arno', price: '€140' } },
  ],
}]

export function Offers({ prepare, send }: { prepare: (id: string) => Promise<void>, send: (text: string) => void }) {
  return <Prepare.Provider value={prepare}>
    <Chat cards={cards} messages={messages} onSend={send} />
  </Prepare.Provider>
}
```

Return the promise to `Button.onAction`. With several actions lock them together. A card that
throws while rendering gets a retry and calls `onCardError(error, { messageId, id, card })`.
New data also retries it. Missing components show a short note. Neither case exposes the payload.
A broken waiting card still needs the host to resolve it. Suspended content gets a skeleton.

With `parts`, the required `text` is the clipboard version. Leave it empty to concatenate prose
and successful card summaries. Other legacy content fields are ignored. User attachments follow
the bubble. Assign globally unique IDs to cards, inquiries and permissions, and stable per-type
IDs within the turn to other parts. A tool can share its permission's ID. Preserve each ID when
updating an answer. The final part alone streams. An open request keeps time, Copy and feedback
available. Retry is withheld during a pause and after approval. Without `parts`, `partsOf` preserves
the published order including settled receipts before prose.

Register cards and plugins outside render. Cache conversions by immutable source identity so
typing in the composer can reuse unchanged turns. Replace the source object for any changed turn.

```ts
function memoiseTurn<T extends object>(convert: (source: T) => ChatMessage) {
  const turns = new WeakMap<T, ChatMessage>()
  return (source: T) => {
    const message = turns.get(source) ?? convert(source)
    turns.set(source, message)
    return message
  }
}
```

## From request to receipt

Keep each request at its original index and replace it immutably by ID. The app supplies the
title, target, reason, caution and items from a server-verified proposal. Save the selected scope
in `scope` and any corrected values in `items`. Store the entire proposal with its decision.
Opening the receipt then shows the approved facts, who answered (`by`), when (`at` in epoch ms)
and the Markdown `detail`. Failure, partial completion and uncertainty expose details immediately.

| Handler result | What to show |
|---|---|
| Promise still outstanding | Both answers stay locked. Persist `busy` in the host if the card can unmount. |
| Promise resolves without a decision | The original card, for example after closing an editor without saving |
| Server guarantees nothing changed | Return `{ problem: 'Sign in and try again.' }` to let the person retry |
| Approval throws or rejects | Keep it locked. Store `{ allowed: true, status: 'unknown', text: 'No confirmation', followUp: { id: 'check', label: 'Check' } }` and reconcile by ID. |
| Denial or inquiry rejects | Show the problem and allow another answer. The server keeps the first answer. |
| Decision present | The host's decision takes precedence over a delayed answer. A follow-up or renewal can report its own problem. |

Set the decision **before** resolving a promise when an action has been accepted. A queued or
running action has no success mark. Use `done`, `partial`, `failed` or `unknown` when its outcome
is known. Use `allowed: false` for `expired`, `withdrawn` or `replaced` requests. On a refusal,
omit status and give a short explanation. A request to change a proposal creates a new ID and
marks the old one replaced after the server confirms the change. To retire an inquiry set
`{ answered: false, text: reason }`.

```tsx
<Chat ref={chat} messages={turns} cards={cards} onSend={send}
  onAllowPermission={async (message, request, scope) => {
    try {
      const result = await api.approve(request.id, scope)
      if (result.kind === 'unchanged') return { problem: result.reason }
      storeDecision(message.id, request.id, result.decision, scope)
    } catch {
      storeDecision(message.id, request.id, {
        allowed: true, status: 'unknown', text: 'No confirmation received.',
        followUp: { id: 'check', label: 'Check' },
      }, scope)
    }
  }}
  onDenyPermission={deny}
  onFollowUpPermission={async (message, request, action) => {
    if (action === 'check') storeDecision(message.id, request.id, await api.read(request.id), request.scope)
  }}
  onRenewPermission={renewFromServer} />
```

Check access, expiry and idempotency at the server on **every** write, including concurrent tabs.
Checking an uncertain outcome only reads state. Reconcile open and busy IDs on reload. Automatic
locks live in the mounted component. Without a persisted decision or busy flag a request reopens.
Synchronous handlers ignore another press for 400 ms. Return the promise for longer work.

### Time, focus and access

Compute `expiresAt = Date.now() + remainingMs` when the response arrives. Until expiry the card
shows a countdown and an accessible fixed time. It warns once with two minutes left, or halfway
through a shorter wait, with at least 20 seconds to act. Allow sufficient time from the outset.
For a limit below 20 hours provide renewal at least ten times. Revalidate availability, price
and access each time. An expired request that is still being answered waits for the server.
Renewal cannot repeat a pending or uncertain approval.

Use `holdToAllow` only for costly, irreversible or external actions. Always pair it with the
consequence in `caution` and a specific verb and object in `allowLabel`. It applies once. A hold
with a pointer, Enter or Space commits directly. A short activation opens the alternative
confirmation with focus on Cancel. No second confirmation follows a completed hold.

`pendingRequests(messages, { now: Date.now(), cards })` gives the oldest open items first.
A trail step may link to another permission via `approvalId`. In an effect after preparing a new
proposal, call `chat.current?.reveal(id)` to show the title without shifting focus. Explicit navigation
can pass `{ focus: true }`. A hidden request has a shortcut above the composer. The last turn's pause
clears log busy while leaving Stop and queue/steer available. With busy off the composer calls
`onSend`. Keep unsent text or withdraw the pending request when a new turn closes an interruption.

### Three adapters

The [executable examples](examples/chat-adapters.ts) and [fixtures](../test/chat-model.test.ts)
project the same quote, approval, tool and question from a recorded subset of each transport.
The app validates all inputs, stores snapshots and maps tool IDs to approved data. Steps, trails
and steer notes are host additions. No transport dependency is needed.

| Input | Ordered projection | Answer |
|---|---|---|
| AI SDK 7 | `data-quote` replaces its previous ID. A named or dynamic tool with human approval keeps the permission keyed by `approval.id` before the tool card keyed by `toolCallId`. A client tool asks a question. | `addToolApprovalResponse` or `addToolOutput` |
| AG-UI 1.0 | Accumulate text and reasoning. Apply validated activity patches. Persist each interruption across resume and place its permission by the matching tool call. | Resume with all interruption IDs |
| Host JSON | Validate the app schema, then pass the parts in order. | Call the app server by request ID |

After a yes, AI SDK `approval-responded` maps to queued, preliminary output to running,
final output to done and output error to failed. A false approval remains a denial.
Exclude automatic approvals. To edit inputs use a client tool or prepare a fresh proposal.
AG-UI and automatic AI SDK continuation may need every response before running. Show earlier
approvals as queued with a short explanation. Include abandoned requests with the batch
(a denial with a reason for AI SDK). Mark an approval that expires in the queue expired.
