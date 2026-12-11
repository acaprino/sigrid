// Browse interactive mobile & desktop UX flows or individual screens across Sigrid themes and Stringers references.
import * as React from 'react'
import { THEME_PRESET_IDS, isThemePresetId, type ThemePresetId } from '../src/index'
import { Button, Cluster, Column, Grid, Icon, Input, Select, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Empty, PreviewCard } from '../src/components'
import { Page, useShowcaseLinks } from './parts'
import { THEME_LABELS, type FlowPlatform } from './flow-look'
import type { FlowStudy } from './flow-studies'

const pageSize = 12

// Lead the opening gallery page with contrasting mobile + desktop flows across all 5 Sigrid themes and light/dark modes.
const coverScreen: Record<string, number> = {
  'flow-copilot': 0,
  'flow-stepsapp': 1,
  'flow-pdfexpert': 2,
  'flow-lovable': 0,
  'flow-study-flighty': 0,
  'flow-study-darkroom': 1,
  'flow-study-financial-times': 1,
  'flow-study-linear': 0,
  'flow-study-wise': 0,
  'flow-study-stripe': 2,
  'flow-study-monzo': 2,
  'flow-study-airbnb': 0,
  'flow-study-github': 1,
  'flow-study-day-one': 1,
  'flow-study-criterion': 1,
  'flow-study-moog': 2,
}

export function screenAddress(flow: FlowStudy, index: number) {
  return index === 0 ? flow.id : flow.id + '/' + (index + 1)
}

export function FlowIndex({ catalog, preview, hidden }: {
  catalog: FlowStudy[]
  preview: (flow: FlowStudy, index: number) => React.ReactNode
  hidden: boolean
}) {
  const link = useShowcaseLinks()
  const [mode, setMode] = React.useState<'screens' | 'flows'>('screens')
  const [platform, setPlatform] = React.useState<'all' | FlowPlatform>('all')
  const [themeFilter, setThemeFilter] = React.useState<'' | ThemePresetId>('')
  const [query, setQuery] = React.useState('')
  const [category, setCategory] = React.useState('')
  const [page, setPage] = React.useState(0)
  const resultsGrid = React.useRef<HTMLDivElement>(null)

  const indexed = React.useMemo(() => {
    const categoryOf = (flow: FlowStudy) => flow.category ?? 'Imported'
    const categories = [...new Set(catalog.map(categoryOf))].sort()
    const totalScreens = catalog.reduce((sum, flow) => sum + flow.screens.length, 0)
    const mobileFlows = catalog.filter(flow => flow.platform === 'mobile').length
    const desktopFlows = catalog.filter(flow => flow.platform === 'desktop').length
    const entries = catalog.map((flow, order) => {
      const cat = categoryOf(flow)
      const base = [
        flow.title,
        flow.reference,
        cat,
        flow.platform,
        flow.flowType,
        flow.look.theme,
        THEME_LABELS[flow.look.theme],
        flow.look.scheme,
        flow.origin,
      ].join(' ').toLowerCase()
      const screenKeywords = flow.screens.map(s =>
        [s.title, s.detail, s.specimen?.kind, s.specimen?.subtitle, ...(s.specimen?.rows.flat() ?? s.items ?? [])]
          .join(' ')
          .toLowerCase(),
      )
      return { flow, order, category: cat, base, screenKeywords, allText: `${base} ${screenKeywords.join(' ')}` }
    })
    return { categories, totalScreens, mobileFlows, desktopFlows, entries }
  }, [catalog])

  const results = React.useMemo(() => {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const matches = (value: string) => terms.every(term => value.includes(term))
    const list: { flow: FlowStudy; index: number; round: number }[] = []
    for (const entry of indexed.entries) {
      const { flow, order, category: cat, base, screenKeywords, allText } = entry
      if (platform !== 'all' && flow.platform !== platform) continue
      if (themeFilter && flow.look.theme !== themeFilter) continue
      if (category && category !== cat) continue
      if (mode === 'flows') {
        if (matches(allText)) list.push({ flow, index: 0, round: 0 })
        continue
      }
      const first = coverScreen[flow.id] ?? order % Math.max(1, flow.screens.length)
      for (let i = 0; i < flow.screens.length; i += 1) {
        if (matches(`${base} ${screenKeywords[i] ?? ''}`)) {
          const round = (i - first + flow.screens.length) % flow.screens.length
          list.push({ flow, index: i, round })
        }
      }
    }
    // Spread opening passes across studies so the gallery showcases varied themes, platforms, and screen archetypes.
    list.sort((a, b) => a.round - b.round)
    return list
  }, [indexed, platform, themeFilter, category, mode, query])

  if (hidden) return null

  const { categories, totalScreens, mobileFlows, desktopFlows } = indexed
  const last = Math.max(0, Math.ceil(results.length / pageSize) - 1)
  const current = Math.min(page, last)
  const offset = current * pageSize

  const resetFilters = () => {
    setQuery('')
    setPlatform('all')
    setThemeFilter('')
    setCategory('')
    setPage(0)
  }

  const turnFromBottom = (nextPage: number) => {
    setPage(nextPage)
    requestAnimationFrame(() => {
      const firstLink = resultsGrid.current?.querySelector<HTMLElement>('[data-slot="preview-card-action"]')
      firstLink?.focus({ preventScroll: true })
      resultsGrid.current?.scrollIntoView({ block: 'start' })
    })
  }

  const controls = (
    <Cluster gap="sm" wrap>
      <Button size="sm" variant="outline" disabled={!current} onClick={() => setPage(current - 1)} aria-label="Previous results">
        <Icon name="moveLeft" />
      </Button>
      <Select
        size="sm"
        aria-label="Gallery page"
        value={String(current)}
        onValueChange={value => setPage(Number(value))}
        options={Array.from({ length: last + 1 }, (_, index) => ({
          value: String(index),
          label: 'Page ' + (index + 1) + ' of ' + (last + 1),
        }))}
      />
      <Button size="sm" variant="outline" disabled={current === last} onClick={() => setPage(current + 1)} aria-label="Next results">
        <Icon name="moveRight" />
      </Button>
    </Cluster>
  )

  return (
    <Page
      title="UX flow gallery"
      lead={`${totalScreens} interactive screens across ${catalog.length} UX flows (${mobileFlows} mobile, ${desktopFlows} desktop). Built on Sigrid themes, OKLCH palettes, motion, and sound, grounded in Stringers studies.`}
      actions={
        <Button asChild>
          <a {...link('ux-flows', 'flow-intake')}>
            <Icon name="plus" />
            Import a flow
          </a>
        </Button>
      }
    >
      <Column gap="lg">
        <Cluster gap="sm" wrap align="center">
          <div className="flex items-center gap-1" role="group" aria-label="Gallery view">
            {(['screens', 'flows'] as const).map(value => (
              <Button
                key={value}
                size="sm"
                variant={mode === value ? 'outline' : 'ghost'}
                aria-pressed={mode === value}
                onClick={() => {
                  setMode(value)
                  setPage(0)
                }}
              >
                {value === 'screens' ? 'Screens' : 'Flows'}
              </Button>
            ))}
          </div>
          <ToggleGroup
            aria-label="Filter by platform"
            value={platform}
            onValueChange={value => {
              if (value === 'all' || value === 'mobile' || value === 'desktop') {
                setPlatform(value)
                setPage(0)
              }
            }}
          >
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="mobile">Mobile</ToggleGroupItem>
            <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
          </ToggleGroup>
          <div className="min-w-0 flex-1 basis-52">
            <Input
              type="search"
              aria-label="Search gallery"
              placeholder="Search app, screen, theme or task…"
              value={query}
              onChange={event => {
                setQuery(event.target.value)
                setPage(0)
              }}
            />
          </div>
          <Select
            aria-label="Filter by theme"
            value={themeFilter || 'all'}
            onValueChange={value => {
              setThemeFilter(value === 'all' ? '' : isThemePresetId(value) ? value : '')
              setPage(0)
            }}
            options={[
              { value: 'all', label: 'All themes' },
              ...THEME_PRESET_IDS.map(themeId => ({ value: themeId, label: THEME_LABELS[themeId] })),
            ]}
          />
          <Select
            aria-label="Filter by category"
            value={category || 'all'}
            onValueChange={value => {
              setCategory(value === 'all' ? '' : value)
              setPage(0)
            }}
            options={[
              { value: 'all', label: 'All categories' },
              ...categories.map(name => ({ value: name, label: name })),
            ]}
          />
        </Cluster>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Text variant="note" role="status">
            {results.length
              ? `${offset + 1}–${Math.min(offset + pageSize, results.length)} of ${results.length} ${mode}`
              : `No matching ${mode}`}
          </Text>
          {results.length > pageSize ? controls : null}
        </div>

        {results.length ? (
          <div ref={resultsGrid}>
            <Grid as="ul" gap="md" min="md" aria-label="Gallery results">
              {results.slice(offset, offset + pageSize).map(({ flow, index }) => {
                const target = screenAddress(flow, index)
                const caption =
                  mode === 'flows'
                    ? `${flow.screens.length} screens`
                    : `Screen ${index + 1} of ${flow.screens.length}`
                const deviceLabel = flow.platform === 'desktop' ? 'Desktop' : 'Mobile'
                const meta = [
                  flow.origin === 'Imported sequence' ? undefined : flow.reference,
                  deviceLabel,
                  flow.origin,
                  caption,
                ]
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <PreviewCard
                    as="li"
                    key={target}
                    title={mode === 'flows' ? flow.title : (flow.screens[index]?.title ?? flow.title)}
                    description={meta}
                    linkId={'catalog-link-' + target}
                    {...link('ux-flows', target)}
                    preview={preview(flow, index)}
                  />
                )
              })}
            </Grid>
          </div>
        ) : (
          <Empty
            icon={<Icon name="search" />}
            title={`No matching ${mode}`}
            description="Adjust the platform, theme, category, or search term to explore the library."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            }
          />
        )}

        {last > 0 ? (
          <nav aria-label="More gallery results">
            <Cluster gap="sm" wrap>
              <Button size="sm" variant="outline" disabled={!current} onClick={() => turnFromBottom(current - 1)}>
                Previous page
              </Button>
              <Text variant="note">
                Page {current + 1} of {last + 1}
              </Text>
              <Button size="sm" variant="outline" disabled={current === last} onClick={() => turnFromBottom(current + 1)}>
                Next page
              </Button>
            </Cluster>
          </nav>
        ) : null}
      </Column>
    </Page>
  )
}
