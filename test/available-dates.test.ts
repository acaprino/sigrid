// The timeline reports its included dates. The range field may report a departure.
import { expect, test } from 'vitest'
import { firstUnavailable, unavailableFrom } from '../src/internal/available-dates'
import { chooseTimelineRange } from '../src/assemblies/schedule-model'

test('blocked days across DST, reverse order, departure and new row', () => {
  const blocked = (date: string) => ['2026-03-26', '2026-03-29'].includes(date)
  expect(firstUnavailable('2026-03-27', '2026-03-29', blocked)).toBe('2026-03-29')
  expect(firstUnavailable('2026-03-27', '2026-03-29', blocked, 'nights')).toBeUndefined()
  const check = unavailableFrom('2026-03-28', 'nights', blocked)
  expect([30, 29, 28, 27, 24, 26, 27].map(n => check('2026-03-' + n))).toEqual([true, false, true, false, true, true, false])
  const first = chooseTimelineRange(null, 'a', '2026-03-30', blocked)
  expect(chooseTimelineRange(first.range, 'a', '2026-03-27', blocked)).toMatchObject({ blocked: '2026-03-29', complete: false })
  expect(chooseTimelineRange(first.range, 'b', '2026-03-27', blocked).range?.end).toBe('2026-03-27')
  expect(chooseTimelineRange(first.range, 'a', '2026-03-29', blocked).range).toBeNull()
})
