// Live Brera (Executive Dashboard Console) example: quarter overview with KPI figures and charts, a sortable
// accounts table with an inspector, a staged pipeline, scheduled reports and alert settings, using only Sigrid's
// `ThemeShell` and standard parts. The frame below is this app's own: it keeps it under any theme.
import * as React from 'react'
import { useExampleState } from './example-state'
import { useTitleLevel } from './title-level'
import { useDashboardChartHeight } from './dashboard'
import { ITALIAN_WORDS, WordsProvider, type FrameDef, type ThemeScheme } from '../src/index'
import {
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Input,
  Page,
  Progress,
  Select,
  Separator,
  Spacer,
  Split,
  Switch,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  Sparkline,
} from '../src/primitives'
import { ConfirmDialog, FormField, ItemGroup, ItemList, ItemRow, Metric, SearchField, SettingRow, Toasts, type ToastItem } from '../src/components'
import { BarChart, ComboChart, LineChart } from '../src/chart'
import { DataTable, type DataColumn } from '../src/table'
import { Inspector, SidebarAccount, ThemeShell, ToolbarButton, type ThemePlace } from '../src/layout'
import { CommandPalette, CommandsProvider, formatKeys, useCommand } from '../src/assemblies'

export type BreraPlaceId = 'overview' | 'accounts' | 'pipeline' | 'reports' | 'settings'
type PlaceId = BreraPlaceId

// A report console: the places as tabs in a tall title bar with the search in it, the status at the foot.
const FRAME: FrameDef = { id: 'suite', shell: 'line', top: 'bar', nav: 'tabs', statusBar: true, ground: 'paper', measure: 'full', bar: 'tall', searchBar: 'inset', foot: 'status', tabSeparator: true, tabIcons: false }

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const compactEuro = new Intl.NumberFormat('it-IT', { notation: 'compact', maximumFractionDigits: 1 })
const percent = new Intl.NumberFormat('it-IT', { style: 'percent', maximumFractionDigits: 1 })

const MONTHS = [
  { month: 'Lug', revenue: 1_380_000, margin: 0.214 },
  { month: 'Ago', revenue: 1_120_000, margin: 0.198 },
  { month: 'Set', revenue: 1_540_000, margin: 0.221 },
  { month: 'Ott', revenue: 1_610_000, margin: 0.226 },
  { month: 'Nov', revenue: 1_570_000, margin: 0.229 },
  { month: 'Dic', revenue: 1_640_000, margin: 0.231 },
] as const

// The quarter week by week: what each week invoiced against the weekly plan, in euro. The weeks add up to the quarter's 4,82 M€.
const WEEKS = [338, 352, 341, 376, 389, 362, 401, 418, 396, 437, 452, 558].map((revenue, index) => ({
  week: `S${index + 1}`,
  revenue: revenue * 1_000,
  plan: 371_000,
}))

const AREAS = [
  { name: 'Nord', value: 2_050_000 },
  { name: 'Centro', value: 1_340_000 },
  { name: 'Sud', value: 860_000 },
  { name: 'Estero', value: 570_000 },
] as const

type Health = 'solid' | 'watch' | 'risk'
type Account = {
  readonly id: string
  readonly name: string
  readonly sector: string
  readonly owner: string
  readonly revenue: number
  readonly change: number
  readonly health: Health
  readonly renewal: string
  /** Share of the yearly contract already invoiced, 0 to 100. */
  readonly invoiced: number
  /** Revenue of the last eight quarters, oldest first, in thousands of euro. */
  readonly trend: readonly number[]
}

const ACCOUNTS: readonly Account[] = [
  { id: 'a1', name: 'Northline Logistica', sector: 'Trasporti', owner: 'E. Conti', revenue: 612_000, change: 0.124, health: 'solid', renewal: '14 mar 2027', invoiced: 82, trend: [118, 124, 131, 129, 140, 146, 151, 153] },
  { id: 'a2', name: 'Gruppo Ferrante', sector: 'Manifattura', owner: 'M. Rinaldi', revenue: 548_000, change: -0.061, health: 'watch', renewal: '02 feb 2027', invoiced: 64, trend: [152, 149, 150, 144, 141, 139, 136, 137] },
  { id: 'a3', name: 'Banca del Litorale', sector: 'Finanza', owner: 'G. Ferri', revenue: 497_000, change: 0.038, health: 'solid', renewal: '30 giu 2027', invoiced: 71, trend: [112, 115, 117, 118, 121, 122, 124, 125] },
  { id: 'a4', name: 'Atelier Santoro', sector: 'Retail', owner: 'E. Conti', revenue: 318_000, change: -0.183, health: 'risk', renewal: '19 gen 2027', invoiced: 43, trend: [104, 101, 97, 95, 89, 84, 80, 79] },
  { id: 'a5', name: 'Cantieri Aurelia', sector: 'Edilizia', owner: 'L. Greco', revenue: 286_000, change: 0.092, health: 'solid', renewal: '11 set 2027', invoiced: 77, trend: [58, 61, 60, 66, 68, 70, 72, 74] },
  { id: 'a6', name: 'Farmacie Riunite', sector: 'Sanità', owner: 'M. Rinaldi', revenue: 241_000, change: 0.017, health: 'watch', renewal: '27 apr 2027', invoiced: 58, trend: [59, 58, 60, 61, 59, 60, 61, 60] },
  { id: 'a7', name: 'Vetrerie Montale', sector: 'Manifattura', owner: 'L. Greco', revenue: 198_000, change: -0.094, health: 'risk', renewal: '08 gen 2027', invoiced: 39, trend: [57, 58, 55, 54, 52, 51, 49, 48] },
  { id: 'a8', name: 'Studio Legale Cordusio', sector: 'Servizi', owner: 'G. Ferri', revenue: 164_000, change: 0.211, health: 'solid', renewal: '21 lug 2027', invoiced: 88, trend: [29, 31, 33, 35, 36, 39, 42, 45] },
]

const HEALTH: Readonly<Record<Health, { readonly label: string; readonly tone: 'success' | 'warning' | 'danger' }>> = {
  solid: { label: 'Solido', tone: 'success' },
  watch: { label: 'Da seguire', tone: 'warning' },
  risk: { label: 'A rischio', tone: 'danger' },
}

type Deal = { readonly id: string; readonly name: string; readonly account: string; readonly amount: number; readonly close: string; readonly chance: number }
const STAGES: readonly { readonly id: string; readonly label: string; readonly deals: readonly Deal[] }[] = [
  {
    id: 'qualified',
    label: 'Qualificate',
    deals: [
      { id: 'd1', name: 'Rinnovo flotta 2027', account: 'Northline Logistica', amount: 240_000, close: '20 gen', chance: 35 },
      { id: 'd2', name: 'Estensione sedi Sud', account: 'Farmacie Riunite', amount: 96_000, close: '03 feb', chance: 30 },
    ],
  },
  {
    id: 'proposal',
    label: 'In proposta',
    deals: [
      { id: 'd3', name: 'Piattaforma tesoreria', account: 'Banca del Litorale', amount: 410_000, close: '15 gen', chance: 55 },
      { id: 'd4', name: 'Contratto quadro triennale', account: 'Gruppo Ferrante', amount: 520_000, close: '28 gen', chance: 50 },
    ],
  },
  {
    id: 'negotiation',
    label: 'In trattativa',
    deals: [{ id: 'd5', name: 'Nuovo lotto cantieri', account: 'Cantieri Aurelia', amount: 180_000, close: '22 dic', chance: 80 }],
  },
]
const STAGE_TOTALS = STAGES.map((stage) => ({ stage: stage.label, amount: stage.deals.reduce((sum, deal) => sum + deal.amount, 0) }))

type Report = { readonly id: string; readonly name: string; readonly cadence: string; readonly audience: string; readonly active: boolean }
const INITIAL_REPORTS: readonly Report[] = [
  { id: 'r1', name: 'Sintesi direzionale', cadence: 'Ogni lunedì, 08:00', audience: 'Comitato di direzione', active: true },
  { id: 'r2', name: 'Margine per area', cadence: 'Il primo del mese', audience: 'Responsabili di area', active: true },
  { id: 'r3', name: 'Clienti a rischio', cadence: 'Ogni giorno, 07:30', audience: 'Customer success', active: false },
]

const SENT = [
  { id: 's1', name: 'Clienti a rischio', when: 'Oggi, 07:30', recipients: 6, opened: 0.83 },
  { id: 's2', name: 'Sintesi direzionale', when: 'Lunedì 7 dicembre, 08:00', recipients: 9, opened: 0.78 },
  { id: 's3', name: 'Margine per area', when: 'Martedì 1 dicembre, 08:00', recipients: 14, opened: 0.57 },
] as const

// What waits for a decision today: it opens the overview, before the analysis.
type Todo = { readonly id: string; readonly title: string; readonly detail: string; readonly action: string; readonly done: string; readonly account?: string; readonly place: BreraPlaceId }
const TODOS: readonly Todo[] = [
  { id: 't1', title: 'Atelier Santoro', detail: 'Rinnovo il 19 gennaio · ricavi -18,3%', action: 'Pianifica', done: 'Revisione pianificata con Atelier Santoro.', account: 'a4', place: 'accounts' },
  { id: 't2', title: 'Vetrerie Montale', detail: 'Rinnovo l\'8 gennaio · ricavi -9,4%', action: 'Pianifica', done: 'Revisione pianificata con Vetrerie Montale.', account: 'a7', place: 'accounts' },
  { id: 't3', title: 'Sconto del 12% a Gruppo Ferrante', detail: 'Chiesto da M. Rinaldi · contratto quadro', action: 'Approva', done: 'Sconto approvato: M. Rinaldi è stato avvisato.', place: 'pipeline' },
  { id: 't4', title: 'Margine per area di novembre', detail: 'In attesa della tua firma da martedì', action: 'Firma', done: 'Report firmato e inviato ai responsabili di area.', place: 'reports' },
]

const SPAN_2 = '@3xl/brera:col-span-2'
const CLOSING = STAGES.flatMap((stage) => stage.deals).sort((x, y) => y.chance - x.chance).slice(0, 4)

type Segment = 'all' | 'risk' | 'growth'

export type BreraDemoProps = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  desktop?: boolean
  initialPlace?: PlaceId
  place?: PlaceId
  onPlaceChange?: (place: PlaceId) => void
  animated?: boolean
  keysIn?: string
}

function BreraDemoInner({ scheme, onToggleScheme, desktop = true, initialPlace = 'overview', place: controlledPlace, onPlaceChange, animated = true }: BreraDemoProps) {
  const [internalPlace, setInternalPlace] = React.useState<PlaceId>(initialPlace)
  const place = controlledPlace ?? internalPlace
  const setPlace = React.useCallback((next: PlaceId) => {
    setInternalPlace(next)
    onPlaceChange?.(next)
  }, [onPlaceChange])

  const titleLevel = useTitleLevel()
  const [query, setQuery] = useExampleState('query', '')
  const [segment, setSegment] = useExampleState<Segment>('segment', 'all')
  const [selectedId, setSelectedId] = useExampleState<string | null>('selectedId', null)
  const [reports, setReports] = useExampleState<readonly Report[]>('reports', INITIAL_REPORTS)
  const [nextAction, setNextAction] = useExampleState('nextAction', 'call')
  const [removing, setRemoving] = React.useState<Report | null>(null)
  const [settings, setSettings] = useExampleState('settings', { currency: 'eur', threshold: '15', digest: true, riskAlerts: true, weekend: false })
  const [todos, setTodos] = useExampleState<readonly Todo[]>('todos', TODOS)
  const [dashboard, chartHeight] = useDashboardChartHeight(desktop, 200)
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  const notify = React.useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setNotices((list) => [...list.slice(-2), { id, text }])
  }, [])

  const atRisk = ACCOUNTS.filter((account) => account.health === 'risk')
  const places: readonly ThemePlace[] = [
    { id: 'overview', label: 'Sintesi', icon: 'stats' },
    { id: 'accounts', label: 'Clienti', icon: 'contacts', count: atRisk.length, countLabel: 'a rischio' },
    { id: 'pipeline', label: 'Pipeline', icon: 'branch' },
    { id: 'reports', label: 'Report', icon: 'file' },
    { id: 'settings', label: 'Opzioni', icon: 'settings' },
  ]

  useCommand({ id: 'brera.overview', label: 'Vai a Sintesi', group: 'Viste', icon: <Icon name="stats" />, run: () => setPlace('overview') })
  useCommand({ id: 'brera.accounts', label: 'Vai a Clienti', group: 'Viste', icon: <Icon name="contacts" />, run: () => setPlace('accounts') })
  useCommand({ id: 'brera.pipeline', label: 'Vai a Pipeline', group: 'Viste', icon: <Icon name="branch" />, run: () => setPlace('pipeline') })
  useCommand({ id: 'brera.reports', label: 'Vai a Report', group: 'Viste', icon: <Icon name="file" />, run: () => setPlace('reports') })

  const visibleAccounts = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return ACCOUNTS.filter((account) => {
      if (segment === 'risk' && account.health === 'solid') return false
      if (segment === 'growth' && account.change <= 0) return false
      return !q || account.name.toLowerCase().includes(q) || account.sector.toLowerCase().includes(q) || account.owner.toLowerCase().includes(q)
    })
  }, [query, segment])
  const selected = ACCOUNTS.find((account) => account.id === selectedId) ?? null

  const columns = React.useMemo<readonly DataColumn<Account>[]>(() => {
    const name: DataColumn<Account> = { id: 'name', header: 'Cliente', grow: true, hideable: false, sortValue: (row) => row.name, cell: (row) => <Text truncate={desktop}>{row.name}</Text> }
    const revenue: DataColumn<Account> = { id: 'revenue', header: 'Ricavi', align: 'end', sortValue: (row) => row.revenue, cell: (row) => euro.format(row.revenue) }
    const health: DataColumn<Account> = { id: 'health', header: 'Stato', sortValue: (row) => row.health, cell: (row) => <Badge tone={HEALTH[row.health].tone}>{HEALTH[row.health].label}</Badge> }
    if (!desktop) return [name, revenue, health]
    return [
      name,
      { id: 'sector', header: 'Settore', sortValue: (row) => row.sector, cell: (row) => row.sector },
      { id: 'owner', header: 'Referente', sortValue: (row) => row.owner, cell: (row) => row.owner },
      { id: 'trend', header: 'Due anni', cell: (row) => <Sparkline values={row.trend} label={`Ricavi di ${row.name} negli ultimi otto trimestri`} tone="neutral" highlightLast width={88} height={22} /> },
      revenue,
      { id: 'change', header: 'Su anno', align: 'end', sortValue: (row) => row.change, cell: (row) => percent.format(row.change) },
      health,
    ]
  }, [desktop])


  return (
    <>
      <ThemeShell
        frame={FRAME}
        desktop={desktop}
        animated={animated}
        brand="Brera Console"
        search={{
          label: 'Cerca clienti',
          placeholder: 'Cerca clienti, settori, referenti…',
          shortcut: formatKeys('Ctrl+K'),
          value: query,
          onValueChange: (next) => {
            setQuery(next)
            if (next && place !== 'accounts') setPlace('accounts')
          },
        }}
        places={places}
        place={place}
        onPlaceChange={(id) => setPlace(id as PlaceId)}
        pageHead={{ collapse: true, level: titleLevel }}
        tools={
          <ToolbarButton
            label={scheme === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
            icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
            variant="quiet"
            onClick={onToggleScheme}
          />
        }
        sidebarFooter={<SidebarAccount name="Alfio Caprino" description="Direzione commerciale" />}
        inspector={
          place === 'accounts' ? (
            <Inspector
              title={selected ? selected.name : 'Cliente'}
              open={selected !== null}
              onOpenChange={(open) => {
                if (!open) setSelectedId(null)
              }}
              footer={
                selected ? (
                  <>
                    <Spacer />
                    <Button size="sm" onClick={() => notify(`Revisione pianificata con ${selected.name}.`)}>Pianifica revisione</Button>
                  </>
                ) : undefined
              }
            >
              {selected ? (
                <Column gap="lg">
                  <Cluster gap="sm" align="center" wrap>
                    <Badge tone={HEALTH[selected.health].tone}>{HEALTH[selected.health].label}</Badge>
                    <Text variant="note">{`${selected.sector} · ${selected.owner} · rinnovo ${selected.renewal}`}</Text>
                  </Cluster>
                  <Metric
                    variant="plain"
                    label="Ricavi dell'anno"
                    value={selected.revenue} format={euro.format}
                    delta={{ value: percent.format(selected.change), direction: selected.change > 0 ? 'up' : selected.change < 0 ? 'down' : 'flat' }}
                    caption="sull'anno scorso"
                  />
                  <Separator />
                  <Column gap="sm">
                    <Text variant="note">Contratto annuale fatturato</Text>
                    <Progress value={selected.invoiced} aria-label="Contratto fatturato" showValue />
                  </Column>
                  <FormField label="Prossima azione">
                    <Select
                      aria-label="Prossima azione"
                      value={nextAction}
                      onValueChange={(next) => next && setNextAction(next)}
                      options={[
                        { value: 'call', label: 'Chiamata di allineamento' },
                        { value: 'visit', label: 'Visita in sede' },
                        { value: 'offer', label: 'Proposta di rinnovo' },
                      ]}
                    />
                  </FormField>
                </Column>
              ) : null}
            </Inspector>
          ) : undefined
        }
      >
        {place === 'overview' ? (
          <Page wide>
            <div ref={dashboard} className="@container/brera flex min-w-0 flex-col gap-4">
              {desktop ? (
                <Split>
                  <Column gap="xs">
                    <Text variant="kicker">Quarto trimestre 2026</Text>
                    <Heading size="page" level={titleLevel}>Andamento del trimestre</Heading>
                    <Text variant="note">Dati consolidati al 13 dicembre, aggiornati alle 09:40</Text>
                  </Column>
                  <Cluster gap="sm" wrap>
                    <Button variant="outline" size="sm" onClick={() => notify('Esportazione avviata: la trovi in Report.')}>Esporta</Button>
                    <Button size="sm" onClick={() => setPlace('reports')}>
                      <Icon name="plus" />
                      Nuovo report
                    </Button>
                  </Cluster>
                </Split>
              ) : null}

              {/* One grid for the whole dashboard, as wide as the window: four columns on a desktop (the figure and its curve, the
                  figures beside it, what waits for a decision; then the analysis), three on a small one, one on a phone. */}
              <div className="grid grid-cols-1 gap-4 @3xl/brera:grid-cols-3 @7xl/brera:grid-cols-[repeat(2,minmax(0,1fr))_minmax(0,0.96fr)_minmax(0,1.42fr)] @7xl/brera:gap-6">
                <div className={`grid min-w-0 ${SPAN_2}`}>
                <Card pad="lg" gap="sm">
                  <Metric variant="plain" size="lg" label="Ricavi del trimestre" value="4,82 M€" delta={{ value: '+8,4%', direction: 'up' }} caption="sul trimestre scorso · 370 mila € sopra il piano" />
                  <LineChart
                    aria-label="Ricavi di ogni settimana del trimestre e piano settimanale"
                    data={WEEKS}
                    xKey="week"
                    area
                    height={chartHeight}
                    xTickCount={6}
                    yDomain={[300_000, 600_000]}
                    series={[
                      { key: 'revenue', label: 'Ricavi' },
                      { key: 'plan', label: 'Piano', hue: 'slate', dashed: true },
                    ]}
                    formatAxis={(value) => compactEuro.format(value)}
                    formatValue={(value) => euro.format(value)}
                  />
                </Card>
                </div>
                {/* The three figures beside the main one: a column of their own on a wide screen, a band across on a narrower one. */}
                <div className="grid min-w-0 order-3 @3xl/brera:col-span-3 @7xl/brera:order-none @7xl/brera:col-span-1">
                <Card pad="lg" gap="sm">
                  <div className="grid h-full grid-cols-1 content-evenly gap-3 @3xl/brera:grid-cols-3 @7xl/brera:grid-cols-1">
                    <Metric className="gap-1" variant="plain" label="Margine operativo" value="23,1%" delta={{ value: '+1,2 pt', direction: 'up' }} caption="obiettivo 22%" sparkline={<Sparkline values={MONTHS.map((month) => month.margin)} label="Margine operativo negli ultimi sei mesi" tone="neutral" highlightLast height={32} />} />
                    <Metric className="gap-1" variant="plain" label="Nuovi contratti" value={37} delta={{ value: '-5%', direction: 'down' }} caption="39 il trimestre scorso" sparkline={<Sparkline values={[9, 11, 14, 12, 13, 12]} label="Nuovi contratti negli ultimi sei mesi" tone="neutral" highlightLast height={32} />} />
                    <Metric className="gap-1" variant="plain" label="Clienti a rischio" value={atRisk.length} delta={{ value: '0', direction: 'flat' }} caption="rinnovi entro gennaio" sparkline={<Sparkline values={[1, 1, 2, 3, 2, 2]} label="Clienti a rischio negli ultimi sei mesi" tone="neutral" highlightLast height={32} />} />
                  </div>
                </Card>
                </div>
                <div className="grid min-w-0 order-2 @7xl/brera:order-none">
                <Card pad="lg" gap="sm" title="Da fare oggi" description={<><Count figure value={todos.length} showZero /> in attesa di te</>}>
                  {todos.length ? (
                    <ItemList aria-label="Da fare oggi" divided flush className="flex-1 [&>li]:flex [&>li]:items-center [&>li]:grow">
                      {todos.map((todo) => (
                        <ItemRow
                          key={todo.id}
                          title={todo.title}
                          wrapTitle
                          wrapDescription
                          description={todo.detail}
                          onClick={() => {
                            if (todo.account) setSelectedId(todo.account)
                            setPlace(todo.place)
                          }}
                          actions={
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setTodos((list) => list.filter((item) => item.id !== todo.id))
                                notify(todo.done)
                              }}
                            >
                              {todo.action}
                            </Button>
                          }
                        />
                      ))}
                    </ItemList>
                  ) : (
                    <Column gap="sm" align="start">
                      <Text variant="note">Niente in attesa: per oggi hai finito.</Text>
                      <Button variant="outline" size="sm" onClick={() => setPlace('pipeline')}>Apri la pipeline</Button>
                    </Column>
                  )}
                </Card>
                </div>
                <div className={`grid min-w-0 order-4 ${SPAN_2}`}>
                <Card pad="lg" gap="sm" title="Ricavi e margine" description="Ultimi sei mesi, con l'obiettivo mensile">
                  <ComboChart
                    aria-label="Ricavi e margine operativo per mese"
                    data={MONTHS}
                    xKey="month"
                    height={chartHeight + 16}
                    series={[
                      { key: 'revenue', label: 'Ricavi' },
                      { key: 'margin', label: 'Margine', as: 'line', axis: 'end', hue: 'amber' },
                    ]}
                    formatAxis={(value) => compactEuro.format(value)}
                    formatEndAxis={(value) => percent.format(value)}
                    formatValue={(value, key) => (key === 'margin' ? percent.format(value) : euro.format(value))}
                    referenceLines={[{ value: 1_500_000, label: 'Obiettivo' }]}
                  />
                </Card>
                </div>
                <div className="grid min-w-0 order-5">
                <Card pad="lg" gap="sm" title="Ricavi per area" description="Sul trimestre, in euro">
                  <BarChart
                    aria-label="Ricavi per area"
                    data={AREAS}
                    xKey="name"
                    horizontal
                    height={chartHeight + 16}
                    series={[{ key: 'value', label: 'Ricavi' }]}
                    formatAxis={(value) => compactEuro.format(value)}
                    formatValue={(value) => euro.format(value)}
                    showLegend={false}
                  />
                </Card>
                </div>
                <div className="grid min-w-0 order-6 @3xl/brera:col-span-3 @7xl/brera:col-span-1">
                <Card pad="lg" gap="sm" title="Chiusure attese" description="Le trattative più vicine alla firma" end={<Button variant="ghost" size="sm" onClick={() => setPlace('pipeline')}>Pipeline</Button>}>
                  <ItemList aria-label="Chiusure attese" divided flush className="flex-1 [&>li]:flex [&>li]:items-center [&>li]:grow">
                    {CLOSING.map((deal) => (
                      <ItemRow
                        key={deal.id}
                        title={deal.name}
                        wrapTitle
                        wrapDescription
                        description={`${deal.account} · ${deal.close}`}
                        meta={compactEuro.format(deal.amount)}
                        end={<Badge variant="secondary">{`${deal.chance}%`}</Badge>}
                        onClick={() => setPlace('pipeline')}
                      />
                    ))}
                  </ItemList>
                </Card>
                </div>
              </div>
            </div>
          </Page>
        ) : place === 'accounts' ? (
          <Page wide>
            <Column gap="lg">
              {desktop ? (
                <Column gap="xs">
                  <Heading size="page" level={titleLevel}>Clienti</Heading>
                  <Text variant="note">{`${visibleAccounts.length} di ${ACCOUNTS.length} clienti · ricavi dell'anno in corso`}</Text>
                </Column>
              ) : null}
              <Cluster gap="sm" wrap align="center">
                <ToggleGroup aria-label="Segmento" value={segment} onValueChange={(next) => next && setSegment(next as Segment)} animated={animated}>
                  <ToggleGroupItem value="all">Tutti</ToggleGroupItem>
                  <ToggleGroupItem value="risk">Da seguire</ToggleGroupItem>
                  <ToggleGroupItem value="growth">In crescita</ToggleGroupItem>
                </ToggleGroup>
                {desktop ? null : <SearchField aria-label="Cerca clienti" placeholder="Cerca clienti…" value={query} onValueChange={setQuery} />}
              </Cluster>
              <DataTable
                  aria-label="Clienti"
                  columns={columns}
                  rows={visibleAccounts}
                  rowId={(row) => row.id}
                  defaultSort={{ column: 'revenue', descending: true }}
                  current={selectedId}
                  onRowPress={(row) => setSelectedId(row.id)}
                  animated={animated}
                  empty={<Text variant="note">Nessun cliente corrisponde alla ricerca. Togli un filtro per rivederli.</Text>}
                />
            </Column>
          </Page>
        ) : place === 'pipeline' ? (
          <Page wide>
            <Column gap="lg">
              {desktop ? (
                <Column gap="xs">
                  <Heading size="page" level={titleLevel}>Pipeline</Heading>
                  <Text variant="note">Cinque trattative aperte, 1,45 M€ in valore</Text>
                </Column>
              ) : null}
              <Card title="Valore per fase" description="Somma delle trattative aperte in ogni fase">
                <BarChart
                  aria-label="Valore delle trattative per fase"
                  data={STAGE_TOTALS}
                  xKey="stage"
                  horizontal
                  height={170}
                  series={[{ key: 'amount', label: 'Valore' }]}
                  formatAxis={(value) => compactEuro.format(value)}
                  formatValue={(value) => euro.format(value)}
                  showLegend={false}
                />
              </Card>
              <Grid min="lg" gap="lg">
              {STAGES.map((stage) => (
                <ItemGroup key={stage.id} title={stage.label} count={stage.deals.length} level={3} prominent variant="raised">
                  <ItemList aria-label={stage.label}>
                    {stage.deals.map((deal) => (
                      <ItemRow
                        key={deal.id}
                        title={deal.name}
                        description={`${deal.account} · chiusura ${deal.close}`}
                        meta={euro.format(deal.amount)}
                        end={<Badge variant="secondary">{`${deal.chance}%`}</Badge>}
                        onClick={() => notify(`${deal.name}: ${deal.chance}% di probabilità, chiusura ${deal.close}.`)}
                      />
                    ))}
                  </ItemList>
                </ItemGroup>
              ))}
              </Grid>
            </Column>
          </Page>
        ) : place === 'reports' ? (
          <Page wide>
            <Column gap="lg">
              {desktop ? (
                <Split>
                  <Column gap="xs">
                    <Heading size="page" level={titleLevel}>Report</Heading>
                    <Text variant="note">Inviati per email a chi li segue, all'orario indicato</Text>
                  </Column>
                  <Button
                    morph
                    size="sm"
                    confirmText="Generato"
                    animated={animated}
                    onAction={async () => {
                      await new Promise((resolve) => setTimeout(resolve, 700))
                      notify('Sintesi direzionale generata e inviata.')
                    }}
                  >
                    Genera ora
                  </Button>
                </Split>
              ) : null}
              <Grid min="lg" gap="lg">
              <Card title="Report pianificati" description="Attiva o sospendi un invio: il report resta salvato">
                <Column gap="xs">
                  {reports.map((report) => (
                    <SettingRow
                      key={report.id}
                      label={report.name}
                      description={`${report.cadence} · ${report.audience}`}
                      control={
                        <Cluster gap="sm" align="center">
                          <Button variant="ghost" size="icon-sm" aria-label={`Elimina ${report.name}`} onClick={() => setRemoving(report)}>
                            <Icon name="delete" />
                          </Button>
                          <Switch
                            checked={report.active}
                            aria-label={`Invio di ${report.name}`}
                            onCheckedChange={(active) => setReports((list) => list.map((item) => (item.id === report.id ? { ...item, active } : item)))}
                          />
                        </Cluster>
                      }
                    />
                  ))}
                  {reports.length === 0 ? (
                    <Column gap="sm" align="start">
                      <Text variant="note">Nessun report pianificato.</Text>
                      <Button variant="outline" size="sm" onClick={() => setReports(INITIAL_REPORTS)}>Ripristina i report di esempio</Button>
                    </Column>
                  ) : null}
                </Column>
              </Card>
              <Card title="Ultimi invii" description="Gli invii della settimana, dal più recente">
                <ItemList aria-label="Ultimi invii" divided flush>
                  {SENT.map((sent) => (
                    <ItemRow
                      key={sent.id}
                      title={sent.name}
                      description={`${sent.when} · ${sent.recipients} destinatari`}
                      end={<Badge tone={sent.opened >= 0.6 ? 'success' : 'warning'}>{`${percent.format(sent.opened)} aperture`}</Badge>}
                    />
                  ))}
                </ItemList>
              </Card>
              </Grid>
            </Column>
          </Page>
        ) : (
          <Page wide>
            <Column gap="lg">
              {desktop ? (
                <Column gap="xs">
                  <Heading size="page" level={titleLevel}>Opzioni</Heading>
                  <Text variant="note">Avvisi e misure valgono per tutto il tuo spazio di lavoro</Text>
                </Column>
              ) : null}
              <Grid min="lg" gap="lg">
              <Card title="Avvisi" description="Quando Brera ti scrive">
                <Column gap="xs">
                  <SettingRow label="Sintesi del lunedì" description="Un riepilogo per email all'inizio della settimana" control={<Switch checked={settings.digest} aria-label="Sintesi del lunedì" onCheckedChange={(digest) => setSettings((s) => ({ ...s, digest }))} />} />
                  <SettingRow label="Clienti a rischio" description="Un avviso quando un cliente cambia stato" control={<Switch checked={settings.riskAlerts} aria-label="Clienti a rischio" onCheckedChange={(riskAlerts) => setSettings((s) => ({ ...s, riskAlerts }))} />} />
                  <SettingRow label="Anche nel fine settimana" description="Spento: gli avvisi arrivano il lunedì mattina" control={<Switch checked={settings.weekend} aria-label="Anche nel fine settimana" onCheckedChange={(weekend) => setSettings((s) => ({ ...s, weekend }))} />} />
                </Column>
              </Card>
              <Card title="Misure" description="Come sono scritti gli importi e le soglie">
                <Grid min="md" gap="lg">
                  <FormField label="Valuta">
                    <Select
                      aria-label="Valuta"
                      value={settings.currency}
                      onValueChange={(currency) => currency && setSettings((s) => ({ ...s, currency }))}
                      options={[
                        { value: 'eur', label: 'Euro (€)' },
                        { value: 'usd', label: 'Dollaro (US$)' },
                        { value: 'chf', label: 'Franco svizzero (CHF)' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Soglia di calo" help="Percentuale sull'anno oltre la quale un cliente è a rischio">
                    <Input inputMode="numeric" value={settings.threshold} onChange={(event) => setSettings((s) => ({ ...s, threshold: event.target.value }))} />
                  </FormField>
                </Grid>
                <Cluster>
                  <Spacer />
                  <Button
                    morph
                    confirmText="Salvato"
                    animated={animated}
                    onAction={async () => {
                      await new Promise((resolve) => setTimeout(resolve, 600))
                      notify('Opzioni salvate.')
                    }}
                  >
                    Salva modifiche
                  </Button>
                </Cluster>
              </Card>
              </Grid>
            </Column>
          </Page>
        )}
      </ThemeShell>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        title={removing ? `Eliminare «${removing.name}»?` : 'Eliminare il report?'}
        description="Il report e la sua pianificazione vengono eliminati. Non si può annullare."
        confirmLabel="Elimina report"
        destructive
        animated={animated}
        onConfirm={() => {
          if (!removing) return
          setReports((list) => list.filter((item) => item.id !== removing.id))
          notify(`Report «${removing.name}» eliminato.`)
          setRemoving(null)
        }}
      />
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} animated={animated} />
    </>
  )
}

export function BreraDemo(props: BreraDemoProps) {
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <BreraDemoInner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
