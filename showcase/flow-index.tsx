// Browse individual screens or entire workflows. Each result links to its position in the walkthrough.
import * as React from 'react'
import { Button, Cluster, Column, Grid, Icon, Input, Select, Text } from '../src/primitives'
import { PreviewCard } from '../src/components'
import { Page, useShowcaseLinks } from './parts'
import type { FlowStudy } from './flow-studies'

const pageSize = 12
// Lead each of the opening studies with its characteristic screen. Subsequent passes show every other step.
const coverScreen: Record<string, number> = {
  'flow-study-darkroom': 0, 'flow-study-financial-times': 1, 'flow-study-moog': 2, 'flow-study-ikea': 0,
  'flow-study-github': 1, 'flow-study-day-one': 2, 'flow-study-criterion': 1, 'flow-study-wise': 2,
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
  const [query, setQuery] = React.useState('')
  const [category, setCategory] = React.useState('')
  const [page, setPage] = React.useState(0)
  const resultsGrid = React.useRef<HTMLDivElement>(null)
  if (hidden) return null
  const categoryOf = (flow: FlowStudy) => flow.category ?? 'Imported'
  const categories = [...new Set(catalog.map(categoryOf))].sort()
  const totalScreens = catalog.reduce((sum, flow) => sum + flow.screens.length, 0)
  const examples = catalog.filter(flow => flow.origin === 'Sigrid example').reduce((sum, flow) => sum + flow.screens.length, 0)
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const matches = (value: string) => terms.every(term => value.toLowerCase().includes(term))
  const results: { flow: FlowStudy; index: number; round: number }[] = []
  catalog.forEach((flow, order) => {
    if (category && category !== categoryOf(flow)) return
    const base = [flow.title, flow.reference, categoryOf(flow)].join(' ')
    const screenKeywords = flow.screens.map(s => [s.title, s.detail, s.specimen?.kind, ...(s.specimen?.rows.flat() ?? s.items ?? [])].join(' '))
    if (mode === 'flows') {
      if (matches(base + ' ' + screenKeywords.join(' '))) results.push({ flow, index: 0, round: 0 })
      return
    }
    flow.screens.forEach((_, index) => {
      if (matches(base + ' ' + screenKeywords[index])) {
        const first = coverScreen[flow.id] ?? order % flow.screens.length
        const round = (index - first + flow.screens.length) % flow.screens.length
        results.push({ flow, index, round })
      }
    })
  })
  // Each pass shows a different screen per study. All steps keep their original sequence in the detail view.
  results.sort((a, b) => a.round - b.round)
  const last = Math.max(0, Math.ceil(results.length / pageSize) - 1)
  const current = Math.min(page, last)
  const offset = current * pageSize
  const turnFromBottom = (nextPage: number) => {
    setPage(nextPage)
    requestAnimationFrame(() => {
      const firstLink = resultsGrid.current?.querySelector<HTMLElement>('[data-slot="preview-card-action"]')
      firstLink?.focus({ preventScroll: true })
      resultsGrid.current?.scrollIntoView({ block: 'start' })
    })
  }
  const controls = <Cluster gap="sm" wrap>
    <Button size="sm" variant="outline" disabled={!current} onClick={() => setPage(current - 1)} aria-label="Previous results"><Icon name="moveLeft" /></Button>
    <Select size="sm" aria-label="Gallery page" value={String(current)} onValueChange={value => setPage(Number(value))}
      options={Array.from({ length: last + 1 }, (_, index) => ({ value: String(index), label: 'Page ' + (index + 1) + ' of ' + (last + 1) }))} />
    <Button size="sm" variant="outline" disabled={current === last} onClick={() => setPage(current + 1)} aria-label="Next results"><Icon name="moveRight" /></Button>
  </Cluster>
  return <Page title="UX flow gallery"
    lead={totalScreens + ' screens across ' + catalog.length + ' UX flows. ' + examples + ' are original Sigrid examples inspired by Stringers design studies.'}
    actions={<Button asChild><a {...link('ux-flows', 'flow-intake')}><Icon name="plus" />Import a flow</a></Button>}>
    <Column gap="lg">
      <Cluster gap="sm" wrap>
        <div className="flex items-center gap-1" role="group" aria-label="Gallery view">
          {(['screens', 'flows'] as const).map(value => <Button key={value} size="sm" variant={mode === value ? 'outline' : 'ghost'} aria-pressed={mode === value}
            onClick={() => { setMode(value); setPage(0) }}>{value === 'screens' ? 'Screens' : 'Flows'}</Button>)}
        </div>
        <div className="min-w-0 flex-1 basis-52"><Input type="search" aria-label="Search gallery" placeholder="Search app, screen or task…" value={query} onChange={event => { setQuery(event.target.value); setPage(0) }} /></div>
        <Select aria-label="Filter by category" value={category || 'all'} onValueChange={value => { setCategory(value === 'all' ? '' : value); setPage(0) }}
          options={[{ value: 'all', label: 'All categories' }, ...categories.map(name => ({ value: name, label: name }))]} />
      </Cluster>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text variant="note" role="status">{results.length ? (offset + 1) + '–' + Math.min(offset + pageSize, results.length) + ' of ' + results.length + ' ' + mode : 'No matching ' + mode}</Text>
        {results.length > pageSize && controls}
      </div>
      {results.length ? <div ref={resultsGrid} className="flow-contact-sheet"><Grid as="ul" gap="md" min="md" aria-label="Gallery results">{results.slice(offset, offset + pageSize).map(({flow, index}) => {
        const target = screenAddress(flow, index)
        const caption = mode === 'flows' ? flow.screens.length + ' screens' : 'Screen ' + (index + 1) + ' of ' + flow.screens.length
        return <PreviewCard as="li" key={target} title={mode === 'flows' ? flow.title : flow.screens[index]!.title}
          description={[flow.origin === 'Imported sequence' ? undefined : flow.reference, flow.origin, caption].filter(Boolean).join(' · ')} linkId={'catalog-link-' + target} {...link('ux-flows', target)} preview={preview(flow, index)} />
      })}</Grid></div> : <div><Button variant="outline" onClick={() => {setQuery(''); setCategory(''); setPage(0)}}>Clear filters</Button></div>}
      {last > 0 && <nav aria-label="More gallery results">
        <Cluster gap="sm" wrap>
          <Button size="sm" variant="outline" disabled={!current} onClick={() => turnFromBottom(current - 1)}>Previous page</Button>
          <Text variant="note">Page {current + 1} of {last + 1}</Text>
          <Button size="sm" variant="outline" disabled={current === last} onClick={() => turnFromBottom(current + 1)}>Next page</Button>
        </Cluster>
      </nav>}
    </Column>
  </Page>
}
