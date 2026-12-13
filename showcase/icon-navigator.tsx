// Browse all 9 official Sigrid icon packs on a single continuous page with instant bilingual search, area filter chips,
// progressive scroll loading, 1-click tile copy, and a compact selection tray for JSX / name snippets.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createIconIndex, searchIcons, type IconSearchEntry } from '../bin/icon-search.mjs'
import { DREAMDIVER_ICONS, IconProvider, cn, type IconPack } from '../src/index'
import { HUGEICONS } from '../src/icons-hugeicons'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS } from '../src/icons-neotokyo'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { CARBON_ICONS } from '../src/icons-carbon'
import { TABLER_ICONS } from '../src/icons-tabler'
import { XIOX_ICONS } from '../src/icons-xiox'
import { ChipStrip, CopyButton, Empty, SearchField, type ChipStripItem } from '../src/components'
import {
  Button, Count, Icon, ICON_CATEGORIES, ICON_CATEGORY_META, ICON_CATEGORY_OF, ICON_NAMES,
  Progress, Select, type IconCategory, type IconName, type SelectOption,
} from '../src/primitives'

type PackItem = { pack: IconPack; entry: string; symbol: string; family: 'sigrid' | 'shadcn' }

const PACKS: Readonly<Record<string, PackItem>> = {
  dreamdiver: { pack: DREAMDIVER_ICONS, entry: '@acaprino/sigrid', symbol: 'DREAMDIVER_ICONS', family: 'sigrid' },
  neotokyo: { pack: NEOTOKYO_ICONS, entry: '@acaprino/sigrid/icons-neotokyo', symbol: 'NEOTOKYO_ICONS', family: 'sigrid' },
  xiox: { pack: XIOX_ICONS, entry: '@acaprino/sigrid/icons-xiox', symbol: 'XIOX_ICONS', family: 'sigrid' },
  lucide: { pack: LUCIDE_ICONS, entry: '@acaprino/sigrid/icons-lucide', symbol: 'LUCIDE_ICONS', family: 'shadcn' },
  tabler: { pack: TABLER_ICONS, entry: '@acaprino/sigrid/icons-tabler', symbol: 'TABLER_ICONS', family: 'shadcn' },
  phosphor: { pack: PHOSPHOR_ICONS, entry: '@acaprino/sigrid/icons-phosphor', symbol: 'PHOSPHOR_ICONS', family: 'shadcn' },
  hugeicons: { pack: HUGEICONS, entry: '@acaprino/sigrid/icons-hugeicons', symbol: 'HUGEICONS', family: 'shadcn' },
  remix: { pack: REMIX_ICONS, entry: '@acaprino/sigrid/icons-remix', symbol: 'REMIX_ICONS', family: 'shadcn' },
  carbon: { pack: CARBON_ICONS, entry: '@acaprino/sigrid/icons-carbon', symbol: 'CARBON_ICONS', family: 'shadcn' },
}

const PACK_LIST = Object.entries(PACKS)
const index = createIconIndex(ICON_NAMES, [], ICON_CATEGORY_OF, ICON_CATEGORY_META)

const INITIAL_BATCH = 96
const LOAD_STEP = 96
const FEEDBACK_MS = 1800

function findScrollParent(el: Element | null): Element | null {
  let node = el?.parentElement ?? null
  while (node && node !== document.documentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll') return node
    node = node.parentElement
  }
  return null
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
  const { name } = entry

  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-label={`Copy ${name} name`}
        title={`<Icon name="${name}" />`}
        data-selected={selected ? '' : undefined}
        onClick={() => onPick(entry)}
        className={cn(
          'group relative flex min-h-22 w-full min-w-0 cursor-pointer scroll-mt-36 flex-col items-center justify-center gap-2 rounded-lg border bg-raised px-2 py-3 text-center transition-colors outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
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
          <Icon name={name} className="size-6" />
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
  const [packId, setPackId] = useState<string>('dreamdiver')
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH)
  const [picked, setPicked] = useState<IconSearchEntry | null>(null)
  const [feedback, setFeedback] = useState<{ key: string; state: 'copied' | 'failed' } | null>(null)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => clearTimeout(feedbackTimer.current), [])

  useEffect(() => {
    const toolbar = toolbarRef.current
    const scroller = findScrollParent(toolbar)
    if (!toolbar || !(scroller instanceof HTMLElement)) return
    const prev = scroller.style.scrollPaddingTop
    const sync = () => {
      scroller.style.scrollPaddingTop = `${toolbar.offsetHeight + 12}px`
    }
    sync()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null
    observer?.observe(toolbar)
    return () => {
      observer?.disconnect()
      scroller.style.scrollPaddingTop = prev
    }
  }, [packId])

  const selectedPack = PACKS[packId] ?? PACKS.dreamdiver!
  const trimmedQuery = query.trim()

  const areaCounts = useMemo(() => {
    const counts = Object.fromEntries(ICON_CATEGORIES.map((id) => [id, 0])) as Record<IconCategory, number>
    for (const entry of index) {
      if (entry.category && entry.category in counts) {
        counts[entry.category as IconCategory] += 1
      }
    }
    return counts
  }, [])

  const areaSamples = useMemo(() => {
    const byArea = new Map<string, IconName[]>()
    byArea.set('all', ['home', 'search', 'tasks', 'settings'])
    for (const entry of index) {
      if (entry.kind !== 'icon' || !entry.category) continue
      const list = byArea.get(entry.category) ?? []
      if (list.length < 4) {
        list.push(entry.name as IconName)
        byArea.set(entry.category, list)
      }
    }
    return byArea
  }, [])

  type AreaOption = SelectOption & { samples: readonly IconName[] }

  const areaOptions = useMemo<AreaOption[]>(() => {
    const items: AreaOption[] = [
      {
        value: 'all',
        label: 'All areas',
        description: `${index.length.toLocaleString('en-US')} icons`,
        samples: areaSamples.get('all') ?? ['home', 'search', 'tasks', 'settings'],
      },
    ]
    for (const id of ICON_CATEGORIES) {
      const count = areaCounts[id]
      if (count === 0) continue
      items.push({
        value: id,
        label: ICON_CATEGORY_META[id].label,
        description: `${count} icons`,
        samples: areaSamples.get(id) ?? ['home'],
      })
    }
    return items
  }, [areaCounts, areaSamples])

  const packChips = useMemo<ChipStripItem[]>(
    () =>
      PACK_LIST.map(([value, item]) => ({
        value,
        pressed: value === packId,
        label: (
          <span className="inline-flex items-center gap-2">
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
    () => searchIcons(index, query, { kind: 'icon', category }),
    [category, query],
  )

  const groupByArea = category === 'all' && trimmedQuery === ''

  const ordered = useMemo(() => {
    if (groupByArea) {
      return ICON_CATEGORIES.flatMap((area) => results.filter((entry) => entry.category === area))
    }
    return results
  }, [groupByArea, results])

  const totalBySection = useMemo(() => {
    const map = new Map<string, number>()
    if (groupByArea) {
      for (const area of ICON_CATEGORIES) {
        map.set(area, ordered.filter((entry) => entry.category === area).length)
      }
    } else {
      map.set('icon', ordered.length)
    }
    return map
  }, [groupByArea, ordered])

  // Reset progressive batch window whenever filters change.
  useEffect(() => {
    setVisibleCount(INITIAL_BATCH)
  }, [packId, category, query])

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
  }, [hasMore, ordered.length, visibleCount, packId, category, query])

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
    const title = category !== 'all' ? ICON_CATEGORY_META[category as IconCategory].label : 'React icons'
    return [{ id: 'icon', title, listLabel: 'React icons', total: totalBySection.get('icon') ?? visible.length, entries: visible }]
  }, [category, groupByArea, totalBySection, visible])

  const handlePick = useCallback((entry: IconSearchEntry) => {
    setPicked(entry)
    clearTimeout(feedbackTimer.current)
    void writeClipboard(entry.name).then(
      () => {
        setFeedback({ key: entry.name, state: 'copied' })
        feedbackTimer.current = setTimeout(() => setFeedback(null), FEEDBACK_MS)
      },
      () => {
        setFeedback({ key: entry.name, state: 'failed' })
        feedbackTimer.current = setTimeout(() => setFeedback(null), FEEDBACK_MS)
      },
    )
  }, [])

  const hasActiveFilters = trimmedQuery !== '' || category !== 'all'
  const resetFilters = () => {
    setQuery('')
    setCategory('all')
  }

  const pickedArea = picked?.category && picked.category in ICON_CATEGORY_META
    ? ICON_CATEGORY_META[picked.category as IconCategory].label
    : null
  const packSnippet = `import { ${selectedPack.symbol} } from '${selectedPack.entry}'\n\n<IconProvider pack={${selectedPack.symbol}}>`

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div
        ref={toolbarRef}
        data-icon-toolbar=""
        className="sticky top-0 z-10 flex flex-col gap-3 border-b border-(--line-subtle) bg-paper pt-1 pb-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-56">
            <SearchField
              aria-label="Search icons"
              placeholder={`Search ${index.length.toLocaleString('en-US')} icons`}
              value={query}
              onValueChange={setQuery}
            />
          </div>

          <Select<AreaOption>
            aria-label="Icon area"
            options={areaOptions}
            value={category}
            onValueChange={setCategory}
            renderMark={(o) => (
              <IconProvider pack={selectedPack.pack}>
                <Icon name={o.samples[0] ?? 'layout'} className="size-4 shrink-0" />
              </IconProvider>
            )}
            renderPreview={(o) => (
              <IconProvider pack={selectedPack.pack}>
                <span className="flex items-center justify-center gap-3 text-ink">
                  {o.samples.map((name) => (
                    <Icon key={name} name={name} className="size-4" />
                  ))}
                </span>
              </IconProvider>
            )}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <ChipStrip
            aria-label="Icon pack"
            surface="sheet"
            items={packChips}
            onToggle={setPackId}
            className="min-w-0 w-full flex-1 -ms-1 @md/showcase:flex-wrap @md/showcase:overflow-visible"
          />

          <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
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

        {packId !== 'dreamdiver' ? (
          <div className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-(--line-subtle) bg-raised px-3 py-2">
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
              <div key={section.id} className="flex min-w-0 scroll-mt-36 flex-col gap-3">
                {groupByArea || category !== 'all' ? (
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-medium text-ink">{section.title}</h2>
                    <Count value={section.total} />
                  </div>
                ) : null}
                <ul aria-label={section.listLabel} data-icon-grid="">
                  {section.entries.map((entry) => (
                    <IconTile
                      key={entry.name}
                      entry={entry}
                      selected={picked?.name === entry.name}
                      feedback={feedback?.key === entry.name ? feedback.state : null}
                      onPick={handlePick}
                    />
                  ))}
                </ul>
              </div>
            ))}

            <div ref={sentinelRef} data-icon-progress="" className="flex flex-col items-center gap-3 py-6">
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
            className="sticky bottom-3 z-20 mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-raised px-3 py-3 shadow-lg"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-paper text-ink outline-1 -outline-offset-1 outline-(--image-outline)">
                <Icon name={picked.name} className="size-6" />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-mono text-sm font-medium text-ink">{picked.name}</span>
                <span className="truncate text-2xs text-ink-mute">
                  {[`<Icon name="${picked.name}" />`, pickedArea].filter(Boolean).join(' · ')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                value={`<Icon name="${picked.name}" />`}
                label="Copy JSX"
                variant="outline"
                size="sm"
                showLabel
              />
              <CopyButton
                value={picked.name}
                label="Copy name"
                variant="outline"
                size="sm"
                showLabel
              />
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
