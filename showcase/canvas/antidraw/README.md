# Antidraw code in Sigrid Canvas

These files come from [Antidraw](https://github.com/AntidrawHQ/antidraw/tree/3619a557c49ec19fd0ca041d4b0f1cfd2a0f43a4) 0.0.27-alpha, commit `3619a557`, under the [MIT licence](LICENSE).
`agent`, `renderer` and `shared` keep their paths under `packages/shell/src`, and `@/` in an import is this folder.
`plugin-runtime` comes from `packages/plugin-runtime`.
The [provenance register](../../../docs/component-provenance.md#sigrid-canvas) lists each file and whether it is patched.

## See what Sigrid changed

Commit [`12053b09`](https://github.com/acaprino/sigrid/commit/12053b09) contains the upstream files byte for byte. Run this from the repository root:

```bash
git diff 12053b09 -- showcase/canvas/antidraw
```

A file missing from that commit was written for Sigrid. Keep patches small and mark one that is not obvious with
`// Sigrid:`. Do not reformat copied code: it makes the next update harder. Keep that commit in the history: a squash merge would lose it.

## Bring in a later Antidraw version

Start from a clean Sigrid checkout. Set `ANTIDRAW` to an Antidraw checkout and `NEW` to the commit to import.

1. Compare the copied files between the two versions. `xargs ls` leaves out the ones Sigrid has since removed:

   ```bash
   git ls-tree -r --name-only 12053b09 showcase/canvas/antidraw/agent/ showcase/canvas/antidraw/renderer/ \
     showcase/canvas/antidraw/shared/__tests__/ showcase/canvas/antidraw/shared/design.ts |
     xargs ls 2>/dev/null |
     sed 's|^showcase/canvas/antidraw|packages/shell/src|' |
     xargs git -C "$ANTIDRAW" diff --full-index 3619a557 "$NEW" -- > antidraw.patch
   ```

2. Apply the changes. Git merges them with the Sigrid patches and marks the conflicts:

   ```bash
   git apply --3way -p4 --directory=showcase/canvas/antidraw antidraw.patch
   ```

3. Compare by hand what lives under another path: `tagSource` in `packages/plugin-runtime/plugin.ts`, its test, and
   `packages/shell/src/shared/utils/rev.ts`, which is `revOf` in `bin/canvas-selection.mjs`. Look for new upstream files too.
4. Run `npx vitest run showcase/canvas/antidraw test/canvas.test.ts`, `npm run showcase:typecheck` and the browser spec
   `test/browser/systems/design-canvas.spec.ts`.
5. Update the commit and version here, in the provenance register and in [`THIRD_PARTY.md`](../../../THIRD_PARTY.md#antidraw).
   For the next update, compare from the commit you imported, not from `3619a557`.

## What was left out

| Part of Antidraw | Why |
| --- | --- |
| Electron app, accounts, chat, publishing, cloud services, dashboard, thumbnails | Canvas compares the showcase's own screens in a browser. An agent works through a [file or a local server](../../../docs/design-canvas.md#agent-handoff). |
| Design panel | It writes pixel and hex values. Sigrid screens use theme tokens. The copied `agent` can still preview styles, and nothing asks it to. |
| `lib/theme.ts`, `canvas/canvas-file.ts` | The scheme and the board are kept by Sigrid. The published layout is read by `intakeLayout` in `showcase/canvas/layout.ts`. |
| `canvas-edit/undo-stack.ts` | The board has one Undo history, in `showcase/canvas/layout.ts`. |
| `keys/dispatcher.ts`, `keys/WorkspaceKeys.ts`, `inspector/InspectorControls.tsx`, `comments/CommentControls.tsx` | Keys run through Sigrid's commands. |
| `comments/PreviewComments.tsx`, `comments/use-comment-actions.ts`, `inspector/TagChips.tsx` | They serve Antidraw's preview window, server and chat. |
| Most of `plugin-runtime` | It serves an Antidraw workspace. Only the source locations are needed here. |
| `@ui-sdk`, `lucide-react`, `sonner`, `@tanstack` packages, interface assets | Controls, icons and notices are Sigrid's. |
| Property tests | They need `fast-check`, which Sigrid does not install. |

## Kept but not used

`Canvas.tsx` still has these upstream options, so that a later version merges with fewer conflicts. The board does not
use them:

- Auto height: every frame has the size a person gave it, so two frames can be compared. `sizeMenu.Covers` goes with it.
- `onLayoutsChange`, `moveFrames`, `flushMoves` and `onFramesMoved`. The board hears of a gesture through `onLayoutsCommit`
  and places frames with `placeFrames`.
- `lineUp`, for frames that come without a place.
- `onFrameActivity`, `onSeeCode`, `onRefresh`, `keysOff` and `readOnly`.
