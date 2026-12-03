// `Heatmap`: a calendar heatmap of daily intensity across weeks. Tests behaviour, pure UTC date layout,
// intensity bucketing, roving-tabindex keyboard navigation, button selection, tooltip/detail readouts,
// WordsProvider localization, and local `[data-scheme]` hue adaptation.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { WordsProvider } from '../src'
import { Heatmap, heatmapColors, layoutHeatmap } from '../src/chart'

const SAMPLE_Q1 = [
  { date: '2026-01-01', value: 1 },
  { date: '2026-01-02', value: 2 },
  { date: '2026-01-03', value: 3 },
  { date: '2026-01-04', value: 4 },
  { date: '2026-02-14', value: 2, label: 'Release day' },
]

describe('layoutHeatmap', () => {
  test('lays out a full calendar year in pure UTC with exact day counts, leap days and column-aligned months', () => {
    const y2026 = layoutHeatmap([], { year: 2026, weekStart: 0 })
    expect(y2026.startDate).toBe('2026-01-01')
    expect(y2026.endDate).toBe('2026-12-31')
    expect(y2026.totalDays).toBe(365)
    expect(y2026.activeDays).toBe(0)
    expect(y2026.weeks.length).toBe(53)
    expect(y2026.months.reduce((sum, m) => sum + m.colSpan, 0)).toBe(y2026.weeks.length)
    // 2026-01-01 is a Thursday: row 4 when weekStart is Sunday (0), row 3 when Monday (1).
    expect(y2026.weeks[0]!.slice(0, 4)).toEqual([null, null, null, null])
    expect(y2026.weeks[0]![4]?.date).toBe('2026-01-01')

    const monday = layoutHeatmap([], { year: 2026, weekStart: 1 })
    expect(monday.weeks[0]!.slice(0, 3)).toEqual([null, null, null])
    expect(monday.weeks[0]![3]?.date).toBe('2026-01-01')

    const leap = layoutHeatmap([{ date: '2024-02-29', value: 5 }], { year: 2024 })
    expect(leap.totalDays).toBe(366)
    expect(leap.activeDays).toBe(1)
    const feb29 = leap.weeks.flat().find((cell) => cell?.date === '2024-02-29')
    expect(feb29).toMatchObject({ date: '2024-02-29', value: 5, level: 4 })
  })

  test('supports custom ranges, hides single-week leading month labels to prevent overlap, and guards invalid ranges', () => {
    const partial = layoutHeatmap([], { from: '2026-01-30', to: '2026-03-15', weekStart: 0 })
    expect(partial.startDate).toBe('2026-01-30')
    expect(partial.endDate).toBe('2026-03-15')
    expect(partial.months.reduce((sum, m) => sum + m.colSpan, 0)).toBe(partial.weeks.length)
    expect(partial.months[0]).toMatchObject({ month: 0, colSpan: 1, showLabel: false })
    expect(partial.months[1]).toMatchObject({ month: 1, showLabel: true })

    const singleWeek = layoutHeatmap([], { from: '2026-03-10', to: '2026-03-14' })
    expect(singleWeek.months).toHaveLength(1)
    expect(singleWeek.months[0]?.showLabel).toBe(true)

    const trailing = layoutHeatmap([], { to: '2026-12-31' })
    expect(trailing.totalDays).toBe(365)
    expect(trailing.endDate).toBe('2026-12-31')

    expect(layoutHeatmap([], { from: '2026-05-01', to: '2026-04-01' }).weeks).toEqual([])
    expect(layoutHeatmap([], { from: '2026-02-30', to: '2026-03-01' }).weeks).toEqual([])
    expect(layoutHeatmap([], { from: 'not-a-date', to: '2026-03-01' }).weeks).toEqual([])
  })

  test('aggregates duplicate dates, sanitizes non-finite/negative values, and resolves automatic and explicit levels', () => {
    const grid = layoutHeatmap(
      [
        { date: '2026-01-01', value: 1 },
        { date: '2026-01-01', value: 1 }, // summed to 2
        { date: '2026-01-02', value: 4 },
        { date: '2026-01-03', value: -5 },
        { date: '2026-01-04', value: Number.NaN },
        { date: '2026-01-05', value: 0, level: 3 },
        { date: '2026-01-06', value: 1, level: 9 as unknown as 4 },
        { date: '2026-01-07', value: 1 },
        { date: '2026-02-30', value: 99 }, // impossible calendar date ignored
      ],
      { from: '2026-01-01', to: '2026-01-07' },
    )
    const byDate = new Map(grid.weeks.flat().filter((c) => c !== null).map((c) => [c!.date, c!]))
    expect(grid.maxValue).toBe(4)
    expect(byDate.get('2026-01-01')).toMatchObject({ value: 2, level: 2 })
    expect(byDate.get('2026-01-02')).toMatchObject({ value: 4, level: 4 })
    expect(byDate.get('2026-01-03')).toMatchObject({ value: 0, level: 0 })
    expect(byDate.get('2026-01-04')).toMatchObject({ value: 0, level: 0 })
    expect(byDate.get('2026-01-05')).toMatchObject({ value: 0, level: 3 })
    expect(byDate.get('2026-01-06')).toMatchObject({ value: 1, level: 4 })
    expect(byDate.get('2026-01-07')).toMatchObject({ value: 1, level: 1 })
    expect(grid.activeDays).toBe(5)

    // Explicit max rescales automatic buckets cleanly.
    const scaled = layoutHeatmap([{ date: '2026-01-01', value: 2 }], { from: '2026-01-01', to: '2026-01-01', max: 8 })
    expect(scaled.weeks[0]!.find((c) => c !== null)?.level).toBe(1)
  })
})

describe('heatmapColors', () => {
  test('returns four distinct scale colours that adapt to scheme and tone', () => {
    const light = heatmapColors('emerald', 'light', 'vivid')
    const dark = heatmapColors('emerald', 'dark', 'vivid')
    const calm = heatmapColors('emerald', 'light', 'calm')
    expect(light).toHaveLength(4)
    expect(new Set(light).size).toBe(4)
    expect(light).not.toEqual(dark)
    expect(light).not.toEqual(calm)
  })
})

describe('Heatmap', () => {
  test('renders semantic figure, grid, localized headers, roving tabIndex and no buttons without onSelect', () => {
    const { container } = render(
      <Heatmap aria-label="Q1 activity" data={SAMPLE_Q1} from="2026-01-01" to="2026-03-31" locale="en-US" />,
    )
    const figure = screen.getByRole('figure', { name: 'Q1 activity' })
    expect(figure.querySelector('figcaption')?.textContent).toContain('5 active days of 90 days')
    expect(screen.getByRole('grid', { name: 'Q1 activity' })).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()

    // Exactly one cell holds tabIndex=0 so keyboard navigation enters the grid once.
    const cells = container.querySelectorAll<HTMLElement>('[data-slot="heatmap-cell"]')
    expect(cells).toHaveLength(90)
    const tabStops = Array.from(cells).filter((el) => el.tabIndex === 0)
    expect(tabStops).toHaveLength(1)
    expect(tabStops[0]?.dataset['date']).toBe('2026-01-01')

    // Legend is present and hidden from screen readers to avoid repeating grid data.
    const legend = container.querySelector('[data-slot="heatmap-legend"]')!
    expect(legend.getAttribute('aria-hidden')).toBe('true')
    expect(legend.querySelectorAll('[data-slot="heatmap-swatch"]')).toHaveLength(5)
  })

  test('with onSelect each day is a button with aria-pressed and clicking selects its ISO date', () => {
    const onSelect = vi.fn()
    render(
      <Heatmap
        aria-label="Commits"
        data={SAMPLE_Q1}
        from="2026-01-01"
        to="2026-01-07"
        locale="en-US"
        selected="2026-01-03"
        onSelect={onSelect}
        formatValue={(v) => (v === 0 ? 'None' : `${v} commits`)}
      />,
    )
    const buttons = within(screen.getByRole('grid', { name: 'Commits' })).getAllByRole('button')
    expect(buttons).toHaveLength(7)
    const byDate = new Map(buttons.map((b) => [b.getAttribute('data-date'), b]))
    for (const [date, button] of byDate) {
      expect(button.getAttribute('aria-pressed'), date ?? '').toBe(date === '2026-01-03' ? 'true' : 'false')
    }
    expect(byDate.get('2026-01-03')?.getAttribute('aria-label')).toContain('3 commits')
    expect(byDate.get('2026-01-05')?.getAttribute('aria-label')).toContain('None')

    fireEvent.click(byDate.get('2026-01-02')!)
    expect(onSelect).toHaveBeenCalledWith('2026-01-02')
  })

  test('navigates in 2D with arrow keys, Home, End, PageUp and PageDown, clamping at range edges', () => {
    const { container } = render(
      <Heatmap aria-label="Spring" data={SAMPLE_Q1} from="2026-01-01" to="2026-02-15" locale="en-US" onSelect={() => {}} />,
    )
    const cell = (date: string) => container.querySelector<HTMLElement>(`[data-date="${date}"]`)!

    cell('2026-01-01').focus()
    expect(document.activeElement).toBe(cell('2026-01-01'))

    // Clamps at start edge on ArrowUp.
    fireEvent.keyDown(cell('2026-01-01'), { key: 'ArrowUp' })
    expect(document.activeElement).toBe(cell('2026-01-01'))

    // ArrowDown moves +1 day; ArrowRight moves +7 days; ArrowLeft moves -7 days.
    fireEvent.keyDown(cell('2026-01-01'), { key: 'ArrowDown' })
    expect(document.activeElement).toBe(cell('2026-01-02'))

    fireEvent.keyDown(cell('2026-01-02'), { key: 'ArrowRight' })
    expect(document.activeElement).toBe(cell('2026-01-09'))

    fireEvent.keyDown(cell('2026-01-09'), { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(cell('2026-01-02'))

    // Home / End move to first and last in-range day of the week column.
    fireEvent.keyDown(cell('2026-01-02'), { key: 'End' })
    expect(document.activeElement).toBe(cell('2026-01-03'))
    fireEvent.keyDown(cell('2026-01-03'), { key: 'Home' })
    expect(document.activeElement).toBe(cell('2026-01-01'))

    // PageDown jumps +28 days and PageUp jumps -28 days; overshooting end clamps to range end.
    fireEvent.keyDown(cell('2026-01-01'), { key: 'PageDown' })
    expect(document.activeElement).toBe(cell('2026-01-29'))
    fireEvent.keyDown(cell('2026-01-29'), { key: 'PageDown' })
    expect(document.activeElement).toBe(cell('2026-02-15'))
    fireEvent.keyDown(cell('2026-02-15'), { key: 'PageUp' })
    expect(document.activeElement).toBe(cell('2026-01-18'))
  })

  test('shows raised tooltip on hover/focus, dismisses on Escape or pointerLeave, and falls back to footer readout when showTooltip is false', () => {
    const { container, rerender } = render(
      <Heatmap aria-label="Activity" data={SAMPLE_Q1} from="2026-02-10" to="2026-02-20" locale="en-US" />,
    )
    const feb14 = container.querySelector<HTMLElement>('[data-date="2026-02-14"]')!
    expect(container.querySelector('[data-slot="heatmap-tooltip"]')).toBeNull()

    fireEvent.pointerEnter(feb14)
    const tip = container.querySelector('[data-slot="heatmap-tooltip"]')!
    expect(tip).toBeTruthy()
    expect(tip.textContent).toContain('Release day')
    expect(tip.textContent).toContain('February 14, 2026')

    fireEvent.keyDown(feb14, { key: 'Escape' })
    expect(container.querySelector('[data-slot="heatmap-tooltip"]')).toBeNull()

    fireEvent.focus(feb14)
    expect(container.querySelector('[data-slot="heatmap-tooltip"]')).toBeTruthy()
    fireEvent.pointerLeave(container.querySelector('[data-slot="heatmap-scroll"]')!)
    expect(container.querySelector('[data-slot="heatmap-tooltip"]')).toBeNull()

    // With showTooltip={false}, active cell details appear in the footer without a floating tooltip.
    rerender(
      <Heatmap aria-label="Activity" data={SAMPLE_Q1} from="2026-02-10" to="2026-02-20" locale="en-US" showTooltip={false} />,
    )
    fireEvent.focus(container.querySelector<HTMLElement>('[data-date="2026-02-14"]')!)
    expect(container.querySelector('[data-slot="heatmap-tooltip"]')).toBeNull()
    expect(container.querySelector('[data-slot="heatmap-detail"]')?.textContent).toContain('Release day')
  })

  test('honours WordsProvider overrides, empty/invalid range fallback, visibility toggles, and local dark scheme hue', () => {
    const { container, rerender } = render(
      <WordsProvider
        words={{
          chart: {
            empty: 'Nessun dato',
            less: 'Meno',
            more: 'Più',
            noActivity: 'Nessuna attività',
          },
        }}
      >
        <div data-scheme="dark">
          <Heatmap
            aria-label="Attività"
            data={[]}
            from="2026-01-01"
            to="2026-01-07"
            hue="emerald"
            locale="it-IT"
            showMonths={false}
            showWeekdays={false}
          />
        </div>
      </WordsProvider>,
    )
    const figure = screen.getByRole('figure', { name: 'Attività' })
    expect(figure.querySelector('thead')).toBeNull()
    expect(figure.querySelector('th[scope="row"]')).toBeNull()
    expect(container.querySelector('[data-slot="heatmap-legend"]')?.textContent).toContain('Meno')
    expect(container.querySelector('[data-slot="heatmap-legend"]')?.textContent).toContain('Più')
    expect(container.querySelector('[data-date="2026-01-01"]')?.getAttribute('aria-label')).toContain('Nessuna attività')

    const expectedDark = heatmapColors('emerald', 'dark', 'vivid')
    expect(figure.style.getPropertyValue('--heat-4')).toBe(expectedDark[3])

    // Invalid range renders the localized empty message.
    rerender(
      <WordsProvider words={{ chart: { empty: 'Nessun dato' } }}>
        <Heatmap aria-label="Vuoto" data={[]} from="2026-05-01" to="2026-04-01" />
      </WordsProvider>,
    )
    expect(screen.getByText('Nessun dato')).toBeTruthy()
  })
})
