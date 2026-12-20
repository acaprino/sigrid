// One scoped colour scheme for the report. The same mounted panel moves to a drawer on a phone.
import * as React from 'react'
import { applyThemePreset, type ApplyThemePresetOptions, type ThemePresetId } from '../../src/index'
import { Badge, Button, Cluster, Column, Heading, Icon, Progress, Separator, Split, Text, Tooltip } from '../../src/primitives'
import { ItemList, ItemRow, Metric, SearchField } from '../../src/components'
import { Panel } from '../../src/layout'
import { cellMs, exportCsv, type Scan, type Result } from './scan'

type Props = {
  scan: Scan
  running: boolean
  paused: boolean
  modified: boolean
  theme: ThemePresetId | null
  colors?: ApplyThemePresetOptions
  cells: Result[][]
  saved: boolean
  onSave: () => void
  onClose?: () => void
  onSelect: (r?: Result) => void
  onRestore: () => void
  selected?: Result
}

function Activity({ scan, cells, paused }: Pick<Props, 'scan' | 'cells' | 'paused'>) {
  const total = scan.query.side ** 2
  const peak = Math.max(1, ...cells.map(c => c.length))
  const start = Date.parse('2000-01-01T' + scan.time + 'Z')
  const time = (n: number) => new Date(start + n * cellMs).toISOString().slice(11, 19)
  const history = [
    { time: time(0), title: 'Scansione avviata', icon: 'play' },
    { time: time(0), title: 'Griglia creata', icon: 'layers' },
    { time: time(cells.length), title: cells.length + ' celle analizzate', icon: 'map' },
    { time: time(cells.length), title: paused ? 'In pausa' : cells.length < total ? 'Ricerca in corso' : 'Scansione completata', icon: paused ? 'pause' : cells.length < total ? 'search' : 'checkCircle' },
  ] as const
  return (
    <>
      <Column gap="lg">
        <Heading size="small">Attività per cella</Heading>
        <div>
          <svg viewBox={`0 0 ${total * 10} 80`} preserveAspectRatio="none" width="100%" height="72" role="img"
            aria-label={`Attività in ogni cella, massimo ${peak}`} className="block fill-accent-mark [@container(height<800px)]:h-14">
            {Array.from({ length: total }, (_, i) => {
              const amount = cells[i]?.length ?? 0
              const height = 2 + amount / peak * 78
              return (
                <rect key={i} x={i * 10} y={80 - height} width={7} height={height} rx={2}
                  fillOpacity={amount ? 0.45 + 0.55 * amount / peak : 0.18}>
                  <title>{`Cella ${i + 1} · ${amount} attività`}</title>
                </rect>
              )
            })}
          </svg>
          <div className="mt-2 flex justify-between text-xs text-ink-mute">
            <span>Cella 1</span><span>{total / 2}</span><span>{total}</span>
          </div>
        </div>
      </Column>
      <Separator />
      <Column gap="lg">
        <Heading size="small">Registro</Heading>
        {history.map((event, i) => (
          <Split key={event.icon}>
            <Cluster wrap={false}>
              <Icon name={event.icon} className={i === 3 && cells.length === total ? 'size-4 text-success' : 'size-4 text-ink-mute'} />
              <Text variant="note">{event.title}</Text>
            </Cluster>
            <span className="[@container(width<280px)]:hidden"><Text variant="caption" mono>{event.time}</Text></span>
          </Split>
        ))}
      </Column>
    </>
  )
}

export function Results({ scan, cells, running, paused, theme, colors, saved, modified, selected, onSave, onSelect, onRestore, onClose }: Props) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (ref.current && theme) applyThemePreset(ref.current, theme, { ...colors, scheme: 'dark' })
  }, [theme, colors])
  const [listChoice, setList] = React.useState<boolean>()
  const [search, setSearch] = React.useState('')
  const list = listChoice ?? (!onClose || !!search || !!selected)
  const total = scan.query.side ** 2
  const rows = cells.flat()
  const matches = rows.filter(r => (r.name + ' ' + r.email + ' ' + r.site).toLowerCase().includes(search.toLowerCase()))
  const label = saved ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'
  const state = running ? paused ? 'In pausa' : 'In corso' : 'Completata'
  const toggle = () => { setList(!list); setSearch(''); onSelect() }
  return (
    <div key={theme} ref={ref} className="h-full bg-paper text-ink">
      <Panel title="Risultati" className="[container-type:size]" hideHeader footer={
        <div className="flex w-full gap-2 py-2 [@container(width<280px)]:flex-col">
          <Button variant="secondary" className="grow" size="sm" onAction={toggle}>
            <Icon name={list ? 'stats' : 'bulletList'} />{list ? 'Riepilogo' : 'Risultati'}
          </Button>
          <Button variant="outline" className="grow" size="sm" disabled={running || !rows.length} onAction={() => exportCsv(rows, scan)}>
            <Icon name="download" />Esporta CSV
          </Button>
        </div>
      }>
        <div className="flex min-w-0 flex-col gap-6 px-4 py-6 [@container(height<800px)]:gap-3 [@container(height<800px)]:py-3">
          {(!list || onClose || modified || running) && <Column gap="md">
            <Split>
              <Badge role="status" tone={running ? paused ? 'warning' : 'info' : 'success'}>{state}</Badge>
              <Cluster gap="xs">
                <Tooltip label={label}>
                  <Button size="icon-sm" variant="ghost" disabled={running} aria-label={label} aria-pressed={saved} onAction={onSave}>
                    <Icon name="favorite" className={saved ? 'fill-accent-mark text-accent-mark' : 'text-ink-mute'} />
                  </Button>
                </Tooltip>
                {onClose && <Button aria-label="Chiudi risultati" variant="ghost" size="icon-sm" onAction={onClose}><Icon name="close" /></Button>}
              </Cluster>
            </Split>
            <Heading size="section">{scan.query.title}</Heading>
            <Split>
              <Text variant="caption">{cells.length} di {total} celle</Text>
              <Text variant="note" numeric>{Math.floor(cells.length / total * 100)}%</Text>
            </Split>
            <Progress size="sm" countdown aria-label="Copertura" value={cells.length} max={total} />
            {modified && <Button size="sm" variant="outline" onAction={onRestore}><Icon name="back" />Ripristina questa ricerca</Button>}
          </Column>}
          {!list ? (
            <>
              <div className="grid grid-cols-2 gap-x-3 gap-y-6 [@container(height<800px)]:gap-y-3">
                <Metric variant="plain" label="Attività trovate" value={rows.length} />
                <Metric variant="plain" rolling={false} label="Con email" value={rows.filter(r => r.email).length} />
                <Metric variant="plain" rolling={false} label="Con sito web" value={rows.filter(r => r.site).length} />
                <Metric variant="plain" label="Celle attive" value={cells.filter(c => c.length).length + '/' + total} />
              </div>
              <Separator />
              <Activity scan={scan} cells={cells} paused={paused} />
            </>
          ) : (
            <Column gap="md">
              <SearchField value={search} onValueChange={setSearch} aria-label="Cerca nei risultati" placeholder="Cerca nei risultati" />
              <Text variant="caption">{matches.length} attività · dati simulati</Text>
              {matches.length === 0 && <Text>Nessuna corrispondenza.</Text>}
              <ItemList aria-label="Attività trovate" divided>
                {matches.map(row => (
                  <ItemRow key={row.id} current={row.id === selected?.id} title={row.name} description={row.email || row.site || 'Senza contatti'}
                    meta={'#' + row.cell} onClick={() => onSelect(row)} />
                ))}
              </ItemList>
            </Column>
          )}
        </div>
      </Panel>
    </div>
  )
}
