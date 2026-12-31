# AI tools and document review

Start with [Document desk](../agents/examples/document-desk.tsx) for a working five-screen app. Its
**Assistant** screen is a [chat as wide as the page](#a-chat-as-wide-as-the-page).
In the showcase, open **Components → AI and documents** for parts such as `PromptInput`, `Conversation`, `Inquiry`, `ChainOfThought`, `ActionChecklist`, `ArtifactCard` and `ActionReceipt`.
Open **Assemblies → AI and documents** for `Chat`, `ResponseStream`, `GenerativeSurface`, `PromptTemplate`, `AgentSteering`, `AgentTrail`, `MatchReview` and document reviews.
Use **Assemblies → Workflows and communication** for `DecisionInbox`. In Sigrid Canvas choose **Document desk** and use **Interact** to try a screen.

For feedback on a design in Sigrid Canvas, follow the [canvas handoff](design-canvas.md#agent-handoff).
It scopes a local MCP session to an exported selection. The app’s own chat and tools are independent.

The running example keeps drafts, selected passages, the last answer, verified fields and revision decisions in app state.
Switching tabs preserves them. Reloading the app discards changes made while it was running.

For a reading with a timestamp, a comparison or a stay, see [offers and dates](chat-offers-and-ranges.md).
Use the same components in an app card and elsewhere in the app.

## Chat attachments

Install the [ArtCraft runtime](reference.md#artcraft-documents). Pass browser files to `Chat` in the
composer and on either side of the conversation. To place a file between other parts, use
`{ type: 'attachment', id, attachment }` in `parts`. Inside a custom card use
`<ChatAttachmentButton attachment={attachment} />`. All three open the same workspace on demand.
A server attachment is an app-owned `{ name, type?, load: (signal) => Promise<Blob> }`.
Resolve its ID with the signed-in user's credentials. Never open a URL suggested by a model.
Unsupported files keep a download action. Keep local files out of stored history and model requests.

```tsx
import { Chat, type ChatDocumentAgent } from '@acaprino/sigrid/assemblies'

const agent: ChatDocumentAgent = ({ prompt, format, steps, signal }) =>
  askAuthorisedModel({ prompt, format, steps }, signal)

<Chat messages={[{ id: '1', from: 'assistant', text: 'Your copy', attachments: [invoice] }]}
  attachments={selectedFiles} documents={{ agent, sessionKey: threadId }} onSend={send} />
```

The host supplies `askAuthorisedModel`, the file selections, thread ID and ordinary chat delivery.
Preview is local. Set `documents.editable` to false for preview only. By default edits are on a copy
and Save downloads it. To persist elsewhere use `documents.onSave(copy, original)` and reject on failure.
Use `documents.onAttach(copy, original)` for an explicit Attach a copy action on the draft.
Opening **Live agent** shows a separate prompt. Sending it permits one bounded sequence on this copy.
For each step return either `{ tool, args }` or a final plain `{ message }`. Validate the format's
[tool list](reference.md#artcraft-documents) and arguments on the server. Limit document excerpts,
treat tool results as untrusted data and never offer unrelated account actions. The next request receives
the actual results of earlier steps in this instruction. The limit is 12 calls. Stop, a mode change
or closing aborts the request and ignores late replies. A command already executing can finish.
Review changes and use Undo where needed. The [Chat gallery](http://127.0.0.1:5180/?view=assemblies#chat)
demonstrates the loop with an offline adapter.

## Explain a code path with a diagram

For an architecture answer, use a [closed JSON fence](diagrams.md#markdown-and-coding-agents)
and pass `diagramPlugin` (or `createDiagramPlugin(...)` from `@acaprino/sigrid/graph`) to `Chat.plugins`,
`MarkdownBlocks.plugins` or `MarkdownDocument.plugins`. Start with a [sequence of calls](../agents/diagrams.md#sequence)
when order matters. Ask for the file and symbol behind each message below the drawing.
Keep the source as text while it streams. Once the block closes and validates, the default plugin draws the diagram
with zoom controls, a raw JSON `Show source` / `Hide source` toggle and SVG/PNG export without loading React Flow or
requiring `@acaprino/sigrid/graph.css` (pass `createDiagramPlugin({ diagram: Diagram, interactive: true })` to opt into
interactive graph exploration).
Use the [repository walkthrough](diagrams.md#document-a-repository-with-codex) to check the answer.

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
| HIL text & choices | `Inquiry` (`/components`) | Pauses a turn (`inquiry` part or `ChatMessage.inquiries`) for free-text answers (controlled `value` / `onValueChange`, optional quick-fill `suggestions` or `multiline`), single/multiple choices (controlled `selected` / `onSelectedChange`, compacting >5 single choices into `Select` and supporting `allowCustom` «Other…»), or flat [editable `RequestField` values](chat-editable-requests.md) (`fields`), settling into a single status row with optional «Change». |
| HIL rights & scopes | `PermissionRequest` (`/components`) | Pauses a turn (`permission` part or `ChatMessage.permissions`) for scoped Allow / Deny decisions and optional [editable `RequestField` values](chat-editable-requests.md) (`fields`), settling into a compact receipt. It can [expire, be renewed, fail or get lost](#approvals-from-the-question-to-the-receipt). |
| Classification & mapping review | `MatchReview` (`/assemblies`) | Standalone, in `Chat.cards` or in `SIGRID_GENERATIVE`: reviews AI-suggested mappings with filter tabs, confidence swapping to «Corrected» on edit, automatic `SearchableSelect` above 12 targets (`searchable`), and promise-locked batch `onConfirm` with per-row errors. |
| Editable plan / checklist | `ActionChecklist` (`/components`) | Standalone, in `Chat.cards` or as `Checklist` in `SIGRID_GENERATIVE`: lets people toggle proposed steps, keeps `locked` items checked with visible `lockedReason`, optionally adds custom steps (`allowAdd`) and confirms once. |
| Generated output card | `ArtifactCard` (`/components`) | Standalone, in `Chat.cards` or in `SIGRID_GENERATIVE`: presents a `document`, `code`, `table`, `diagram`, `html` or `file` artifact with a still status mark (`drafting`, `ready`, `updated`, `error`), `onOpen`, `onDownload` and `copyText`. |
| Autonomous action receipt (host-only) | `ActionReceipt` (`/components`) | **Host-only** (standalone or in `Chat.cards`, **never** in `SIGRID_GENERATIVE`): compact receipt for a completed autonomous action (`done`, `partial`, `failed`, `undone`) with expandable `facts`, `onOpen` and promise-locked `onUndo`. |
| Components of the app | `Chat.cards` with `defineChatCard` (`/assemblies`) | A `card` part draws the app's own component inside a turn, between its texts and its requests. See [Cards of the app in a conversation](#cards-of-the-app-in-a-conversation). |
| Markdown UI & diagram fences | `Chat.plugins` (`generativePlugin`, `diagramPlugin` / `createDiagramPlugin`, `mermaidPlugin`) | Draws `sigrid-ui` surfaces, `sigrid-diagram` JSON fences (zoom, source toggle, SVG/PNG export and optional interactive `Diagram`) and `mermaid` blocks directly inside assistant prose. |

Wire `onAnswerInquiry`, `onAllowPermission` and `onDenyPermission` for the decisions the app supports.
Missing handlers disable their controls. A single-choice inquiry keeps only the first valid default.

### Cards of the app in a conversation

An answer that holds more than text is an ordered list of `parts`. They are drawn in the order of the list and stay
where they are when the person answers. With `parts`, the fields `reasoning`, `thoughtSteps`, `trail`, `tools`, `steers`,
`inquiries` and `permissions` of that message are not read. Messages without `parts` work as before.

Choose the way by who writes the content:

| What the turn shows | Use |
| --- | --- |
| Data and controls of the app (a quote, a calendar, a recap, `MatchReview`, `ActionChecklist`, `ArtifactCard`) | A `card` part, drawn by a component in `Chat.cards` |
| A completed autonomous action with optional Undo | Host-rendered `ActionReceipt` in a `card` part (never generated by a model) |
| A question the assistant needs answered (free text, choices or `RequestField` corrections) | An `inquiry` part |
| A right, a payment, a message to send: anything that needs a yes (optionally with `RequestField` edits) | A `permission` part |
| An interface the model composes from allowed parts | [`generativePlugin`](#stream-interactive-interfaces-acaprinosigridgenerative) in `Chat.plugins` |
| A diagram block inside Markdown (`sigrid-diagram` or `mermaid`) | [`diagramPlugin` / `createDiagramPlugin`](diagrams.md#markdown-and-coding-agents) or `mermaidPlugin` in `Chat.plugins` |

```tsx
import { Card } from '@acaprino/sigrid/primitives'
import { DescriptionList } from '@acaprino/sigrid/components'
import { Chat, defineChatCard, type ChatCardProps, type ChatCards, type ChatMessage } from '@acaprino/sigrid/assemblies'

type Quote = { supplier: string; amount: string }

function QuoteCard({ data }: ChatCardProps<Quote>) {
  return (
    <Card title={data.supplier} level={3}>
      <DescriptionList items={[{ name: 'Amount', value: data.amount }]} />
    </Card>
  )
}

// A constant outside the render: a new object would draw every turn again.
const CARDS: ChatCards = {
  quote: defineChatCard<Quote>({
    label: 'Quote',
    component: QuoteCard,
    copyText: (quote) => `${quote.supplier}: ${quote.amount}`,
  }),
}

const answer: ChatMessage = {
  id: 'answer-1',
  from: 'assistant',
  text: '',
  parts: [
    { type: 'text', id: 'found', text: 'This is the best offer.' },
    { type: 'card', id: 'quote-12', card: 'quote', data: { supplier: 'Northwind', amount: '€400' } satisfies Quote },
    { type: 'permission', id: 'pay-12', title: 'Pay Northwind?', allowLabel: 'Pay €400' },
  ],
}

<Chat messages={[answer]} cards={CARDS} onCardError={report} onSend={send} onAllowPermission={pay} />
```

- **Ids** are unique in the conversation and never change. A part with the same `type` and `id` keeps its focus, what was
  typed in it and its open rows while its data changes.
- **Replace the message object** when something in it changes. A turn is drawn again only for a new object.
- **Data** is the app's. Check what comes from a server or a model before it becomes `data`: the chat does not.
- **Actions** go from the card to the app's own functions, taken from a context or a store. Set `waiting: true` while the
  turn needs the person to use the card. A card never has a solid button (R3): the field of the chat has it.
- **Room**: the card draws its own surface, usually one `Card`. It is as wide as the column, so check it at 390px. When placing `MatchReview`, `ActionChecklist`, `ArtifactCard` or `ChangeSummary` inside a raised `Card`, pass `variant="plain"` so raised surfaces never stack (R4).
- **Failure**: a card that throws shows a note with «Try again» in its place and tells `onCardError`. The rest of the chat
  stays. An unknown name shows a short note and never the data. New `data` also gives the card another chance.
- **Copy** takes `text` when the message has one. Otherwise it joins the text parts and what each `copyText` returns.
- **A card of the person** goes in the `parts` of a `user` message, under the bubble.
- **A heavy card** can be a `React.lazy` component: a still shape keeps its place.

### Approvals, from the question to the receipt

Every answer handler of `Chat`, `PermissionRequest`, `Inquiry` and `AgentTrail` may return the promise of the send.
The request stays locked until it settles, so one press sends one answer.

| What happens | What the app does | What the person sees |
| --- | --- | --- |
| The send went through | Writes `decision` before the promise settles, `status: 'queued'` if the outcome comes later | A receipt in the same place |
| It was refused | Resolves with `{ problem: 'The bank is closed' }` | The problem beside the buttons, which work again |
| A no failed without a word | Rejects or throws | «That did not go through. Try again.» |
| A yes failed without a word | Rejects or throws, then finds out what happened and writes `decision` | «To check». The yes is not sent again |

`decision.status` says how it went: `queued`, `running`, `done`, `partial`, `failed`, `unknown`, `expired`, `replaced` or
`withdrawn`. The card writes the word in the language in use, and `text` adds the app's detail. Use `detail` for what
changed and what did not, `followUp` for one thing to do next (`onFollowUpPermission`), `by` and `at` for who answered and
when. The receipt opens again on the rows that were asked.

- **Expiry.** `expiresAt` is in the clock of the device: convert the time left that the server gives. The card says when it
  expires, warns once and then closes. Pass `onRenewPermission` whenever the time is short, because some people need more
  (WCAG 2.2.1). To renew, read the facts again and give a new `expiresAt`. The server must check the expiry too.
- **What cannot be undone.** `holdToAllow` asks for a hold. A click, a short key press or a screen reader opens a
  `ConfirmDialog` instead. Pair it with `caution` and an `allowLabel` that says the verb and its object.
- **What waits.** The chat says a new request once, without moving the focus. When requests are out of sight, a button over
  the end of the thread leads to each, from the oldest. `pendingRequests(messages, { now, cards })` gives the same list to a
  count in the menu. `ref.reveal(id, { focus: true })` leads to a part from elsewhere.
- **A gate of a trail.** Give the step the `approvalId` of the permission: it points there, asks nothing by itself and is
  counted once.
- **Corrections before a yes.** Use [editable fields](chat-editable-requests.md) for values the host permits
  the person to correct. If the action changes, mark the old request `replaced` and issue another.
- **Returning to a thread.** Put pending decisions above changes in a [summary card](chat-editable-requests.md#while-you-were-away).
  Open a row to reach the original part. Offer quick answers only where they are sufficient.
- **Try again** is not offered on an answer of `parts` while it waits, or once something in it was approved.

### Build the parts from your source

Sigrid imports no transport. These are the rules for a conversion, tried in `test/chat-model.test.ts` of the repository
with one turn from AI SDK 7, AG-UI 1.0 and plain JSON that gives the same parts. Its functions are in
`test/fixtures/chat-conversions.ts`.

| Part | AI SDK 7 | AG-UI 1.0 | Plain JSON |
| --- | --- | --- | --- |
| `text` | A `text` part. Its place in the list is the id | `content` of the assistant message | Your text block |
| `card` | A `tool-NAME` part: `input` and `output` become `data`, `toolCallId` the id | An entry of `toolCalls`: parse `arguments`, its `id` is the id | Your block with its id |
| `permission` | A tool part with `approval` and without `isAutomatic`, in every state. The id is `approval.id` | An interrupt of `RUN_FINISHED` with the same `toolCallId`. Its `id` is the id, `expiresAt` is an ISO date | Your approval id |
| `inquiry` | A tool without `execute` that asks a question | An interrupt with `reason: "input_required"` | Your question |

1. Put the permission before the card of the same tool, and keep it in the list after the answer. AG-UI sends only the
   open interrupts, so the app keeps the ones already answered.
2. Draw nothing from a tool whose input is still arriving. Check the input with your schema.
3. Write `title`, `items` and `expiresAt` in the app, from the checked values. Never take the words of a request from the model.
4. In AI SDK, `approval.approved === false` is a no. After a yes, `approval-responded` is `queued`, `output-available` is
   `done` (`running` while `preliminary`) and `output-error` is `failed`.
5. Both wait for all the open answers before they go on. Until then show the first as `queued`, with a text such as «Starts
   when you answer the others too». Send what expired, was replaced or was withdrawn as abandoned with the rest:
   `cancelled` in AG-UI, a no with a reason in AI SDK.
6. New text sent while a request waits closes it in both. Mark it `withdrawn`, or keep the text until the person answers.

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
| A condition affects the task | Generate an inline `Note` for the reported state. Keep essential consequences visible. Work still under way is `tone=progress`, never `info`. The host tracks live problems and removes its banner when the cause clears. |
| A write finished | The host updates the item after success. Use `Toasts` or a host-rendered `ActionReceipt` card for a receipt or Undo when useful. Never announce success merely because the stream ended, and never let a model generate `ActionReceipt`. |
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
React components `Toasts`, `ActionReceipt`, `Drawer`, `Sheet`, `Dialog`, `ConfirmDialog`, `Inquiry`
and `PermissionRequest` live outside the model's vocabulary. Generate the prompt from the active
library to see what the installed version supports.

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
- Use `onDiagnostics` to inspect repairs and errors. Nested raised surfaces (`Card`, `Metric`,
  `ChangeSummary`, `MatchReview`, `Checklist`, `ArtifactCard`, including inside `Tabs`) flatten to
  plain surfaces, extra primary buttons become secondary, and more than five choices compact
  (`Select` for single choice, a closed `Disclosure` for `ChoiceField` with `multiple=true`). Inline
  panels leave the solid action to `PromptInput`. An incomplete or invalid final program offers a
  source view.
- Add charts with `extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeCharts({ BarChart }))`
  (any subset of the 7 chart adapters from `@acaprino/sigrid/chart`) and diagrams with
  `extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeDiagrams({ Diagram }))` (taking `Diagram`
  from `@acaprino/sigrid/graph`). Give the resulting library to the renderer and use its `prompt` so
  the model sees the same components. The base preset adds no chart or graph dependency.
- For workers and servers, import `parseGenerativeProgram`, `resolveGenerativeTree`, `g` (including
  `g.nullable(schema)` for nullable scalar or array slots) and library builders from
  `@acaprino/sigrid/generative/core`. This entry has no React or DOM dependency.
  Parsing checks syntax. Resolution requires your part library and checks references and props.

### Available generative parts

`SIGRID_GENERATIVE` provides **39 core parts**, plus **7 opt-in chart adapters** and **1 opt-in diagram adapter**:

| Group | Parts |
| --- | --- |
| Layout and surfaces (9) | `Column`, `Cluster`, `Split`, `Grid`, `Section`, `Separator`, `Card`, `Disclosure`, `Tabs` |
| Content and data (16) | `Text`, `Badge`, `Popover`, `Note`, `Metric`, `DescriptionList`, `ItemList`, `Steps`, `Table`, `ComparisonList`, `ChangeSummary`, `Progress`, `Sparkbars`, `BarList`, `CategoryBar`, `Tracker` |
| Forms (10) | `Form`, `TextField`, `ChoiceField` (single choice or `multiple=true` + `defaultValues`, folding >5 options behind `Disclosure`), `SwitchField`, `CheckboxField`, `NumberField`, `SliderField`, `DateField`, `DateRangeField`, `Checklist` |
| Actions (4) | `Button`, `Suggestions`, `MatchReview`, `ArtifactCard` |
| Opt-in charts (7) via `createGenerativeCharts` | `BarChart`, `LineChart`, `ComboChart`, `PieChart`, `RadialGauge`, `Treemap`, `Heatmap` (from `@acaprino/sigrid/chart`) |
| Opt-in diagrams (1) via `createGenerativeDiagrams` | `Diagram` (from `@acaprino/sigrid/graph`, all 21 UML, C4, DAG, DFD and graph types) |

**Host-only boundary:** `ActionReceipt` is intentionally absent from `SIGRID_GENERATIVE` (a model referencing it gets `unknown-part`). Completed autonomous action receipts and Undo always come from host code, never from a generated program.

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
