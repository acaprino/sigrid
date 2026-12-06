// The first day of the week where a language is spoken, for the parts that lay days out in weeks (the date fields'
// calendar, `Heatmap`, `Schedule`): Monday in Italy, Sunday in the United States, Saturday in some countries. The browser
// knows it (`Intl.Locale`'s week info); where it does not, or the locale is not one it knows, the week starts on Monday,
// as ISO 8601 has it. With no locale at all the part keeps its own default: the app has not said where it is.

/** A day of the week, as `Date.getDay()` counts it: `0` Sunday, `1` Monday … `6` Saturday. */
export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6

type WeekInfo = { readonly firstDay?: number }
type LocaleWithWeek = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo }

const known = new Map<string, WeekDay>()

/**
 * The first day of the week for `locale` (a BCP 47 tag), as `0` Sunday … `6` Saturday. Without a locale, `fallback`
 * (the part's own default); with one the browser cannot say, Monday.
 */
export function weekStartOf(locale: string | undefined, fallback: WeekDay = 1): WeekDay {
  if (locale === undefined || locale === '') return fallback
  const kept = known.get(locale)
  if (kept !== undefined) return kept
  let first: WeekDay = 1
  try {
    const resolved = new Intl.Locale(locale) as LocaleWithWeek
    // A recent browser has the method, an older one the property; both count Monday 1 … Sunday 7.
    const day = (resolved.getWeekInfo?.() ?? resolved.weekInfo)?.firstDay
    if (typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 7) first = (day % 7) as WeekDay
  } catch {
    // A tag the browser does not know: Monday.
  }
  known.set(locale, first)
  return first
}

/** Whether a value is a day of the week (`0` … `6`): for the parts that take one from the app. */
export function isWeekDay(value: unknown): value is WeekDay {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6
}
