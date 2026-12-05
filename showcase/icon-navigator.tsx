// Browse the shared icon set and use the same meaning search as sigrid-catalog.
import { useState } from 'react'
import { createIconIndex, searchIcons, type IconSearchEntry } from '../bin/icon-search.mjs'
import { CopyButton, Empty, SearchField } from '../src/components'
import { Button, Card, Cluster, Column, Grid, Icon, ICON_NAMES, Section, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'

const assets = import.meta.glob<string>(['../src/internal/SigridIcons/*.svg', '../src/internal/SigridIcons/outline/*.svg'], {
  eager: true, import: 'default', query: '?raw',
})
const assetSource = Object.fromEntries(Object.entries(assets).map(([path, svg]) => [path.slice('../src/internal/SigridIcons/'.length), svg]))
const index = createIconIndex(ICON_NAMES, Object.keys(assetSource))
const PAGE_SIZE = 24
const FORMATS = { icon: 'React icons', svg: 'SVG files' } as const

function IconTile({ entry }: { entry: IconSearchEntry }) {
  const { name, kind, asset } = entry
  const value = kind === 'icon' ? name : assetSource[asset]!
  const copyLabel = kind === 'icon' ? `Copy ${name} name` : `Copy ${name} SVG`
  // The standalone drawings use a 24-unit viewBox. A 0.5-unit stroke renders at 2px in the 96px preview.
  const previewSvg = kind === 'svg' ? value.replace('stroke-width="1.5"', 'stroke-width="0.5"') : undefined
  return (
    <Card as="li" pad="sm">
      <Column gap="xs">
        <Cluster justify="end"><CopyButton value={value} label={copyLabel} /></Cluster>
        <Cluster justify="center" pad="xs" data-icon-preview="">
          {previewSvg === undefined ? <Icon name={name} className="size-full" /> : (
            <span aria-hidden="true" className="bg-current forced-color-adjust-none" style={{ mask: `url("data:image/svg+xml,${encodeURIComponent(previewSvg)}") center / contain no-repeat` }} />
          )}
        </Cluster>
        <Text mono variant="strong" data-icon-name="">{name}</Text>
      </Column>
    </Card>
  )
}

export default function IconNavigator() {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | IconSearchEntry['kind']>('all')
  const [page, setPage] = useState(0)
  const results = searchIcons(index, query, kind)
  const start = page * PAGE_SIZE
  const end = Math.min(start + PAGE_SIZE, results.length)
  const visible = results.slice(start, end)
  const formats = kind === 'all' ? ['icon', 'svg'] as const : [kind]

  return (
    <Column gap="lg">
      <SearchField aria-label="Search icons" placeholder="Search icons" value={query} onValueChange={(value) => { setQuery(value); setPage(0) }} />
      <Cluster justify="between">
        <ToggleGroup aria-label="Icon format" value={kind} onValueChange={(value) => { setKind(value); setPage(0) }}>
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="icon">{FORMATS.icon}</ToggleGroupItem>
          <ToggleGroupItem value="svg">{FORMATS.svg}</ToggleGroupItem>
        </ToggleGroup>
        <Cluster wrap={false} data-icon-pagination="">
          <Text variant="note" role="status">{results.length ? `${start + 1}–${end} of ${results.length}` : '0 results'}</Text>
          <Button variant="ghost" size="icon-sm" aria-label="Previous results" disabled={page === 0} onClick={() => setPage(page - 1)}><Icon name="moveLeft" /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="Next results" disabled={end === results.length} onClick={() => setPage(page + 1)}><Icon name="moveRight" /></Button>
        </Cluster>
      </Cluster>
      {results.length > 0 ? (
        <Column as="section" aria-label="Icon results" gap="lg" data-icon-results="">
          {formats.map((format) => {
            const entries = visible.filter((entry) => entry.kind === format)
            if (entries.length === 0) return null
            const grid = (
              <Grid key={format} as="ul" aria-label={FORMATS[format]} min="sm" gap="sm" stretch={false}>
                {entries.map((entry) => <IconTile key={entry.asset ?? entry.name} entry={entry} />)}
              </Grid>
            )
            return kind === 'all' ? <Section key={format} title={FORMATS[format]}>{grid}</Section> : grid
          })}
        </Column>
      ) : <Empty title="No icons found" />}
    </Column>
  )
}
