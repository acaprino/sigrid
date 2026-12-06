// The languages the toolkit speaks by itself: English and Italian, each a whole set of the words its parts say
// (`Words`) and the locale its dates and numbers are written in. An app in one of them chooses it and passes both to
// `WordsProvider` (`<WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}>`), sets
// the page's `lang` to it, and translates nothing of the toolkit. A new language is added here, complete, for every
// app. The words of the look settings that an app passes as a prop are in `/assemblies`, by the same languages
// (`SOUND_SETTINGS_TEXT_BY_LANGUAGE`, `MOTION_CHOICE_TEXT_BY_LANGUAGE`, `LOOK_TEXT_BY_LANGUAGE`).
import { DEFAULT_WORDS } from './words'
import { ITALIAN_WORDS } from './words-it'

/** The toolkit's words in each language it speaks, by the language's code. */
export const WORDS_BY_LANGUAGE = { en: DEFAULT_WORDS, it: ITALIAN_WORDS } as const

/** A language the toolkit speaks by itself: `en` or `it`. */
export type SigridLanguage = keyof typeof WORDS_BY_LANGUAGE

/** The locale each language writes its dates and numbers in (and starts its weeks by): the `locale` of `WordsProvider`. */
export const LOCALE_BY_LANGUAGE: Readonly<Record<SigridLanguage, string>> = { en: 'en-US', it: 'it-IT' }
