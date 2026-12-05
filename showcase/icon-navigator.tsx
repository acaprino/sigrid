// Browse the shared icon set and use the same meaning search as sigrid-catalog.
import { useState } from 'react'
import { createIconIndex, searchIcons, type IconSearchEntry } from '../bin/icon-search.mjs'
import { CopyButton, Empty, SearchField } from '../src/components'
import { Button, Card, Cell, Cluster, Column, Grid, Icon, ICON_NAMES, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'

const assets = import.meta.glob<string>(['../src/internal/SigridIcons/*.svg', '../src/internal/SigridIcons/outline/*.svg'], {
  eager: true, import: 'default', query: '?url&no-inline',
})
const assetUrls = Object.fromEntries(Object.entries(assets).map(([path, url]) => [path.slice('../src/internal/SigridIcons/'.length), url]))
const index = createIconIndex(ICON_NAMES, Object.keys(assetUrls))
const PAGE_SIZE = 24

function IconTile({ entry }: { entry: IconSearchEntry }) {
  const { name, kind, asset } = entry
  const source = kind === 'icon' ? 'Icon' : asset.startsWith('outline/') ? 'Outline SVG' : 'Sigrid SVG'
  const copyLabel = kind === 'icon' ? 'JSX' : `${source} path`
  const code = kind === 'icon' ? `<Icon name="${name}" />` : `@acaprino/sigrid/SigridIcons/${asset}`
  return (
    <Card as="li" pad="sm">
      <Cluster wrap={false} pad="xs">
        {kind === 'icon' ? <Icon name={name} /> : (
          <span aria-hidden="true" className="size-4 shrink-0 bg-current forced-color-adjust-none" style={{ mask: `url("${assetUrls[asset]}") center / contain no-repeat` }} />
        )}
        <Cell grow>
          <Column gap="xs">
            <Text mono truncate>{name}</Text>
            <Text variant="caption">{source}</Text>
          </Column>
        </Cell>
        <CopyButton value={code} label={`Copy ${name} ${copyLabel}`} />
      </Cluster>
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

  return (
    <Column gap="lg">
      <Column gap="sm" width="page">
        <SearchField aria-label="Search icons" placeholder="Try lampadina or savings" value={query} onValueChange={(value) => { setQuery(value); setPage(0) }} />
      </Column>
      <Cluster justify="between">
        <ToggleGroup aria-label="Icon source" value={kind} onValueChange={(value) => { setKind(value); setPage(0) }}>
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="icon">Icon</ToggleGroupItem>
          <ToggleGroupItem value="svg">SVG assets</ToggleGroupItem>
        </ToggleGroup>
        <Cluster>
          <Text variant="note" role="status">{results.length ? `${start + 1}–${end} of ${results.length}` : '0 results'}</Text>
          <Button variant="ghost" size="icon-sm" aria-label="Previous results" disabled={page === 0} onClick={() => setPage(page - 1)}><Icon name="moveLeft" /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="Next results" disabled={end === results.length} onClick={() => setPage(page + 1)}><Icon name="moveRight" /></Button>
        </Cluster>
      </Cluster>
      {results.length > 0 ? (
        <Grid as="ul" aria-label="Icon results" min="sm" gap="sm" stretch={false}>
          {results.slice(start, end).map((entry) => <IconTile key={entry.asset ?? entry.name} entry={entry} />)}
        </Grid>
      ) : <Empty title="No icons found" description="Try another word or choose All to search both sources." />}
    </Column>
  )
}
