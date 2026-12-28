# Correcting a request and returning to a conversation

## Acceptance criteria for phase 4

- Before approving or answering, the person can edit a flat set of text, number, date, range, choice and switch values. The host receives one complete, typed set including unchanged values, zero and false. Existing requests keep their old signatures and appearance.
- A rejected field is identified by its name with the host's words beside the control. Drafts survive a recoverable failure. Resubmission uses the corrections, with the same protection against duplicate or uncertain approvals as before.
- The host validates every value and records the actual result. A decided request has no active editor. A reopened receipt shows the facts the host accepted.
- In a return summary, waiting decisions precede recent changes. Opening a row navigates without acting on it. Opening works without quick answers and alongside either or both quick answers. All controls are usable by keyboard and touch, in narrow layouts, without a nested card surface.
- Existing examples and test scenarios continue to work. All new toolkit wording is available in English and Italian.

## Ask for corrections

Supply a flat `fields` array on `PermissionRequest` or `Inquiry`. The app chooses each label,
type and stable ID. A date is a local `YYYY-MM-DD` string, a period has `start` and `end`,
and either can start as `null`. A choice sends its value, a switch sends a boolean and a number
uses the limits and step of `NumberField`. The default minimum is zero. Use a unique request
ID in a chat, or a React key when replacing a stand-alone question with another.

```tsx
import { PermissionRequest, type RequestField } from '@acaprino/sigrid/components'

const fields: RequestField[] = [
  { type: 'text', id: 'guest', label: 'Guest', value: 'Rossi' },
  { type: 'number', id: 'children', label: 'Children', value: 0, max: 3 },
  { type: 'date', id: 'due', label: 'Payment date', value: null },
  { type: 'range', id: 'stay', label: 'Stay', value: { start: '2026-11-02', end: '2026-11-05' } },
  { type: 'choice', id: 'room', label: 'Room', value: 'a', options: [
    { value: 'a', label: 'Arno' }, { value: 'b', label: 'Boboli' },
  ] },
  { type: 'switch', id: 'pickup', label: 'Airport pickup', value: false },
]

<PermissionRequest title="Update the booking draft?" fields={fields} decision={decision}
  items={items} onDeny={decline} onAllow={async (scope, values) => {
    const result = await saveDraft(requestId, scope, values)
    if (!result.ok) return { problem: result.message, fields: result.fieldErrors }
    setItems(result.items)
    setDecision(result.decision)
  }} />
```

With fields, `onAllow(scope, values)` and `onSubmit(answer, values)` receive all current
values keyed by ID. Chat prepends the message and the request to these arguments.
In an inquiry without options the fields replace the free-text control. The first argument
keeps the existing text shape with empty text. With options, the first argument is the
selected choice. Without fields, the original argument list is unchanged. Deny and Skip
send no draft.

Validate the ID, permissions, expiry and **every** value on the server. Resolve the promise
with a short `problem` for the whole request and optional `fields` keyed by field ID, for
example `{ problem: 'Check the booking.', fields: { room: 'Already taken.' } }`. The person
can edit and retry. A lost approval remains locked until the host checks the outcome.
On success replace the message object, supply the accepted facts in `items` and record
the outcome in `decision`. Use the host's confirmed summary in `Inquiry.decision.text`.
If the action or its consequences change, withdraw the old request and issue a new one.

For autonomous actions that already completed without pausing for a `PermissionRequest`, render a
host-owned `ActionReceipt` (`@acaprino/sigrid/components`) in a `Chat` `card` part instead. It shows
an explicit status (`done`, `partial`, `failed` or `undone`), expandable `facts`, optional `onOpen`,
and promise-locked `onUndo`. Like `PermissionRequest`, `ActionReceipt` stays host-only and is never
part of `SIGRID_GENERATIVE`.

## While you were away

Register an app card with `defineChatCard`. Use a `Column` with `DecisionInbox` first and
`ChangeSummary` second. Both already provide their own surface (`ChangeSummary` defaults to
`variant="raised"` and accepts `variant="plain"` when placed inside a raised `Card` for R4). Use the inbox's
`onOpen(item)` and each change's `onOpen()` to navigate. A row can have either, both or
neither of the quick answers. Leave them off when an approval needs review or a hold.

The [guest list example](../showcase/demos/return-summary.tsx) opens an earlier part via
`ChatHandle.reveal(id, { focus: true })`. It uses the same source of decisions for the
thread and the summary. Opening a row leaves it pending. Answering it updates both places.
