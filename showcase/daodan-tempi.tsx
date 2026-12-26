// Preview, not part of the showcase: the steps of a Daodan analysis as a path on a time scale, one lane per step, with
// the steps to come after the line of the present and the full tint on the steps the time went to. The figures are
// invented, in the shape `plan.current` gives (steps, actions, states). A draft of a part Sigrid would hold.
import './showcase.css'
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyThemePreset, ITALIAN_WORDS, MotionProvider, WordsProvider, type ThemeScheme } from '../src'
import { CommandsProvider } from '../src/assemblies'
import { DescriptionList, Dialog } from '../src/components'
import { AppShell } from '../src/layout'
import { Badge, Button, Column, Heading, Icon, Split, Text, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { shellPreset } from '../shell/preset'

const PRESET = shellPreset({ id: 'daodan', name: 'Daodan' }, { accent: '#006398' })
const s = (seconds: number) => seconds * 1000

type Status = 'done' | 'running' | 'failed' | 'pending' | 'skipped'
type Span = {
  id: string; name: string; status: Status; icon?: IconName
  /** Milliseconds from the start of the run. A span that waits has none. */
  start?: number; end?: number
  detail?: string; statusLabel?: string; error?: string; tool?: string
  children?: Span[]
}

function duration(ms: number): string {
  const total = Math.round(ms / 1000)
  if (total < 60) return `${total}s`
  const minutes = Math.floor(total / 60), seconds = total % 60
  return seconds ? `${minutes}m ${String(seconds).padStart(2, '0')}s` : `${minutes}m`
}

// ---------------------------------------------------------------- the path

const STEP_ROW = 44, ACTION_ROW = 34, STEP_CHIP = 26, ACTION_CHIP = 22, AXIS = 28
const TICKS = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600].map(s)
const SAID: Record<Status, string> = { done: 'Completata', running: 'In corso', failed: 'Non riuscita', pending: 'In attesa', skipped: 'Saltata' }

/** The spans the time went to: the longest ones, until they hold four fifths of it. */
function heavyOf(spans: readonly Span[], now: number): Map<string, number> {
  const timed = spans.filter(span => span.start !== undefined && span.status !== 'skipped' && span.status !== 'pending')
    .map(span => ({ id: span.id, took: (span.end ?? now) - span.start! })).sort((a, b) => b.took - a.took)
  const whole = timed.reduce((sum, span) => sum + span.took, 0)
  const found = new Map<string, number>()
  let held = 0
  for (const span of timed) {
    if (!whole || held >= 0.8 * whole) break
    found.set(span.id, span.took / whole)
    held += span.took
  }
  return found
}

type Row = { span: Span; parent: Span | null; top: number; height: number }
type Box = { x: number; w: number; ghost: boolean }

function PathTimeline({ title, subtitle, steps, now }: { title: string; subtitle: string; steps: Span[]; now?: number }) {
  const live = now !== undefined
  const end = live ? now : Math.max(...steps.map(step => step.end ?? 0))
  const running = steps.find(step => step.status === 'running')
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(running ? [running.id] : []))
  const [shown, setShown] = useState<Span | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = frame.current
    if (!el) return
    const measure = () => setWidth(el.getBoundingClientRect().width)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const wide = width >= 620
  const side = wide ? 184 : 46  // the lane's name, or its icon alone
  const chart = Math.max(0, width - side)
  const waiting = steps.filter(step => step.status === 'pending')
  const after = waiting.length ? Math.min(chart * 0.34, 56 + waiting.length * 12) : 14  // the room after the present, for what waits
  const scale = Math.max(1, chart - after) / Math.max(end, 1)
  const x = (ms: number) => ms * scale

  const heavy = useMemo(() => heavyOf(steps, end), [steps, end])
  const heavyActions = useMemo(() => heavyOf(steps.flatMap(step => step.children ?? []), end), [steps, end])

  const rows: Row[] = []
  let top = 0
  for (const step of steps) {
    rows.push({ span: step, parent: null, top, height: STEP_ROW })
    top += STEP_ROW
    if (open.has(step.id)) for (const child of step.children ?? []) {
      rows.push({ span: child, parent: step, top, height: ACTION_ROW })
      top += ACTION_ROW
    }
  }
  const height = top

  const boxOf = (row: Row): Box => {
    const { span } = row
    if (span.start === undefined) {
      const lane = row.parent ?? span, place = waiting.indexOf(lane)
      return { x: x(end) + 14 + Math.max(0, place) * 12 + (row.parent ? 6 : 0), w: row.parent ? 30 : 38, ghost: true }
    }
    if (span.status === 'skipped') return { x: x(span.start), w: 10, ghost: true }
    const w = Math.max(row.parent ? 6 : 10, x((span.end ?? end) - span.start))
    return { x: Math.min(x(span.start), x(end) - w), w, ghost: false }
  }

  // The steps follow one another: a line from the end of each to the start of the next, dashed into one that waits.
  const stepRows = rows.filter(row => !row.parent)
  const links = stepRows.slice(1).map((row, index) => {
    const from = stepRows[index]!, a = boxOf(from), b = boxOf(row)
    const sx = a.x + a.w + 3, sy = from.top + STEP_ROW / 2
    // Into a span too short to land on past the corner, the line comes straight down from the end it leaves.
    const tx = Math.min(Math.max(sx + 4, b.x + Math.min(b.w / 2, 9)), Math.max(b.x + b.w - 3, sx - 3)), ty = row.top + (STEP_ROW - STEP_CHIP) / 2 - 2
    const r = Math.min(6, tx - sx)
    const d = r < 3 ? `M${tx} ${sy + 5} V${ty - 4}` : `M${sx} ${sy} H${tx - r} Q${tx} ${sy} ${tx} ${sy + r} V${ty - 4}`
    return { id: row.span.id, from: from.span.id, quiet: b.ghost || a.ghost, d,
      head: `M${tx - 3.5} ${ty - 5} L${tx} ${ty} L${tx + 3.5} ${ty - 5} Z` }
  })
  const leaves = new Set(links.map(link => link.from))

  const step = TICKS.find(tick => x(tick) >= (wide ? 84 : 64)) ?? TICKS[TICKS.length - 1]!
  const ticks: number[] = []
  for (let tick = 0; tick <= end && x(end) - x(tick) > (live ? 34 : 104); tick += step) ticks.push(tick)

  const done = steps.filter(one => one.status === 'done' || one.status === 'skipped').length
  const failed = steps.some(one => one.status === 'failed' || one.children?.some(child => child.status === 'failed'))
  const most = [...heavy.keys()].map(id => steps.find(one => one.id === id)!.name)
  const share = Math.round(100 * [...heavy.values()].reduce((sum, part) => sum + part, 0))
  const summary = live
    ? `Passo ${done + 1} di ${steps.length} · ${running?.name ?? ''}`
    : `${share}% del tempo in ${most.join(' ed ')}`

  const toggle = (id: string) => setOpen(now => {
    const next = new Set(now)
    if (!next.delete(id)) next.add(id)
    return next
  })

  return (
    <section aria-label={title} className="w-full min-w-0 overflow-hidden rounded-lg bg-raised text-ink shadow-xs">
      <header className="flex flex-col gap-1 border-b border-line px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="m-0 min-w-0 truncate text-sm font-semibold text-ink">{title}</h3>
          <Badge variant="secondary" tone={live ? 'spot' : failed ? 'warning' : 'success'}>{live ? 'In corso' : failed ? 'Completata in parte' : 'Completata'}</Badge>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-xs text-ink-mute">{subtitle}</span>
          <span className="font-numeric shrink-0 text-sm font-semibold tabular-nums text-ink">{duration(end)}</span>
        </div>
        <span className="text-xs text-ink-soft">{summary}</span>
      </header>

      <div ref={frame} className="relative min-w-0">
        {/* The scale */}
        <div className="relative border-b border-line" style={{ height: AXIS }}>
          {wide && <span className="absolute inset-y-0 start-4 flex items-center text-2xs font-medium tracking-wide text-ink-mute uppercase">Passo</span>}
          {ticks.map(tick => <span key={tick} className="font-numeric absolute inset-y-0 flex items-center text-2xs tabular-nums text-ink-mute" style={{ insetInlineStart: side + x(tick) + 4 }}>{tick ? duration(tick) : '0'}</span>)}
          {live ? <span className="absolute inset-y-0 flex -translate-x-1/2 items-center text-2xs font-semibold text-spot-ink" style={{ insetInlineStart: side + x(end) }}>ora</span>
            : <span className="font-numeric absolute inset-y-0 flex items-center text-2xs font-semibold whitespace-nowrap tabular-nums text-ink" style={{ insetInlineEnd: Math.max(4, chart - x(end) + 6) }}>{duration(end)}</span>}
        </div>

        <div className="relative" style={{ height }}>
          {/* The lanes */}
          {rows.map(row => {
            const { span } = row, kids = !row.parent && (span.children?.length ?? 0) > 0
            const press = () => (kids ? toggle(span.id) : setShown(span))
            return <div key={span.id} role="button" tabIndex={0} aria-expanded={kids ? open.has(span.id) : undefined}
              aria-label={`${span.name}, ${span.statusLabel ?? SAID[span.status]}`}
              onClick={press} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); press() } }}
              className={`absolute inset-x-0 cursor-pointer outline-none focus-visible:bg-ink/6 active:bg-ink/8 ${row.parent ? 'bg-paper-2' : 'border-t border-line/70 first:border-t-0'}`}
              style={{ top: row.top, height: row.height }}>
              <div className="absolute inset-y-0 start-0 flex items-center gap-2 overflow-hidden ps-3" style={{ width: side }}>
                {row.parent ? <span className="size-4 shrink-0" />
                  : <span className={`inline-flex size-4 shrink-0 items-center justify-center ${span.status === 'pending' ? 'text-ink-mute' : 'text-ink-soft'}`}><Icon name={span.icon ?? 'layers'} className="size-4" /></span>}
                {wide && <span className={`min-w-0 truncate ${row.parent ? 'text-xs text-ink-soft' : 'text-sm font-medium'} ${span.status === 'pending' ? 'text-ink-mute' : ''}`}>{span.name}</span>}
                {kids && <Icon name="chevron" className={`size-3 shrink-0 text-ink-mute ${wide ? '' : '-ms-1'} ${open.has(span.id) ? 'rotate-90' : 'rtl:-scale-x-100'}`} />}
              </div>
            </div>
          })}

          {/* The grid, the present and the links */}
          <svg aria-hidden="true" className="pointer-events-none absolute top-0 overflow-visible" style={{ insetInlineStart: side, width: chart, height }}>
            <line x1={0} x2={0} y1={0} y2={height} className="stroke-line" />
            {ticks.slice(1).map(tick => <line key={tick} x1={x(tick)} x2={x(tick)} y1={0} y2={height} className="stroke-line/60" />)}
            {links.map(link => <g key={link.id} className={link.quiet ? 'fill-ink-mute/70 stroke-ink-mute/70' : 'fill-ink-soft stroke-ink-soft'}>
              <path d={link.d} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeDasharray={link.quiet ? '3 4' : undefined} />
              <path d={link.head} stroke="none" />
            </g>)}
            <line x1={x(end)} x2={x(end)} y1={-6} y2={height} strokeWidth={1.5} className={live ? 'stroke-spot-mark' : 'stroke-ink-soft'} />
            <circle cx={x(end)} cy={-6} r={3} className={live ? 'fill-spot-mark' : 'fill-ink-soft'} />
          </svg>

          {/* The spans */}
          {rows.map(row => {
            const { span } = row, box = boxOf(row), action = row.parent !== null
            const part = (action ? heavyActions : heavy).get(span.id)
            const chip = action ? ACTION_CHIP : STEP_CHIP
            const tone = span.status === 'failed' ? 'var(--color-destructive)' : action ? 'var(--color-info)' : 'var(--color-accent)'
            const fill = box.ghost ? 0 : span.status === 'failed' ? 16 : part !== undefined ? 30 : 10
            const edge = box.ghost ? 0 : span.status === 'failed' ? 60 : part !== undefined ? 70 : 34
            const waits = span.status === 'pending'
            const took = span.start !== undefined && !box.ghost ? duration((span.end ?? end) - span.start) : span.statusLabel ?? SAID[span.status]
            const name = wide ? '' : span.name
            const sized = (text: string) => (text ? text.length * 6.9 + 10 : 0)
            // Words beside a span never cross the line of the present: what is after it has not happened.
            const before = waits ? x(end) - 8 : box.x - 8, behind = (live && !box.ghost ? x(end) : chart) - (box.x + box.w) - 10
            const whole = [took, part !== undefined && part >= 0.1 && `${Math.round(part * 100)}%`].filter(Boolean).join(' · ')
            const fits = (text: string) => box.w >= sized(name) + sized(text) + 14 || Math.max(before, behind) >= sized(text) + (box.w >= sized(name) + 14 ? 0 : sized(name))
            const words = waits && !wide ? '' : fits(whole) ? whole : took
            const need = sized(name) + sized(words)
            // Where the words go: in the span where they fit, else the name in it and the rest beside it, else all beside it.
            const all = !box.ghost && box.w >= need + 14
            const named = !all && !box.ghost && name !== '' && box.w >= sized(name) + 14
            const beside = all ? 0 : named ? sized(words) : need
            const right = !waits && span.status !== 'running' && (behind >= beside || behind >= before)
            const ground = action ? 'bg-paper-2' : 'bg-raised'
            const label: ReactNode = <>
              {name && !named && <span className={`truncate ${action ? 'text-ink-soft' : 'font-medium'} ${waits ? 'text-ink-mute' : ''}`}>{name}</span>}
              {words && <span className={`font-numeric shrink-0 tabular-nums ${span.status === 'failed' ? 'font-medium text-destructive' : box.ghost ? 'text-ink-mute' : 'text-ink-soft'}`}>{words}</span>}
            </>
            const style: CSSProperties = {
              insetInlineStart: side + box.x, width: box.w, top: row.top + (row.height - chip) / 2, height: chip,
              backgroundColor: box.ghost ? undefined : `color-mix(in oklab, ${tone} ${fill}%, var(--color-raised))`,
              borderColor: box.ghost ? undefined : `color-mix(in oklab, ${tone} ${edge}%, var(--color-raised))`,
            }
            return <div key={span.id} className="pointer-events-none absolute inset-x-0" style={{ top: 0 }}>
              <span className={`absolute flex items-center overflow-hidden border ${action ? 'rounded-sm' : 'rounded-md'} ${box.ghost ? 'border-dashed border-ink-mute/60' : ''} ${span.status === 'running' ? 'rounded-e-none border-e-0' : ''}`} style={style}>
                {(all || named) && <span className="flex min-w-0 items-center gap-1.5 px-2 text-xs leading-none" style={{ color: `color-mix(in oklab, ${tone} 70%, var(--color-ink))` }}>
                  {span.status === 'failed' && <Icon name="error" className="size-3.5 shrink-0" />}
                  {name && <span className="truncate font-medium">{name}</span>}
                  {all && words && <span className="font-numeric shrink-0 tabular-nums opacity-80">{words}</span>}
                </span>}
              </span>
              {!action && !box.ghost && leaves.has(span.id) && <span className="absolute size-2 -translate-x-1/2 rounded-full border-[1.5px] border-ink-soft bg-raised"
                style={{ insetInlineStart: side + box.x + box.w, top: row.top + row.height / 2 - 4 }} />}
              {!all && (words || !named) && <span className="absolute flex items-center" style={right
                ? { insetInlineStart: side + box.x + box.w + (action ? 5 : 9), top: row.top, height: row.height, maxWidth: Math.max(0, behind) }
                : { insetInlineEnd: width - side - before - 2, top: row.top, height: row.height, maxWidth: Math.max(0, before) }}>
                <span className={`flex min-w-0 items-center gap-1.5 px-1 text-xs whitespace-nowrap ${ground} ${action ? 'h-full' : 'rounded-sm py-0.5'}`}>
                  {span.status === 'failed' && !named && <Icon name="error" className="size-3.5 shrink-0 text-destructive" />}
                  {label}
                </span>
              </span>}
            </div>
          })}
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-2xs text-ink-mute">
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 rounded-sm border" style={{ backgroundColor: 'color-mix(in oklab, var(--color-accent) 30%, var(--color-raised))', borderColor: 'color-mix(in oklab, var(--color-accent) 70%, var(--color-raised))' }} />Dove va il tempo</span>
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 rounded-sm border border-dashed border-ink-mute/60" />{live ? 'Da fare' : 'Non eseguita'}</span>
        <span>Tocca un passo per le sue azioni</span>
      </footer>

      <Dialog open={shown !== null} onOpenChange={next => { if (!next) setShown(null) }} title={shown?.name ?? ''} description={shown?.detail}>
        {shown && <div className="flex min-w-0 flex-col gap-4">
          <div><Badge variant="secondary" tone={shown.status === 'failed' ? 'danger' : shown.status === 'running' ? 'spot' : shown.status === 'done' ? 'success' : undefined}>{shown.statusLabel ?? SAID[shown.status]}</Badge></div>
          <DescriptionList aria-label={shown.name} items={[
            shown.start !== undefined && shown.status !== 'skipped' ? { name: 'Inizio', value: duration(shown.start) } : null,
            shown.start !== undefined && shown.status !== 'skipped' ? { name: 'Durata', value: duration((shown.end ?? end) - shown.start) } : null,
            shown.tool ? { name: 'Strumento', value: shown.tool } : null,
          ]} />
          {shown.error && <div className="flex items-start gap-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
            <Icon name="error" aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><p className="m-0 min-w-0 flex-1 wrap-anywhere">{shown.error}</p>
          </div>}
        </div>}
      </Dialog>
    </section>
  )
}

// ---------------------------------------------------------------- the analysis shown

const HEAD: Span[] = [
  { id: 'list_files', name: 'Elenco dei file', icon: 'folder', status: 'done', start: 0, end: s(4), detail: '1.284 file' },
  { id: 'read_code', name: 'Lettura del codice', icon: 'code', status: 'done', start: s(4), end: s(42), children: [
    { id: 'read_code:java', name: 'java', status: 'done', start: s(4), end: s(23), detail: '212 file' },
    { id: 'read_code:python', name: 'python', status: 'done', start: s(23), end: s(36), detail: '148 file' },
    { id: 'read_code:file-level', name: 'altri file', status: 'done', start: s(36), end: s(42), detail: '924 file' },
  ] },
  { id: 'recognize_stack', name: 'Tecnologie', icon: 'package', status: 'done', start: s(42), end: s(54), detail: '44 tecnologie' },
  { id: 'find_modules', name: 'Moduli', icon: 'structure', status: 'skipped', start: s(54), statusLabel: 'Già aggiornata', detail: '12 moduli' },
]

const LIVE: Span[] = [
  ...HEAD,
  { id: 'link_calls', name: 'Chiamate', icon: 'link', status: 'running', start: s(54), children: [
    { id: 'link_calls:stylesheet', name: 'stylesheet', status: 'done', start: s(54), end: s(72), tool: 'stylesheet' },
    { id: 'link_calls:scip-python', name: 'python', status: 'done', start: s(72), end: s(317), tool: 'scip-python 0.6.8' },
    { id: 'link_calls:scip-java', name: 'java', status: 'running', start: s(317), tool: 'scip-java', detail: 'Indicizzazione al 61%' },
  ] },
  { id: 'find_entry_points', name: 'Punti di ingresso', icon: 'gateway', status: 'pending' },
  { id: 'run_and_observe', name: 'Esecuzione', icon: 'terminal', status: 'pending', children: [
    { id: 'run_and_observe:python', name: 'Test python', status: 'pending', tool: 'pytest' },
    { id: 'run_and_observe:jvm', name: 'Test java', status: 'pending', tool: 'mvn' },
    { id: 'run_and_observe:app', name: 'App src/frontend', status: 'pending', tool: 'gunicorn' },
  ] },
  { id: 'assemble_graph', name: 'Grafo finale', icon: 'graph', status: 'pending' },
  { id: 'check_dependencies', name: 'Sicurezza dipendenze', icon: 'security', status: 'pending' },
]

const DONE: Span[] = [
  ...HEAD,
  { id: 'link_calls', name: 'Chiamate', icon: 'link', status: 'done', start: s(54), end: s(905), children: [
    { id: 'link_calls:stylesheet', name: 'stylesheet', status: 'done', start: s(54), end: s(72), tool: 'stylesheet' },
    { id: 'link_calls:scip-python', name: 'python', status: 'done', start: s(72), end: s(317), tool: 'scip-python 0.6.8' },
    { id: 'link_calls:scip-java', name: 'java', status: 'done', start: s(317), end: s(905), tool: 'scip-java' },
  ] },
  { id: 'find_entry_points', name: 'Punti di ingresso', icon: 'gateway', status: 'done', start: s(905), end: s(931), detail: '37 rotte' },
  { id: 'run_and_observe', name: 'Esecuzione', icon: 'terminal', status: 'done', start: s(931), end: s(1614), children: [
    { id: 'run_and_observe:python', name: 'Test python', status: 'failed', start: s(931), end: s(1012), tool: 'pytest',
      error: 'sqlalchemy==1.4.54 non si installa: nessuna wheel utilizzabile. Rimedio: scegli un altro comando di test o aggiorna il vincolo.' },
    { id: 'run_and_observe:jvm', name: 'Test java', status: 'done', start: s(1012), end: s(1438), tool: 'mvn' },
    { id: 'run_and_observe:app', name: 'App src/frontend', status: 'done', start: s(1438), end: s(1614), tool: 'gunicorn' },
  ] },
  { id: 'assemble_graph', name: 'Grafo finale', icon: 'graph', status: 'done', start: s(1614), end: s(1655) },
  { id: 'check_dependencies', name: 'Sicurezza dipendenze', icon: 'security', status: 'done', start: s(1655), end: s(1672), detail: '3 segnalazioni' },
]

function Preview() {
  const [view, setView] = useState<'live' | 'done'>(() => (location.hash === '#finita' ? 'done' : 'live'))
  const [scheme, setScheme] = useState<ThemeScheme>(() => (location.hash === '#scuro' ? 'dark' : 'light'))
  useLayoutEffect(() => { applyThemePreset(document.documentElement, PRESET, { scheme }) }, [scheme])
  return (
    <AppShell contentLabel="Percorso dell'analisi">
      <Column gap="lg" pad="lg">
        <Split>
          <Column gap="xs">
            <Heading level={1} size="page">Percorso dell’analisi</Heading>
            <Text variant="note">Anteprima con cifre inventate.</Text>
          </Column>
          <Button variant="ghost" size="icon" aria-label={scheme === 'dark' ? 'Tema chiaro' : 'Tema scuro'} onClick={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}>
            <Icon name={scheme === 'dark' ? 'sun' : 'moon'} />
          </Button>
        </Split>
        <ToggleGroup aria-label="Momento dell'analisi" value={view} onValueChange={setView}>
          <ToggleGroupItem value="live">In corso</ToggleGroupItem>
          <ToggleGroupItem value="done">Analisi finita</ToggleGroupItem>
        </ToggleGroup>
        {view === 'live'
          ? <PathTimeline key="live" title="Analisi" subtitle="bank-of-anthos · main · a175c46" steps={LIVE} now={s(522)} />
          : <PathTimeline key="done" title="Analisi" subtitle="bank-of-anthos · main · a175c46" steps={DONE} />}
      </Column>
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(
  <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
    <MotionProvider animated>
      <CommandsProvider palette={false}>
        <Preview />
      </CommandsProvider>
    </MotionProvider>
  </WordsProvider>,
)
