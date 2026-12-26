# ADR-0004 · Ordered turns and application cards

Proposed on 26 December 2026 for the chat assembly.

A priced offer must keep its identity as words stream around it. A quoted code fence can
come from anyone. Letting it choose a price, destination or approval would cross a trust boundary.

The host constructs ordered parts from validated application state. It registers components by
name and keeps responsibility for actions, persistence, authorisation and idempotency. Sigrid
owns presentation, stable keys, error isolation, copying and focus. Legacy messages project to
the same parts. Each receipt keeps its request ID. Transport adapters stay in the host.

This keeps the component registry independent of model output, keeps the clipboard readable
and allows one broken card to recover without discarding the conversation.
See [Application cards](../ai-documents.md#application-cards).
