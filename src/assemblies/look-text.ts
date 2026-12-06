// The words of the look settings in each language the toolkit speaks (`SigridLanguage`): the choices an app puts in
// its settings take their words as a prop (`text`), and here they are ready in English and in Italian, so no app
// translates them. `MotionChoice` and `SoundSettings` also read theirs from `WordsProvider`; the others (the base
// colour, the combination, the tone, the themes, the density and the switch of the sounds) only from `text`. The notes
// of the themes are the app's (its themes are its own): an app adds them to `themeCatalog.notes`.
import type { SigridLanguage } from '../languages'
import { DEFAULT_WORDS } from '../words'
import { ITALIAN_WORDS } from '../words-it'
import type { BaseColorText, DensityText, MotionChoiceText, PaletteComboText, SoundChoiceText, ThemeCatalogText, TonePresetText } from './LookSettings'

/** The English words of `MotionChoice`: the toolkit's (`DEFAULT_WORDS.motionChoice`). */
export const DEFAULT_MOTION_CHOICE_TEXT: MotionChoiceText = DEFAULT_WORDS.motionChoice

/** The Italian words of `MotionChoice`, every movement named (`ITALIAN_WORDS.motionChoice`). */
export const ITALIAN_MOTION_CHOICE_TEXT: MotionChoiceText = ITALIAN_WORDS.motionChoice

/** The words of `MotionChoice` in each language, for an app that passes `text` itself. */
export const MOTION_CHOICE_TEXT_BY_LANGUAGE: Readonly<Record<SigridLanguage, MotionChoiceText>> = {
  en: DEFAULT_MOTION_CHOICE_TEXT,
  it: ITALIAN_MOTION_CHOICE_TEXT,
}

/** The words of the other choices of the look, one for each choice (`BaseColorChoice`, `PaletteComboChoice`…). */
export interface LookText {
  readonly baseColor: BaseColorText
  readonly paletteCombo: PaletteComboText
  readonly tonePreset: TonePresetText
  /** The notes of the themes are the app's: none here. */
  readonly themeCatalog: ThemeCatalogText
  /** The toolkit's three densities (`DENSITIES`) by id: an app's own density adds its words, or shows its label. */
  readonly density: DensityText
  readonly sound: SoundChoiceText
}

const ENGLISH_LOOK_TEXT: LookText = {
  baseColor: {
    label: 'Base colour',
    hint: 'One colour makes the palette of the whole app.',
    theme: 'The theme’s colours',
    picker: 'Any colour',
  },
  paletteCombo: {
    label: 'Combination',
    hint: 'How the palette is shared out over the page.',
    combos: {
      clean: { name: 'Clean', note: 'A light page, with the bar and the accents in your colour' },
      bold: { name: 'Bold', note: 'A solid bar in your colour, with its complement as the accent' },
      soft: { name: 'Soft', note: 'The selection in your colour, with a third colour as the accent' },
    },
  },
  tonePreset: {
    label: 'Tone',
    hint: 'How lively the accents and the colours of the data are.',
    presets: {
      calm: { name: 'Calm', note: 'Muted accents' },
      balanced: { name: 'Balanced', note: 'Moderate contrast between colours' },
      vivid: { name: 'Vivid', note: 'Saturated accents' },
    },
    noEffect: 'The colours in use have no hue, so the tone changes nothing: choose a coloured theme or a base colour to see the three tones.',
  },
  themeCatalog: {
    label: 'Themes',
    hint: 'Ready-made themes, each with colours of its own.',
    notes: {},
  },
  density: {
    label: 'Density',
    hint: 'How tall the controls are and how much room a row takes.',
    densities: {
      compact: { name: 'Compact', note: 'Shorter controls and closer rows: more on the screen' },
      normal: { name: 'Normal', note: 'The toolkit’s own measures' },
      large: { name: 'Large', note: 'Taller controls and more room: easier to read and to press' },
    },
  },
  sound: DEFAULT_WORDS.soundSettings.enabled,
}

const ITALIAN_LOOK_TEXT: LookText = {
  baseColor: {
    label: 'Colore di base',
    hint: "Da un solo colore nasce la tavolozza di tutta l'app.",
    theme: 'I colori del tema',
    picker: 'Un colore a scelta',
  },
  paletteCombo: {
    label: 'Combinazione',
    hint: 'Come la tavolozza si distribuisce sulla pagina.',
    combos: {
      clean: { name: 'Pulita', note: 'Pagina chiara, con la barra e gli accenti nel tuo colore' },
      bold: { name: 'Decisa', note: 'Barra piena nel tuo colore, con il suo complementare come accento' },
      soft: { name: 'Morbida', note: 'La selezione nel tuo colore, con un terzo colore come accento' },
    },
  },
  tonePreset: {
    label: 'Tono',
    hint: 'Quanto sono vivaci gli accenti e i colori dei dati.',
    presets: {
      calm: { name: 'Calmo', note: 'Accenti smorzati' },
      balanced: { name: 'Bilanciato', note: 'Contrasto moderato tra i colori' },
      vivid: { name: 'Vivace', note: 'Accenti saturi' },
    },
    noEffect: 'I colori in uso non hanno tinta, quindi il tono non cambia nulla: scegli un tema colorato o un colore di base per vedere i tre toni.',
  },
  themeCatalog: {
    label: 'Temi',
    hint: 'Temi pronti, ognuno con i suoi colori.',
    notes: {},
  },
  density: {
    label: 'Densità',
    hint: 'Quanto sono alti i controlli e quanto spazio prende una riga.',
    densities: {
      compact: { name: 'Compatta', note: 'Controlli più bassi e righe più vicine: più cose sullo schermo' },
      normal: { name: 'Normale', note: 'Le misure predefinite' },
      large: { name: 'Ampia', note: 'Controlli più alti e più spazio: più facile leggere e premere' },
    },
  },
  sound: ITALIAN_WORDS.soundSettings.enabled,
}

/** The words of the choices of the look in each language: `LOOK_TEXT_BY_LANGUAGE.it.density` is `DensityChoice`'s `text`. */
export const LOOK_TEXT_BY_LANGUAGE: Readonly<Record<SigridLanguage, LookText>> = {
  en: ENGLISH_LOOK_TEXT,
  it: ITALIAN_LOOK_TEXT,
}
