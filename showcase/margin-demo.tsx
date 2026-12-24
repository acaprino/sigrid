// Live Margin workstation example: a dense terminal drawn only with Sigrid's parts in the `margin` theme, in the frame of a classic desktop program (a flush menu bar, a row of labelled keys, a tape of quotes, the status at the foot).
// Five places, each one of the toolkit's dynamic assemblies: a dock of panels (quotes, chart, book, blotter), a bento
// grid the person rearranges, a graph of the strategy as it runs, a wiki page of the playbook and a rich text journal.
import * as React from 'react'
import { useExampleState } from './example-state'
import { PlaceTitle, useTitleLevel } from './title-level'
import { DEFAULT_WORDS, WordsProvider, extendFrame, type FrameDef, type ThemeScheme } from '../src/index'
import { Badge, Button, Cluster, Column, Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle, ToggleGroup, ToggleGroupItem, DropdownMenuCheckboxItem, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, Icon, Spacer, Text, NumberField, ScrollArea, SlideToConfirm, Sparkline, type BadgeTone, type IconName } from '../src/primitives'
import { ArticleHeader, ChipStrip, CopyButton, DescriptionList, FormField, Infobox, ItemGroup, ItemList, ItemRow, Metric, OnThisPage, Prose, Toasts, type ToastItem } from '../src/components'
import { ReadingLayout, StatusBar, StatusCell, ThemeShell, ToolbarButton, ToolbarSeparator, type MenubarMenu, type ThemePlace } from '../src/layout'
import { CommandPalette, CommandsProvider, KeyHints, formatKeys, useCommand, useCommandPalette } from '../src/assemblies'
import { Dock, type DockTabParams, type DockviewApi, type IDockviewPanelProps } from '../src/dock'
import { DataTable, type DataColumn } from '../src/table'
import { BarChart, Heatmap, LineChart, PieChart, Treemap } from '../src/chart'
import { WidgetGrid, type WidgetGridItem } from '../src/widget-grid'
import { GraphCanvas, GraphLegend, type GraphEdge, type GraphNode } from '../src/graph'
import { RichTextEditor } from '../src/rich-text'
import '../src/styles/graph.css'

export type MarginPlaceId = 'terminal' | 'board' | 'strategy' | 'playbook' | 'journal'

// The frame of a classic desktop program, this app's own under any theme: a low flush menu bar, tabs, a square window, status and keys at the foot.
const FRAME = extendFrame('workstation', { window: 'square' })

type Quote = { symbol: string; name: string; last: number; change: number; bid: number; ask: number; volume: string; trend: readonly number[] }

const QUOTES: readonly Quote[] = [
  { symbol: 'EURUSD', name: 'Euro / US Dollar', last: 1.0842, change: 0.21, bid: 1.0841, ask: 1.0843, volume: '412K', trend: [3, 4, 4, 5, 4, 6, 7, 6, 8, 9] },
  { symbol: 'GBPUSD', name: 'Pound / US Dollar', last: 1.2716, change: -0.14, bid: 1.2715, ask: 1.2718, volume: '208K', trend: [9, 8, 8, 7, 8, 6, 6, 5, 5, 4] },
  { symbol: 'USDJPY', name: 'US Dollar / Yen', last: 151.38, change: 0.42, bid: 151.37, ask: 151.39, volume: '366K', trend: [2, 3, 3, 5, 6, 6, 7, 8, 8, 9] },
  { symbol: 'XAUUSD', name: 'Gold spot', last: 2364.1, change: 0.63, bid: 2363.8, ask: 2364.4, volume: '94K', trend: [4, 4, 5, 5, 6, 7, 7, 8, 9, 9] },
  { symbol: 'BTCUSD', name: 'Bitcoin', last: 67412, change: -1.82, bid: 67405, ask: 67419, volume: '31K', trend: [9, 9, 8, 7, 7, 6, 4, 4, 3, 2] },
  { symbol: 'ETHUSD', name: 'Ether', last: 3284.5, change: -0.94, bid: 3284.1, ask: 3284.9, volume: '58K', trend: [8, 8, 7, 7, 6, 6, 5, 5, 4, 4] },
  { symbol: 'US500', name: 'S&P 500 index', last: 5218.4, change: 0.31, bid: 5218.1, ask: 5218.7, volume: '1.2M', trend: [4, 5, 5, 6, 6, 6, 7, 7, 8, 8] },
  { symbol: 'NAS100', name: 'Nasdaq 100 index', last: 18244, change: 0.48, bid: 18243, ask: 18246, volume: '860K', trend: [3, 4, 5, 5, 6, 7, 7, 8, 8, 9] },
  { symbol: 'GER40', name: 'DAX index', last: 18102, change: -0.08, bid: 18101, ask: 18104, volume: '142K', trend: [6, 6, 7, 6, 6, 5, 6, 5, 5, 5] },
  { symbol: 'USOIL', name: 'Crude oil WTI', last: 82.14, change: 1.12, bid: 82.12, ask: 82.16, volume: '276K', trend: [2, 3, 4, 4, 5, 6, 7, 8, 9, 9] },
  { symbol: 'USDCHF', name: 'US Dollar / Franc', last: 0.9034, change: 0.05, bid: 0.9033, ask: 0.9035, volume: '88K', trend: [5, 5, 5, 6, 5, 5, 6, 6, 5, 6] },
  { symbol: 'AUDUSD', name: 'Aussie / US Dollar', last: 0.6588, change: -0.27, bid: 0.6587, ask: 0.6589, volume: '131K', trend: [8, 7, 7, 6, 6, 5, 5, 4, 4, 3] },
]

type Position = { id: string; symbol: string; side: 'Long' | 'Short'; size: string; entry: number; mark: number; pnl: number; account: string }

const POSITIONS: readonly Position[] = [
  { id: 'p1', symbol: 'EURUSD', side: 'Long', size: '2.00', entry: 1.0811, mark: 1.0842, pnl: 620, account: 'Prime 01' },
  { id: 'p2', symbol: 'XAUUSD', side: 'Long', size: '0.50', entry: 2341.2, mark: 2364.1, pnl: 1145, account: 'Prime 01' },
  { id: 'p3', symbol: 'BTCUSD', side: 'Short', size: '0.10', entry: 68120, mark: 67412, pnl: 70.8, account: 'Crypto 02' },
  { id: 'p4', symbol: 'USDJPY', side: 'Short', size: '1.50', entry: 150.92, mark: 151.38, pnl: -455.8, account: 'Prime 01' },
  { id: 'p5', symbol: 'NAS100', side: 'Long', size: '1.00', entry: 18190, mark: 18244, pnl: 54, account: 'Index 03' },
  { id: 'p6', symbol: 'USOIL', side: 'Long', size: '3.00', entry: 81.4, mark: 82.14, pnl: 222, account: 'Index 03' },
]

type Order = { id: string; time: string; symbol: string; side: 'Buy' | 'Sell'; type: string; size: string; price: string; state: 'Working' | 'Filled' | 'Rejected' }

const ORDERS: readonly Order[] = [
  { id: 'o1', time: '14:31:08', symbol: 'GBPUSD', side: 'Sell', type: 'Limit', size: '1.00', price: '1.2740', state: 'Working' },
  { id: 'o2', time: '14:28:44', symbol: 'EURUSD', side: 'Buy', type: 'Market', size: '2.00', price: '1.0811', state: 'Filled' },
  { id: 'o3', time: '14:12:19', symbol: 'XAUUSD', side: 'Buy', type: 'Stop', size: '0.50', price: '2341.2', state: 'Filled' },
  { id: 'o4', time: '13:57:02', symbol: 'ETHUSD', side: 'Buy', type: 'Limit', size: '0.80', price: '3240.0', state: 'Working' },
  { id: 'o5', time: '13:40:51', symbol: 'GER40', side: 'Sell', type: 'Market', size: '1.00', price: '18118', state: 'Rejected' },
]

const ORDER_TONE: Record<Order['state'], BadgeTone> = { Working: 'info', Filled: 'success', Rejected: 'danger' }

const PRICE = [
  { t: '09:00', price: 1.0802, volume: 22 },
  { t: '09:30', price: 1.0808, volume: 31 },
  { t: '10:00', price: 1.0805, volume: 18 },
  { t: '10:30', price: 1.0814, volume: 40 },
  { t: '11:00', price: 1.0811, volume: 27 },
  { t: '11:30', price: 1.0819, volume: 34 },
  { t: '12:00', price: 1.0823, volume: 21 },
  { t: '12:30', price: 1.0818, volume: 16 },
  { t: '13:00', price: 1.0827, volume: 38 },
  { t: '13:30', price: 1.0834, volume: 46 },
  { t: '14:00', price: 1.0829, volume: 29 },
  { t: '14:30', price: 1.0842, volume: 52 },
]

const DEPTH = [
  { level: '1.0838', bid: 120, ask: 0 },
  { level: '1.0839', bid: 180, ask: 0 },
  { level: '1.0840', bid: 260, ask: 0 },
  { level: '1.0841', bid: 410, ask: 0 },
  { level: '1.0843', bid: 0, ask: 380 },
  { level: '1.0844', bid: 0, ask: 240 },
  { level: '1.0845', bid: 0, ask: 170 },
  { level: '1.0846', bid: 0, ask: 110 },
]

const SIGNALS: readonly { id: string; title: string; about: string; when: string; icon: IconName; tone: BadgeTone }[] = [
  { id: 's1', title: 'EURUSD breakout above 1.0840', about: 'Momentum 15m · confidence 0.81', when: '14:31', icon: 'trendUp', tone: 'success' },
  { id: 's2', title: 'USDJPY stop within 12 pips', about: 'Risk guard · Prime 01', when: '14:26', icon: 'alert', tone: 'warning' },
  { id: 's3', title: 'US CPI release in 28 min', about: 'Economic calendar · high impact', when: '14:02', icon: 'calendarDays', tone: 'spot' },
  { id: 's4', title: 'BTCUSD mean reversion short', about: 'Reversion 1h · confidence 0.64', when: '13:48', icon: 'trendDown', tone: 'danger' },
  { id: 's5', title: 'GER40 order rejected: margin', about: 'Broker gateway · Index 03', when: '13:40', icon: 'error', tone: 'danger' },
]

const money = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const pct = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(2)}%`
const px = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: value < 10 ? 4 : value < 1000 ? 2 : 0, maximumFractionDigits: value < 10 ? 4 : value < 1000 ? 2 : 1 })
const tone = (value: number): BadgeTone => (value < 0 ? 'danger' : 'success')

const QUOTE_COLUMNS: readonly DataColumn<Quote>[] = [
  { id: 'symbol', header: 'Symbol', grow: true, sortValue: (q) => q.symbol, cell: (q) => <Text mono>{q.symbol}</Text> },
  { id: 'last', header: 'Last', align: 'end', sortValue: (q) => q.last, cell: (q) => px(q.last) },
  { id: 'change', header: 'Chg %', align: 'end', sortValue: (q) => q.change, cell: (q) => <Text numeric tone={tone(q.change)}>{pct(q.change)}</Text> },
  { id: 'bid', header: 'Bid', align: 'end', cell: (q) => px(q.bid) },
  { id: 'ask', header: 'Ask', align: 'end', cell: (q) => px(q.ask) },
  { id: 'trend', header: 'Day', cell: (q) => <Sparkline values={q.trend} label={`${q.symbol} today`} tone={q.change < 0 ? 'danger' : 'success'} height={16} width={56} /> },
]

const POSITION_COLUMNS: readonly DataColumn<Position>[] = [
  { id: 'symbol', header: 'Symbol', grow: true, sortValue: (p) => p.symbol, cell: (p) => <Text mono>{p.symbol}</Text> },
  { id: 'side', header: 'Side', cell: (p) => <Text tone={p.side === 'Long' ? 'success' : 'danger'}>{p.side}</Text> },
  { id: 'size', header: 'Size', align: 'end', cell: (p) => p.size },
  { id: 'entry', header: 'Entry', align: 'end', cell: (p) => px(p.entry) },
  { id: 'mark', header: 'Mark', align: 'end', cell: (p) => px(p.mark) },
  { id: 'pnl', header: 'P&L', align: 'end', sortValue: (p) => p.pnl, cell: (p) => <Text numeric tone={tone(p.pnl)}>{money(p.pnl)}</Text> },
  { id: 'account', header: 'Account', className: 'whitespace-nowrap', cell: (p) => p.account },
]

const ORDER_COLUMNS: readonly DataColumn<Order>[] = [
  { id: 'time', header: 'Time', sortValue: (o) => o.time, cell: (o) => <Text mono>{o.time}</Text> },
  { id: 'symbol', header: 'Symbol', grow: true, cell: (o) => <Text mono>{o.symbol}</Text> },
  { id: 'side', header: 'Side', cell: (o) => <Text tone={o.side === 'Buy' ? 'success' : 'danger'}>{o.side}</Text> },
  { id: 'type', header: 'Type', cell: (o) => o.type },
  { id: 'size', header: 'Size', align: 'end', cell: (o) => o.size },
  { id: 'price', header: 'Price', align: 'end', cell: (o) => o.price },
  { id: 'state', header: 'State', cell: (o) => <Badge tone={ORDER_TONE[o.state]}>{o.state}</Badge> },
]

function QuotesPanel(_: IDockviewPanelProps<DockTabParams>) {
  const [current, setCurrent] = useExampleState<string | null>('current', 'EURUSD')
  return <DataTable aria-label="Watchlist" columns={QUOTE_COLUMNS} rows={QUOTES} rowId={(q) => q.symbol} current={current} onRowPress={(q) => setCurrent(q.symbol)} defaultSort={{ column: 'symbol', descending: false }} fill />
}

function useDockPanelVisible(api: IDockviewPanelProps<DockTabParams>['api']) {
  const [visible, setVisible] = React.useState(() => api.isVisible && api.width > 0 && api.height > 0)
  React.useEffect(() => {
    const sync = () => setVisible(api.isVisible && api.width > 0 && api.height > 0)
    sync()
    const d1 = api.onDidVisibilityChange(sync)
    const d2 = api.onDidDimensionsChange(sync)
    return () => {
      d1.dispose()
      d2.dispose()
    }
  }, [api])
  return visible
}

function ChartPanel({ api }: IDockviewPanelProps<DockTabParams>) {
  const visible = useDockPanelVisible(api)
  return (
    <Column pad="sm" gap="sm" fill>
      <Cluster gap="md">
        <Text mono>EURUSD</Text>
        <Text numeric>1.0842</Text>
        <Text numeric tone="success">
          +0.21%
        </Text>
        <Spacer />
        <Text variant="soft">15m · London</Text>
      </Cluster>
      {visible ? (
        <LineChart
          aria-label="EURUSD price today"
          data={PRICE}
          xKey="t"
          height={300}
          area
          yDomain={[1.079, 1.085]}
          xTickCount={6}
          series={[{ key: 'price', label: 'Price' }]}
          formatAxis={(v) => v.toFixed(4)}
          formatValue={(v) => v.toFixed(4)}
          referenceLines={[{ value: 1.0811, label: 'Entry 1.0811' }]}
          showLegend={false}
        />
      ) : null}
    </Column>
  )
}

function DepthPanel({ api }: IDockviewPanelProps<DockTabParams>) {
  const visible = useDockPanelVisible(api)
  return (
    <Column pad="sm" fill>
      {visible ? (
        <BarChart
          aria-label="EURUSD order book depth"
          data={DEPTH}
          xKey="level"
          horizontal
          stacked
          height={260}
          series={[
            { key: 'bid', label: 'Bid', hue: 'green' },
            { key: 'ask', label: 'Ask', hue: 'red' },
          ]}
        />
      ) : null}
    </Column>
  )
}

function PositionsPanel(_: IDockviewPanelProps<DockTabParams>) {
  return <DataTable aria-label="Open positions" columns={POSITION_COLUMNS} rows={POSITIONS} rowId={(p) => p.id} defaultSort={{ column: 'pnl', descending: true }} fill />
}

function OrdersPanel(_: IDockviewPanelProps<DockTabParams>) {
  return <DataTable aria-label="Orders" columns={ORDER_COLUMNS} rows={ORDERS} rowId={(o) => o.id} fill />
}

function SignalsPanel(_: IDockviewPanelProps<DockTabParams>) {
  return (
    <ScrollArea fill aria-label="Signals, newest first">
      <ItemList aria-label="Signals" divided>
        {SIGNALS.map((s) => (
          <ItemRow key={s.id} title={s.title} wrapTitle description={s.about} wrapDescription leading={<Icon name={s.icon} />} meta={s.when} />
        ))}
      </ItemList>
    </ScrollArea>
  )
}

function TicketPanel(_: IDockviewPanelProps<DockTabParams>) {
  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <Column pad="sm" gap="sm">
        <DescriptionList
          values="end"
          items={[
            { name: 'Symbol', value: 'EURUSD', code: true },
            { name: 'Side', value: 'Buy' },
            { name: 'Size', value: '2.00 lots' },
            { name: 'Stop', value: '1.0790', code: true },
            { name: 'Target', value: '1.0890', code: true },
            { name: 'Risk', value: '0.48% of equity' },
          ]}
        />
        <Cluster gap="xs" justify="between" wrap>
          <CopyButton
            value="EURUSD BUY 2.00 SL 1.0790 TP 1.0890"
            label="Copy ticket"
            copiedLabel="Copied"
            showLabel
            confirmFill
            variant="outline"
            size="xs"
          />
          <Button size="xs" hold holdText="Holding route…" confirmText="Order routed" onAction={() => {}}>
            Hold to route
          </Button>
        </Cluster>
      </Column>
    </div>
  )
}

const DOCK_COMPONENTS = { quotes: QuotesPanel, chart: ChartPanel, depth: DepthPanel, positions: PositionsPanel, orders: OrdersPanel, signals: SignalsPanel, ticket: TicketPanel }

function layTerminal(api: DockviewApi) {
  // Dockview scales saved panel ratios on resize. Keep the symbol, ticket fields and signal labels readable.
  api.addPanel({ id: 'chart', title: 'EURUSD · 15m', component: 'chart', params: { icon: 'candlestick' } })
  api.addPanel({ id: 'depth', title: 'Depth', component: 'depth', params: { icon: 'stats' } })
  api.addPanel({ id: 'quotes', title: 'Watchlist', component: 'quotes', params: { icon: 'trend', closable: false }, position: { referencePanel: 'chart', direction: 'left' }, initialWidth: 400, minimumWidth: 208 })
  api.addPanel({ id: 'signals', title: 'Signals', component: 'signals', params: { icon: 'notifications' }, position: { referencePanel: 'chart', direction: 'right' }, initialWidth: 300, minimumWidth: 256 })
  api.addPanel({ id: 'ticket', title: 'Ticket', component: 'ticket', params: { icon: 'receipt' }, position: { referencePanel: 'signals', direction: 'below' }, initialHeight: 260, minimumWidth: 256 })
  api.addPanel({ id: 'positions', title: 'Positions', component: 'positions', params: { icon: 'wallet' }, position: { referencePanel: 'chart', direction: 'below' }, initialHeight: 290 })
  api.addPanel({ id: 'orders', title: 'Orders', component: 'orders', params: { icon: 'clipboardList' }, position: { referencePanel: 'positions', direction: 'within' } })
  api.getPanel('positions')?.api.setActive()
  api.getPanel('chart')?.api.setActive()
}

const EQUITY = [
  { day: 'Mon', equity: 248.2, benchmark: 247.9 },
  { day: 'Tue', equity: 249.6, benchmark: 248.3 },
  { day: 'Wed', equity: 248.9, benchmark: 248.8 },
  { day: 'Thu', equity: 251.4, benchmark: 249.1 },
  { day: 'Fri', equity: 252.8, benchmark: 249.6 },
  { day: 'Sat', equity: 252.6, benchmark: 249.6 },
  { day: 'Sun', equity: 254.1, benchmark: 250.2 },
]

const EXPOSURE = [
  { name: 'FX', value: 46, hue: 'blue' },
  { name: 'Metals', value: 21, hue: 'amber' },
  { name: 'Indices', value: 19, hue: 'teal' },
  { name: 'Crypto', value: 9, hue: 'violet' },
  { name: 'Energy', value: 5, hue: 'coral' },
] as const

const BOOK = [
  { id: 'eurusd', label: 'EURUSD', value: 216, hue: 'blue' },
  { id: 'xauusd', label: 'XAUUSD', value: 118, hue: 'amber' },
  { id: 'usdjpy', label: 'USDJPY', value: 96, hue: 'blue' },
  { id: 'nas100', label: 'NAS100', value: 88, hue: 'teal' },
  { id: 'usoil', label: 'USOIL', value: 54, hue: 'coral' },
  { id: 'btcusd', label: 'BTCUSD', value: 42, hue: 'violet' },
  { id: 'us500', label: 'US500', value: 30, hue: 'teal' },
] as const

const STRATEGY_PNL = [
  { name: 'Momentum', pnl: 4.2 },
  { name: 'Reversion', pnl: -1.1 },
  { name: 'Carry', pnl: 2.6 },
  { name: 'Breakout', pnl: 3.4 },
  { name: 'Macro', pnl: 0.8 },
]

const HEAT = Array.from({ length: 84 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 8, 18 + i))
  return { date: date.toISOString().slice(0, 10), value: date.getUTCDay() % 6 === 0 ? 0 : (i * 7) % 11 }
})

const BOARD: WidgetGridItem[] = [
  { id: 'equity', title: 'Equity vs benchmark', icon: 'trendUp', span: 4 },
  { id: 'exposure', title: 'Exposure by asset class', icon: 'layers', span: 2 },
  { id: 'book', title: 'Book by notional', icon: 'wallet', span: 3 },
  { id: 'strategies', title: 'P&L by strategy', icon: 'stats', span: 3 },
  { id: 'days', title: 'Trades per day', icon: 'calendarDays', span: 4 },
  { id: 'risk', title: 'Risk limits', icon: 'security', span: 2 },
]

function Board() {
  const [items, setItems] = useExampleState('items', BOARD)
  return (
    <div className="h-full overflow-auto p-2">
      <WidgetGrid
        aria-label="Margin board"
        items={items}
        onLayoutChange={setItems}
        rowHeight={272}
        renderItem={(item) => {
          switch (item.id) {
            case 'equity':
              return (
                <LineChart
                  aria-label="Equity against the benchmark this week"
                  data={EQUITY}
                  xKey="day"
                  height={180}
                  yDomain="auto"
                  series={[
                    { key: 'equity', label: 'Equity (K)' },
                    { key: 'benchmark', label: 'Benchmark (K)', dashed: true },
                  ]}
                />
              )
            case 'exposure':
              return <PieChart aria-label="Exposure by asset class" data={EXPOSURE} donut centerValue="1.8×" centerLabel="Leverage" height={180} formatValue={(v) => `${v}%`} />
            case 'book':
              return <Treemap aria-label="Book by notional" items={BOOK} height={180} formatValue={(v) => `${v}K`} showLegend={false} />
            case 'strategies':
              return <BarChart aria-label="P&L by strategy this week" data={STRATEGY_PNL} xKey="name" height={180} series={[{ key: 'pnl', label: 'P&L (K)' }]} formatValue={(v) => `${v}K`} showLegend={false} />
            case 'days':
              return <Heatmap aria-label="Trades per day" data={HEAT} from="2026-09-18" to="2026-12-10" hue="blue" />
            default:
              return (
                <DescriptionList
                  values="end"
                  items={[
                    { name: 'Daily loss', value: '0.6 of 2.0%' },
                    { name: 'Margin used', value: '38%' },
                    { name: 'Largest position', value: 'EURUSD 12%' },
                    { name: 'Open risk', value: '1.42%' },
                    { name: 'Correlation', value: '0.31' },
                  ]}
                />
              )
          }
        }}
      />
    </div>
  )
}

const FLOW_NODES: readonly GraphNode[] = [
  { id: 'feed', label: 'Market feed', detail: 'Tick stream · 12 symbols', icon: 'feed', state: 'running' },
  { id: 'calendar', label: 'Economic calendar', detail: 'CPI in 28 min', icon: 'calendarDays', external: true },
  { id: 'momentum', label: 'Momentum 15m', detail: '3 signals today', icon: 'trendUp', state: 'running' },
  { id: 'reversion', label: 'Reversion 1h', detail: '1 signal today', icon: 'repeat', state: 'done' },
  { id: 'filter', label: 'News filter', detail: 'Holds entries near releases', icon: 'filter', state: 'waiting', actionLabel: 'Release the hold', actionIcon: 'play' },
  { id: 'risk', label: 'Risk guard', detail: 'Daily loss 0.6 of 2.0%', icon: 'security', state: 'running' },
  { id: 'sizer', label: 'Position sizer', detail: '0.5% per trade', icon: 'calculator', state: 'done' },
  { id: 'router', label: 'Order router', detail: '2 working orders', icon: 'gateway', state: 'running' },
  { id: 'prime', label: 'Prime 01', detail: 'FX and metals', icon: 'bank', external: true, state: 'done' },
  { id: 'index', label: 'Index 03', detail: 'Margin refused', icon: 'bank', external: true, state: 'failed', actionLabel: 'Retry the order', actionIcon: 'refresh' },
  { id: 'journal', label: 'Trade journal', detail: 'Writes every fill', icon: 'notebook', state: 'done' },
]

const FLOW_EDGES: readonly GraphEdge[] = [
  { from: 'feed', to: 'momentum' },
  { from: 'feed', to: 'reversion' },
  { from: 'calendar', to: 'filter', kind: 'link', label: 'releases', style: 'dashed' },
  { from: 'momentum', to: 'filter' },
  { from: 'reversion', to: 'filter' },
  { from: 'filter', to: 'risk' },
  { from: 'risk', to: 'sizer' },
  { from: 'sizer', to: 'router' },
  { from: 'router', to: 'prime' },
  { from: 'router', to: 'index', tone: 'destructive' },
  { from: 'router', to: 'journal', kind: 'link', label: 'fills', style: 'dotted' },
]

function Strategy() {
  const [selected, setSelected] = useExampleState<string | null>('selected', null)
  return (
    <Column fill gap="xs" pad="sm">
      <GraphCanvas aria-label="Strategy as it runs" model="graph" direction="right" nodes={FLOW_NODES} edges={FLOW_EDGES} selected={selected} onSelect={setSelected} onAction={() => undefined} search minimap fill />
      <GraphLegend
        aria-label="Lines of the strategy"
        entries={[
          { label: 'feeds', count: 8 },
          { label: 'releases', style: 'dashed', count: 1 },
          { label: 'fills', style: 'dotted', count: 1 },
          { label: 'refused', tone: 'destructive', count: 1 },
        ]}
      />
    </Column>
  )
}

const SECTIONS = [
  { id: 'desk-entry', title: 'Entry' },
  { id: 'desk-sizing', title: 'Sizing' },
  { id: 'desk-exit', title: 'Exit' },
  { id: 'desk-releases', title: 'Around releases' },
]

function Playbook() {
  return (
    <div className="h-full overflow-auto p-6">
      <ReadingLayout
        header={<ArticleHeader headingLevel={2} kicker="Playbook · Momentum" title="Momentum 15m" lead="A breakout of the London range, taken only with the hourly trend and never inside thirty minutes of a high-impact release." meta="Reviewed 4 Dec 2026 · 4 min read" />}
        index={<OnThisPage items={SECTIONS} />}
        aside={
          <Infobox
            title="Momentum 15m"
            items={[
              { name: 'Markets', value: 'FX majors, gold' },
              { name: 'Session', value: 'London, 08:00 to 12:00' },
              { name: 'Risk per trade', value: '0.5%' },
              { name: 'Win rate, 90 days', value: '54%' },
              { name: 'Profit factor', value: '1.62' },
            ]}
          />
        }
      >
        <Prose size="lg">
          <h2 id="desk-entry">Entry</h2>
          <p>
            Mark the high and the low of the first London hour. A fifteen-minute close beyond either side, in the direction of the hourly trend, is the signal. Enter on the next bar at market; a limit at the range edge is allowed when the close is more than half the range away.
          </p>
          <h2 id="desk-sizing">Sizing</h2>
          <p>
            The stop sits on the far side of the range. Size the position so that the stop costs half a percent of equity, and no more than three positions of this strategy are open at once.
          </p>
          <ul>
            <li>One position per symbol.</li>
            <li>Correlated pairs count as one.</li>
            <li>The daily loss limit closes the book at two percent.</li>
          </ul>
          <h2 id="desk-exit">Exit</h2>
          <p>
            Half comes off at one range of profit and the stop moves to the entry. The rest trails under the last fifteen-minute swing until the session ends.
          </p>
          <h2 id="desk-releases">Around releases</h2>
          <p>
            The news filter holds every entry from thirty minutes before a high-impact release to five minutes after. An open position keeps its stop; nothing is added.
          </p>
        </Prose>
      </ReadingLayout>
    </div>
  )
}

const JOURNAL = `<h2>Tuesday, London session</h2>
<p>Took the <strong>EURUSD</strong> breakout at 1.0811 after the 15m close above the range. Stop at 1.0790, <em>half a percent</em> at risk.</p>
<ul><li>Hourly trend up, no release inside the window.</li><li>Half off at 1.0832, stop to entry.</li><li>USDJPY short is against the trend: close it before CPI.</li></ul>
<blockquote>The GER40 order was refused for margin on Index 03. Move the index book to Prime 01 before Thursday.</blockquote>
<table><thead><tr><th>Symbol</th><th>Entry</th><th>Exit</th><th>R</th></tr></thead><tbody><tr><td>EURUSD</td><td>1.0811</td><td>1.0842</td><td>+1.5</td></tr><tr><td>XAUUSD</td><td>2341.2</td><td>open</td><td>+1.1</td></tr></tbody></table>`

function Journal() {
  const [doc, setDoc] = useExampleState('doc', JOURNAL)
  return (
    <div className="h-full overflow-auto p-2">
      <RichTextEditor aria-label="Trade journal" value={doc} onChange={setDoc} toolbarMode="ribbon" toolbarViewMode="scroll" showCharCount placeholder="What happened, and why" />
    </div>
  )
}

const PLACES: readonly (ThemePlace & { id: MarginPlaceId; icon: IconName; keys: string })[] = [
  { id: 'terminal', label: 'Terminal', icon: 'candlestick', keys: 'F1' },
  { id: 'board', label: 'Board', icon: 'stats', keys: 'F2' },
  { id: 'strategy', label: 'Strategy', icon: 'graph', keys: 'F3' },
  { id: 'playbook', label: 'Playbook', icon: 'library', keys: 'F4' },
  { id: 'journal', label: 'Journal', icon: 'notebook', keys: 'F5' },
]

// Seven quotes: the tape fits the foot of a 1440px window whole, the status bar never cuts a cell.
// Four quotes: the tape fits a 740px window (the stage beside the theme page's controls) without a cut cell.
const TAPE = QUOTES.slice(0, 4)

function Workstation({ scheme, onToggleScheme, place, onPlaceChange, frame, expandedToolbar = false, onExpandedToolbarChange }: { scheme: ThemeScheme; onToggleScheme: () => void; place: MarginPlaceId; onPlaceChange: (place: MarginPlaceId) => void; frame?: Partial<FrameDef> | undefined; expandedToolbar?: boolean; onExpandedToolbarChange?: (expanded: boolean) => void }) {
  const titleLevel = useTitleLevel()
  const palette = useCommandPalette()
  const [muted, setMuted] = useExampleState('muted', false)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const say = (text: string) => setNotices((list) => [...list.slice(-2), { id: `${Date.now()}`, text }])
  useCommand({ id: 'desk.terminal', label: 'Terminal', keys: 'F1', run: () => onPlaceChange('terminal') })
  useCommand({ id: 'desk.board', label: 'Board', keys: 'F2', run: () => onPlaceChange('board') })
  useCommand({ id: 'desk.strategy', label: 'Strategy', keys: 'F3', run: () => onPlaceChange('strategy') })
  useCommand({ id: 'desk.playbook', label: 'Playbook', keys: 'F4', run: () => onPlaceChange('playbook') })
  useCommand({ id: 'desk.journal', label: 'Journal', keys: 'F5', run: () => onPlaceChange('journal') })
  useCommand({ id: 'desk.buy', label: 'Buy', keys: 'F8', run: () => say('Buy ticket opened: EURUSD 2.00') })
  useCommand({ id: 'desk.sell', label: 'Sell', keys: 'F9', run: () => say('Sell ticket opened: EURUSD 2.00') })
  useCommand({ id: 'desk.reconnect', label: 'Reconnect', keys: 'F12', run: () => say('Gateway reconnected in 12 ms') })
  useCommand({
    id: 'desk.toolbar',
    label: expandedToolbar ? 'Compact toolbar' : 'Expand toolbar',
    group: 'View',
    keys: 'Ctrl+Shift+T',
    checked: expandedToolbar,
    run: () => onExpandedToolbarChange?.(!expandedToolbar),
  })
  const dayPnl = POSITIONS.reduce((sum, p) => sum + p.pnl, 0)

  const menus: MenubarMenu[] = [
    {
      id: 'file',
      label: 'File',
      items: (
        <>
          <DropdownMenuItem inset onSelect={() => say('Workspace saved')}>
            Save workspace <DropdownMenuShortcut>{formatKeys('Ctrl+S')}</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem inset onSelect={() => say('Layout exported')}>
            Export layout
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem inset onSelect={() => say('Signed out')}>
            Log out
          </DropdownMenuItem>
        </>
      ),
    },
    {
      id: 'view',
      label: 'View',
      items: (
        <>
          {PLACES.map((p) => (
            <DropdownMenuCheckboxItem key={p.id} checked={p.id === place} onCheckedChange={() => onPlaceChange(p.id)}>
              {p.label} <DropdownMenuShortcut>{p.keys}</DropdownMenuShortcut>
            </DropdownMenuCheckboxItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked={expandedToolbar} onCheckedChange={(checked) => onExpandedToolbarChange?.(Boolean(checked))}>
            Expanded toolbar <DropdownMenuShortcut>{formatKeys('Ctrl+Shift+T')}</DropdownMenuShortcut>
          </DropdownMenuCheckboxItem>
          <DropdownMenuItem inset onSelect={onToggleScheme}>
            {scheme === 'dark' ? 'Light theme' : 'Dark theme'}
          </DropdownMenuItem>
          <DropdownMenuItem inset onSelect={() => say('Layout reset')}>
            Reset layout
          </DropdownMenuItem>
        </>
      ),
    },
    {
      id: 'trade',
      label: 'Trade',
      items: (
        <>
          <DropdownMenuItem inset onSelect={() => say('Buy ticket opened: EURUSD 2.00')}>
            Buy at market <DropdownMenuShortcut>F8</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem inset onSelect={() => say('Sell ticket opened: EURUSD 2.00')}>
            Sell at market <DropdownMenuShortcut>F9</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem inset onSelect={() => say('Working orders cancelled')}>
            Cancel working orders
          </DropdownMenuItem>
        </>
      ),
    },
    {
      id: 'tools',
      label: 'Tools',
      items: (
        <>
          <DropdownMenuCheckboxItem checked={muted} onCheckedChange={() => setMuted((m) => !m)}>
            Mute sounds
          </DropdownMenuCheckboxItem>
          <DropdownMenuItem inset onSelect={() => say('Gateway reconnected in 12 ms')}>
            Reconnect gateway <DropdownMenuShortcut>F12</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem inset onSelect={() => palette.setOpen(true)}>
            Commands <DropdownMenuShortcut>{formatKeys('Ctrl+K')}</DropdownMenuShortcut>
          </DropdownMenuItem>
        </>
      ),
    },
    {
      id: 'help',
      label: 'Help',
      items: (
        <>
          <DropdownMenuItem inset onSelect={() => onPlaceChange('playbook')}>
            Playbook
          </DropdownMenuItem>
          <DropdownMenuItem inset onSelect={() => say('Margin is up to date')}>
            Check for updates
          </DropdownMenuItem>
        </>
      ),
    },
  ]


  return (
    <ThemeShell
      frame={extendFrame(FRAME, { ...frame, nav: expandedToolbar ? 'keys' : 'tabs' })}
      pageHead={{ level: titleLevel }}
      brand={{ name: 'Margin', mark: <Icon name="candlestick" /> }}
      places={PLACES}
      place={place}
      onPlaceChange={(id) => onPlaceChange(id as MarginPlaceId)}
      menus={menus}
      menusLabel="Application menu"
      tools={
        <>
          {!expandedToolbar ? (
            <>
              <ToolbarButton label="Buy EURUSD" icon={<Icon name="trendUp" />} variant="quiet" onClick={() => say('Buy ticket opened: EURUSD 2.00')}>
                Buy
              </ToolbarButton>
              <ToolbarButton label="Sell EURUSD" icon={<Icon name="trendDown" />} variant="quiet" onClick={() => say('Sell ticket opened: EURUSD 2.00')}>
                Sell
              </ToolbarButton>
              <ToolbarSeparator />
            </>
          ) : null}
          <ToolbarButton
            label={expandedToolbar ? 'Flatten toolbar to tabs' : 'Expand icon toolbar'}
            icon={<Icon name={expandedToolbar ? 'chevronUp' : 'chevronDown'} />}
            pressed={expandedToolbar}
            variant="quiet"
            onClick={() => onExpandedToolbarChange?.(!expandedToolbar)}
          />
          <ToolbarButton label={scheme === 'dark' ? 'Switch to light' : 'Switch to dark'} icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />} variant="quiet" onClick={onToggleScheme} />
          <ToolbarButton label="Commands" icon={<Icon name="search" />} shortcut={formatKeys('Ctrl+K')} variant="quiet" onClick={() => palette.setOpen(true)} />
        </>
      }
      keys={
        <>
          <ToolbarButton label="Buy" layout="stacked" keepWord icon={<Icon name="trendUp" />} onClick={() => say('Buy ticket opened: EURUSD 2.00')}>
            Buy
          </ToolbarButton>
          <ToolbarButton label="Sell" layout="stacked" keepWord icon={<Icon name="trendDown" />} onClick={() => say('Sell ticket opened: EURUSD 2.00')}>
            Sell
          </ToolbarButton>
          <ToolbarButton label="Alerts" layout="stacked" keepWord icon={<Icon name="notifications" />} onClick={() => say('2 alerts armed')}>
            Alerts
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton label="Mute" layout="stacked" keepWord icon={<Icon name="mute" />} pressed={muted} onClick={() => setMuted((m) => !m)}>
            Mute
          </ToolbarButton>
          <ToolbarButton label="Reconnect" layout="stacked" keepWord icon={<Icon name="refresh" />} onClick={() => say('Gateway reconnected in 12 ms')}>
            Reconnect
          </ToolbarButton>
          <ToolbarButton label={scheme === 'dark' ? 'Light' : 'Dark'} layout="stacked" keepWord icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />} onClick={onToggleScheme}>
            {scheme === 'dark' ? 'Light' : 'Dark'}
          </ToolbarButton>
        </>
      }
      status={
        <StatusBar>
          {TAPE.map((q) => (
            <StatusCell key={q.symbol} mono>
              {q.symbol} {px(q.last)}
              <Text numeric tone={tone(q.change)}>
                {pct(q.change)}
              </Text>
            </StatusCell>
          ))}
        </StatusBar>
      }
      overlays={
        <>
          <CommandPalette />
          <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} />
        </>
      }
      footer={
        <StatusBar>
          <StatusCell tone="success">Connected</StatusCell>
          <StatusCell mono>Prime 01</StatusCell>
          <StatusCell mono>Equity 254,118.40</StatusCell>
          <StatusCell mono tone={dayPnl < 0 ? 'warning' : 'success'}>
            Day {money(dayPnl)}
          </StatusCell>
          <StatusCell mono>Margin 38%</StatusCell>
          <StatusCell>CPI in 28 min</StatusCell>
          <StatusCell mono>14:32:07 UTC</StatusCell>
          <StatusCell mono>12 ms</StatusCell>
        </StatusBar>
      }
      footerKeys={<KeyHints ids={['desk.terminal', 'desk.board', 'desk.strategy', 'desk.playbook', 'desk.journal', 'desk.buy', 'desk.sell', 'desk.reconnect']} />}
    >
      <PlaceTitle>{PLACES.find((p) => p.id === place)?.label}</PlaceTitle>
      {place === 'terminal' ? (
        <div className="h-full">
          <Dock label="Trading panels" components={DOCK_COMPONENTS} defaultLayout={layTerminal} groupActions={['float', 'maximize']} gap={4} />
        </div>
      ) : place === 'board' ? (
        <Board />
      ) : place === 'strategy' ? (
        <Strategy />
      ) : place === 'playbook' ? (
        <Playbook />
      ) : (
        <Journal />
      )}
    </ThemeShell>
  )
}

// The same desk on a phone is another app, not the workstation made narrow: four places a thumb reaches (markets as a
// list, one symbol's page, the portfolio, the rest), one action in the middle of the bar that opens the order as a
// sheet, and a single figure at the head of each screen.
type PhonePlace = 'markets' | 'symbol' | 'portfolio' | 'more'
type MorePage = 'signals' | 'board' | 'strategy' | 'playbook' | 'journal'

const CLASSES = [
  { id: 'all', label: 'All', has: (_: Quote) => true },
  { id: 'fx', label: 'FX', has: (q: Quote) => /^(EUR|GBP|USD|AUD)[A-Z]{3}$/.test(q.symbol) && !q.symbol.startsWith('USO') },
  { id: 'index', label: 'Indices', has: (q: Quote) => /\d/.test(q.symbol) },
  { id: 'crypto', label: 'Crypto', has: (q: Quote) => q.symbol.startsWith('BTC') || q.symbol.startsWith('ETH') },
  { id: 'commodity', label: 'Commodities', has: (q: Quote) => q.symbol === 'XAUUSD' || q.symbol === 'USOIL' },
] as const

const PHONE_PLACES: readonly ThemePlace[] = [
  { id: 'markets', label: 'Markets', icon: 'trend' },
  { id: 'symbol', label: 'Chart', icon: 'candlestick' },
  { id: 'portfolio', label: 'Portfolio', icon: 'wallet' },
  { id: 'more', label: 'More', icon: 'more' },
]

const MORE: readonly { id: MorePage; label: string; about: string; icon: IconName }[] = [
  { id: 'signals', label: 'Signals', about: '5 today, 1 needs you', icon: 'notifications' },
  { id: 'board', label: 'Board', about: 'Equity, exposure, risk limits', icon: 'stats' },
  { id: 'strategy', label: 'Strategy', about: 'Running: 1 step waits, 1 failed', icon: 'graph' },
  { id: 'playbook', label: 'Playbook', about: 'Momentum 15m', icon: 'library' },
  { id: 'journal', label: 'Journal', about: 'Tuesday, London session', icon: 'notebook' },
]

function PhoneBoard() {
  return (
    <Column gap="md" pad="md">
      <Metric variant="plain" size="lg" label="Equity" value="254,118.40" delta={{ value: '+2.4% this week', direction: 'up' }} />
      <ItemGroup title="Equity vs benchmark" variant="raised">
        <LineChart aria-label="Equity against the benchmark this week" data={EQUITY} xKey="day" height={180} yDomain="auto" series={[{ key: 'equity', label: 'Equity (K)' }, { key: 'benchmark', label: 'Benchmark (K)', dashed: true }]} />
      </ItemGroup>
      <ItemGroup title="Exposure" variant="raised">
        <PieChart aria-label="Exposure by asset class" data={EXPOSURE} donut centerValue="1.8×" centerLabel="Leverage" height={200} formatValue={(v) => `${v}%`} />
      </ItemGroup>
      <ItemGroup title="Risk limits" variant="raised">
        <ItemList aria-label="Risk limits" divided>
          <ItemRow title="Daily loss" meta={{ value: '0.6%', total: '2.0%' }} />
          <ItemRow title="Margin used" meta={{ value: '38%' }} />
          <ItemRow title="Open risk" meta={{ value: '1.42%' }} />
        </ItemList>
      </ItemGroup>
    </Column>
  )
}

function Phone({
  frame,
  marginPlace,
  onMarginPlaceChange,
}: {
  frame?: Partial<FrameDef> | undefined
  marginPlace?: MarginPlaceId | undefined
  onMarginPlaceChange?: ((place: MarginPlaceId) => void) | undefined
}) {
  const [place, setPlace] = React.useState<PhonePlace>(() =>
    marginPlace && marginPlace !== 'terminal' ? 'more' : 'markets',
  )
  const [symbol, setSymbol] = useExampleState('symbol', 'EURUSD')
  const [group, setGroup] = useExampleState<(typeof CLASSES)[number]['id']>('group', 'all')
  const [range, setRange] = useExampleState('range', '1D')
  const [more, setMore] = React.useState<MorePage | null>(() =>
    marginPlace && marginPlace !== 'terminal' ? marginPlace : null,
  )

  React.useEffect(() => {
    if (!marginPlace) return
    if (marginPlace === 'terminal') {
      setPlace('markets')
      setMore(null)
    } else {
      setPlace('more')
      setMore(marginPlace)
    }
  }, [marginPlace])

  const titleLevel = useTitleLevel()
  const [ticket, setTicket] = React.useState(false)
  const [side, setSide] = useExampleState('side', 'buy')
  const [size, setSize] = useExampleState('size', 2)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const quote = QUOTES.find((q) => q.symbol === symbol) ?? QUOTES[0]!
  const order = `${size.toFixed(2)} ${quote.symbol}`
  // Half a percent from the price: the stop on the losing side of the order, the target on the other.
  const distance = quote.last * (side === 'buy' ? 0.005 : -0.005)
  const shown = QUOTES.filter(CLASSES.find((c) => c.id === group)!.has)
  const dayPnl = POSITIONS.reduce((sum, p) => sum + p.pnl, 0)
  const page = more ? MORE.find((m) => m.id === more)! : null

  return (
    <ThemeShell
      frame={extendFrame(FRAME, frame ?? {})}
      brand="Margin"
      places={PHONE_PLACES}
      place={place}
      onPlaceChange={(id) => {
        setMore(null)
        setPlace(id as PhonePlace)
        if (id === 'markets') onMarginPlaceChange?.('terminal')
      }}
      swipePlaces={false}
      bottomAction={{ label: 'New order', icon: <Icon name="plus" />, onClick: () => setTicket(true), expanded: ticket }}
      pageHead={{
        level: titleLevel,
        ...(place === 'markets'
          ? {
              title: 'Markets',
              description: 'London open · CPI in 28 min',
              children: <ChipStrip aria-label="Asset class" items={CLASSES.map((c) => ({ value: c.id, label: c.label, pressed: c.id === group }))} onToggle={(v) => setGroup(v as typeof group)} />,
            }
          : place === 'symbol'
            ? { title: quote.symbol, description: quote.name }
            : place === 'portfolio'
              ? { title: 'Portfolio', description: 'Prime 01 · connected' }
              : page
                ? { title: page.label, start: <Button variant="ghost" size="icon-sm" aria-label="Back to More" onClick={() => setMore(null)}><Icon name="back" /></Button> }
                : { title: 'More' }),
      }}
      overlays={
        <>
          <Sheet open={ticket} onOpenChange={(open) => setTicket(open)}>
            <SheetContent side="bottom">
              <SheetHeader>
                <SheetTitle>New order</SheetTitle>
                <SheetDescription>
                  {quote.symbol} at {px(quote.last)}
                </SheetDescription>
              </SheetHeader>
              <SheetBody>
                <Column gap="md" pad="md">
                  <ToggleGroup aria-label="Side" value={side} onValueChange={(v) => setSide(v)} fill>
                    <ToggleGroupItem value="buy">Buy {px(quote.ask)}</ToggleGroupItem>
                    <ToggleGroupItem value="sell">Sell {px(quote.bid)}</ToggleGroupItem>
                  </ToggleGroup>
                  <FormField label="Size" help="In lots">
                    <NumberField min={0.5} max={10} step={0.5} value={size} onValueChange={setSize} />
                  </FormField>
                  <DescriptionList
                    values="end"
                    items={[
                      { name: 'Stop', value: px(quote.last - distance), code: true },
                      { name: 'Target', value: px(quote.last + distance), code: true },
                      { name: 'Risk', value: `${(size * 0.24).toFixed(2)}% of equity` },
                    ]}
                  />
                  <SlideToConfirm
                    variant={side === 'sell' ? 'destructive' : 'default'}
                    label={`Slide to ${side === 'buy' ? 'buy' : 'sell'} ${order}`}
                    confirmedLabel="Order sent"
                    onConfirm={async () => {
                      await new Promise((resolve) => setTimeout(resolve, 350))
                      setTicket(false)
                      setNotices([{ id: `${Date.now()}`, text: `${side === 'buy' ? 'Bought' : 'Sold'} ${order}` }])
                    }}
                  />
                </Column>
              </SheetBody>
            </SheetContent>
          </Sheet>
          <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} />
        </>
      }
    >
      {place === 'markets' ? (
        <ItemList aria-label="Markets" divided>
          {shown.map((q) => (
            <ItemRow
              key={q.symbol}
              title={<Text mono>{q.symbol}</Text>}
              description={q.name}
              wrapDescription
              end={<Sparkline values={q.trend} label={`${q.symbol} today`} tone={q.change < 0 ? 'danger' : 'success'} height={24} width={56} />}
              meta={{ value: px(q.last), total: <Text numeric tone={tone(q.change)}>{pct(q.change)}</Text> }}
              onClick={() => {
                setSymbol(q.symbol)
                setPlace('symbol')
              }}
            />
          ))}
        </ItemList>
      ) : place === 'symbol' ? (
        <Column gap="md" pad="md">
          <Metric variant="plain" size="lg" label={`Last · spread ${(quote.ask - quote.bid).toFixed(quote.last < 10 ? 4 : 2)}`} value={px(quote.last)} delta={{ value: `${pct(quote.change)} today`, direction: quote.change < 0 ? 'down' : 'up' }} />
          <ToggleGroup aria-label="Range" value={range} onValueChange={setRange} fill>
            {['1H', '1D', '1W', '1M', '1Y'].map((r) => (
              <ToggleGroupItem key={r} value={r}>
                {r}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <LineChart aria-label={`${quote.symbol} price`} data={PRICE} xKey="t" height={240} area yDomain={[1.079, 1.085]} xTickCount={4} series={[{ key: 'price', label: 'Price' }]} formatAxis={(v) => v.toFixed(3)} formatValue={(v) => v.toFixed(4)} referenceLines={[{ value: 1.0811, label: 'Entry' }]} showLegend={false} />
          <ItemGroup title="Your position" variant="raised">
            <ItemList aria-label="Your position" divided>
              <ItemRow title="Long 2.00" description="Entry 1.0811 · stop 1.0790" meta={{ value: <Text numeric tone="success">+620.00</Text> }} />
            </ItemList>
          </ItemGroup>
          <ItemGroup title="Signals" variant="raised">
            <ItemList aria-label="Signals on this symbol" divided>
              <ItemRow title="Breakout above 1.0840" description="Momentum 15m · confidence 0.81" leading={<Icon name="trendUp" />} meta="14:31" />
            </ItemList>
          </ItemGroup>
        </Column>
      ) : place === 'portfolio' ? (
        <Column gap="md" pad="md">
          <Metric variant="plain" size="lg" label="Today" value={money(dayPnl)} delta={{ value: 'Equity 254,118.40 · margin 38%', direction: dayPnl < 0 ? 'down' : 'up' }} />
          <ItemGroup title="Positions" count={POSITIONS.length} variant="raised">
            <ItemList aria-label="Positions" divided>
              {POSITIONS.map((p) => (
                <ItemRow key={p.id} title={<Text mono>{p.symbol}</Text>} description={`${p.side} ${p.size} · entry ${px(p.entry)}`} meta={{ value: <Text numeric tone={tone(p.pnl)}>{money(p.pnl)}</Text> }} onClick={() => { setSymbol(p.symbol); setPlace('symbol') }} />
              ))}
            </ItemList>
          </ItemGroup>
          <ItemGroup title="Working orders" count={ORDERS.filter((o) => o.state === 'Working').length} variant="raised">
            <ItemList aria-label="Working orders" divided>
              {ORDERS.filter((o) => o.state === 'Working').map((o) => (
                <ItemRow key={o.id} title={<Text mono>{o.symbol}</Text>} description={`${o.side} ${o.type.toLowerCase()} ${o.size}`} meta={{ value: o.price }} />
              ))}
            </ItemList>
          </ItemGroup>
        </Column>
      ) : more === 'signals' ? (
        <ItemList aria-label="Signals" divided>
          {SIGNALS.map((sig) => (
            <ItemRow key={sig.id} title={sig.title} description={sig.about} leading={<Icon name={sig.icon} />} meta={sig.when} />
          ))}
        </ItemList>
      ) : more === 'board' ? (
        <PhoneBoard />
      ) : more === 'strategy' ? (
        <ItemList aria-label="Steps of the strategy" divided>
          {FLOW_NODES.map((n) => (
            <ItemRow key={n.id} title={n.label} description={n.detail} leading={n.icon ? <Icon name={n.icon} /> : undefined} end={n.state ? <Badge tone={n.state === 'failed' ? 'danger' : n.state === 'waiting' ? 'warning' : n.state === 'running' ? 'spot' : 'success'}>{n.state}</Badge> : undefined} />
          ))}
        </ItemList>
      ) : more === 'playbook' ? (
        <Playbook />
      ) : more === 'journal' ? (
        <Journal />
      ) : (
        <ItemList aria-label="More" divided>
          {MORE.map((m) => (
            <ItemRow
              key={m.id}
              title={m.label}
              description={m.about}
              leading={<Icon name={m.icon} />}
              onClick={() => {
                setMore(m.id)
                if (m.id !== 'signals') onMarginPlaceChange?.(m.id)
              }}
            />
          ))}
        </ItemList>
      )}
    </ThemeShell>
  )
}

export function MarginDemo({
  scheme,
  onToggleScheme,
  place,
  onPlaceChange,
  frame,
  phone = false,
  expandedToolbar,
  onExpandedToolbarChange,
  keysIn,
}: {
  scheme: ThemeScheme
  onToggleScheme: () => void
  place?: MarginPlaceId
  onPlaceChange?: (place: MarginPlaceId) => void
  frame?: Partial<FrameDef>
  phone?: boolean
  expandedToolbar?: boolean
  onExpandedToolbarChange?: (expanded: boolean) => void
  keysIn?: string
}) {
  const [own, setOwn] = React.useState<MarginPlaceId>('terminal')
  const [ownExpanded, setOwnExpanded] = useExampleState('ownExpanded', false)
  const isExpanded = expandedToolbar ?? ownExpanded
  const setExpanded = onExpandedToolbarChange ?? setOwnExpanded
  const activePlace = place ?? own
  const setActivePlace = onPlaceChange ?? setOwn
  return (
    <WordsProvider words={DEFAULT_WORDS} locale="en-US">
      <CommandsProvider keysIn={keysIn}>
        {phone ? (
          <Phone
            frame={frame}
            marginPlace={activePlace}
            onMarginPlaceChange={setActivePlace}
          />
        ) : (
          <Workstation
            scheme={scheme}
            onToggleScheme={onToggleScheme}
            place={activePlace}
            onPlaceChange={setActivePlace}
            frame={frame}
            expandedToolbar={isExpanded}
            onExpandedToolbarChange={setExpanded}
          />
        )}
      </CommandsProvider>
    </WordsProvider>
  )
}
