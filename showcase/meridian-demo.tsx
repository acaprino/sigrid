// Atlante, the Meridian flagship. Sidebar and MultiPane handle the standalone app, the theme page and its phone preview.
import * as React from 'react'
import { ComparisonCopy, useExampleState } from './example-state'
import { PlaceTitle, useTitleLevel } from './title-level'
import { ITALIAN_WORDS, WordsProvider, type ApplyThemePresetOptions, type ThemePresetId, type ThemeScheme } from '../src/index'
import { Badge, Button, Cluster, Heading, Icon, Separator, Spacer, Split, Switch, Text, Tooltip } from '../src/primitives'
import { Disclosure, ItemList, ItemRow } from '../src/components'
import { AppShell, MultiPane, NavItem, Sidebar, SidebarGroup, useAppShell, type MultiPaneColumn } from '../src/layout'
import { CityMap } from './atlante/Map'
import { Configuration } from './atlante/Config'
import { Results } from './atlante/Results'
import { categories, cellMs, examples, initial, sameArea, samples, type Query, type Result, type Scan } from './atlante/scan'
import mark from './atlante/mark.svg'

export const MERIDIAN_PLACES = [
  { id: 'map', label: 'Scansione', icon: 'map' },
  { id: 'history', label: 'Cronologia', icon: 'history' },
  { id: 'saved', label: 'Preferiti', icon: 'favorite' },
  { id: 'settings', label: 'Impostazioni', icon: 'settings' },
] as const
export type MeridianPlaceId = (typeof MERIDIAN_PLACES)[number]['id']

type Props = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  themePreset: ThemePresetId | null
  place: MeridianPlaceId
  onPlaceChange: (place: MeridianPlaceId) => void
  colors?: ApplyThemePresetOptions
  animated?: boolean
  standalone?: boolean
}
const ids = ['options', 'city', 'report']

// The standalone app remembers each panel independently. Theme comparisons stay local to their stage.
function usePanelPreference(key: string, persist = false) {
  const [value, setValue] = React.useState(() => {
    try { return persist && localStorage.getItem(key) === 'true' } catch { return false }
  })
  function update(next: boolean) {
    setValue(next)
    if (persist) {
      try { localStorage.setItem(key, String(next)) } catch { /* Storage is optional. */ }
    }
  }
  return [value, update] as const
}

function MapTools({ setDrawer, children }: { setDrawer: React.Dispatch<React.SetStateAction<string | null>>; children: React.ReactNode }) {
  const menu = useAppShell().sidebar === 'drawer'
  // Rotating a phone with its menu open must not leave the drawer open behind a docked sidebar.
  React.useEffect(() => {
    if (!menu) setDrawer(current => current === 'nav' ? null : current)
  }, [menu, setDrawer])
  if (!menu && !children) return null
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-lg bg-raised p-1 text-ink shadow-md">
      {menu && <PlaceTitle>Atlante</PlaceTitle>}
      {menu && <Button variant="ghost" size="icon" aria-label="Menu" onAction={() => setDrawer('nav')}><img src={mark} width={28} height={28} alt="Atlante" /></Button>}
      {children}
    </div>
  )
}

const titleOf = (id: MeridianPlaceId) => MERIDIAN_PLACES.find(p => p.id === id)!.label

export function MeridianDemo({ scheme, onToggleScheme, themePreset, colors, place, onPlaceChange, animated, standalone }: Props) {
  const [history, setHistory] = useExampleState('history', examples)
  const [saved, setSaved] = useExampleState('saved', ['dining'])
  const [draft, setDraft] = useExampleState('draft', initial)
  const [report, setReport] = useExampleState('report', examples[0]!)
  const [job, setJob] = useExampleState<Scan | null>('job', null)
  const [paused, setPaused] = useExampleState('paused', false)
  const [count, setCount] = useExampleState('count', 0)
  const [visible, setVisible] = React.useState<readonly string[]>(ids)
  const [drawer, setDrawer] = React.useState<string | null>(null)
  const [reportStop, setReportStop] = React.useState(0.45)
  const [reportHeight, setReportHeight] = React.useState(0)
  const [collapsed, collapseSidebar] = usePanelPreference('atlante.sidebar.collapsed', standalone)
  const [hidden, setHidden] = usePanelPreference('atlante.report.hidden', standalone)
  const [selected, setSelected] = useExampleState<Result | undefined>('selected', undefined)
  const [dots, setDots] = useExampleState('dots', true)
  const [graphite, setGraphite] = useExampleState('graphite', true)
  const titleLevel = useTitleLevel()
  const dark = scheme === 'dark'
  const scan = job ?? report
  const cells = React.useMemo(() => samples(scan.query), [scan.query])
  const done = job ? cells.slice(0, count) : cells
  const modified = !sameArea(draft, scan.query)
  const running = !!job
  const bookmarked = saved.includes(scan.id)
  const copy = React.useContext(ComparisonCopy)

  React.useEffect(() => {
    if (copy || !job || paused) return
    const timer = window.setInterval(() => setCount(c => c + 1), cellMs)
    return () => window.clearInterval(timer)
  }, [copy, job, paused, setCount])
  React.useEffect(() => {
    if (!copy && job && count >= cells.length) {
      setHistory(items => [job, ...items])
      setReport(job)
      setJob(null)
    }
  }, [copy, job, count, cells.length, setHistory, setReport, setJob])

  function navigate(next: MeridianPlaceId) {
    onPlaceChange(next)
    setDrawer(visible.includes('options') ? null : 'options')
  }
  function showReport() {
    setHidden(false)
    setReportStop(0.45)
    // When a manually closed report is reopened on a narrower screen, it may now need a sheet.
    setDrawer('report')
  }
  React.useEffect(() => {
    if (drawer && visible.includes(drawer)) setDrawer(null)
  }, [drawer, visible])
  // An address that names another place opens its pane where there is no room to dock it.
  const optionsDocked = visible.includes('options')
  React.useEffect(() => {
    if (place !== 'map' && !optionsDocked) setDrawer('options')
  }, [place, optionsDocked])
  function load(scan: Scan) {
    if (job) return
    setReport(scan)
    setDraft(scan.query)
    setSelected(undefined)
    setDrawer(null)
    onPlaceChange('map')
  }
  function patch(changes: Partial<Query>) {
    if (job) return
    setSelected(undefined)
    setDraft(prev => ({ ...prev, ...changes }))
  }
  function start() {
    const now = new Date()
    const time = now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    const query = { ...draft, title: draft.title.trim() || draft.category + ' a Barcellona' }
    setDraft(query)
    setCount(0)
    setPaused(false)
    setSelected(undefined)
    setJob({ time, query, id: String(now.getTime()) })
    setDrawer(null)
  }
  function select(row?: Result) {
    if (row && !job) setDraft(report.query)
    setSelected(row)
    if (row && drawer === 'report') setReportStop(0.15)
  }
  const recent = history.slice(0, 3)
  const archive = place === 'saved' ? history.filter(s => saved.includes(s.id)) : history
  const navigation = (
    <Sidebar aria-label="Atlante" animated={animated} className="group/atlante gap-6 py-6"
      toggle="head" collapsed={collapsed} onCollapsedChange={collapseSidebar}
      open={drawer === 'nav'} onOpenChange={open => setDrawer(current => open ? 'nav' : current === 'nav' ? null : current)}
      defaultWidth={196} minWidth={164} maxWidth={300} storageKey={standalone ? 'atlante.sidebar.width' : undefined}
      header={
        <div className="flex items-center gap-2 ps-(--row-pad)">
          <img src={mark} width={34} height={34} alt="" />
          <Heading size="section" level={titleLevel}>Atlante</Heading>
          {drawer === 'nav' && <Button variant="ghost" size="icon" className="ms-auto" aria-label="Chiudi menu" onAction={() => setDrawer(null)}><Icon name="close" /></Button>}
        </div>
      }
      footer={
        <div className="px-(--row-pad) pt-2">
          <Separator />
          <div className="pt-6"><Cluster><Badge variant="outline">Demo</Badge><Text variant="caption">Dati simulati</Text></Cluster></div>
        </div>
      }
    >
      <SidebarGroup>
        {MERIDIAN_PLACES.slice(0, 3).map(p => (
          <NavItem key={p.id} icon={<Icon name={p.icon} />} current={place === p.id} onClick={() => navigate(p.id)}>{p.label}</NavItem>
        ))}
      </SidebarGroup>
      <SidebarGroup label="Recenti" icon={<Icon name="clock" />} className="group-data-[collapsed]/atlante:hidden">
        {recent.map(s => (
          <NavItem key={s.id} disabled={running} title={s.query.title} icon={<Icon name={categories.find(c => c.value === s.query.category)!.icon} />} onClick={() => load(s)}>
            {s.query.title}
          </NavItem>
        ))}
      </SidebarGroup>
      <Spacer />
      <SidebarGroup>
        <NavItem icon={<Icon name={dark ? 'sun' : 'moon'} />} onClick={onToggleScheme}>{dark ? 'Tema chiaro' : 'Tema scuro'}</NavItem>
        <NavItem current={place === 'settings'} icon={<Icon name="settings" />} onClick={() => navigate('settings')}>Impostazioni</NavItem>
      </SidebarGroup>
    </Sidebar>
  )
  const options = place === 'map' ? (
    <Configuration draft={draft} patch={patch} running={running} onStart={start} paused={paused}
      onPause={() => setPaused(!paused)} onCancel={() => { setJob(null); setPaused(false); setSelected(undefined) }} />
  ) : (
    <div className="flex flex-col gap-6 px-4 py-6">
      <Split>
        <Heading size="section">{titleOf(place)}</Heading>
        <Button size="icon-sm" variant="ghost" aria-label="Torna alla scansione" onAction={() => navigate('map')}><Icon name="back" /></Button>
      </Split>
      {place === 'settings' ? (
        <>
          <Switch checked={dark} onCheckedChange={onToggleScheme}>Tema scuro</Switch>
          <Switch checked={graphite} onCheckedChange={setGraphite}>Risultati antracite</Switch>
          <Switch checked={dots} onCheckedChange={setDots}>Punto per cella con risultati</Switch>
          <Separator />
          <Heading size="small">Informazioni sulla demo</Heading>
          <Text variant="soft">La mappa di Barcellona è schematica. Le attività e i contatti sono simulati. La scansione funziona in locale.</Text>
          <Disclosure label="Cronologia e preferiti" summary="Questa sessione">
            <Text variant="soft">Cronologia e preferiti restano disponibili fino a quando ricarichi la pagina.</Text>
          </Disclosure>
        </>
      ) : (
        <>
          <Text variant="muted">{running ? 'Attendi la fine della scansione per aprire un’altra ricerca.' : archive.length ? 'Apri una scansione per rivedere la mappa e i risultati.' : 'Usa la stella nel pannello dei risultati per salvare una scansione.'}</Text>
          <ItemList aria-label={titleOf(place)} divided>
            {archive.map(s => <ItemRow key={s.id} title={s.query.title} current={s.id === scan.id} disabled={running}
              description={s.time + ' · ' + s.query.side ** 2 + ' celle'} onClick={() => load(s)}
              leading={<Icon name={saved.includes(s.id) ? 'favorite' : 'map'} />} />)}
          </ItemList>
        </>
      )}
    </div>
  )
  const docked = visible.includes('report')
  const toggleLabel = docked ? 'Nascondi risultati' : 'Mostra risultati'
  const toggleReport = visible.includes('options') && (
    <Tooltip label={toggleLabel} side="left">
      <Button variant="ghost" size="icon" aria-label={toggleLabel} aria-expanded={docked}
        onAction={() => docked ? setHidden(true) : showReport()}>
        <Icon name={docked ? 'sidebarClose' : 'sidebarOpen'} className="-scale-x-100" />
      </Button>
    </Tooltip>
  )
  const tools = (
    <MapTools setDrawer={setDrawer}>
      {!visible.includes('options') && (
        <>
          <Button variant="ghost" size="sm" aria-label={place === 'map' ? 'Configura' : titleOf(place)} onAction={() => setDrawer('options')}>
            <Icon name="sliders" /><span className="@max-[380px]/city:hidden">{place === 'map' ? 'Configura' : titleOf(place)}</span>
          </Button>
          <Button variant="ghost" size="sm" aria-expanded={drawer === 'report'} onAction={showReport}>
            <Icon name="stats" />{running ? Math.floor(count / cells.length * 100) + '%' : 'Risultati'}
          </Button>
        </>
      )}
    </MapTools>
  )
  const columns: MultiPaneColumn[] = [
    { id: 'options', label: 'Configurazione', defaultWidth: 306, minWidth: 248, maxWidth: 430, priority: 30, children: options },
    {
      id: 'city', label: 'Mappa', grow: true, minWidth: 268,
      children: <CityMap draft={draft} disabled={running} selected={selected} showDots={dots} dark={dark} tools={tools} reportToggle={toggleReport}
        reportHeight={reportHeight}
        onMove={centre => patch({ centre })} readings={modified ? [] : done} />,
    },
    {
      id: 'report', label: 'Rapporto', defaultWidth: 320, minWidth: 272, maxWidth: 460, priority: 20, collapsed: hidden,
      bottomSheet: {
        snapPoints: [0.15, 0.45, 0.85], snapPoint: reportStop, onSnapPointChange: setReportStop,
        onHeightChange: setReportHeight, title: selected?.name,
      },
      children: <Results key={scan.id} scan={scan} cells={done} paused={paused} running={running} modified={modified}
        colors={colors} theme={graphite ? themePreset : null} selected={selected} onSelect={select} saved={bookmarked}
        onSave={() => setSaved(bookmarked ? saved.filter(id => id !== scan.id) : [...saved, scan.id])}
        onRestore={() => load(report)} onClose={docked ? () => setHidden(true) : undefined} />,
    },
  ]
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <AppShell contentLabel="Atlante" sidebar={navigation} steps={{ sidebar: 1000, rail: 620 }}>
        <MultiPane columns={columns} active="city" storageKey={standalone ? 'atlante.widths' : undefined}
          drawer={drawer} onDrawerChange={setDrawer} onVisibleColumnsChange={setVisible} animated={animated} />
      </AppShell>
    </WordsProvider>
  )
}
