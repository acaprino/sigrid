# ADR-0002: One registry of movements, raised limits, and the person's motion settings

- **Status:** Approved (2026-12-02)
- **Date:** 2026-12-02
- **Scope:** `@acaprino/sigrid` (`src/internal/motion-registry.ts`, `src/internal/motion.ts`, `src/styles/theme.css`, `src/assemblies/LookSettings.tsx`, `src/assemblies/motion-commands.tsx`, `showcase`, `docs`)

---

## Current implementation

The decision below records the original timing scale and scope on 2026-12-02. The 2026-12-15 migration retained
one registry and adopted Motion Primitives inside Sigrid’s settings. The current [motion guide](../motion.md)
and [registry](../../src/internal/motion-registry.ts) supersede the original times, effect limits and preview rules.
Rich uses the 90, 140, 190, 280 and 340 ms scale. Calm shortens larger transitions and Minimal retains essential
feedback. Gesture feedback and changes in visible data share the same per-movement overrides and reduced-motion gate.

## 1. Context

The toolkit's times, distances and scales were written three times (the stylesheet's `:root`, `motionVariables`, the script's constants) and many more by hand in single rules. Nothing could be turned off or tuned one movement at a time, and three transitions moved with `animated` off. The owner asked for a motion system that feels premium, is the same in every part, and that a person can configure and disable.

## 2. Decision

1. **One source.** `src/internal/motion-registry.ts` holds the times (100, 150, 200, 320, 400 ms), the travel, the scales, the resistances, the stagger, the follow-through, the busy times, the two springs and every named movement (`MOVEMENTS`). The stylesheet's `:root` is only the first paint, written from the registry.
2. **Every movement has a name.** Each has `--motion-t-<name>`, 0 when it does not play. No rule of the stylesheet reads a time without one. An exit keeps a floor of 1 ms, so a layer still leaves the page.
3. **Limits raised (the owner, 2026-12-02).** Times up to 400 ms for rare moments, and a lively spring (about 4.6% over) only for a thing turned on, a completion and the end of a path. Still out: loops, spinners, tilt under the pointer, motion on load.
4. **Frequency.** A movement swept from the keyboard many times a day (the command palette, the panel of a tab) is still until the person turns it on.
5. **Behaviours on every part they fit**, not on one: the press, the stagger of what arrives together, the follow-through, the refusal that swings, the rubber band, the words of a wait only after 300 ms.
6. **The person's settings.** `MotionSettings`: a preset (`premium`, `calm`, `quiet`), each movement on or off and at its own speed, and each behaviour (`bounce`, `stagger`, `follow`, `swing`) switched over the preset. Offered with `MotionChoice`, kept with `useKeptMotion` and `applyKeptMotion`, in the palette with `useMotionCommands`.
7. **No gallery of rules.** The showcase shows the navigations and the settings; how a part moves is seen on the part.

## 3. Consequences

- The default preset is `premium`: an app that turns `animated` on looks different from before. `DEFAULT_MOTION_PRESET` puts it back to `calm` in one line.
- A part added to the toolkit names its movement in the registry before it moves.
- The [motion patterns](../motion.md) describe reversals, shared geometry and the components that use each movement.
