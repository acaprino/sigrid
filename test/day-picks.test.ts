// `dayPicks`: the days the quick choices of a date field set, from the device's date.
import { expect, test } from 'vitest'
import { dayPicks } from '../src/components/DateField'
import { ITALIAN_WORDS } from '../src/words-it'

const picked = (now: Date) => dayPicks(undefined, now).map((pick) => pick.value)

test('a Thursday: today, tomorrow, the coming Saturday and the Monday after', () => {
  expect(picked(new Date(2026, 11, 17))).toEqual(['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-21'])
})

test('next Monday is never today: a Monday gives the one a week on, a Sunday the day after', () => {
  expect(picked(new Date(2026, 11, 21))[3]).toBe('2026-12-28')
  expect(picked(new Date(2026, 11, 20))[3]).toBe('2026-12-21')
})

test('the names follow the words passed', () => {
  expect(dayPicks(ITALIAN_WORDS.date, new Date(2026, 11, 17)).map((pick) => pick.label)).toEqual(['Oggi', 'Domani', 'Questo fine settimana', 'Lunedì prossimo'])
})
