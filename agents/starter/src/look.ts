// The look of the app and where the person's choices are kept: one complete generic ThemePreset, read by the entry file
// (which puts it on the page before the first paint) and by the app (which wires light/dark, icons and sounds).
// App.tsx selects the matching icon pack and lays out AppShell explicitly. Review both when changing the base theme.
import { extendTheme } from '@acaprino/sigrid'
import type { SchemeCommandsOptions } from '@acaprino/sigrid/assemblies'

/** The name of the app: its bar, its window, the keys its choices are kept under. */
export const APP = { id: 'sigrid-app', name: 'Sigrid app' }

/**
 * The complete theme of the app: pick one of Sigrid's built-in themes (`dreamdiver`, `neotokyo`, `margin`,
 * `kinetic`, `ashfall`, `meridian`, `brera`, `andante`, `velina`, `lume`, `office-pro`) and override only what is yours — typically `color` (the single brand seed colour from which
 * the OKLCH engine computes light & dark tokens), optional `harmony` (`monochromatic`, `complementary`, `analogous`,
 * `tetradic`), `spot`, `density` or `font`. Ashfall defaults to native OS-hinted `SYSTEM_FONT`, crisp 1px hairlines and
 * defined pane separation for 96 DPI and HiDPI GUIs alike. Preview a seed with `npm exec --no -- sigrid-colors` followed by the quoted colour.
 */
export const THEME = extendTheme('ashfall', {
  id: APP.id,
  label: APP.name,
  // design-check-ignore-next-line color-value: the app's own colour, the one value the theme engine starts from
  color: '#3f6dd7',
})

export const LOOK: SchemeCommandsOptions = {
  theme: THEME,
  storageKey: `${APP.id}.scheme`,
}

/** Motion, sound and action display are the person's choices, kept between visits under these keys. */
export const MOTION = { storageKey: `${APP.id}.motion`, defaultEnabled: false }
export const SOUND = `${APP.id}.sound`
export const ACTION_DISPLAY = { storageKey: `${APP.id}.action-display` }

/**
 * The language the toolkit's parts speak (`en` or `it`, `WORDS_BY_LANGUAGE`), the person's choice, kept under this key:
 * English until they choose. The app's own words are its own, written in its language.
 */
export const LANGUAGE = `${APP.id}.language`
