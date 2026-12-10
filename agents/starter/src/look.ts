// The look of the app and where the person's choices are kept: constants, read by the entry file (which puts them on
// the page before the first paint) and by the app (which offers the choices). Change the values here, nowhere else.
import { colorTheme, type DensityId, type FontId, type HeadingWeight } from '@acaprino/sigrid'
import type { SchemeCommandsOptions } from '@acaprino/sigrid/assemblies'

/** The name of the app: its bar, its window, the keys its choices are kept under. */
export const APP = { id: 'sigrid-app', name: 'Sigrid app' }

/**
 * The colours: one colour of the app's own, from which the engine works out every token in light and in dark, an
 * optional colour-wheel `harmony` (`monochromatic` default, `complementary`, `analogous`, `tetradic`), and an optional
 * custom `spot` (`#rrggbb` or `null`) for what asks for attention now. To see what a colour gives before choosing it,
 * give it to `npx --no sigrid-colors`. `shape` is the corners: `square`, `sharp`, `soft` (default) or `round`.
 * The tone (`calm`, `balanced` default, `vivid`) adjusts vividness/lightness across accents, spot, charts and terminal.
 */
export const LOOK: SchemeCommandsOptions = {
  theme: {
    // design-check-ignore-next-line color-value: the app's own colour, the one value the theme engine starts from
    ...colorTheme({ id: APP.id, label: APP.name, color: '#3f6dd7' }),
    shape: 'soft',
  },
  storageKey: `${APP.id}.scheme`,
}

/** The measures of controls and rows: `compact`, `normal` or `large`. */
export const DENSITY: DensityId = 'normal'

/**
 * The type: the font of the interface and, if the titles or numeric figures have another, theirs (`applyHeadingFont`,
 * `applyNumericFont`). Twelve OFL families (`BUNDLED_FONT_IDS`) come with the toolkit (`fonts.css`): `instrument`
 * (default), `plex`, `inter`, `lexend`, `atkinson`, `nunito`, `figtree`, `archivo`, `serif`, `exo`, `chakra` and
 * `mono`. Any other id of `FONTS` falls back along its stack unless the app loads its files. For a ready-made direction
 * (font, corners, material, density and tone together), see `ambientTheme`, `ambientTone` and `applyAmbient`; for one
 * that also sets the surfaces, the edges and the room inside cards, `directionTheme`, `directionTone` and `applyDirection`.
 */
export const FONT: FontId = 'instrument'
export const HEADING: { font: FontId; weight: HeadingWeight } | null = null

/** Motion and sound are the person's choice, kept between visits under these keys. Both start off. */
export const MOTION = { storageKey: `${APP.id}.motion`, defaultEnabled: false }
export const SOUND = `${APP.id}.sound`

/**
 * The language the toolkit's parts speak (`en` or `it`, `WORDS_BY_LANGUAGE`), the person's choice, kept under this key:
 * English until they choose. The app's own words are its own, written in its language.
 */
export const LANGUAGE = `${APP.id}.language`
