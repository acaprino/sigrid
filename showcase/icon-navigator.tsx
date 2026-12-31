// Browse all official Sigrid icon packs on a single continuous page with instant bilingual search, area filter chips,
// progressive scroll loading, 1-click tile copy, and a compact selection tray for JSX / name snippets.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createIconIndex, searchIcons, type IconSearchEntry } from '../bin/icon-search.mjs'
import { cn, type IconPackId, type IconSettings } from '../src/index'
import { ChipStrip, CopyButton, Empty, SearchField, type ChipStripItem } from '../src/components'
import {
  Button, Count, Icon, ICON_CATEGORIES, ICON_CATEGORY_META, ICON_CATEGORY_OF, ICON_NAMES,
  Progress, Select, ToggleGroup, ToggleGroupItem, type IconCategory, type IconName, type SelectOption,
} from '../src/primitives'

import { ICON_OPTIONS, drawnAt, effectiveIconSettings, iconImport, iconPackCapabilities, iconProviderAttrs, isIconPackId } from './icon-pack-imports'
import { IconStyleFields, PreviewIcons } from './preview-icons'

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
  sizeClass,
  selected,
  feedback,
  onPick,
}: {
  entry: IconSearchEntry
  sizeClass: string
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
          <Icon name={name} className={sizeClass} />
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

const PREVIEW_SIZE_CLASS: Readonly<Record<'14' | '16' | '20' | '24', string>> = {
  '14': 'size-3.5',
  '16': 'size-4',
  '20': 'size-5',
  '24': 'size-6',
}

export default function IconNavigator() {
  const [packId, setPackId] = useState<IconPackId>('dreamdiver')
  const [variant, setVariant] = useState('')
  const [settings, setSettings] = useState<IconSettings | undefined>(undefined)
  const [previewSize, setPreviewSize] = useState<'14' | '16' | '20' | '24'>('24')
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH)
  const [picked, setPicked] = useState<IconSearchEntry | null>(null)
  const [feedback, setFeedback] = useState<{ key: string; state: 'copied' | 'failed' } | null>(null)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const trayRef = useRef<HTMLDivElement>(null)
  const hasPicked = picked !== null

  useEffect(() => () => clearTimeout(feedbackTimer.current), [])

  useEffect(() => {
    const toolbar = toolbarRef.current
    const tray = trayRef.current
    const scroller = findScrollParent(toolbar)
    if (!toolbar || !(scroller instanceof HTMLElement)) return
    const prevTop = scroller.style.scrollPaddingTop
    const prevBottom = scroller.style.scrollPaddingBottom
    const sync = () => {
      scroller.style.scrollPaddingTop = `${toolbar.offsetHeight + 12}px`
      scroller.style.scrollPaddingBottom = tray ? `${tray.offsetHeight + 24}px` : prevBottom
    }
    sync()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null
    observer?.observe(toolbar)
    if (tray) observer?.observe(tray)
    return () => {
      observer?.disconnect()
      scroller.style.scrollPaddingTop = prevTop
      scroller.style.scrollPaddingBottom = prevBottom
    }
  }, [packId, hasPicked])

  const selectedPack = iconImport(packId, variant)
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
      ICON_OPTIONS.map(({ value, label }) => ({ value, label, pressed: value === packId })),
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

  // Suspense can detach the sentinel while loading a different family.
  const sentinelRef = useCallback((node: HTMLDivElement | null) => {
    if (!node || !hasMore || typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((item) => item.isIntersecting)) {
          setVisibleCount(Math.min(ordered.length, visibleCount + LOAD_STEP))
        }
      },
      { root: findScrollParent(node), rootMargin: '480px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, ordered.length, visibleCount])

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

  function changePack(id: string) {
    if (isIconPackId(id) && id !== packId) {
      setPackId(id)
      setVariant('')
    }
  }

  const activeSettings = effectiveIconSettings(packId, variant, settings)
  const hasPackCustomization = variant !== '' || activeSettings !== undefined
  const providerAttrs = iconProviderAttrs(packId === 'dreamdiver' ? null : selectedPack.symbol, activeSettings)
  const providerLine = providerAttrs ? `<IconProvider ${providerAttrs}>` : '<IconProvider>'
  const importLine = packId === 'dreamdiver'
    ? (activeSettings ? "import { IconProvider } from '@acaprino/sigrid'" : '// Dreamdiver is active by default without IconProvider')
    : `import { ${selectedPack.symbol} } from '${selectedPack.entry}'`
  const packSnippet = packId === 'dreamdiver'
    ? (activeSettings ? `${importLine}\n\n${providerLine}` : importLine)
    : `import { IconProvider } from '@acaprino/sigrid'\n${importLine}\n\n${providerLine}`

  const pickedArea = picked?.category && picked.category in ICON_CATEGORY_META
    ? ICON_CATEGORY_META[picked.category as IconCategory].label
    : null

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div
        ref={toolbarRef}
        data-icon-toolbar=""
        className="sticky top-0 z-10 flex flex-col gap-3 border-b border-(--line-subtle) bg-paper pt-1 pb-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-40">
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
              <PreviewIcons decorative id={packId} variant={variant} settings={activeSettings}>
                <Icon name={o.samples[0] ?? 'layout'} className="size-4 shrink-0" />
              </PreviewIcons>
            )}
            renderPreview={(o) => (
              <PreviewIcons decorative id={packId} variant={variant} settings={activeSettings}>
                <span className="flex items-center justify-center gap-3 text-ink">
                  {o.samples.map((name) => (
                    <Icon key={name} name={name} className="size-4" />
                  ))}
                </span>
              </PreviewIcons>
            )}
          />
        </div>

        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0 @md/showcase:hidden">
            <Select aria-label="Icon pack" options={ICON_OPTIONS} value={packId} onValueChange={changePack} />
          </div>
          <ChipStrip
            aria-label="Icon pack"
            surface="sheet"
            items={packChips}
            onToggle={changePack}
            className="hidden min-w-0 w-full flex-1 -ms-1 @md/showcase:flex @md/showcase:flex-wrap @md/showcase:overflow-visible"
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
      </div>

      <div data-icon-parameters="" className="flex min-w-0 flex-wrap items-end gap-3 border-b border-(--line-subtle) pb-4">
        <IconStyleFields
          id={packId}
          variant={variant}
          onChange={setVariant}
          settings={settings}
          onSettingsChange={setSettings}
        />
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ink-mute">Preview size</span>
          <ToggleGroup
            aria-label="Preview size"
            value={previewSize}
            onValueChange={next => {
              if (next === '14' || next === '16' || next === '20' || next === '24') setPreviewSize(next)
            }}
          >
            <ToggleGroupItem value="14">14</ToggleGroupItem>
            <ToggleGroupItem value="16">16</ToggleGroupItem>
            <ToggleGroupItem value="20">20</ToggleGroupItem>
            <ToggleGroupItem value="24">24</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <p data-icon-drawn-at="" className="basis-full text-xs text-ink-mute">{drawnAt(packId, Number(previewSize), iconPackCapabilities(packId, variant).grid)}</p>
        {hasPackCustomization ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setVariant('')
              setSettings(undefined)
            }}
          >
            Reset pack
          </Button>
        ) : null}
        <div className="ms-auto flex min-w-0 items-center gap-2 @md/showcase:flex-1 @md/showcase:basis-64 @md/showcase:justify-between @md/showcase:rounded-md @md/showcase:border @md/showcase:border-(--line-subtle) @md/showcase:bg-raised @md/showcase:px-3 @md/showcase:py-2">
          <code className="hidden min-w-0 truncate font-mono text-2xs text-ink-soft @md/showcase:block">
            {packId === 'dreamdiver' && activeSettings ? providerLine : importLine}
          </code>
          <CopyButton value={packSnippet} label="Copy pack setup" size="sm" />
        </div>
      </div>

      <span role="status" className="sr-only">
        {feedback?.state === 'copied' ? 'Copied to clipboard' : feedback?.state === 'failed' ? 'Could not copy' : ''}
      </span>

      <PreviewIcons id={packId} variant={variant} settings={activeSettings}>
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
                      sizeClass={PREVIEW_SIZE_CLASS[previewSize]}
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
            ref={trayRef}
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
      </PreviewIcons>
    </div>
  )
}
