// Local ISO dates have no time zone. Iterate in UTC so a clock change cannot add or lose a day.
export type RangeUnit = 'days' | 'nights'

/** In a date field end means departure for nights. A timeline always checks both endpoints. */
export function firstUnavailable(start: string, end: string, unavailable?: (date: string) => boolean, unit: RangeUnit = 'days') {
  if (!unavailable) return
  const stop = Date.parse(end)
  for (let day = Date.parse(start); day < stop || (unit === 'days' && day === stop); day += 86_400_000) {
    const date = new Date(day).toISOString().slice(0, 10)
    if (unavailable(date)) return date
  }
}

/** Cache the two nearest barriers as cells are drawn. A month of cells only scans each day once. */
export function unavailableFrom(anchor: string, unit: RangeUnit, unavailable?: (date: string) => boolean) {
  let left = anchor
  let right = anchor
  let before: string | undefined
  let after: string | undefined
  const blocked = unavailable?.(anchor)
  return (date: string) => {
    if (date === anchor) return unit === 'nights' || Boolean(blocked)
    if (date > anchor) {
      if (!after && date > right) {
        after = firstUnavailable(right, date, unavailable, unit)
        right = date
      }
      return after !== undefined && (unit === 'nights' ? date > after : date >= after)
    }
    if (!before && date < left) {
      // Scan back from the anchor so the closest obstacle wins, even across a month boundary.
      if (unavailable) {
        const stop = Date.parse(date)
        for (let day = Date.parse(left) - 86_400_000; day >= stop; day -= 86_400_000) {
          const key = new Date(day).toISOString().slice(0, 10)
          if (unavailable(key)) { before = key; break }
        }
      }
      left = date
    }
    return (unit === 'days' && Boolean(blocked)) || (before !== undefined && date <= before)
  }
}
