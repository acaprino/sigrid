// A bento dashboard whose widgets adapt their density across small (2 col), medium (3-4 col), and large (5-6 col)
// spans, with direct drag reorder, live corner resize, cutting-mat slot guides, and spring physics.
import { useState } from 'react'
import { WidgetGrid, sizeForSpan, type WidgetGridItem, type WidgetSize } from '../src/widget-grid'
import { Sparkline } from '../src/components'
import { Checkbox, Column, Progress, Text } from '../src/primitives'

const INITIAL: WidgetGridItem[] = [
  { id: 'revenue', title: 'Revenue', icon: 'trendUp', span: 2, size: 'small' },
  { id: 'users', title: 'Active users', icon: 'contacts', span: 4, size: 'medium' },
  { id: 'activity', title: 'Activity', icon: 'clock', span: 3, size: 'medium' },
  { id: 'notes', title: 'Tasks', icon: 'check', span: 3, size: 'medium' },
  { id: 'uptime', title: 'Uptime', icon: 'activity', span: 4, size: 'medium' },
  { id: 'storage', title: 'Storage', icon: 'data', span: 2, size: 'small' },
]

const REVENUE_SERIES = [31, 34, 33, 36, 35, 39, 38, 41, 40, 43, 42, 45, 44, 48] as const
const REVENUE_ROWS = [
  ['New', '€6,140'],
  ['Expansion', '€2,380'],
  ['Churned', '−€1,190'],
] as const

const USERS_SERIES = [1820, 1960, 2010, 1890, 2240, 1450, 1380, 2120, 2380, 2290, 2510, 2640, 1720, 2841] as const
const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const
const BAR_KEYS = USERS_SERIES.map((_, i) => `d${i}`)

const EVENTS = [
  { time: '09:41', text: 'Release 4.2 promoted to production' },
  { time: '09:12', text: 'Invoice 2041 paid' },
  { time: '08:55', text: 'New teammate joined Design' },
  { time: 'Mon', text: 'Nightly backup verified' },
] as const
const EVENT_COUNT: Record<WidgetSize, number> = { small: 1, medium: 3, large: 4 }

const TASKS = [
  'Draft Q4 roadmap',
  'Review onboarding copy',
  'Pick pricing experiment',
  'Book design review',
  'Share hiring plan',
] as const

const UPTIME_INCIDENT_AGO = 18
const TICK_KEYS = Array.from({ length: 45 }, (_, i) => `t${i}`)

const STORAGE = [
  { label: 'Media', gb: 182, tone: 'bg-accent-mark' },
  { label: 'Documents', gb: 96, tone: 'bg-ink-soft' },
  { label: 'Backups', gb: 64, tone: 'bg-ink/25' },
] as const
const STORAGE_TOTAL = 500
const STORAGE_USED = STORAGE.reduce((sum, part) => sum + part.gb, 0)

const STORAGE_KEY = 'sigrid.showcase.widget-grid'

function readLayout(): WidgetGridItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL
    const remaining = new Map(INITIAL.map((item) => [item.id, item]))
    const restored: WidgetGridItem[] = []
    for (const entry of saved) {
      if (!entry || typeof entry !== 'object') continue
      const record = entry as { id?: unknown; span?: unknown; size?: unknown }
      const item = typeof record.id === 'string' ? remaining.get(record.id) : undefined
      if (!item) continue
      const span =
        typeof record.span === 'number' && Number.isFinite(record.span)
          ? Math.min(6, Math.max(2, Math.round(record.span)))
          : record.size === 'small'
            ? 2
            : record.size === 'medium'
              ? 4
              : record.size === 'large'
                ? 6
                : item.span ?? 2
      restored.push({ ...item, span, size: sizeForSpan(span, false) })
      remaining.delete(item.id)
    }
    return [...restored, ...remaining.values()]
  } catch {
    return INITIAL
  }
}

function RevenueWidget({ size }: { size: WidgetSize }) {
  const head = (
    <Column gap="xs">
      <p className="m-0 font-numeric text-2xl leading-7 font-semibold tracking-tight text-ink">€48,210</p>
      <p className="m-0 text-2xs leading-4">
        <span className="font-medium text-accent">+12.4%</span>
        <span className="text-ink-mute"> vs last month</span>
      </p>
    </Column>
  )
  if (size === 'small') {
    return <div className="flex h-full flex-col justify-end">{head}</div>
  }
  if (size === 'medium') {
    return (
      <div className="flex h-full flex-col justify-between gap-2">
        {head}
        <Sparkline label="Monthly revenue trend" values={REVENUE_SERIES} height={36} highlightLast />
      </div>
    )
  }
  return (
    <div className="grid h-full grid-cols-[1.4fr_1fr] gap-6">
      <div className="flex min-w-0 flex-col justify-between gap-2">
        {head}
        <Sparkline label="Monthly revenue trend" values={REVENUE_SERIES} height={36} highlightLast />
      </div>
      <dl className="m-0 flex flex-col justify-end gap-1.5 text-2xs leading-4">
        {REVENUE_ROWS.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between border-b border-line/60 pb-1.5 last:border-0 last:pb-0">
            <dt className="text-ink-mute">{label}</dt>
            <dd className="m-0 font-numeric font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function UsersBars({ values, labels }: { values: readonly number[]; labels: readonly string[] }) {
  const max = Math.max(1, ...values)
  const keys = BAR_KEYS.slice(-values.length)
  return (
    <div className="flex h-full min-h-0 flex-col gap-1">
      {/* Today's bar is what asks for attention now: the spot, named «Today» under it, its value in the head. */}
      <div
        role="img"
        aria-label={`Active users over the last ${values.length} days, today ${(values[values.length - 1] ?? 0).toLocaleString('en')}`}
        className="flex min-h-0 flex-1 items-end gap-1"
      >
        {values.map((v, i) => (
          <div
            key={keys[i]}
            className={i === values.length - 1 ? 'flex-1 rounded-sm bg-spot-mark' : 'flex-1 rounded-sm bg-ink/12'}
            style={{ height: `${Math.round((v / max) * 100)}%` }}
          />
        ))}
      </div>
      <div aria-hidden className="flex gap-1">
        {labels.map((label, i) =>
          i === labels.length - 1 ? (
            <span key={keys[i]} className="flex-1 text-center text-2xs leading-3 font-medium text-spot-ink">
              Today
            </span>
          ) : (
            <span key={keys[i]} className="flex-1 text-center text-2xs leading-3 text-ink-mute">
              {label}
            </span>
          ),
        )}
      </div>
    </div>
  )
}

function UsersWidget({ size }: { size: WidgetSize }) {
  if (size === 'small') {
    return (
      <div className="flex h-full flex-col justify-end gap-1">
        <p className="m-0 font-numeric text-2xl leading-7 font-semibold tracking-tight text-ink">2,841</p>
        <p className="m-0 text-2xs leading-4">
          <span className="font-medium text-accent">+6.2%</span>
          <span className="text-ink-mute"> today</span>
        </p>
      </div>
    )
  }
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <p className="m-0 font-numeric text-2xl leading-7 font-semibold tracking-tight text-ink">2,841</p>
        <p className="m-0 text-2xs leading-4">
          <span className="font-medium text-accent">+6.2%</span>
          <span className="text-ink-mute"> active today</span>
        </p>
      </div>
      <div className="min-h-0 flex-1">
        {size === 'medium' ? (
          <UsersBars values={USERS_SERIES.slice(-7)} labels={DAY_LABELS} />
        ) : (
          <UsersBars values={USERS_SERIES} labels={[...DAY_LABELS, ...DAY_LABELS]} />
        )}
      </div>
    </div>
  )
}

function ActivityWidget({ size }: { size: WidgetSize }) {
  const count = EVENT_COUNT[size]
  return (
    <ol className="m-0 flex h-full list-none flex-col justify-end p-0">
      {EVENTS.slice(0, count).map((event, i) => (
        <li key={event.text} className="relative flex gap-3 pb-1.5 last:pb-0">
          <span className="relative flex w-2 shrink-0 justify-center pt-1.5">
            <span
              className={
                i === 0
                  ? 'size-2 rounded-full bg-accent-mark'
                  : 'size-2 rounded-full border border-line bg-raised'
              }
            />
            {i < count - 1 ? <span className="absolute top-3.5 bottom-0 w-px bg-line" /> : null}
          </span>
          <span className="min-w-0 flex-1 text-2xs leading-4">
            <span className="block truncate text-ink">{event.text}</span>
            {size === 'small' ? <span className="text-ink-mute">Today, {event.time}</span> : null}
          </span>
          {size === 'small' ? null : (
            <span className="shrink-0 font-numeric text-2xs leading-4 text-ink-mute">{event.time}</span>
          )}
        </li>
      ))}
    </ol>
  )
}

function TasksWidget({
  size,
  done,
  toggle,
  animated,
}: {
  size: WidgetSize
  done: ReadonlySet<string>
  toggle: (task: string) => void
  animated?: boolean | undefined
}) {
  if (size === 'small') {
    return (
      <div className="flex h-full flex-col justify-end gap-2">
        <Text variant="strong">Q4 planning</Text>
        <Text variant="caption">{done.size} of {TASKS.length} done</Text>
        <Progress size="sm" value={done.size} max={TASKS.length} aria-label="Tasks complete" />
      </div>
    )
  }
  const list = size === 'medium' ? TASKS.slice(2) : TASKS
  return (
    <div className={size === 'large' ? 'grid h-full content-end grid-cols-2 gap-x-4 gap-y-1.5' : 'flex h-full flex-col justify-end gap-1.5'}>
      {list.map((task) => (
        <Checkbox key={task} label={task} checked={done.has(task)} onCheckedChange={() => toggle(task)} animated={animated} />
      ))}
    </div>
  )
}

function UptimeWidget({ size }: { size: WidgetSize }) {
  const ticks = size === 'large' ? 45 : 30
  return (
    <div className="flex h-full flex-col justify-end gap-2.5">
      <div className="flex items-baseline gap-2">
        <p className="m-0 font-numeric text-2xl leading-7 font-semibold tracking-tight text-ink">99.98%</p>
        {size === 'small' ? null : <Text variant="caption">last {ticks} days</Text>}
      </div>
      {size === 'small' ? (
        <Text variant="caption">All systems normal</Text>
      ) : (
        <div
          role="img"
          aria-label={`Uptime by day over the last ${ticks} days: one incident ${UPTIME_INCIDENT_AGO} days ago`}
          className="flex h-7 gap-0.5"
        >
          {TICK_KEYS.slice(0, ticks).map((key, i) => (
            <span
              key={key}
              className={i === ticks - UPTIME_INCIDENT_AGO ? 'flex-1 rounded-sm bg-warning' : 'flex-1 rounded-sm bg-ink/12'}
            />
          ))}
        </div>
      )}
      {size === 'small' ? null : (
        <Text variant="caption" tone="warning">
          {size === 'large'
            ? `One incident ${UPTIME_INCIDENT_AGO} days ago: slower API responses for 4 minutes.`
            : `One incident, ${UPTIME_INCIDENT_AGO} days ago`}
        </Text>
      )}
    </div>
  )
}

function StorageWidget({ size }: { size: WidgetSize }) {
  const segments =
    size === 'small'
      ? [{ label: 'Used', gb: STORAGE_USED, tone: 'bg-accent-mark' }]
      : STORAGE
  return (
    <div className="flex h-full flex-col justify-end gap-2.5">
      <p className="m-0 flex items-baseline gap-1.5">
        <span className="font-numeric text-2xl leading-7 font-semibold tracking-tight text-ink">{STORAGE_USED} GB</span>
        <span className="text-2xs leading-4 text-ink-mute">of {STORAGE_TOTAL}</span>
      </p>
      <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-ink/10">
        {segments.map((part) => (
          <span key={part.label} className={`h-full ${part.tone}`} style={{ width: `${(part.gb / STORAGE_TOTAL) * 100}%` }} />
        ))}
      </div>
      {size === 'small' ? null : (
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-2xs leading-4">
          {STORAGE.map((part) => (
            <li key={part.label} className="flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${part.tone}`} />
              <span className="text-ink-mute">{part.label}</span>
              {size === 'large' ? <span className="font-numeric text-ink">{part.gb} GB</span> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function WidgetGridExample({ preview, animated }: { preview?: boolean; animated?: boolean }) {
  const [items, setItems] = useState<WidgetGridItem[]>(() =>
    preview ? INITIAL.slice(0, 2).map((item) => ({ ...item, span: 2, size: 'small' as const })) : readLayout(),
  )
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set(TASKS.slice(0, 3)))

  function keep(next: WidgetGridItem[]) {
    setItems(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.map(({ id, span, size }) => ({ id, span, size }))))
    } catch {
      // The arrangement stays in memory when storage is unavailable.
    }
  }

  function toggle(task: string) {
    setDone((prev) => {
      const next = new Set(prev)
      if (!next.delete(task)) next.add(task)
      return next
    })
  }

  return (
    <WidgetGrid
      aria-label="Workspace overview"
      items={items}
      animated={animated}
      rowHeight={preview ? 132 : 176}
      onLayoutChange={preview ? undefined : keep}
      renderItem={(item, size) => {
        switch (item.id) {
          case 'revenue':
            return <RevenueWidget size={size} />
          case 'users':
            return <UsersWidget size={size} />
          case 'activity':
            return <ActivityWidget size={size} />
          case 'notes':
            return <TasksWidget size={size} done={done} toggle={toggle} animated={animated} />
          case 'uptime':
            return <UptimeWidget size={size} />
          case 'storage':
            return <StorageWidget size={size} />
          default:
            return null
        }
      }}
    />
  )
}
