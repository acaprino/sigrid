// Live comparison preview for style directions (`kinetic` = Phazly Calm ported as-is into Dreamdiver/Sigrid).
// Every screen inside the Dreamdiver device frame is composed exclusively from Sigrid/Dreamdiver primitives, components
// and layout parts — no custom app stylesheets or bespoke controls — reproducing Phazly 61cc37d's Home, Diario,
// Statistiche, Profilo and Quick-Add Sheet live at 390×844 (including live side-by-side against real Phazly 61cc37d).
import './run.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import {
  applyDirection,
  applyTheme,
  colorTheme,
  DREAMDIVER_ICONS,
  IconProvider,
  ITALIAN_WORDS,
  MotionProvider,
  PortalContainerProvider,
  WordsProvider,
  type DirectionId,
  type ThemeScheme,
} from '../src/index'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS } from '../src/icons-neotokyo'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Cell,
  Checkbox,
  Cluster,
  Column,
  Heading,
  Icon,
  Page,
  Progress,
  ProgressRing,
  ScrollArea,
  Section,
  Separator,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Spacer,
  Split,
  Switch,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '../src/primitives'
import { ChipStrip, DayStrip, ItemList, ItemRow, SettingRow, Sparkline, type DayStripItem } from '../src/components'
import { AppShell, BottomTab, BottomTabs, DirectionShell, PageHead, SidebarAccount } from '../src/layout'
import { useSwipePages } from '../src/internal/swipe-pages'
import { BarChart } from '../src/chart'
import { CleanDemo, OFFICE_SEEDS } from './clean-demo'
import { DreamdiverDemo, SUITE_SEEDS } from './dreamdiver-demo'
import { DeskDemo, DESK_SEEDS, type DeskPlaceId } from './desk-demo'

type Choice = DirectionId | 'base'
type LabMode = 'dreamdiver' | 'clean' | 'kinetic' | 'desk'
type ViewMode = 'pair-responsive' | 'pair-phazly' | 'desktop' | 'single' | 'pair-scheme' | 'pair-base'
type DreamdiverView = 'pair-responsive' | 'desktop' | 'mobile' | 'pair-scheme' | 'pair-base'
type CleanView = 'pair-responsive' | 'desktop' | 'mobile' | 'pair-scheme' | 'pair-dreamdiver'
type DeskView = 'pair-responsive' | 'desktop' | 'mobile' | 'pair-scheme'
type TabId = 'home' | 'diario' | 'stats' | 'profile'
type CleanPlaceId = 'overview' | 'records' | 'mail' | 'settings'
type DdViewId = 'items' | 'overview' | 'notices' | 'new'

const PHAZLY_SCREEN_FOR: Record<TabId, string> = {
  home: 'ScreenHome',
  diario: 'ScreenDiario',
  stats: 'ScreenStats',
  profile: 'ScreenSettings',
}

const SEEDS = [
  { id: 'nitro', label: 'Nitro (Phazly)', color: '#d14500' },
  { id: 'ocean', label: 'Ocean', color: '#0284c7' },
  { id: 'emerald', label: 'Emerald', color: '#059669' },
  { id: 'berry', label: 'Berry', color: '#9333ea' },
  { id: 'teal', label: 'Teal', color: '#00857a' },
] as const

const WEEK_DAYS: readonly DayStripItem[] = [
  { value: 'mon', label: 'lun', day: '7', dot: 'success', name: 'Lunedì 7 dicembre, in target' },
  { value: 'tue', label: 'mar', day: '8', dot: 'success', name: 'Martedì 8 dicembre, in target' },
  { value: 'wed', label: 'mer', day: '9', dot: 'success', name: 'Mercoledì 9 dicembre, in target' },
  { value: 'thu', label: 'gio', day: '10', today: true, dot: 'accent', name: 'Giovedì 10 dicembre, oggi' },
  { value: 'fri', label: 'ven', day: '11', future: true, dot: 'muted', name: 'Venerdì 11 dicembre' },
  { value: 'sat', label: 'sab', day: '12', future: true, dot: 'muted', name: 'Sabato 12 dicembre' },
  { value: 'sun', label: 'dom', day: '13', future: true, dot: 'muted', name: 'Domenica 13 dicembre' },
]

const DAY_TOTALS: Record<string, { consumed: number; target: number; p: number; c: number; f: number; fi: number }> = {
  mon: { consumed: 2180, target: 2209, p: 145, c: 235, f: 70, fi: 30 },
  tue: { consumed: 2110, target: 2209, p: 148, c: 224, f: 68, fi: 31 },
  wed: { consumed: 2145, target: 2209, p: 142, c: 230, f: 72, fi: 29 },
  thu: { consumed: 756, target: 2209, p: 51, c: 81, f: 26, fi: 8 },
  fri: { consumed: 0, target: 2209, p: 0, c: 0, f: 0, fi: 0 },
  sat: { consumed: 0, target: 2209, p: 0, c: 0, f: 0, fi: 0 },
  sun: { consumed: 0, target: 2209, p: 0, c: 0, f: 0, fi: 0 },
}

const WEEKLY_KCAL = [
  { day: 'Lun', kcal: 2180 },
  { day: 'Mar', kcal: 2110 },
  { day: 'Mer', kcal: 2145 },
  { day: 'Gio', kcal: 756 },
  { day: 'Ven', kcal: 0 },
  { day: 'Sab', kcal: 0 },
  { day: 'Dom', kcal: 0 },
]

const WEIGHT_SERIES = [82.7, 82.4, 82.0, 82.2, 81.9, 82.0, 81.6, 81.7, 81.3, 81.5, 81.1, 81.2, 80.9, 81.0, 80.7, 80.8, 80.5, 80.6]

const fmtInt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')

const ICON_PACK_FOR = {
  base: DREAMDIVER_ICONS,
  dreamdiver: DREAMDIVER_ICONS,
  clean: LUCIDE_ICONS,
  kinetic: PHOSPHOR_ICONS,
  neotokyo: NEOTOKYO_ICONS,
  desk: LUCIDE_ICONS,
} as const

function applyLook(el: HTMLElement, choice: Choice, scheme: ThemeScheme, color: string) {
  if (choice === 'base') {
    applyDirection(el, null)
    applyTheme(el, { theme: colorTheme({ id: 'base', label: 'Base', color }), scheme })
    return
  }
  applyDirection(el, choice, { scheme, color })
}

type PhazlyAppProps = {
  tab: TabId
  onTabChange: (tab: TabId) => void
  onOpenQuickAdd: () => void
  quickAddOpen: boolean
  desktop?: boolean
}

function PhazlyInDreamdiver({ tab, onTabChange, onOpenQuickAdd, quickAddOpen, desktop = false }: PhazlyAppProps) {
  const [selectedDay, setSelectedDay] = React.useState('thu')
  const [period, setPeriod] = React.useState<'day' | 'week' | 'month' | 'year'>('week')
  const [profileSection, setProfileSection] = React.useState('essentials')
  const [phase, setPhase] = React.useState('definizione')
  const [supps, setSupps] = React.useState({ creatina: true, vitd: true, magnesio: false })
  const [prefs, setPrefs] = React.useState({ reminders: true, rebalance: true, smartTips: false })
  const heroMacrosRef = React.useRef<HTMLDivElement | null>(null)
  const mobileSwipe = useSwipePages({
    ids: ['home', 'diario', 'stats', 'profile'] as const,
    value: tab,
    onValueChange: onTabChange,
    animated: true,
    disabled: desktop,
  })
  const handleRefresh = React.useCallback(async () => {
    await new Promise((resolve) => setTimeout(resolve, 450))
  }, [])

  const day = DAY_TOTALS[selectedDay] ?? DAY_TOTALS.thu!
  const remaining = Math.max(0, day.target - day.consumed)

  const stickyMacros = (
    <div className="grid w-full grid-cols-5 gap-1.5 text-center">
      {[
        { label: 'Kcal', value: day.consumed, target: day.target, color: undefined },
        { label: 'P', value: day.p, target: 148, color: 'coral' },
        { label: 'C', value: day.c, target: 241, color: 'amber' },
        { label: 'G', value: day.f, target: 73, color: 'blue' },
        { label: 'F', value: day.fi, target: 32, color: 'teal' },
      ].map((m) => (
        <Column key={m.label} align="center" gap="xs">
          <Text variant="caption" numeric truncate>
            {m.label} {m.value}
          </Text>
          <Progress size="sm" value={m.value} max={m.target} color={m.color} aria-label={m.label} />
        </Column>
      ))}
    </div>
  )

  const head =
    tab === 'home' ? (
      <PageHead
        title="Buon pomeriggio, Marco"
        description="Giovedì 10 dicembre · È ora di pranzo"
        collapse={48}
        stickySource={heroMacrosRef}
        stickyBar={stickyMacros}
        stickyBarLabel="Torna al riepilogo calorie"
        end={
          <Button variant="ghost" size="icon" aria-label="Personalizza la home">
            <Icon name="sliders" />
          </Button>
        }
      />
    ) : tab === 'diario' ? (
      <PageHead
        title="Diario"
        description="Dicembre 2026"
        collapse={48}
        end={
          <Button variant="outline" size="sm" shape="pill">
            Piano
          </Button>
        }
      >
        <DayStrip aria-label="Giorni della settimana" items={WEEK_DAYS} value={selectedDay} onValueChange={setSelectedDay} />
      </PageHead>
    ) : tab === 'stats' ? (
      <PageHead
        title="Statistiche"
        collapse={48}
        end={
          <ToggleGroup aria-label="Periodo" value={period} onValueChange={setPeriod}>
            <ToggleGroupItem value="day">Giorno</ToggleGroupItem>
            <ToggleGroupItem value="week">Sett.</ToggleGroupItem>
            <ToggleGroupItem value="month">Mese</ToggleGroupItem>
            <ToggleGroupItem value="year">Anno</ToggleGroupItem>
          </ToggleGroup>
        }
      />
    ) : undefined

  const homePrimary = (
    <Column gap="lg">
      {desktop ? (
        <Split>
          <Column gap="xs">
            <Heading size="page" level={1}>Buon pomeriggio, Marco</Heading>
            <Text variant="note">Giovedì 10 dicembre · È ora di pranzo</Text>
          </Column>
          <Button variant="ghost" size="icon" aria-label="Personalizza la home">
            <Icon name="sliders" />
          </Button>
        </Split>
      ) : null}
      {/* Hero raised white 20px card: thin ring with tip dot + 4 macro columns + smart tip */}
      <Card gap="lg">
        <Column align="center" gap="lg">
          <ProgressRing
            size="lg"
            value={day.consumed}
            max={day.target}
            aria-label={`${day.consumed} di ${day.target} calorie`}
            caption="kcal rimaste"
          >
            {fmtInt(remaining)}
          </ProgressRing>

          <div ref={heroMacrosRef} className="grid w-full grid-cols-4 gap-2 text-center">
            {[
              { label: 'Proteine', value: 51, target: 148, color: 'coral' },
              { label: 'Carbo', value: 81, target: 241, color: 'amber' },
              { label: 'Grassi', value: 26, target: 73, color: 'blue' },
              { label: 'Fibre', value: 8, target: 32, color: 'teal' },
            ].map((m) => (
              <Column key={m.label} align="center" gap="xs">
                <Text numeric variant="strong">
                  {m.value}
                  <Text variant="muted">/{m.target}</Text>
                </Text>
                <Text variant="caption" truncate>
                  {m.label}
                </Text>
                <Progress size="sm" value={m.value} max={m.target} color={m.color} aria-label={m.label} />
              </Column>
            ))}
          </div>

          <Text variant="note">
            Ottimo ritmo: la cena chiude la giornata con le proteine che mancano.
          </Text>
        </Column>
      </Card>

      {/* Percorso / giorno di riposo: flat section matching Phazly Home */}
      <Column gap="md">
        <Split>
          <Column gap="xs">
            <Heading size="card" level={2}>Giorno di riposo</Heading>
            <Text variant="note">Definizione · sett. 5 di 12</Text>
          </Column>
          <Button variant="ghost" size="sm" onClick={() => onTabChange('stats')}>
            <Icon name="trend" />
            Andamento
          </Button>
        </Split>

        <Cluster gap="sm">
          <Button variant="outline" size="sm" shape="pill">Mi alleno oggi</Button>
          <Button variant="outline" size="sm" shape="pill">Anticipa una sessione</Button>
        </Cluster>

        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" onClick={() => onTabChange('diario')}>
            <Icon name="clipboardList" />
            Apri il piano
          </Button>
          <Button variant="outline">
            <Icon name="cart" />
            Spesa
          </Button>
        </div>
      </Column>
    </Column>
  )

  const homeRail = (
    <Column gap="lg">
      {/* Piano alimentare: raised 20px card */}
      <Card title="Piano alimentare" end="2 di 4 registrati" gap="sm">
        <ItemList aria-label="Pasti di oggi" divided flush>
          <ItemRow
            title="Colazione"
            description="Yogurt greco, avena e mirtilli"
            leading={<Text variant="note" numeric>08:00</Text>}
            meta="476 kcal"
            done
            onClick={() => {}}
          />
          <ItemRow
            title="Pranzo"
            description="Pasta integrale con pollo e zucchine"
            leading={<Text variant="note" numeric>13:00</Text>}
            meta="667 kcal"
            current
            onClick={() => {}}
          />
          <ItemRow
            title="Spuntino"
            description="Mandorle tostate e mela"
            leading={<Text variant="note" numeric>16:30</Text>}
            meta="280 kcal"
            done
            onClick={() => {}}
          />
          <ItemRow
            title="Cena"
            description="Calamari alla piastra con patate"
            leading={<Text variant="note" numeric>20:00</Text>}
            meta="786 kcal"
            onClick={() => {}}
          />
        </ItemList>
      </Card>

      {/* Integratori: raised 20px card with round graphite checks */}
      <Card
        title="Integratori"
        end={`${Object.values(supps).filter(Boolean).length} di 3`}
        gap="sm"
      >
        <ItemList aria-label="Integratori di oggi" divided flush>
          <ItemRow
            title="Creatina monoidrato"
            description="Dopo colazione"
            meta="5 g"
            done={supps.creatina}
            control={
              <Checkbox
                checked={supps.creatina}
                onCheckedChange={(v) => setSupps((s) => ({ ...s, creatina: v === true }))}
                aria-label="Creatina monoidrato"
              />
            }
            onClick={() => setSupps((s) => ({ ...s, creatina: !s.creatina }))}
          />
          <ItemRow
            title="Vitamina D3"
            description="Al pasto principale"
            meta="2000 UI"
            done={supps.vitd}
            control={
              <Checkbox
                checked={supps.vitd}
                onCheckedChange={(v) => setSupps((s) => ({ ...s, vitd: v === true }))}
                aria-label="Vitamina D3"
              />
            }
            onClick={() => setSupps((s) => ({ ...s, vitd: !s.vitd }))}
          />
          <ItemRow
            title="Magnesio bisglicinato"
            description="Prima di dormire"
            meta="300 mg"
            done={supps.magnesio}
            control={
              <Checkbox
                checked={supps.magnesio}
                onCheckedChange={(v) => setSupps((s) => ({ ...s, magnesio: v === true }))}
                aria-label="Magnesio bisglicinato"
              />
            }
            onClick={() => setSupps((s) => ({ ...s, magnesio: !s.magnesio }))}
          />
        </ItemList>
      </Card>
    </Column>
  )

  const body = (
    <>
      {tab === 'home' ? (
        <Page>
          {desktop ? (
            <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6">
              {homePrimary}
              {homeRail}
            </div>
          ) : (
            <>
              {homePrimary}
              {homeRail}
            </>
          )}
        </Page>
      ) : null}

      {tab === 'diario' ? (
        <Page>
          <div className={desktop ? 'grid grid-cols-[320px_minmax(0,1fr)] items-start gap-8' : 'flex flex-col gap-4'}>
            <Column gap="lg">
              {desktop ? (
                <>
                  <Split>
                    <Column gap="xs">
                      <Heading size="page" level={1}>Diario</Heading>
                      <Text variant="note">Dicembre 2026</Text>
                    </Column>
                    <Button variant="outline" size="sm" shape="pill">Piano</Button>
                  </Split>
                  <DayStrip aria-label="Giorni della settimana" items={WEEK_DAYS} value={selectedDay} onValueChange={setSelectedDay} />
                </>
              ) : null}
              {/* Compact day summary: 98px ring + 2x2 value-over-label macros with 3px square bars */}
              <Cluster wrap={false} gap="lg" align="center">
                <ProgressRing
                  size="md"
                  value={day.consumed}
                  max={day.target}
                  aria-label={`${day.consumed} di ${day.target} kcal`}
                  caption={`di ${fmtInt(day.target)}`}
                >
                  {fmtInt(day.consumed)}
                </ProgressRing>
                <Cell grow>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    {[
                      { label: 'Proteine', value: day.p, target: 148, color: 'coral' },
                      { label: 'Carbo', value: day.c, target: 241, color: 'amber' },
                      { label: 'Grassi', value: day.f, target: 73, color: 'blue' },
                      { label: 'Fibre', value: day.fi, target: 32, color: 'teal' },
                    ].map((m) => (
                      <Column key={m.label} gap="xs">
                        <Text numeric variant="strong">
                          {m.value}
                          <Text variant="muted">/{m.target}</Text>
                        </Text>
                        <Text variant="caption">{m.label}</Text>
                        <Progress size="sm" value={m.value} max={m.target} color={m.color} aria-label={m.label} />
                      </Column>
                    ))}
                  </div>
                </Cell>
              </Cluster>
            </Column>

            <Column gap="md">
              {/* Flat hairline meal sections (Card variant="section") matching CalmMealLog */}
              <Card variant="section" gap="xs">
                <ItemList aria-label="Pasti del diario" divided flush>
                  <ItemRow
                    title="Colazione"
                    description="08:00 · 1 alimento"
                    meta={{ value: '476', total: '/ 476 kcal' }}
                    actions={
                      <Button variant="outline" size="icon" aria-label="Aggiungi a colazione" onClick={onOpenQuickAdd}>
                        <Icon name="plus" />
                      </Button>
                    }
                    onClick={() => {}}
                  />
                  <ItemRow
                    title="Pranzo"
                    description="Adesso · 13:00 · Dal piano: Pasta..."
                    current
                    meta={{ value: '0', total: '/ 667 kcal', empty: true }}
                    actions={
                      <>
                        <Button variant="outline" size="icon" aria-label="Ho seguito il piano per pranzo">
                          <Icon name="check" />
                        </Button>
                        <Button variant="outline" size="icon" aria-label="Aggiungi a pranzo" onClick={onOpenQuickAdd}>
                          <Icon name="plus" />
                        </Button>
                      </>
                    }
                    onClick={() => {}}
                  />
                  <ItemRow
                    title="Spuntino"
                    description="16:30 · 1 alimento"
                    meta={{ value: '280', total: '/ 280 kcal' }}
                    actions={
                      <Button variant="outline" size="icon" aria-label="Aggiungi a spuntino" onClick={onOpenQuickAdd}>
                        <Icon name="plus" />
                      </Button>
                    }
                    onClick={() => {}}
                  />
                  <ItemRow
                    title="Cena"
                    description="20:00 · Dal piano: Calamari..."
                    meta={{ value: '0', total: '/ 786 kcal', empty: true }}
                    actions={
                      <>
                        <Button variant="outline" size="icon" aria-label="Ho seguito il piano per cena">
                          <Icon name="check" />
                        </Button>
                        <Button variant="outline" size="icon" aria-label="Aggiungi a cena" onClick={onOpenQuickAdd}>
                          <Icon name="plus" />
                        </Button>
                      </>
                    }
                    onClick={() => {}}
                  />
                </ItemList>
              </Card>

              <Column gap="sm">
                <Text variant="caption">Dai tuoi recenti</Text>
                <ChipStrip
                  aria-label="Alimenti recenti"
                  items={[
                    { value: 'yogurt', label: 'Yogurt greco con mango e mandorle', pressed: false },
                    { value: 'uova', label: 'Uova con pane di segale', pressed: false },
                    { value: 'pollo', label: 'Pollo alla piastra', pressed: false },
                  ]}
                  onToggle={() => onOpenQuickAdd()}
                />
              </Column>
            </Column>
          </div>
        </Page>
      ) : null}

      {tab === 'stats' ? (
        <Page>
          {desktop ? (
            <Split>
              <Heading size="page" level={1}>Statistiche</Heading>
              <ToggleGroup aria-label="Periodo" value={period} onValueChange={setPeriod}>
                <ToggleGroupItem value="day">Giorno</ToggleGroupItem>
                <ToggleGroupItem value="week">Sett.</ToggleGroupItem>
                <ToggleGroupItem value="month">Mese</ToggleGroupItem>
                <ToggleGroupItem value="year">Anno</ToggleGroupItem>
              </ToggleGroup>
            </Split>
          ) : null}

          <div className={desktop ? 'grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-6' : 'flex flex-col gap-4'}>
            <Column gap="md">
              {/* BodyProgressOverview: flat metrics + accent sparkline + outline action buttons */}
              <Section title="Progressi del tuo percorso" end={<Text variant="note">Dall&apos;inizio della fase</Text>} gap="md">
                <div className="grid grid-cols-3 gap-3">
                  <Column gap="xs">
                    <Text variant="caption">Peso</Text>
                    <Heading size="page" level={3}>80,6 <Text variant="note">kg</Text></Heading>
                  </Column>
                  <Column gap="xs">
                    <Text variant="caption">Massa grassa</Text>
                    <Heading size="page" level={3}>14,9 <Text variant="note">%</Text></Heading>
                  </Column>
                  <Column gap="xs">
                    <Text variant="caption">Variazione peso</Text>
                    <Heading size="page" level={3}>-2,1 <Text variant="note">kg</Text></Heading>
                  </Column>
                </div>

                <Sparkline values={WEIGHT_SERIES} label="Andamento peso" tone="accent" area highlightLast height={64} />

                <Split>
                  <Text variant="caption">nov · 82,7 kg</Text>
                  <Text variant="strong">dic · 80,6 kg</Text>
                </Split>

                <Cluster gap="sm">
                  <Button variant="outline" size="sm" shape="pill">Registra progressi</Button>
                  <Button variant="outline" size="sm" shape="pill">Rivedi obiettivo</Button>
                </Cluster>
              </Section>

              {/* Week navigator & KPI strip (inline on mobile; KPI card moves into right Bento column on desktop) */}
              <Separator />
              <Split>
                <Button variant="ghost" size="icon-sm" aria-label="Settimana precedente">
                  <Icon name="back" />
                </Button>
                <Text variant="note">7–13 dicembre</Text>
                <Button variant="ghost" size="icon-sm" aria-label="Settimana successiva">
                  <Icon name="chevron" />
                </Button>
              </Split>

              {!desktop ? (
                <>
                  <Separator />
                  <div className="grid grid-cols-3 divide-x divide-line py-1.5 text-center">
                    <Column align="center" gap="xs">
                      <Heading size="page" level={2}>28</Heading>
                      <Text variant="caption">Giorni streak</Text>
                    </Column>
                    <Column align="center" gap="xs">
                      <Heading size="page" level={2}>1.840</Heading>
                      <Text variant="caption">Media kcal</Text>
                    </Column>
                    <Column align="center" gap="xs">
                      <Heading size="page" level={2}>50%</Heading>
                      <Text variant="caption">Aderenza</Text>
                    </Column>
                  </div>
                  <Separator />
                </>
              ) : null}

              {/* Solid flat square-top BarChart */}
              <Section title="Calorie giornaliere" end={<Text variant="note">Target 2.209 kcal</Text>} gap="sm">
                <BarChart
                  aria-label="Calorie giornaliere della settimana"
                  data={WEEKLY_KCAL}
                  xKey="day"
                  series={[{ key: 'kcal', label: 'Calorie' }]}
                  referenceLines={[{ value: 2209, label: '' }]}
                  height={165}
                  showLegend={false}
                />
              </Section>
            </Column>

            <Column gap="lg">
              {desktop ? (
                <Card title="Riepilogo settimana" end="7–13 dic" gap="md">
                  <div className="grid grid-cols-3 divide-x divide-line py-1 text-center">
                    <Column align="center" gap="xs">
                      <Heading size="page" level={2}>28</Heading>
                      <Text variant="caption">Giorni streak</Text>
                    </Column>
                    <Column align="center" gap="xs">
                      <Heading size="page" level={2}>1.840</Heading>
                      <Text variant="caption">Media kcal</Text>
                    </Column>
                    <Column align="center" gap="xs">
                      <Heading size="page" level={2}>50%</Heading>
                      <Text variant="caption">Aderenza</Text>
                    </Column>
                  </div>
                </Card>
              ) : null}

              <Card variant={desktop ? 'raised' : 'section'} title="Aderenza macro" end="Media settimana" gap="md">
                {[
                  { name: 'Proteine', pct: 95, detail: '142 / 148 g', color: 'coral' },
                  { name: 'Carboidrati', pct: 88, detail: '212 / 241 g', color: 'amber' },
                  { name: 'Grassi', pct: 94, detail: '68 / 73 g', color: 'blue' },
                  { name: 'Fibre', pct: 86, detail: '27 / 32 g', color: 'teal' },
                ].map((row) => (
                  <Column key={row.name} gap="xs">
                    <Split gap="xs">
                      <Text variant="strong">{row.name}</Text>
                      <Text variant="note" numeric>{row.detail}</Text>
                    </Split>
                    <Progress size="sm" value={row.pct} max={100} color={row.color} aria-label={row.name} />
                  </Column>
                ))}
              </Card>
            </Column>
          </div>
        </Page>
      ) : null}

      {tab === 'profile' ? (
        <Page>
          {/* Identity header (no duplicate PageHead, matching Phazly SettingsTabCalm) */}
          <Cluster wrap={false} gap="md" align="center">
            <Avatar name="Marco" size="md" />
            <Column gap="xs">
              <Heading size="page" level={1}>Marco</Heading>
              <Text variant="note">Definizione · settimana 5 di 12</Text>
            </Column>
            <Spacer />
            <Badge>Elite</Badge>
          </Cluster>

          {/* Wrapping graphite pill tabs */}
          <ChipStrip
            aria-label="Sezioni del profilo"
            wrap
            items={[
              { value: 'essentials', label: 'Essenziali', pressed: profileSection === 'essentials' },
              { value: 'plan', label: 'Il mio piano', pressed: profileSection === 'plan' },
              { value: 'food', label: 'La mia alimentazione', pressed: profileSection === 'food' },
              { value: 'app', label: "L'app", pressed: profileSection === 'app' },
              { value: 'account', label: 'Il mio account', pressed: profileSection === 'account' },
            ]}
            onToggle={setProfileSection}
          />
          <Separator />

          <div className={desktop ? 'grid grid-cols-2 items-start gap-8' : 'flex flex-col gap-4'}>
            {profileSection === 'essentials' ? (
              <Column gap="lg">
                <Column gap="sm">
                  <Split>
                    <Column gap="xs">
                      <Text variant="note">Peso</Text>
                      <Heading size="page" level={2}>80,6 <Text variant="note">kg</Text></Heading>
                    </Column>
                    <Column align="end" gap="xs">
                      <Text variant="strong">-2,1 kg <Text variant="note">in 4 sett</Text></Text>
                      <Text variant="note">grasso 14,9 %</Text>
                    </Column>
                  </Split>
                  <Sparkline values={WEIGHT_SERIES} label="Peso ultime 4 settimane" tone="accent" highlightLast height={52} />
                  <Split>
                    <Text variant="caption">4 sett fa</Text>
                    <Text variant="caption">oggi</Text>
                  </Split>
                  <SettingRow label="Composizione corporea" onClick={() => {}} />
                </Column>

                <Column gap="sm">
                  <Split>
                    <Column gap="xs">
                      <Text variant="note">Fase</Text>
                      <Heading size="page" level={2}>Definizione</Heading>
                    </Column>
                    <Text variant="note">settimana 5 di 12</Text>
                  </Split>
                  <ToggleGroup aria-label="Fase" value={phase} onValueChange={setPhase} fill>
                    <ToggleGroupItem value="definizione">Definizione</ToggleGroupItem>
                    <ToggleGroupItem value="mantenimento">Mantenimento</ToggleGroupItem>
                    <ToggleGroupItem value="massa">Massa</ToggleGroupItem>
                  </ToggleGroup>
                </Column>
              </Column>
            ) : null}

            <Column gap="sm">
              <Heading size="label" level={2}>Preferenze giornaliere</Heading>
              <SettingRow
                label="Promemoria pasti"
                description="Avvisa 15 minuti prima di ogni pasto"
                control={
                  <Switch
                    checked={prefs.reminders}
                    onCheckedChange={(v) => setPrefs((p) => ({ ...p, reminders: v }))}
                    aria-label="Promemoria pasti"
                  />
                }
              />
              <SettingRow
                label="Bilanciamento settimanale"
                description="Ridistribuisce lo scarto sui giorni restanti"
                control={
                  <Switch
                    checked={prefs.rebalance}
                    onCheckedChange={(v) => setPrefs((p) => ({ ...p, rebalance: v }))}
                    aria-label="Bilanciamento settimanale"
                  />
                }
              />
              <SettingRow
                label="Suggerimenti smart in Home"
                description="Una nota breve sotto le macro"
                control={
                  <Switch
                    checked={prefs.smartTips}
                    onCheckedChange={(v) => setPrefs((p) => ({ ...p, smartTips: v }))}
                    aria-label="Suggerimenti smart in Home"
                  />
                }
              />
            </Column>
          </div>
        </Page>
      ) : null}
    </>
  )

  if (desktop) {
    return (
      <DirectionShell
        direction="kinetic"
        brand="Phazly"
        places={[
          { id: 'home', label: 'Home', icon: 'home' },
          { id: 'diario', label: 'Diario', icon: 'notebook' },
          { id: 'stats', label: 'Stats', icon: 'stats' },
          { id: 'profile', label: 'Profilo', icon: 'account' },
        ]}
        place={tab}
        onPlaceChange={(next) => onTabChange(next as TabId)}
        sidebarExtra={
          <div className="px-2 pt-3">
            <Button onClick={onOpenQuickAdd} className="w-full">
              <Icon name="plus" />
              Aggiungi
            </Button>
          </div>
        }
        sidebarFooter={<SidebarAccount name="Marco" description="Definizione · sett. 5" />}
      >
        {body}
      </DirectionShell>
    )
  }

  return (
    <AppShell
      contentLabel="Contenuto principale"
      titleBar={head}
      bottomBar={
        <BottomTabs
          aria-label="Navigazione principale"
          value={tab}
          onValueChange={(next) => onTabChange(next as TabId)}
          action={{
            label: 'Aggiungi alimento o pasto',
            expanded: quickAddOpen,
            onClick: onOpenQuickAdd,
          }}
        >
          <BottomTab value="home" icon={<Icon name="home" />}>
            Home
          </BottomTab>
          <BottomTab value="diario" icon={<Icon name="notebook" />}>
            Diario
          </BottomTab>
          <BottomTab value="stats" icon={<Icon name="stats" />}>
            Stats
          </BottomTab>
          <BottomTab value="profile" icon={<Icon name="account" />}>
            Profilo
          </BottomTab>
        </BottomTabs>
      }
    >
      <div ref={mobileSwipe.page} {...mobileSwipe.area} className="flex h-full min-h-0 flex-col">
        <ScrollArea aria-label="Contenuto scorrevole" fill onRefresh={handleRefresh}>
          {body}
        </ScrollArea>
      </div>
    </AppShell>
  )
}

function DeviceFrame({
  choice,
  scheme,
  color,
  caption,
  width,
  height,
  tab,
  onTabChange,
  onOpenQuickAdd,
  quickAddOpen,
  desktop = false,
}: {
  choice: Choice
  scheme: ThemeScheme
  color: string
  caption: string
  width: number
  height: number
  tab: TabId
  onTabChange: (tab: TabId) => void
  onOpenQuickAdd: () => void
  quickAddOpen: boolean
  desktop?: boolean
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    applyLook(el, choice, scheme, color)
  }, [choice, scheme, color])

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-mute">
        <span>{caption}</span>
      </div>
      <div
        ref={ref}
        style={{ width, height, ['--app-height' as string]: `${height}px` }}
        className={`relative overflow-hidden border border-line bg-paper text-ink shadow-lg ${desktop ? 'rounded-xl' : 'rounded-[32px]'}`}
      >
        <IconProvider pack={ICON_PACK_FOR[choice]}>
          <PhazlyInDreamdiver
            tab={tab}
            onTabChange={onTabChange}
            onOpenQuickAdd={onOpenQuickAdd}
            quickAddOpen={quickAddOpen}
            desktop={desktop}
          />
        </IconProvider>
      </div>
    </div>
  )
}

function PhazlyReferenceFrame({ tab, scheme }: { tab: TabId; scheme: ThemeScheme }) {
  const screen = PHAZLY_SCREEN_FOR[tab]
  const src = `http://localhost:4176/preview.html?component=${screen}&variant=Default&mode=${scheme}`
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-mute">
        <span>Phazly 61cc37d (reale) · {scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×844</span>
      </div>
      <div
        style={{ width: 390, height: 844 }}
        className="relative overflow-hidden rounded-[32px] border border-line bg-paper shadow-lg"
      >
        <iframe title={`Phazly 61cc37d ${screen}`} src={src} className="size-full border-0" />
      </div>
    </div>
  )
}

function DreamdiverFrame({
  choice,
  scheme,
  color,
  caption,
  width,
  height,
  desktop,
  view,
  onViewChange,
  onToggleScheme,
}: {
  choice: Choice
  scheme: ThemeScheme
  color: string
  caption: string
  width: number
  height: number
  desktop: boolean
  view?: DdViewId
  onViewChange?: (view: DdViewId) => void
  onToggleScheme: () => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    applyLook(el, choice, scheme, color)
  }, [choice, scheme, color])

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-mute">
        <span>{caption}</span>
      </div>
      <div
        ref={ref}
        style={{ width, height, ['--app-height' as string]: `${height}px` }}
        className={`relative overflow-hidden border border-line bg-paper text-ink shadow-lg ${desktop ? 'rounded-xl' : 'rounded-[32px]'}`}
      >
        <IconProvider pack={ICON_PACK_FOR[choice]}>
          <PortalContainerProvider container={layer}>
            <DreamdiverDemo
              scheme={scheme}
              onToggleScheme={onToggleScheme}
              useDirectionFrame={choice === 'dreamdiver'}
              desktop={desktop}
              view={view}
              onViewChange={onViewChange}
            />
          </PortalContainerProvider>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </IconProvider>
      </div>
    </div>
  )
}

function CleanFrame({
  choice,
  scheme,
  color,
  density,
  caption,
  width,
  height,
  desktop,
  place,
  onPlaceChange,
  onToggleScheme,
}: {
  choice: Choice
  scheme: ThemeScheme
  color: string
  density: 'normal' | 'compact'
  caption: string
  width: number
  height: number
  desktop: boolean
  place?: CleanPlaceId
  onPlaceChange?: (place: CleanPlaceId) => void
  onToggleScheme: () => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (choice === 'clean') {
      applyDirection(el, 'clean', { scheme, color, density })
      return
    }
    applyLook(el, choice, scheme, color)
  }, [choice, scheme, color, density])

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-mute">
        <span>{caption}</span>
      </div>
      <div
        ref={ref}
        style={{ width, height, ['--app-height' as string]: `${height}px` }}
        className={`relative overflow-hidden border border-line bg-paper text-ink shadow-lg ${desktop ? 'rounded-xl' : 'rounded-[32px]'}`}
      >
        <IconProvider pack={ICON_PACK_FOR[choice]}>
          <PortalContainerProvider container={layer}>
            <CleanDemo
              scheme={scheme}
              onToggleScheme={onToggleScheme}
              useDirectionFrame={choice === 'clean'}
              desktop={desktop}
              place={place}
              onPlaceChange={onPlaceChange}
            />
          </PortalContainerProvider>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </IconProvider>
      </div>
    </div>
  )
}

function DeskFrame({
  scheme,
  color,
  caption,
  width,
  height,
  place,
  onPlaceChange,
  onToggleScheme,
  expandedToolbar,
  onExpandedToolbarChange,
}: {
  scheme: ThemeScheme
  color: string
  caption: string
  width: number
  height: number
  place: DeskPlaceId
  onPlaceChange: (place: DeskPlaceId) => void
  onToggleScheme: () => void
  expandedToolbar?: boolean
  onExpandedToolbarChange?: (expanded: boolean) => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (el) applyDirection(el, 'desk', { scheme, color })
  }, [scheme, color])

  const corner = width < 600 ? 'rounded-[32px]' : 'rounded-lg'

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-mute">
        <span>{caption}</span>
      </div>
      <div ref={ref} style={{ width, height, ['--app-height' as string]: `${height}px` }} className={`relative overflow-hidden border border-line bg-paper text-ink shadow-lg ${corner}`}>
        <IconProvider pack={ICON_PACK_FOR.desk}>
          <PortalContainerProvider container={layer}>
            <DeskDemo
              scheme={scheme}
              onToggleScheme={onToggleScheme}
              place={place}
              onPlaceChange={onPlaceChange}
              direction="desk"
              phone={width < 600}
              expandedToolbar={expandedToolbar}
              onExpandedToolbarChange={onExpandedToolbarChange}
            />
          </PortalContainerProvider>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </IconProvider>
      </div>
    </div>
  )
}

function DirectionLab() {
  const params = new URLSearchParams(location.search)
  const initialDir = (params.get('direction') as Choice | null) ?? 'clean'
  const initialLab: LabMode =
    initialDir === 'kinetic'
      ? 'kinetic'
      : initialDir === 'dreamdiver'
        ? 'dreamdiver'
        : initialDir === 'desk'
          ? 'desk'
          : 'clean'
  const initialDeskPlaceParam = params.get('deskPlace')
  const initialDeskPlace: DeskPlaceId =
    initialDeskPlaceParam === 'board' || initialDeskPlaceParam === 'strategy' || initialDeskPlaceParam === 'playbook' || initialDeskPlaceParam === 'journal' ? initialDeskPlaceParam : 'terminal'
  const initialScheme = (params.get('scheme') as ThemeScheme | null) ?? 'light'
  const initialTab = (params.get('tab') as TabId | null) ?? 'home'
  const initialPlaceParam = params.get('place')
  const initialCleanPlace: CleanPlaceId =
    initialPlaceParam === 'records' || initialPlaceParam === 'mail' || initialPlaceParam === 'settings' ? initialPlaceParam : 'overview'
  const initialDdPlaceParam = params.get('ddView')
  const initialDdPlace: DdViewId =
    initialDdPlaceParam === 'overview' || initialDdPlaceParam === 'notices' || initialDdPlaceParam === 'new' ? initialDdPlaceParam : 'items'
  const viewParam = params.get('view')
  const initialView: ViewMode =
    viewParam === 'pair-responsive' || viewParam === 'pair-phazly' || viewParam === 'desktop' || viewParam === 'single' || viewParam === 'pair-scheme' || viewParam === 'pair-base'
      ? viewParam
      : 'pair-responsive'
  const initialDdView: DreamdiverView =
    viewParam === 'pair-responsive' || viewParam === 'desktop' || viewParam === 'mobile' || viewParam === 'pair-scheme' || viewParam === 'pair-base'
      ? viewParam
      : 'pair-responsive'
  const initialCleanView: CleanView =
    viewParam === 'pair-responsive' || viewParam === 'desktop' || viewParam === 'mobile' || viewParam === 'pair-scheme' || viewParam === 'pair-dreamdiver'
      ? viewParam
      : 'pair-responsive'
  const initialDeskView: DeskView =
    viewParam === 'pair-responsive' || viewParam === 'desktop' || viewParam === 'mobile' || viewParam === 'pair-scheme'
      ? viewParam
      : params.get('deskDevice') === 'phone'
        ? 'mobile'
        : 'pair-responsive'
  const initialDensity = params.get('density') === 'compact' ? 'compact' : 'normal'

  const [lab, setLab] = React.useState<LabMode>(initialLab)
  const [scheme, setScheme] = React.useState<ThemeScheme>(initialScheme === 'dark' ? 'dark' : 'light')
  const [seed, setSeed] = React.useState<string>('#d14500')
  const [suiteSeed, setSuiteSeed] = React.useState<string>('#006398')
  const [officeSeed, setOfficeSeed] = React.useState<string>('#3b6ef5')
  const [deskSeed, setDeskSeed] = React.useState<string>('#0b62c4')
  const [deskView, setDeskView] = React.useState<DeskView>(initialDeskView)
  const [deskPlace, setDeskPlace] = React.useState<DeskPlaceId>(initialDeskPlace)
  const [deskExpandedToolbar, setDeskExpandedToolbar] = React.useState<boolean>(params.get('ribbon') === '1')
  const [cleanDensity, setCleanDensity] = React.useState<'normal' | 'compact'>(initialDensity)
  const [view, setView] = React.useState<ViewMode>(initialView)
  const [ddView, setDdView] = React.useState<DreamdiverView>(initialDdView)
  const [cleanView, setCleanView] = React.useState<CleanView>(initialCleanView)
  const [ddPlace, setDdPlace] = React.useState<DdViewId>(initialDdPlace)
  const [cleanPlace, setCleanPlace] = React.useState<CleanPlaceId>(initialCleanPlace)
  const [tab, setTab] = React.useState<TabId>(initialTab)
  const [quickAddOpen, setQuickAddOpen] = React.useState(false)
  const [quickMeal, setQuickMeal] = React.useState('pranzo')

  React.useLayoutEffect(() => {
    if (lab === 'dreamdiver') {
      applyLook(document.documentElement, ddView === 'pair-base' ? 'base' : 'dreamdiver', scheme, suiteSeed)
      document.documentElement.lang = 'en'
      return
    }
    if (lab === 'desk') {
      applyDirection(document.documentElement, 'desk', { scheme, color: deskSeed })
      document.documentElement.lang = 'en'
      return
    }
    if (lab === 'clean') {
      applyDirection(document.documentElement, 'clean', { scheme, color: officeSeed, density: cleanDensity })
      document.documentElement.lang = 'it'
      return
    }
    applyLook(document.documentElement, view === 'pair-base' ? 'base' : 'kinetic', scheme, seed)
    document.documentElement.lang = 'it'
  }, [lab, scheme, seed, suiteSeed, officeSeed, deskSeed, cleanDensity, view, ddView, cleanView])

  const activePack = ICON_PACK_FOR[lab]
  const toggleScheme = () => setScheme((s) => (s === 'dark' ? 'light' : 'dark'))

  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <MotionProvider animated>
        <IconProvider pack={activePack}>
          <div className="flex min-h-full flex-col bg-paper-2 text-ink">
            {/* Live controls bar */}
            <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-line bg-paper px-4 py-2.5">
              <span className="text-sm font-semibold text-ink">Direction Live Lab</span>

              <ToggleGroup
                aria-label="Direzione lab"
                value={lab}
                onValueChange={(v) => setLab(v as LabMode)}
              >
                <ToggleGroupItem value="dreamdiver">Dreamdiver</ToggleGroupItem>
                <ToggleGroupItem value="clean">Ashfall</ToggleGroupItem>
                <ToggleGroupItem value="kinetic">Kinetic</ToggleGroupItem>
                <ToggleGroupItem value="desk">Margin</ToggleGroupItem>
              </ToggleGroup>

              {lab === 'desk' ? (
                <>
                  <ToggleGroup aria-label="Vista Margin" value={deskView} onValueChange={(v) => setDeskView(v as DeskView)}>
                    <ToggleGroupItem value="pair-responsive">Desktop + Mobile</ToggleGroupItem>
                    <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
                    <ToggleGroupItem value="mobile">Mobile 390px</ToggleGroupItem>
                    <ToggleGroupItem value="pair-scheme">Chiaro + Scuro</ToggleGroupItem>
                  </ToggleGroup>
                  {deskView !== 'pair-scheme' ? (
                    <ToggleGroup aria-label="Tema" value={scheme} onValueChange={(v) => setScheme(v as ThemeScheme)}>
                      <ToggleGroupItem value="light">Chiaro</ToggleGroupItem>
                      <ToggleGroupItem value="dark">Scuro</ToggleGroupItem>
                    </ToggleGroup>
                  ) : null}
                  <div className="flex items-center gap-1.5">
                    {DESK_SEEDS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={s.label}
                        aria-pressed={deskSeed === s.color}
                        title={s.label}
                        onClick={() => setDeskSeed(s.color)}
                        style={{ backgroundColor: s.color }}
                        className={`size-6 rounded-full transition-transform ${deskSeed === s.color ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'opacity-75 hover:opacity-100'}`}
                      />
                    ))}
                  </div>
                </>
              ) : lab === 'dreamdiver' ? (
                <>
                  <ToggleGroup aria-label="Vista Dreamdiver" value={ddView} onValueChange={(v) => setDdView(v as DreamdiverView)}>
                    <ToggleGroupItem value="pair-responsive">Desktop + Mobile</ToggleGroupItem>
                    <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
                    <ToggleGroupItem value="mobile">Mobile 390px</ToggleGroupItem>
                    <ToggleGroupItem value="pair-scheme">Chiaro + Scuro</ToggleGroupItem>
                    <ToggleGroupItem value="pair-base">Base vs Dreamdiver</ToggleGroupItem>
                  </ToggleGroup>

                  {ddView !== 'pair-scheme' ? (
                    <ToggleGroup aria-label="Tema" value={scheme} onValueChange={(v) => setScheme(v as ThemeScheme)}>
                      <ToggleGroupItem value="light">Chiaro</ToggleGroupItem>
                      <ToggleGroupItem value="dark">Scuro</ToggleGroupItem>
                    </ToggleGroup>
                  ) : null}

                  <div className="flex items-center gap-1.5">
                    {SUITE_SEEDS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={s.label}
                        aria-pressed={suiteSeed === s.color}
                        title={s.label}
                        onClick={() => setSuiteSeed(s.color)}
                        style={{ backgroundColor: s.color }}
                        className={`size-6 rounded-full transition-transform ${suiteSeed === s.color ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'opacity-75 hover:opacity-100'}`}
                      />
                    ))}
                  </div>
                </>
              ) : lab === 'clean' ? (
                <>
                  <ToggleGroup aria-label="Vista Ashfall" value={cleanView} onValueChange={(v) => setCleanView(v as CleanView)}>
                    <ToggleGroupItem value="pair-responsive">Desktop + Mobile</ToggleGroupItem>
                    <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
                    <ToggleGroupItem value="mobile">Mobile 390px</ToggleGroupItem>
                    <ToggleGroupItem value="pair-scheme">Chiaro + Scuro</ToggleGroupItem>
                    <ToggleGroupItem value="pair-dreamdiver">Dreamdiver vs Ashfall</ToggleGroupItem>
                  </ToggleGroup>

                  <ToggleGroup aria-label="Densità Ashfall" value={cleanDensity} onValueChange={(v) => setCleanDensity(v as 'normal' | 'compact')}>
                    <ToggleGroupItem value="normal">Normale (Ethel)</ToggleGroupItem>
                    <ToggleGroupItem value="compact">Compatto (Qamille)</ToggleGroupItem>
                  </ToggleGroup>

                  {cleanView !== 'pair-scheme' ? (
                    <ToggleGroup aria-label="Tema" value={scheme} onValueChange={(v) => setScheme(v as ThemeScheme)}>
                      <ToggleGroupItem value="light">Chiaro</ToggleGroupItem>
                      <ToggleGroupItem value="dark">Scuro</ToggleGroupItem>
                    </ToggleGroup>
                  ) : null}

                  <div className="flex items-center gap-1.5">
                    {OFFICE_SEEDS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={s.label}
                        aria-pressed={officeSeed === s.color}
                        title={s.label}
                        onClick={() => setOfficeSeed(s.color)}
                        style={{ backgroundColor: s.color }}
                        className={`size-6 rounded-full transition-transform ${officeSeed === s.color ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'opacity-75 hover:opacity-100'}`}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <ToggleGroup aria-label="Vista" value={view} onValueChange={(v) => setView(v as ViewMode)}>
                    <ToggleGroupItem value="pair-responsive">Desktop + Mobile</ToggleGroupItem>
                    <ToggleGroupItem value="pair-phazly">Phazly reale vs Kinetic</ToggleGroupItem>
                    <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
                    <ToggleGroupItem value="single">Mobile 390px</ToggleGroupItem>
                    <ToggleGroupItem value="pair-scheme">Chiaro + Scuro</ToggleGroupItem>
                    <ToggleGroupItem value="pair-base">Base vs Kinetic</ToggleGroupItem>
                  </ToggleGroup>

                  {view !== 'pair-scheme' ? (
                    <ToggleGroup aria-label="Tema" value={scheme} onValueChange={(v) => setScheme(v as ThemeScheme)}>
                      <ToggleGroupItem value="light">Chiaro</ToggleGroupItem>
                      <ToggleGroupItem value="dark">Scuro</ToggleGroupItem>
                    </ToggleGroup>
                  ) : null}

                  <div className="flex items-center gap-1.5">
                    {SEEDS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={s.label}
                        aria-pressed={seed === s.color}
                        title={s.label}
                        onClick={() => setSeed(s.color)}
                        style={{ backgroundColor: s.color }}
                        className={`size-6 rounded-full transition-transform ${seed === s.color ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'opacity-75 hover:opacity-100'}`}
                      />
                    ))}
                  </div>

                  <div className="ms-auto flex items-center gap-1.5">
                    {(['home', 'diario', 'stats', 'profile'] as const).map((t) => (
                      <Button key={t} size="xs" variant={tab === t ? 'outline' : 'ghost'} onClick={() => setTab(t)}>
                        {t === 'home' ? 'Home' : t === 'diario' ? 'Diario' : t === 'stats' ? 'Statistiche' : 'Profilo'}
                      </Button>
                    ))}
                  </div>
                </>
              )}
            </header>

            {/* Live device preview stage */}
            <main className="flex flex-1 flex-wrap items-start justify-center gap-8 p-6">
              {lab === 'desk' ? (
                deskView === 'pair-responsive' ? (
                  <>
                    <DeskFrame
                      scheme={scheme}
                      color={deskSeed}
                      caption={`Margin · Desktop · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 1040×740`}
                      width={1040}
                      height={740}
                      place={deskPlace}
                      onPlaceChange={setDeskPlace}
                      onToggleScheme={toggleScheme}
                      expandedToolbar={deskExpandedToolbar}
                      onExpandedToolbarChange={setDeskExpandedToolbar}
                    />
                    <DeskFrame
                      scheme={scheme}
                      color={deskSeed}
                      caption={`Margin · Mobile · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×740`}
                      width={390}
                      height={740}
                      place={deskPlace}
                      onPlaceChange={setDeskPlace}
                      onToggleScheme={toggleScheme}
                    />
                  </>
                ) : deskView === 'pair-scheme' ? (
                  <div className="flex flex-col items-center gap-8">
                    <DeskFrame
                      scheme="light"
                      color={deskSeed}
                      caption="Margin · Chiaro · 1280×680"
                      width={1280}
                      height={680}
                      place={deskPlace}
                      onPlaceChange={setDeskPlace}
                      onToggleScheme={toggleScheme}
                      expandedToolbar={deskExpandedToolbar}
                      onExpandedToolbarChange={setDeskExpandedToolbar}
                    />
                    <DeskFrame
                      scheme="dark"
                      color={deskSeed}
                      caption="Margin · Scuro · 1280×680"
                      width={1280}
                      height={680}
                      place={deskPlace}
                      onPlaceChange={setDeskPlace}
                      onToggleScheme={toggleScheme}
                      expandedToolbar={deskExpandedToolbar}
                      onExpandedToolbarChange={setDeskExpandedToolbar}
                    />
                  </div>
                ) : (
                  <DeskFrame
                    scheme={scheme}
                    color={deskSeed}
                    caption={`Margin · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · ${deskView === 'mobile' ? '390×844' : '1440×860'}`}
                    width={deskView === 'mobile' ? 390 : 1440}
                    height={deskView === 'mobile' ? 844 : 860}
                    place={deskPlace}
                    onPlaceChange={setDeskPlace}
                    onToggleScheme={toggleScheme}
                    expandedToolbar={deskExpandedToolbar}
                    onExpandedToolbarChange={setDeskExpandedToolbar}
                  />
                )
              ) : lab === 'dreamdiver' ? (
                ddView === 'pair-responsive' ? (
                  <>
                    <DreamdiverFrame
                      choice="dreamdiver"
                      scheme={scheme}
                      color={suiteSeed}
                      caption={`Dreamdiver · Desktop · ${scheme === 'light' ? 'Light' : 'Dark'} · 1040×740`}
                      width={1040}
                      height={740}
                      desktop
                      view={ddPlace}
                      onViewChange={setDdPlace}
                      onToggleScheme={toggleScheme}
                    />
                    <DreamdiverFrame
                      choice="dreamdiver"
                      scheme={scheme}
                      color={suiteSeed}
                      caption={`Dreamdiver · Mobile · ${scheme === 'light' ? 'Light' : 'Dark'} · 390×740`}
                      width={390}
                      height={740}
                      desktop={false}
                      view={ddPlace}
                      onViewChange={setDdPlace}
                      onToggleScheme={toggleScheme}
                    />
                  </>
                ) : ddView === 'desktop' ? (
                  <DreamdiverFrame
                    choice="dreamdiver"
                    scheme={scheme}
                    color={suiteSeed}
                    caption={`Dreamdiver · ${scheme === 'light' ? 'Light' : 'Dark'} · 1280×740`}
                    width={1280}
                    height={740}
                    desktop
                    view={ddPlace}
                    onViewChange={setDdPlace}
                    onToggleScheme={toggleScheme}
                  />
                ) : ddView === 'pair-scheme' ? (
                  <div className="flex flex-col items-center gap-8">
                    <DreamdiverFrame
                      choice="dreamdiver"
                      scheme="light"
                      color={suiteSeed}
                      caption="Dreamdiver · Light · 1240×660"
                      width={1240}
                      height={660}
                      desktop
                      view={ddPlace}
                      onViewChange={setDdPlace}
                      onToggleScheme={toggleScheme}
                    />
                    <DreamdiverFrame
                      choice="dreamdiver"
                      scheme="dark"
                      color={suiteSeed}
                      caption="Dreamdiver · Dark · 1240×660"
                      width={1240}
                      height={660}
                      desktop
                      view={ddPlace}
                      onViewChange={setDdPlace}
                      onToggleScheme={toggleScheme}
                    />
                  </div>
                ) : ddView === 'pair-base' ? (
                  <div className="flex flex-col items-center gap-8">
                    <DreamdiverFrame
                      choice="base"
                      scheme={scheme}
                      color={suiteSeed}
                      caption={`Base (no direction) · ${scheme === 'light' ? 'Light' : 'Dark'} · 1240×640`}
                      width={1240}
                      height={640}
                      desktop
                      view={ddPlace}
                      onViewChange={setDdPlace}
                      onToggleScheme={toggleScheme}
                    />
                    <DreamdiverFrame
                      choice="dreamdiver"
                      scheme={scheme}
                      color={suiteSeed}
                      caption={`Dreamdiver · ${scheme === 'light' ? 'Light' : 'Dark'} · 1240×640`}
                      width={1240}
                      height={640}
                      desktop
                      view={ddPlace}
                      onViewChange={setDdPlace}
                      onToggleScheme={toggleScheme}
                    />
                  </div>
                ) : (
                  <DreamdiverFrame
                    choice="dreamdiver"
                    scheme={scheme}
                    color={suiteSeed}
                    caption={`Dreamdiver · ${scheme === 'light' ? 'Light' : 'Dark'} · 390×844`}
                    width={390}
                    height={844}
                    desktop={false}
                    view={ddPlace}
                    onViewChange={setDdPlace}
                    onToggleScheme={toggleScheme}
                  />
                )
              ) : lab === 'clean' ? (
                cleanView === 'pair-responsive' ? (
                  <>
                    <CleanFrame
                      choice="clean"
                      scheme={scheme}
                      color={officeSeed}
                      density={cleanDensity}
                      caption={`Ashfall · Desktop Bento · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 1040×740`}
                      width={1040}
                      height={740}
                      desktop
                      place={cleanPlace}
                      onPlaceChange={setCleanPlace}
                      onToggleScheme={toggleScheme}
                    />
                    <CleanFrame
                      choice="clean"
                      scheme={scheme}
                      color={officeSeed}
                      density={cleanDensity}
                      caption={`Ashfall · Mobile · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×740`}
                      width={390}
                      height={740}
                      desktop={false}
                      place={cleanPlace}
                      onPlaceChange={setCleanPlace}
                      onToggleScheme={toggleScheme}
                    />
                  </>
                ) : cleanView === 'desktop' ? (
                  <CleanFrame
                    choice="clean"
                    scheme={scheme}
                    color={officeSeed}
                    density={cleanDensity}
                    caption={`Ashfall · ${cleanDensity === 'compact' ? 'Compatto' : 'Normale'} · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 1280×740`}
                    width={1280}
                    height={740}
                    desktop
                    place={cleanPlace}
                    onPlaceChange={setCleanPlace}
                    onToggleScheme={toggleScheme}
                  />
                ) : cleanView === 'pair-scheme' ? (
                  <div className="flex flex-col items-center gap-8">
                    <CleanFrame
                      choice="clean"
                      scheme="light"
                      color={officeSeed}
                      density={cleanDensity}
                      caption={`Ashfall · Chiaro · ${cleanDensity === 'compact' ? 'Compatto' : 'Normale'} · 1240×660`}
                      width={1240}
                      height={660}
                      desktop
                      place={cleanPlace}
                      onPlaceChange={setCleanPlace}
                      onToggleScheme={toggleScheme}
                    />
                    <CleanFrame
                      choice="clean"
                      scheme="dark"
                      color={officeSeed}
                      density={cleanDensity}
                      caption={`Ashfall · Scuro · ${cleanDensity === 'compact' ? 'Compatto' : 'Normale'} · 1240×660`}
                      width={1240}
                      height={660}
                      desktop
                      place={cleanPlace}
                      onPlaceChange={setCleanPlace}
                      onToggleScheme={toggleScheme}
                    />
                  </div>
                ) : cleanView === 'pair-dreamdiver' ? (
                  <div className="flex flex-col items-center gap-8">
                    <CleanFrame
                      choice="dreamdiver"
                      scheme={scheme}
                      color={officeSeed}
                      density={cleanDensity}
                      caption={`Dreamdiver · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 1240×640`}
                      width={1240}
                      height={640}
                      desktop
                      place={cleanPlace}
                      onPlaceChange={setCleanPlace}
                      onToggleScheme={toggleScheme}
                    />
                    <CleanFrame
                      choice="clean"
                      scheme={scheme}
                      color={officeSeed}
                      density={cleanDensity}
                      caption={`Ashfall · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 1240×640`}
                      width={1240}
                      height={640}
                      desktop
                      place={cleanPlace}
                      onPlaceChange={setCleanPlace}
                      onToggleScheme={toggleScheme}
                    />
                  </div>
                ) : (
                  <CleanFrame
                    choice="clean"
                    scheme={scheme}
                    color={officeSeed}
                    density={cleanDensity}
                    caption={`Ashfall · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×844`}
                    width={390}
                    height={844}
                    desktop={false}
                    place={cleanPlace}
                    onPlaceChange={setCleanPlace}
                    onToggleScheme={toggleScheme}
                  />
                )
              ) : view === 'pair-responsive' ? (
                <>
                  <DeviceFrame
                    choice="kinetic"
                    scheme={scheme}
                    color={seed}
                    caption={`Kinetic · Desktop · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 1040×740`}
                    width={1040}
                    height={740}
                    desktop
                    tab={tab}
                    onTabChange={setTab}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    quickAddOpen={quickAddOpen}
                  />
                  <DeviceFrame
                    choice="kinetic"
                    scheme={scheme}
                    color={seed}
                    caption={`Kinetic · Mobile · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×740`}
                    width={390}
                    height={740}
                    desktop={false}
                    tab={tab}
                    onTabChange={setTab}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    quickAddOpen={quickAddOpen}
                  />
                </>
              ) : view === 'pair-phazly' ? (
                <>
                  <PhazlyReferenceFrame tab={tab} scheme={scheme} />
                  <DeviceFrame
                    choice="kinetic"
                    scheme={scheme}
                    color={seed}
                    caption={`Dreamdiver kinetic · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×844`}
                    width={390}
                    height={844}
                    tab={tab}
                    onTabChange={setTab}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    quickAddOpen={quickAddOpen}
                  />
                </>
              ) : view === 'pair-scheme' ? (
                <>
                  <DeviceFrame
                    choice="kinetic"
                    scheme="light"
                    color={seed}
                    caption="Kinetic · Chiaro (Whiteout) · 390×844"
                    width={390}
                    height={844}
                    tab={tab}
                    onTabChange={setTab}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    quickAddOpen={quickAddOpen}
                  />
                  <DeviceFrame
                    choice="kinetic"
                    scheme="dark"
                    color={seed}
                    caption="Kinetic · Scuro (Blackstone) · 390×844"
                    width={390}
                    height={844}
                    tab={tab}
                    onTabChange={setTab}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    quickAddOpen={quickAddOpen}
                  />
                </>
              ) : view === 'pair-base' ? (
                <>
                  <DeviceFrame
                    choice="base"
                    scheme={scheme}
                    color={seed}
                    caption={`Base (Dreamdiver) · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×844`}
                    width={390}
                    height={844}
                    tab={tab}
                    onTabChange={setTab}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    quickAddOpen={quickAddOpen}
                  />
                  <DeviceFrame
                    choice="kinetic"
                    scheme={scheme}
                    color={seed}
                    caption={`Kinetic (Phazly Calm) · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×844`}
                    width={390}
                    height={844}
                    tab={tab}
                    onTabChange={setTab}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    quickAddOpen={quickAddOpen}
                  />
                </>
              ) : view === 'single' ? (
                <DeviceFrame
                  choice="kinetic"
                  scheme={scheme}
                  color={seed}
                  caption={`Kinetic · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 390×844`}
                  width={390}
                  height={844}
                  tab={tab}
                  onTabChange={setTab}
                  onOpenQuickAdd={() => setQuickAddOpen(true)}
                  quickAddOpen={quickAddOpen}
                />
              ) : (
                <DeviceFrame
                  choice="kinetic"
                  scheme={scheme}
                  color={seed}
                  caption={`Kinetic · ${scheme === 'light' ? 'Chiaro' : 'Scuro'} · 1240×740`}
                  width={1240}
                  height={740}
                  desktop
                  tab={tab}
                  onTabChange={setTab}
                  onOpenQuickAdd={() => setQuickAddOpen(true)}
                  quickAddOpen={quickAddOpen}
                />
              )}
            </main>
          </div>

          {/* Quick-Add Sheet opened by BottomTabs protruding center "+" FAB */}
          <Sheet open={quickAddOpen} onOpenChange={setQuickAddOpen}>
            <SheetContent side="bottom">
              <SheetHeader>
                <SheetTitle>Aggiungi al diario</SheetTitle>
                <SheetDescription>Scegli il pasto e come registrare.</SheetDescription>
              </SheetHeader>
              <SheetBody>
                <Column gap="md">
                  <ChipStrip
                    aria-label="Pasto"
                    surface="sheet"
                    items={[
                      { value: 'colazione', label: 'Colazione', pressed: quickMeal === 'colazione' },
                      { value: 'pranzo', label: 'Pranzo', pressed: quickMeal === 'pranzo' },
                      { value: 'spuntino', label: 'Spuntino', pressed: quickMeal === 'spuntino' },
                      { value: 'cena', label: 'Cena', pressed: quickMeal === 'cena' },
                    ]}
                    onToggle={setQuickMeal}
                  />
                  <ItemList aria-label="Metodi di inserimento" divided flush>
                    <ItemRow
                      title="Scatta una foto"
                      description="Riconosce il piatto e stima porzioni e macro"
                      leading={<Icon name="camera" />}
                      onClick={() => setQuickAddOpen(false)}
                    />
                    <ItemRow
                      title="Cerca alimento"
                      description="Database alimenti e ricette salvate"
                      leading={<Icon name="search" />}
                      onClick={() => setQuickAddOpen(false)}
                    />
                    <ItemRow
                      title="Dettatura vocale"
                      description="Descrivi cosa hai mangiato a voce"
                      leading={<Icon name="mic" />}
                      onClick={() => setQuickAddOpen(false)}
                    />
                  </ItemList>
                </Column>
              </SheetBody>
            </SheetContent>
          </Sheet>
        </IconProvider>
      </MotionProvider>
    </WordsProvider>
  )
}

createRoot(document.getElementById('root')!).render(<DirectionLab />)
