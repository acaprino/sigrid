# Antidraw code in Sigrid Canvas

These files come from [Antidraw](https://github.com/AntidrawHQ/antidraw/tree/3619a557c49ec19fd0ca041d4b0f1cfd2a0f43a4) 0.0.27-alpha, commit `3619a557`, under the [MIT licence](LICENSE).
`agent`, `renderer` and `shared` keep their paths under `packages/shell/src`. `plugin-runtime` comes from `packages/plugin-runtime`.
The [provenance register](../../../docs/component-provenance.md#sigrid-canvas) lists what each folder supplies and what was left out.

## See what Sigrid changed

Commit [`12053b09`](https://github.com/acaprino/sigrid/commit/12053b09) contains the upstream files byte for byte. Run this from the repository root:

```bash
git diff 12053b09 -- showcase/canvas/antidraw
```

A file missing from that commit was written for Sigrid.

## Bring in a later Antidraw version

1. In an Antidraw checkout, compare the last imported commit with the new one:

   ```bash
   git diff 3619a557 <new-commit> -- packages/shell/src packages/plugin-runtime
   ```

2. Apply the changes that affect the files here. Keep the Sigrid patches.
3. Run `npx vitest run showcase/canvas/antidraw`.
4. Update the commit and version here, in the provenance register and in [`THIRD_PARTY.md`](../../../THIRD_PARTY.md#antidraw).
