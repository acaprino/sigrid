# ADR-0004: A chat holds ordered parts, and the app's own cards

- **Status:** Approved (the owner, 2026-12-25, with the spec of the chat with cards and approvals)
- **Date:** 2026-12-26
- **Scope:** `src/assemblies/chat.tsx`, `src/assemblies/chat-model.ts`, `src/components/permission-request.tsx`, `src/components/conversation.tsx`

## 1. Context

`Chat` drew only Sigrid's parts, in a fixed order. An app that had to show a quote or a calendar in an answer wrote it into
the Markdown as a fence for a plugin. The data then travelled in the text, ended up in Copy, had no id, and one error
emptied the chat. A request that was answered also moved above the text that followed it.

## 2. Decision

1. A message may hold `parts`, an ordered list. The order of the list is the order on the page, before and after an answer.
   The older fields are read as parts too (`partsOf`), so there is one way to draw.
2. A `card` part names an entry of `Chat.cards`. The app draws it with its own component and its own data. The chat gives it a
   place, a name, a shelter from errors and a way to be reached, and no surface.
3. Approvals stay in `PermissionRequest`. There is no second approval card. Its handlers may return a promise, and a yes that
   got lost is never sent again.
4. Sigrid imports no transport. The rules to build parts from AI SDK, AG-UI and JSON are in
   [the guide](../ai-documents.md#build-the-parts-from-your-source).

## 3. Discarded

- **Cards inside Markdown**: the defects above.
- **Everything through the generative surface**: the model would write prices and approvals.
- **One `onRespond` for every request**: it breaks today's signatures and loses the types of the answers.
- **A generic `onCardAction`**: a card can already call the app.

## 4. Consequences

- Existing apps change nothing. A turn is memoised by its message object, so an app that changes a message in place must
  replace it instead.
- «Try again» is not offered on a message of `parts` once something in it was approved.
