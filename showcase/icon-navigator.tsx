// Browse all official Sigrid icon packs on a single continuous page with instant bilingual search, area filter chips,
// progressive scroll loading, 1-click tile copy, and a compact selection tray for JSX / name / SVG snippets.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createIconIndex, searchIcons, type IconSearchEntry } from '../bin/icon-search.mjs'
import { IconProvider, SIGRID_ICONS, cn, type IconPack } from '../src/index'
import { HUGEICONS } from '../src/icons-hugeicons'
import { INTAGLIO_ICONS } from '../src/icons-intaglio'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS } from '../src/icons-neotokyo'
import { ONI_ICONS } from '../src/icons-oni'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { SECTION9_ICONS } from '../src/icons-section9'
import { TABLER_ICONS } from '../src/icons-tabler'
import { ChipStrip, CopyButton, Empty, SearchField, type ChipStripItem } from '../src/components'
import {
  Badge, Button, Icon, ICON_CATEGORIES, ICON_CATEGORY_META, ICON_CATEGORY_OF, ICON_NAMES,
  Progress, Select, ToggleGroup, ToggleGroupItem, type IconCategory, type SelectOption,
} from '../src/primitives'

type PackItem = { pack: IconPack; entry: string; symbol: string; family: 'sigrid' | 'shadcn' }

const PACKS: Readonly<Record<string, PackItem>> = {
  sigrid: { pack: SIGRID_ICONS, entry: '@acaprino/sigrid', symbol: 'SIGRID_ICONS', family: 'sigrid' },
  oni: { pack: ONI_ICONS, entry: '@acaprino/sigrid/icons-oni', symbol: 'ONI_ICONS', family: 'sigrid' },
  neotokyo: { pack: NEOTOKYO_ICONS, entry: '@acaprino/sigrid/icons-neotokyo', symbol: 'NEOTOKYO_ICONS', family: 'sigrid' },
  section9: { pack: SECTION9_ICONS, entry: '@acaprino/sigrid/icons-section9', symbol: 'SECTION9_ICONS', family: 'sigrid' },
  intaglio: { pack: INTAGLIO_ICONS, entry: '@acaprino/sigrid/icons-intaglio', symbol: 'INTAGLIO_ICONS', family: 'sigrid' },
  lucide: { pack: LUCIDE_ICONS, entry: '@acaprino/sigrid/icons-lucide', symbol: 'LUCIDE_ICONS', family: 'shadcn' },
  tabler: { pack: TABLER_ICONS, entry: '@acaprino/sigrid/icons-tabler', symbol: 'TABLER_ICONS', family: 'shadcn' },
  phosphor: { pack: PHOSPHOR_ICONS, entry: '@acaprino/sigrid/icons-phosphor', symbol: 'PHOSPHOR_ICONS', family: 'shadcn' },
  hugeicons: { pack: HUGEICONS, entry: '@acaprino/sigrid/icons-hugeicons', symbol: 'HUGEICONS', family: 'shadcn' },
  remix: { pack: REMIX_ICONS, entry: '@acaprino/sigrid/icons-remix', symbol: 'REMIX_ICONS', family: 'shadcn' },
}

const PACK_LIST = Object.entries(PACKS)

const assets = import.meta.glob<string>(['../src/internal/SigridIcons/*.svg', '../src/internal/SigridIcons/outline/*.svg'], {
  eager: true, import: 'default', query: '?raw',
})
const assetSource = Object.fromEntries(
  Object.entries(assets).map(([path, svg]) => [path.slice('../src/internal/SigridIcons/'.length), svg]),
)
const assetByName = Object.fromEntries(
  Object.entries(assetSource).map(([asset, svg]) => [asset.replace(/^outline\//, '').replace(/\.svg$/, ''), svg]),
)
const index = createIconIndex(ICON_NAMES, Object.keys(assetSource), ICON_CATEGORY_OF, ICON_CATEGORY_META)

const INITIAL_BATCH = 96
const LOAD_STEP = 96
const FEEDBACK_MS = 1800
const FORMATS = { icon: 'React icons', svg: 'SVG files' } as const

function findScrollParent(el: Element | null): Element | null {
  let node = el?.parentElement ?? null
  while (node && node !== document.documentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll') return node
    node = node.parentElement
  }
  return null
}

function entryKey(entry: IconSearchEntry): string {
  return entry.kind === 'svg' ? `svg:${entry.asset}` : `icon:${entry.name}`
}

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  const field = document.createElement('textarea')
  field.value = text
  field.setAttribute('readonly', '')
  field.setAttribute('aria-hidden', 'true')
  field.className = 'sr-only'
  document.body.append(field)
  field.select()
  const done = document.execCommand('copy')
  field.remove()
  if (!done) throw new Error('copy refused')
}

function IconGlyph({ entry, sizeClass }: { entry: IconSearchEntry; sizeClass: string }) {
  if (entry.kind === 'icon') {
    return <Icon name={entry.name} className={sizeClass} />
  }
  const svg = assetSource[entry.asset!]!
  return (
    <span
      aria-hidden="true"
      className={cn('block bg-current forced-color-adjust-none', sizeClass)}
      style={{ mask: `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / contain no-repeat` }}
    />
  )
}

const IconTile = memo(function IconTile({
  entry,
  selected,
  feedback,
  onPick,
}: {
  entry: IconSearchEntry
  selected: boolean
  feedback: 'copied' | 'failed' | null
  onPick: (entry: IconSearchEntry) => void
}) {
  const { name, kind } = entry
  const copyLabel = kind === 'icon' ? `Copy ${name} name` : `Copy ${name} SVG`
  const titleHint = kind === 'icon' ? `<Icon name="${name}" />` : `${name}.svg`

  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-label={copyLabel}
        title={titleHint}
        data-selected={selected ? '' : undefined}
        onClick={() => onPick(entry)}
        className={cn(
          'group relative flex min-h-22 w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border bg-raised px-2 py-3 text-center transition-colors outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          feedback === 'failed'
            ? 'border-destructive ring-1 ring-destructive'
            : selected || feedback === 'copied'
              ? 'border-accent-mark bg-selected/35 ring-1 ring-accent-mark'
              : 'border-(--line-subtle) hover:border-input hover:bg-paper-2/45 active:bg-ink/4',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1.5 end-1.5 inline-flex size-4 items-center justify-center transition-opacity',
            feedback ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
          )}
        >
          {feedback === 'copied' ? (
            <Icon name="check" className="size-3.5 text-accent" />
          ) : feedback === 'failed' ? (
            <Icon name="alert" className="size-3.5 text-destructive" />
          ) : (
            <Icon name="copy" className="size-3 text-ink-mute" />
          )}
        </span>

        <span
          data-icon-preview=""
          className="flex size-8 items-center justify-center text-ink"
        >
          <IconGlyph entry={entry} sizeClass="size-6" />
        </span>

        <span
          data-icon-name=""
          className={cn(
            'w-full truncate font-mono text-2xs leading-tight',
            feedback === 'copied'
              ? 'font-medium text-accent'
              : feedback === 'failed'
                ? 'font-medium text-destructive'
                : 'text-ink-soft group-hover:text-ink',
          )}
        >
          {feedback === 'copied' ? 'Copied' : feedback === 'failed' ? 'Could not copy' : name}
        </span>
      </button>
    </li>
  )
})

type IconSection = { id: string; title: string; listLabel: string; total: number; entries: IconSearchEntry[] }

export default function IconNavigator() {
  const [packId, setPackId] = useState<string>('sigrid')
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | IconSearchEntry['kind']>('all')
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH)
  const [picked, setPicked] = useState<IconSearchEntry | null>(null)
  const [feedback, setFeedback] = useState<{ key: string; state: 'copied' | 'failed' } | null>(null)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => clearTimeout(feedbackTimer.current), [])

  const selectedPack = PACKS[packId] ?? PACKS.sigrid!
  // Standalone SVG files ship only for SigridIcons; other packs map every semantic React icon name.
  const effectiveKind: 'all' | IconSearchEntry['kind'] = packId === 'sigrid' ? kind : 'icon'
  const trimmedQuery = query.trim()

  const kindPool = useMemo(
    () => (effectiveKind === 'all' ? index : index.filter((entry) => entry.kind === effectiveKind)),
    [effectiveKind],
  )

  const areaCounts = useMemo(() => {
    const counts = Object.fromEntries(ICON_CATEGORIES.map((id) => [id, 0])) as Record<IconCategory, number>
    for (const entry of kindPool) {
      if (entry.category && entry.category in counts) {
        counts[entry.category as IconCategory] += 1
      }
    }
    return counts
  }, [kindPool])

  const areaOptions = useMemo<SelectOption[]>(() => {
    const items: SelectOption[] = [
      { value: 'all', label: `All areas (${kindPool.length.toLocaleString('en-US')})` },
    ]
    for (const id of ICON_CATEGORIES) {
      const count = areaCounts[id]
      if (count === 0) continue
      items.push({
        value: id,
        label: `${ICON_CATEGORY_META[id].label} (${count})`,
      })
    }
    return items
  }, [areaCounts, kindPool.length])

  const packChips = useMemo<ChipStripItem[]>(
    () =>
      PACK_LIST.map(([value, item]) => ({
        value,
        pressed: value === packId,
        label: (
          <span className="inline-flex items-center gap-1.5">
            <IconProvider pack={item.pack}>
              <Icon name="settings" className="size-4" />
            </IconProvider>
            <span>{item.pack.label}</span>
          </span>
        ),
      })),
    [packId],
  )

  const results = useMemo(
    () => searchIcons(index, query, { kind: effectiveKind, category }),
    [category, effectiveKind, query],
  )

  const groupByArea = effectiveKind === 'icon' && category === 'all' && trimmedQuery === ''

  // Keep React icons grouped cleanly ahead of standalone SVG files so scrolling flows without chaotic interleaving.
  const ordered = useMemo(() => {
    if (groupByArea) {
      return ICON_CATEGORIES.flatMap((area) => results.filter((entry) => entry.category === area))
    }
    if (effectiveKind === 'all') {
      const icons = results.filter((entry) => entry.kind === 'icon')
      const svgs = results.filter((entry) => entry.kind === 'svg')
      return [...icons, ...svgs]
    }
    return results
  }, [effectiveKind, groupByArea, results])

  const totalBySection = useMemo(() => {
    const map = new Map<string, number>()
    if (groupByArea) {
      for (const area of ICON_CATEGORIES) {
        map.set(area, ordered.filter((entry) => entry.category === area).length)
      }
    } else {
      map.set('icon', ordered.filter((entry) => entry.kind === 'icon').length)
      map.set('svg', ordered.filter((entry) => entry.kind === 'svg').length)
    }
    return map
  }, [groupByArea, ordered])

  // Reset progressive batch window whenever filters change.
  useEffect(() => {
    setVisibleCount(INITIAL_BATCH)
  }, [packId, category, query, effectiveKind])

  const hasMore = visibleCount < ordered.length

  useEffect(() => {
    if (!hasMore) return
    const node = sentinelRef.current
    if (!node || typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((item) => item.isIntersecting)) {
          setVisibleCount((current) => Math.min(ordered.length, current + LOAD_STEP))
        }
      },
      { root: findScrollParent(node), rootMargin: '480px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, ordered.length, visibleCount, packId, category, query, effectiveKind])

  useEffect(() => {
    if (!picked) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPicked(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [picked])

  const visible = useMemo(() => ordered.slice(0, visibleCount), [ordered, visibleCount])

  const sections = useMemo<IconSection[]>(() => {
    if (visible.length === 0) return []
    if (groupByArea) {
      return ICON_CATEGORIES.flatMap((area) => {
        const entries = visible.filter((entry) => entry.category === area)
        if (entries.length === 0) return []
        const title = ICON_CATEGORY_META[area].label
        return [{ id: area, title, listLabel: title, total: totalBySection.get(area) ?? entries.length, entries }]
      })
    }
    const formats: readonly IconSearchEntry['kind'][] = effectiveKind === 'all' ? ['icon', 'svg'] : [effectiveKind]
    return formats.flatMap((format) => {
      const entries = visible.filter((entry) => entry.kind === format)
      if (entries.length === 0) return []
      const title = category !== 'all' && format === 'icon'
        ? ICON_CATEGORY_META[category as IconCategory].label
        : FORMATS[format]
      return [{ id: format, title, listLabel: FORMATS[format], total: totalBySection.get(format) ?? entries.length, entries }]
    })
  }, [category, effectiveKind, groupByArea, totalBySection, visible])

  const handlePick = useCallback((entry: IconSearchEntry) => {
    setPicked(entry)
    const key = entryKey(entry)
    const value = entry.kind === 'icon' ? entry.name : assetSource[entry.asset!]!
    clearTimeout(feedbackTimer.current)
    void writeClipboard(value).then(
      () => {
        setFeedback({ key, state: 'copied' })
        feedbackTimer.current = setTimeout(() => setFeedback(null), FEEDBACK_MS)
      },
      () => {
        setFeedback({ key, state: 'failed' })
        feedbackTimer.current = setTimeout(() => setFeedback(null), FEEDBACK_MS)
      },
    )
  }, [])

  const hasActiveFilters = trimmedQuery !== '' || category !== 'all' || (packId === 'sigrid' && kind !== 'all')
  const resetFilters = () => {
    setQuery('')
    setCategory('all')
    setKind('all')
  }

  const hasMultipleTotalSections =
    groupByArea ||
    (effectiveKind === 'all' && (totalBySection.get('icon') ?? 0) > 0 && (totalBySection.get('svg') ?? 0) > 0)

  const pickedKey = picked ? entryKey(picked) : null
  const pickedSvg = picked ? (picked.kind === 'svg' ? assetSource[picked.asset!] : assetByName[picked.name]) : undefined
  const pickedArea = picked?.category && picked.category in ICON_CATEGORY_META
    ? ICON_CATEGORY_META[picked.category as IconCategory].label
    : null
  const packSnippet = `import { ${selectedPack.symbol} } from '${selectedPack.entry}'\n\n<IconProvider pack={${selectedPack.symbol}}>`

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div
        data-icon-toolbar=""
        className="sticky top-0 z-10 flex flex-col gap-2.5 border-b border-(--line-subtle) bg-paper pt-1 pb-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-56">
            <SearchField
              aria-label="Search icons"
              placeholder={`Search ${kindPool.length.toLocaleString('en-US')} icons by name or meaning (EN / IT)`}
              value={query}
              onValueChange={setQuery}
            />
          </div>

          <Select
            aria-label="Icon area"
            options={areaOptions}
            value={category}
            onValueChange={setCategory}
          />

          {packId === 'sigrid' ? (
            <ToggleGroup
              aria-label="Icon format"
              value={kind}
              onValueChange={(value) => setKind(value as 'all' | IconSearchEntry['kind'])}
              className="flex w-full sm:inline-flex sm:w-auto *:flex-1 sm:*:flex-none"
            >
              <ToggleGroupItem value="all">All</ToggleGroupItem>
              <ToggleGroupItem value="icon">{FORMATS.icon}</ToggleGroupItem>
              <ToggleGroupItem value="svg">{FORMATS.svg}</ToggleGroupItem>
            </ToggleGroup>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <ChipStrip
            aria-label="Icon pack"
            surface="sheet"
            items={packChips}
            onToggle={setPackId}
            className="min-w-0 w-full flex-1 -ms-1 @md/showcase:flex-wrap @md/showcase:overflow-visible"
          />

          <div className="flex shrink-0 items-center justify-between gap-1.5 sm:justify-end">
            <span role="status" className="text-xs whitespace-nowrap text-ink-mute tabular-nums">
              {ordered.length === 0
                ? '0 results'
                : ordered.length === 1
                  ? '1 icon'
                  : `${ordered.length.toLocaleString('en-US')} icons`}
            </span>
            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        {packId !== 'sigrid' ? (
          <div className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-(--line-subtle) bg-raised px-3 py-1.5">
            <code className="min-w-0 truncate font-mono text-2xs text-ink-soft">
              {`import { ${selectedPack.symbol} } from '${selectedPack.entry}'`}
            </code>
            <CopyButton value={packSnippet} label="Copy pack setup" size="xs" showLabel />
          </div>
        ) : null}
      </div>

      <span role="status" className="sr-only">
        {feedback?.state === 'copied' ? 'Copied to clipboard' : feedback?.state === 'failed' ? 'Could not copy' : ''}
      </span>

      <IconProvider pack={selectedPack.pack}>
        {ordered.length > 0 ? (
          <section aria-label="Icon results" data-icon-results="" className="flex min-w-0 flex-col gap-6">
            {sections.map((section) => (
              <div key={section.id} className="flex min-w-0 flex-col gap-2.5">
                {hasMultipleTotalSections || category !== 'all' ? (
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-medium text-ink">{section.title}</h2>
                    <Badge variant="secondary">{section.total.toLocaleString('en-US')}</Badge>
                  </div>
                ) : null}
                <ul aria-label={section.listLabel} data-icon-grid="">
                  {section.entries.map((entry) => {
                    const key = entryKey(entry)
                    return (
                      <IconTile
                        key={key}
                        entry={entry}
                        selected={pickedKey === key}
                        feedback={feedback?.key === key ? feedback.state : null}
                        onPick={handlePick}
                      />
                    )
                  })}
                </ul>
              </div>
            ))}

            <div ref={sentinelRef} data-icon-progress="" className="flex flex-col items-center gap-2.5 py-6">
              {hasMore ? (
                <>
                  <span className="text-xs text-ink-mute tabular-nums">
                    Showing {visible.length.toLocaleString('en-US')} of {ordered.length.toLocaleString('en-US')} icons
                  </span>
                  <div className="w-44">
                    <Progress aria-label="Loaded icons" size="sm" value={visible.length} max={ordered.length} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setVisibleCount((current) => Math.min(ordered.length, current + LOAD_STEP))}
                    >
                      Load more
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setVisibleCount(ordered.length)}
                    >
                      Show all ({ordered.length.toLocaleString('en-US')})
                    </Button>
                  </div>
                </>
              ) : ordered.length > INITIAL_BATCH ? (
                <span className="text-xs text-ink-mute tabular-nums">
                  All {ordered.length.toLocaleString('en-US')} icons loaded
                </span>
              ) : null}
            </div>
          </section>
        ) : (
          <Empty
            title="No icons found"
            description="Try a different search term or reset the active filters."
            action={hasActiveFilters ? <Button variant="outline" size="sm" onClick={resetFilters}>Reset filters</Button> : undefined}
          />
        )}

        {picked ? (
          <div
            data-icon-tray=""
            role="region"
            aria-label="Selected icon"
            className="sticky bottom-3 z-20 mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-raised px-3 py-2.5 shadow-lg"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-paper text-ink outline-1 -outline-offset-1 outline-(--image-outline)">
                <IconGlyph entry={picked} sizeClass="size-6" />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-mono text-sm font-medium text-ink">{picked.name}</span>
                <span className="truncate text-2xs text-ink-mute">
                  {[picked.kind === 'icon' ? `<Icon name="${picked.name}" />` : `${picked.name}.svg`, pickedArea].filter(Boolean).join(' · ')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {picked.kind === 'icon' ? (
                <CopyButton
                  value={`<Icon name="${picked.name}" />`}
                  label="Copy JSX"
                  variant="outline"
                  size="sm"
                  showLabel
                />
              ) : null}
              <CopyButton
                value={picked.name}
                label="Copy name"
                variant="outline"
                size="sm"
                showLabel
              />
              {pickedSvg ? (
                <CopyButton
                  value={pickedSvg}
                  label="Copy SVG"
                  variant="outline"
                  size="sm"
                  showLabel
                />
              ) : null}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Dismiss selection"
                onClick={() => setPicked(null)}
              >
                <Icon name="close" />
              </Button>
            </div>
          </div>
        ) : null}
      </IconProvider>
    </div>
  )
}
