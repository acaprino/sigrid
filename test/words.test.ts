// Pure i18n contract: every key, colour name, movement label and plural form in `ITALIAN_WORDS` matches `DEFAULT_WORDS`.
import { expect, test } from 'vitest'
import { COLORS } from '../src/colors'
import { MOVEMENT_NAMES } from '../src/internal/motion-registry'
import { WORDS_BY_LANGUAGE } from '../src/languages'
import { DEFAULT_WORDS } from '../src/words'
import { ITALIAN_WORDS } from '../src/words-it'

/** The words Italian says as English does: the names on the keys, words of a developer's interface, the CSS curves. */
const SAME_IN_ITALIAN = new Set([
  'keys.ctrl', 'keys.cmd', 'keys.alt', 'keys.escape', 'keys.backspace', 'keys.tab',
  'kinds.file', 'artifactCard.kinds.file', 'kinds.email', 'kinds.link', 'attachments.link', 'viewer.zoom', 'mail.cc',
  'contact.email', 'auth.email', 'auth.password', 'chat.toolInput', 'chat.toolOutput', 'schedule.agenda',
  'colors.names.#c64fb5',
  'motionChoice.ease.options.ease', 'motionChoice.ease.options.ease-in', 'motionChoice.ease.options.ease-out', 'motionChoice.ease.options.ease-in-out',
])

/** What differs between two packs: a key one has and the other lacks, a word of another kind, a word left in English. */
function differences(english: unknown, italian: unknown, path: string): string[] {
  if (typeof english === 'function' || typeof italian === 'function') return typeof english === typeof italian ? [] : [`${path}: not a function in both`]
  if (typeof english === 'string' || typeof italian === 'string') {
    if (typeof english !== typeof italian) return [`${path}: not a string in both`]
    return english === italian && !SAME_IN_ITALIAN.has(path) ? [`${path}: still «${english}»`] : []
  }
  if (typeof english !== 'object' || english === null || typeof italian !== 'object' || italian === null) return [`${path}: not a group in both`]
  const own = Object.keys(english).sort()
  const theirs = Object.keys(italian).sort()
  const keys = [...new Set([...own, ...theirs])]
  return keys.flatMap((key) => {
    const at = path ? `${path}.${key}` : key
    if (!own.includes(key)) return [`${at}: only in Italian`]
    if (!theirs.includes(key)) return [`${at}: missing in Italian`]
    return differences((english as Record<string, unknown>)[key], (italian as Record<string, unknown>)[key], at)
  })
}

test('Italian words cover every English key, colour, movement and plural form', () => {
  expect(differences(DEFAULT_WORDS, ITALIAN_WORDS, '')).toEqual([])
  expect(COLORS.filter((hex) => !ITALIAN_WORDS.colors.names[hex])).toEqual([])
  expect(MOVEMENT_NAMES.filter((name) => !ITALIAN_WORDS.motionChoice.advanced.movements?.[name])).toEqual([])
  expect([WORDS_BY_LANGUAGE.en, WORDS_BY_LANGUAGE.it]).toEqual([DEFAULT_WORDS, ITALIAN_WORDS])

  const italian = ITALIAN_WORDS
  expect([italian.labels.count(1), italian.labels.count(2)]).toEqual(['1 etichetta', '2 etichette'])
  expect([italian.labels.pasted(1), italian.labels.pasted(2)]).toEqual(['1 etichetta aggiunta', '2 etichette aggiunte'])
  expect([italian.attachments.count(1), italian.attachments.count(2)]).toEqual(['1 allegato', '2 allegati'])
  expect([italian.deck.left(1), italian.deck.left(2)]).toEqual(['1 carta rimasta', '2 carte rimaste'])
  expect(italian.chart.heatmapSummary(1, 2)).toBe('1 giorno attivo su 2 giorni')
  expect((['month', 'year', 'decade'] as const).map(italian.date.previous)).toEqual(['Mese precedente', 'Anno precedente', 'Decennio precedente'])
  // Apps find an invitation by these words.
  expect(DEFAULT_WORDS.schedule.responses).toEqual({ pending: 'Not answered', tentative: 'Maybe', declined: 'Declined' })
  expect(italian.schedule.responses).toEqual({ pending: 'Da confermare', tentative: 'Forse', declined: 'Rifiutato' })
  expect(italian.graph.onPath('Copia', [1, 2, 3])).toBe('Copia, passaggi 1, 2 e 3')
})
