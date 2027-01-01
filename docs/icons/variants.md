# Native icon styles

The [pack table](README.md) lists entry points, default styles and corner options. Every variant supplies
the full list of semantic icons and control glyphs. It keeps the family ID, so a saved look stores the
variant separately. The showcase imports each selected entry on demand. An app imports its chosen entry directly.

## Geometry

| Family | Source geometry | Rendering contract |
|---|---|---|
| coolicons | 24px. Sharp, regular and round drawings have their own paths. | Use the sharp outline for Neo-Tokyo. Keep the upstream layers for duotone, duocolor and bulk. |
| Keyline | 24px. Sharp and round families have separate paths. | Use stroke by default. Keep the distinct two-tone and duotone layers. |
| TDesign | 24px, square terminals | Keep stroke edges sharp and render solid shapes without added strokes. |
| Siemens iX | 512-unit industrial symbols | Keep filled path contours and counters. For subjects outside the industrial set, use the closest native silhouette. |
| Iconaut | 24px outlines and layered paths | Use line by default. Map solid to filled and duo to two-tone. |
| Fluent UI | System icon contours drawn again for 12, 16, 20, 24, 28, 32 and 48px | Import every size the map's icon has (`home-24-regular` brings `home-16-regular` and the others) as `fits` of one glyph, each in its own viewBox, and pair regular with filled at the same size. |
| MingCute | 24px contours | Preserve the line and fill paths, winding rules and cutouts. |
| Omakase | 24px master vectors with 20px and 16px pixel-snapped drawings and the stroke fitted to each (`2.25`, `1.8`, `1.5`; `1.25` from 48px), rounded and sharp geometries, 1.5 and 2.0 solid contours, and negative-space slash cutouts | Use rounded stroke by default. Give every stroke glyph its three drawings and their strokes as `fits`; an icon without a snapped drawing keeps its master at the fitted stroke. Map `filled` to 1.5 solid (2.0 at 16px, as upstream does) and `bold` to 2.0 solid, preserve `square`/`miter` terminals on `sharp`, keep `two-tone` (`0.6`) and `duotone` (`0.3`) layers tunable via `IconProvider`, and cut slash gaps with React `useId()` masks. |
| Phosphor | 256px contours | Preserve the thin, light, regular, bold, fill and duotone geometry. |
| Tabler, Remix Icon and Carbon | Original default paths and matching solid variants | Preserve the native grid of each drawing. Retain the default icon when the upstream name has no filled counterpart. Carbon also takes the 16, 20 and 24px glyphs of `@carbon/icons` where it has them. |

Outlines use `svgGlyph` with the stroke the set was drawn with, which scales with the icon. Sharp outlines use `data-glyph-sharp`.
Closed contours use `fillGlyph`. Preserve opacity, transforms and winding on layered shapes. Avoid
simulating a filled icon by setting a CSS fill on an outline. Inspect paired states and directional
glyphs at small sizes, in both schemes, with the [shared rendering checks](README.md).

## Updating a snapshot in the toolkit checkout

1. Inspect the upstream drawing and its licence. Record the version and tarball SHA-512 in
   `scripts/icon-sources.json` and update [the notices](../../THIRD_PARTY.md) and [provenance](../component-provenance.md).
2. Edit the matching column of `scripts/icon-map.json`. Its first row gives the source order.
   Keys prefixed by `@` belong to control chrome. For example, Siemens iX maps `checkCircle` to `success`.
3. Run `node scripts/icon-packs.mjs` with Node and tar available, or pass one ID such as `coolicons`.
   This downloads and verifies only the pinned snapshots. Keep the generated TypeScript in the checkout.
   The original base modules for Phosphor, Tabler, Carbon and Remix remain hand maintained.
4. Preview in **Icons**, compare the exported setup and run the [toolkit checks](../../AGENTS.md#verify-the-toolkit).
