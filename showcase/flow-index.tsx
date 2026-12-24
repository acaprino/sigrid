// Browse interactive mobile & desktop UX flows or individual screens across Sigrid themes and Stringers references.
import * as React from 'react'
import { THEME_PRESET_IDS, isThemePresetId, useMedia, type ThemePresetId } from '../src/index'
import { Button, Cluster, Column, Count, Grid, Icon, Input, Select, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Empty, PreviewCard } from '../src/components'
import { Page, useShowcaseLinks } from './parts'
import { THEME_LABELS, type FlowPlatform } from './flow-look'
import { faces, families, materials, optionsOf, defaultTags } from './stringers'
import type { FlowStudy, StudyScreen } from './flow-studies'
import { screenText, studyInfo } from './discovery'
import { searchMatcher, searchText } from '../bin/discovery.mjs'

const familyByKind: Record<string, string> = {
  collection: 'visual-grid', photo: 'atmosphere-media', cover: 'atmosphere-media', player: 'atmosphere-media',
  list: 'editorial-list', reader: 'editorial-list', bars: 'hero-metric', pass: 'hero-metric',
  editor: 'tactile-tool', capture: 'tactile-tool', choice: 'playful-guide', check: 'playful-guide',
  permission: 'playful-guide', paywall: 'playful-guide', agenda: 'timeline-tracker', route: 'timeline-tracker',
  code: 'data-console', ledger: 'data-console',
}

export function tagsFor(flow: FlowStudy, screen: StudyScreen) {
  const [material, face] = defaultTags(flow.look.theme)
  const mapped = flow.look.design
  const family = flow.exercise?.family ?? familyByKind[screen.specimen?.kind ?? screen.layout]
  return { material: mapped?.material ?? material, face: mapped?.face ?? face, families: mapped?.families.length ? mapped.families : family ? [family] : [] }
}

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
  const [mode, setMode] = React.useState<'screens' | 'flows' | 'scenarios'>('screens')
  const [platform, setPlatform] = React.useState<'all' | FlowPlatform>('all')
  const [themeFilter, setThemeFilter] = React.useState<'' | ThemePresetId>('')
  const [query, setQuery] = React.useState('')
  const [family, setFamily] = React.useState('all')
  const [face, setFace] = React.useState('all')
  const [material, setMaterial] = React.useState('all')
  const [category, setCategory] = React.useState('')
  const [flowType, setFlowType] = React.useState('')
  const [pattern, setPattern] = React.useState('all')
  const [page, setPage] = React.useState(0)
  const resultsGrid = React.useRef<HTMLDivElement>(null)
  const filtersTitle = React.useRef<HTMLHeadingElement>(null)
  // On a phone the seven filters would fill the first screen: they wait behind one button.
  const narrow = useMedia('(width < 620px)')

  const indexed = React.useMemo(() => {
    const categoryOf = (flow: FlowStudy) => flow.category ?? 'Imported'
    const categories = [...new Set(catalog.map(categoryOf))].sort()
    const flowTypes = [...new Set(catalog.map(flow => flow.flowType))].sort()
    const totalScreens = catalog.reduce((sum, flow) => sum + flow.screens.length, 0)
    const scenarios = catalog.filter(flow => flow.exercise).length
    const entries = catalog.map((flow, order) => {
      const cat = categoryOf(flow)
      const { keywords, labels } = studyInfo(flow)
      const base = searchText([flow.title, flow.reference, cat, THEME_LABELS[flow.look.theme], keywords].join(' '))
      const tags = flow.screens.map(s => tagsFor(flow, s))
      const screenKeywords = flow.screens.map(screenText)
      return { flow, order, category: cat, base, tags, labels, screenKeywords, allText: `${base} ${screenKeywords.join(' ')}` }
    })
    const patterns = [...new Set(entries.flatMap(e => e.labels))].sort()
    return { categories, flowTypes, totalScreens, scenarios, entries, patterns }
  }, [catalog])

  const results = React.useMemo(() => {
    const matches = searchMatcher(query)
    const list: { flow: FlowStudy; index: number; round: number }[] = []
    for (const entry of indexed.entries) {
      const { flow, order, category: cat, base, screenKeywords, allText } = entry
      if (mode === 'scenarios' && !flow.exercise) continue
      if (mode === 'flows' && flow.exercise) continue
      if (platform !== 'all' && flow.platform !== platform) continue
      if (themeFilter && flow.look.theme !== themeFilter) continue
      if (category && category !== cat) continue
      if (flowType && flowType !== flow.flowType) continue
      if (pattern !== 'all' && !entry.labels.includes(pattern)) continue
      const visual = (i: number) => {
        const tag = entry.tags[i]!
        return (family === 'all' || tag.families.includes(family)) && (material === 'all' || material === tag.material) && (face === 'all' || face === tag.face)
      }
      if (mode === 'flows') {
        if (!entry.tags.some((_, i) => visual(i))) continue
        if (matches(allText)) list.push({ flow, index: 0, round: 0 })
        continue
      }
      const first = coverScreen[flow.id] ?? order % Math.max(1, flow.screens.length)
      for (let i = 0; i < flow.screens.length; i += 1) {
        if (visual(i) && matches(`${base} ${screenKeywords[i] ?? ''}`)) {
          const round = (i - first + flow.screens.length) % flow.screens.length
          list.push({ flow, index: i, round })
        }
      }
    }
    // Spread opening passes across studies so the gallery showcases varied themes, platforms, and screen archetypes.
    list.sort((a, b) => a.round - b.round)
    return list
  }, [indexed, platform, themeFilter, category, flowType, pattern, mode, query, family, material, face])

  if (hidden) return null

  const { categories, totalScreens, scenarios } = indexed
  const last = Math.max(0, Math.ceil(results.length / pageSize) - 1)
  const current = Math.min(page, last)
  const offset = current * pageSize

  const applied = [pattern !== 'all', flowType, themeFilter, family !== 'all', material !== 'all', face !== 'all', category].filter(Boolean).length
  const clearFilters = () => {
    setFamily('all')
    setFace('all')
    setMaterial('all')
    setThemeFilter('')
    setCategory('')
    setFlowType('')
    setPattern('all')
    setPage(0)
  }
  const resetAll = () => {
    clearFilters()
    setQuery('')
    setPlatform('all')
  }

  const turnFromBottom = (nextPage: number) => {
    setPage(nextPage)
    requestAnimationFrame(() => {
      const firstLink = resultsGrid.current?.querySelector<HTMLElement>('[data-slot="preview-card-action"]')
      firstLink?.focus({ preventScroll: true })
      resultsGrid.current?.scrollIntoView({ block: 'start' })
    })
  }

  const filters = (
    <>
      <Select
        aria-label="Filter by pattern"
        value={pattern}
        onValueChange={value => { setPattern(value); setPage(0) }}
        options={[
          { value: 'all', label: 'All patterns' },
          ...indexed.patterns.map(label => ({ value: label, label })),
        ]}
      />
      <Select
        aria-label="Filter by UX flow"
        value={flowType || 'all'}
        onValueChange={value => {
          setFlowType(value === 'all' ? '' : value)
          setPage(0)
        }}
        options={[
          { value: 'all', label: 'All UX flows' },
          ...indexed.flowTypes.map(name => ({ value: name, label: name })),
        ]}
      />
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
      <Select aria-label="Filter by family" value={family} onValueChange={v => { setFamily(v); setPage(0) }} options={optionsOf(families, 'All families')} />
      <Select aria-label="Filter by material" value={material} onValueChange={v => { setMaterial(v); setPage(0) }} options={optionsOf(materials, 'All materials')} />
      <Select aria-label="Filter by typeface" value={face} onValueChange={v => { setFace(v); setPage(0) }} options={optionsOf(faces, 'All typefaces')} />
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
    </>
  )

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
      lead={`${totalScreens} interactive screens across ${catalog.length - scenarios} UX flows and ${scenarios} scenarios. Try decisions and recovery paths with local sample data.`}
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
            {(['screens', 'flows', 'scenarios'] as const).map(value => (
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
                {value === 'screens' ? 'Screens' : value === 'flows' ? 'Flows' : 'Scenarios'}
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
          {narrow ? (
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline">Filters <Count value={applied} label="applied" /></Button>
              </SheetTrigger>
              <SheetContent side="bottom" aria-describedby={undefined}>
                <SheetHeader><SheetTitle ref={filtersTitle} tabIndex={-1}>Filters</SheetTitle></SheetHeader>
                <SheetBody>
                  <Column gap="sm">
                    {filters}
                    <Button
                      variant="ghost"
                      disabled={!applied}
                      onClick={() => {
                        clearFilters()
                        // With nothing left to clear the button turns off and would drop the focus.
                        filtersTitle.current?.focus()
                      }}
                    >
                      Clear filters
                    </Button>
                  </Column>
                </SheetBody>
              </SheetContent>
            </Sheet>
          ) : null}
          <div className={narrow ? 'basis-full' : 'min-w-0 flex-1 basis-52'}>
            <Input
              type="search"
              aria-label="Search gallery"
              placeholder="App, pattern, UX flow, screen or theme…"
              value={query}
              onChange={event => {
                setQuery(event.target.value)
                setPage(0)
              }}
            />
          </div>
          {narrow ? null : filters}
        </Cluster>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Text variant="note" role="status">
            {results.length === 0
              ? `No matching ${mode}`
              : results.length === 1
                ? `1 ${mode.slice(0, -1)}`
                : `${offset + 1}–${Math.min(offset + pageSize, results.length)} of ${results.length} ${mode}`}
          </Text>
          {results.length > pageSize ? controls : null}
        </div>

        {results.length ? (
          <div ref={resultsGrid}>
            <Grid as="ul" gap="md" min="md" aria-label="Gallery results">
              {results.slice(offset, offset + pageSize).map(({ flow, index }) => {
                const target = screenAddress(flow, index)
                const caption =
                  flow.exercise ? flow.category : mode === 'flows'
                    ? `${flow.screens.length} screens`
                    : `Screen ${index + 1} of ${flow.screens.length}`
                const deviceLabel = flow.platform === 'desktop' ? 'Desktop' : 'Mobile'
                const meta = [
                  flow.origin === 'Imported sequence' ? undefined : flow.reference,
                  deviceLabel,
                  flow.exercise?.pattern ?? flow.origin,
                  flow.flowType,
                  flow.look.design?.name,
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
              <Button variant="outline" onClick={resetAll}>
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
