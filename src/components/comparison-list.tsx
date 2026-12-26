// One table of offers. On a narrow container each value keeps its column name beside it.
import type { ChangeTone } from './change-summary'
import { cn } from '../lib/utils'
import { useWords } from '../words'

export type ComparisonRow = {
  id: string
  label: string
  detail?: string
  /** One value per side, in order. A null value is explicitly unavailable. */
  values: readonly (string | null)[]
  /** A complete phrase. Tone alone never has to express the difference. */
  difference?: { text: string; tone?: ChangeTone }
}

export type ComparisonListProps = {
  /** Accessible name of the comparison. */
  label: string
  /** Two or three column names. */
  sides: readonly string[]
  rows: readonly ComparisonRow[]
}

const tone = { good: 'text-success', bad: 'text-destructive', warning: 'text-warning', neutral: 'text-ink-soft' }

/** Compare offers within the available width. The list supplies no surrounding surface. */
export function ComparisonList({ label, sides, rows }: ComparisonListProps) {
  const words = useWords().snapshot
  return (
    <div data-slot="comparison-list" className="@container min-w-0">
      <table aria-label={label} className="w-full table-fixed border-collapse text-start text-sm wrap-anywhere">
        <thead className="@max-[30rem]:sr-only">
          <tr className="border-b border-line text-xs text-ink-mute">
            <th scope="col" className="w-2/5 py-2 text-start font-medium">{words.offer}</th>
            {sides.map((side, index) => <th scope="col" key={index} className="py-2 ps-3 text-end font-medium">{side}</th>)}
          </tr>
        </thead>
        <tbody className="@max-[30rem]:block">
          {rows.map(row => (
            <tr key={row.id} className="border-b border-line align-top last:border-b-0 @max-[30rem]:block @max-[30rem]:py-3">
              <th scope="row" className="py-3 text-start font-medium text-ink @max-[30rem]:block @max-[30rem]:py-0">
                {row.label}
                {row.detail && <span className="mt-1 block text-xs font-normal text-ink-mute">{row.detail}</span>}
                {row.difference && <span className={cn('mt-1 block text-xs font-normal', tone[row.difference.tone ?? 'neutral'])}>{row.difference.text}</span>}
              </th>
              {sides.map((side, index) => (
                <td key={index} className="py-3 ps-3 text-end tabular-nums @max-[30rem]:flex @max-[30rem]:items-baseline @max-[30rem]:justify-between @max-[30rem]:gap-2 @max-[30rem]:p-0 @max-[30rem]:pt-2">
                  <span aria-hidden="true" className="hidden text-start text-xs text-ink-soft @max-[30rem]:block">{side}</span>
                  <span>{row.values[index] ?? words.unavailable}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
