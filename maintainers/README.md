# Sigrid maintainer documentation

This directory is for repository maintenance and review. The npm package excludes it.

Start every change with the [mandatory coherence review](../AGENTS.md#mandatory-coherence-review-for-every-sigrid-change).

- [Motion patterns](../docs/motion.md) maps interactions to named movements. Use the [motion checks](testing.md#testing-motion) to verify a change under each preset and reduced motion.
- [Sigrid testing framework](testing.md) specifies the four-layer test pyramid, isolated bench harness (`showcase/test-bench.html`), shared Playwright contract helpers (`test/browser/helpers/component-contract.ts`), bench authoring rules, templates, and procedures for adding, adapting, and retiring tests.
- [Performance rules for Sigrid's code](performance.md) says how to keep startup, style recalculation, module evaluation and an app's bundle light in Chromium and Firefox, and how to measure a change with `scripts/perf.mjs`. The agent `.claude/agents/sigrid-optimizer.md` repeats the whole pass step by step.
- [Reviewing native interaction and accessibility](reviews/native-interaction.md) covers review criteria, verification commands, and the findings from the review of `f09a717`.
- [Primitive showcase review](reviews/primitive-showcase.md) records the verified fixes, browser coverage and remaining platform checks for the 21 primitive pages.
