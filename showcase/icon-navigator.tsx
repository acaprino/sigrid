// Browse all official Sigrid icon packs by theme area and use the same bilingual meaning search as sigrid-catalog.
import { useState } from 'react'
import { createIconIndex, searchIcons, type IconSearchEntry } from '../bin/icon-search.mjs'
import { IconProvider, SIGRID_ICONS, type IconPack } from '../src/index'
import { HUGEICONS } from '../src/icons-hugeicons'
import { INTAGLIO_ICONS } from '../src/icons-intaglio'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS } from '../src/icons-neotokyo'
import { ONI_ICONS } from '../src/icons-oni'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { SECTION9_ICONS } from '../src/icons-section9'
import { TABLER_ICONS } from '../src/icons-tabler'
import { CopyButton, Empty, SearchField } from '../src/components'
import {
  Button, Card, Cluster, Column, Grid, Icon, ICON_CATEGORIES, ICON_CATEGORY_META, ICON_CATEGORY_OF, ICON_NAMES,
  Section, Select, Text, ToggleGroup, ToggleGroupItem, type IconCategory,
} from '../src/primitives'

const PACKS: Readonly<Record<string, { pack: IconPack; entry: string; symbol: string }>> = {
  sigrid: { pack: SIGRID_ICONS, entry: '@acaprino/sigrid', symbol: 'SIGRID_ICONS' },
  oni: { pack: ONI_ICONS, entry: '@acaprino/sigrid/icons-oni', symbol: 'ONI_ICONS' },
  neotokyo: { pack: NEOTOKYO_ICONS, entry: '@acaprino/sigrid/icons-neotokyo', symbol: 'NEOTOKYO_ICONS' },
  section9: { pack: SECTION9_ICONS, entry: '@acaprino/sigrid/icons-section9', symbol: 'SECTION9_ICONS' },
  intaglio: { pack: INTAGLIO_ICONS, entry: '@acaprino/sigrid/icons-intaglio', symbol: 'INTAGLIO_ICONS' },
  lucide: { pack: LUCIDE_ICONS, entry: '@acaprino/sigrid/icons-lucide', symbol: 'LUCIDE_ICONS' },
  tabler: { pack: TABLER_ICONS, entry: '@acaprino/sigrid/icons-tabler', symbol: 'TABLER_ICONS' },
  phosphor: { pack: PHOSPHOR_ICONS, entry: '@acaprino/sigrid/icons-phosphor', symbol: 'PHOSPHOR_ICONS' },
  hugeicons: { pack: HUGEICONS, entry: '@acaprino/sigrid/icons-hugeicons', symbol: 'HUGEICONS' },
  remix: { pack: REMIX_ICONS, entry: '@acaprino/sigrid/icons-remix', symbol: 'REMIX_ICONS' },
}

const PACK_OPTIONS = Object.entries(PACKS).map(([value, item]) => ({ value, label: item.pack.label }))

const AREA_COUNTS = Object.fromEntries(
  ICON_CATEGORIES.map((id) => [id, ICON_NAMES.filter((name) => ICON_CATEGORY_OF[name] === id).length]),
) as Record<IconCategory, number>

const AREA_OPTIONS = [
  { value: 'all', label: `All areas (${ICON_NAMES.length})` },
  ...ICON_CATEGORIES.map((id) => ({ value: id, label: `${ICON_CATEGORY_META[id].label} (${AREA_COUNTS[id]})` })),
]

const assets = import.meta.glob<string>(['../src/internal/SigridIcons/*.svg', '../src/internal/SigridIcons/outline/*.svg'], {
  eager: true, import: 'default', query: '?raw',
})
const assetSource = Object.fromEntries(Object.entries(assets).map(([path, svg]) => [path.slice('../src/internal/SigridIcons/'.length), svg]))
const index = createIconIndex(ICON_NAMES, Object.keys(assetSource), ICON_CATEGORY_OF, ICON_CATEGORY_META)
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
  const [packId, setPackId] = useState<string>('sigrid')
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | IconSearchEntry['kind']>('all')
  const [page, setPage] = useState(0)

  const selectedPack = PACKS[packId] ?? PACKS.sigrid!
  // Standalone SVG files ship only for SigridIcons; other packs map every semantic React icon name.
  const effectiveKind: 'all' | IconSearchEntry['kind'] = packId === 'sigrid' ? kind : 'icon'
  const results = searchIcons(index, query, { kind: effectiveKind, category })
  const groupByArea = effectiveKind === 'icon' && category === 'all' && query.trim() === ''
  const ordered = groupByArea
    ? ICON_CATEGORIES.flatMap((area) => results.filter((entry) => entry.category === area))
    : results
  const start = page * PAGE_SIZE
  const end = Math.min(start + PAGE_SIZE, ordered.length)
  const visible = ordered.slice(start, end)
  const formats = effectiveKind === 'all' ? ['icon', 'svg'] as const : [effectiveKind]

  return (
    <Column gap="lg">
      <SearchField aria-label="Search icons" placeholder="Search icons by meaning or area (EN / IT)" value={query} onValueChange={(value) => { setQuery(value); setPage(0) }} />
      <Cluster justify="between" gap="sm">
        <Cluster gap="sm">
          <Select aria-label="Icon pack" options={PACK_OPTIONS} value={packId} onValueChange={(value) => { setPackId(value); setPage(0) }} />
          <Select aria-label="Icon area" options={AREA_OPTIONS} value={category} onValueChange={(value) => { setCategory(value); setPage(0) }} />
        </Cluster>
        {packId !== 'sigrid' ? (
          <Text mono variant="note">{`<IconProvider pack={${selectedPack.symbol}}>`}</Text>
        ) : null}
      </Cluster>
      <Cluster justify="between">
        {packId === 'sigrid' ? (
          <ToggleGroup aria-label="Icon format" value={kind} onValueChange={(value) => { setKind(value); setPage(0) }}>
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="icon">{FORMATS.icon}</ToggleGroupItem>
            <ToggleGroupItem value="svg">{FORMATS.svg}</ToggleGroupItem>
          </ToggleGroup>
        ) : (
          <Text variant="note">{`${selectedPack.pack.label} · ${selectedPack.entry}`}</Text>
        )}
        <Cluster wrap={false} data-icon-pagination="">
          <Text variant="note" role="status">{ordered.length ? `${start + 1}–${end} of ${ordered.length}` : '0 results'}</Text>
          <Button variant="ghost" size="icon-sm" aria-label="Previous results" disabled={page === 0} onClick={() => setPage(page - 1)}><Icon name="moveLeft" /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="Next results" disabled={end === ordered.length} onClick={() => setPage(page + 1)}><Icon name="moveRight" /></Button>
        </Cluster>
      </Cluster>
      <IconProvider pack={selectedPack.pack}>
        {ordered.length > 0 ? (
          <Column as="section" aria-label="Icon results" gap="lg" data-icon-results="">
            {groupByArea ? (
              ICON_CATEGORIES.map((area) => {
                const entries = visible.filter((entry) => entry.category === area)
                if (entries.length === 0) return null
                return (
                  <Section key={area} title={ICON_CATEGORY_META[area].label}>
                    <Grid as="ul" aria-label={ICON_CATEGORY_META[area].label} min="sm" gap="sm" stretch={false}>
                      {entries.map((entry) => <IconTile key={entry.name} entry={entry} />)}
                    </Grid>
                  </Section>
                )
              })
            ) : (
              formats.map((format) => {
                const entries = visible.filter((entry) => entry.kind === format)
                if (entries.length === 0) return null
                const label = category !== 'all' && format === 'icon'
                  ? ICON_CATEGORY_META[category as IconCategory].label
                  : FORMATS[format]
                const grid = (
                  <Grid key={format} as="ul" aria-label={FORMATS[format]} min="sm" gap="sm" stretch={false}>
                    {entries.map((entry) => <IconTile key={entry.asset ?? entry.name} entry={entry} />)}
                  </Grid>
                )
                return effectiveKind === 'all' || category !== 'all'
                  ? <Section key={format} title={label}>{grid}</Section>
                  : grid
              })
            )}
          </Column>
        ) : <Empty title="No icons found" />}
      </IconProvider>
    </Column>
  )
}
