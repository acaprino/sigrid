// Live Kinetic mobile-first flagship preview ("Phazly"): reproduces Phazly 61cc37d (Home, Diario, Statistiche,
// Profilo and Quick-Add Sheet with live Voice Dictation & Undo notices) plus Coach AI (`Chat` & `CardCarousel`),
// composed exclusively from Sigrid primitives, components, chart, avatar-picker, layout and assemblies.
import * as React from 'react'
import { DatePicker } from '@ark-ui/react/date-picker'
import { parseDate } from '@internationalized/date'
import { useExampleState } from './example-state'
import { PlaceTitle, useTitleLevel } from './title-level'
import { ITALIAN_WORDS, WordsProvider, type ThemeScheme } from '../src/index'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Cell,
  Checkbox,
  Cluster,
  Count,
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
  Sparkline,
} from '../src/primitives'
import {
  Calendar,
  calendarWords,
  ChipStrip,
  DayStrip,
  FieldDefaults,
  FieldGroup,
  FieldRow,
  ItemList,
  ItemRow,
  SettingRow,
  SpeedDial,
  Toasts,
  CardCarousel,
  type DayStripItem,
  type ToastItem,
} from '../src/components'
import { AppShell, BottomTab, BottomTabs, PageHead, SidebarAccount, ThemeShell } from '../src/layout'
import {
  Chat,
  CommandsProvider,
  Dictation,
  useInteractionUndo,
  type ChatMessage,
} from '../src/assemblies'
import { AvatarPicker, GeneratedAvatar } from '../src/avatar-picker'
import { BarChart } from '../src/chart'
import { useSwipePages } from '../src/internal/swipe-pages'

export type KineticPlaceId = 'home' | 'diario' | 'coach' | 'stats' | 'profile'

export const PHAZLY_SCREEN_FOR: Record<KineticPlaceId, string> = {
  home: 'ScreenHome',
  diario: 'ScreenDiario',
  coach: 'ScreenHome',
  stats: 'ScreenStats',
  profile: 'ScreenSettings',
}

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

const RECIPE_PICKS = [
  { id: 'rec-1', meal: 'Cena consigliata', title: 'Calamari alla piastra con patate', macro: '786 kcal · 54 g P · 72 g C', prep: '18 min' },
  { id: 'rec-2', meal: 'Alternativa rapida', title: 'Salmone al forno e riso basmati', macro: '760 kcal · 50 g P · 68 g C', prep: '15 min' },
  { id: 'rec-3', meal: 'Post-allenamento', title: 'Bowl di pollo, quinoa e avocado', macro: '740 kcal · 56 g P · 64 g C', prep: '12 min' },
] as const

const INITIAL_COACH_CHAT: readonly ChatMessage[] = [
  {
    id: 'c1',
    from: 'user',
    text: 'Stasera ceno fuori: come tengo le proteine in target senza sforare?',
  },
  {
    id: 'c2',
    from: 'assistant',
    time: '13:12',
    reasoning: 'Marco ha ancora 1.453 kcal e 97 g di proteine disponibili oggi.',
    reasoningSeconds: 2,
    text: 'Hai ancora **1.453 kcal** e **97 g di proteine** libere:\n\n- Scegli un secondo di pesce o carne alla griglia (~45–55 g P)\n- Aggiungi una porzione di patate o pane semplice\n- Tieni il condimento a crudo: chiudi la giornata centrando il target.',
  },
]

const VOICE_SAMPLE = 'Centottanta grammi di pasta integrale con pollo alla piastra e zucchine grigliate'.split(' ')

const fmtInt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export type KineticDemoProps = {
  scheme?: ThemeScheme
  onToggleScheme?: () => void
  desktop?: boolean
  place?: KineticPlaceId
  onPlaceChange?: (place: KineticPlaceId) => void
  animated?: boolean
  keysIn?: string
}

function KineticDemoInner({
  desktop = false,
  place: controlledPlace,
  onPlaceChange,
  animated = true,
}: KineticDemoProps) {
  const [internalPlace, setInternalPlace] = React.useState<KineticPlaceId>('home')
  const tab = controlledPlace ?? internalPlace
  const onTabChange = React.useCallback((next: KineticPlaceId) => {
    setInternalPlace(next)
    onPlaceChange?.(next)
  }, [onPlaceChange])

  const titleLevel = useTitleLevel()
  const [selectedDay, setSelectedDay] = useExampleState('selectedDay', 'thu')
  const [lunchLogged, setLunchLogged] = useExampleState('lunchLogged', false)
  const [period, setPeriod] = useExampleState<'day' | 'week' | 'month' | 'year'>('period', 'week')
  const [profileSection, setProfileSection] = useExampleState('profileSection', 'essentials')
  const [phase, setPhase] = useExampleState('phase', 'definizione')
  const [supps, setSupps] = useExampleState('supps', { creatina: true, vitd: true, magnesio: false })
  const [prefs, setPrefs] = useExampleState('prefs', { reminders: true, rebalance: true, smartTips: false })
  const [recipeIndex, setRecipeIndex] = useExampleState('recipeIndex', 0)
  const [savedRecipes, setSavedRecipes] = useExampleState<readonly string[]>('savedRecipes', ['rec-1'])
  const [avatarChoice, setAvatarChoice] = useExampleState<{ displayName: string; seed: string } | null>('avatarChoice', null)
  const [quickAddOrigin, setQuickAddOrigin] = React.useState<HTMLElement | null>(null)

  // Coach AI chat state
  const [coachMessages, setCoachMessages] = useExampleState<readonly ChatMessage[]>('coachMessages', INITIAL_COACH_CHAT)
  const [coachBusy, setCoachBusy] = React.useState(false)
  const coachTimerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    return () => {
      if (coachTimerRef.current !== null) window.clearTimeout(coachTimerRef.current)
    }
  }, [])

  // Quick-Add Sheet + Voice Dictation state
  const [quickAddOpen, setQuickAddOpen] = React.useState(false)
  const [quickMeal, setQuickMeal] = React.useState('pranzo')
  const [voiceOpen, setVoiceOpen] = React.useState(false)
  const [listening, setListening] = React.useState(false)
  const [voiceSaid, setVoiceSaid] = React.useState(0)
  const [voiceLevels, setVoiceLevels] = React.useState<number[]>([])
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  const heroMacrosRef = React.useRef<HTMLDivElement | null>(null)

  useInteractionUndo({
    onOffer: (entry) =>
      setNotices((list) => [
        ...list.filter((n) => n.id !== entry.id),
        { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } },
      ]),
    onConsumed: (entry) => setNotices((list) => list.filter((n) => n.id !== entry.id)),
  })

  React.useEffect(() => {
    if (!listening) return
    if (voiceSaid >= VOICE_SAMPLE.length) {
      setListening(false)
      return
    }
    const timer = window.setInterval(() => {
      setVoiceSaid((w) => Math.min(VOICE_SAMPLE.length, w + 1))
      setVoiceLevels((all) => [...all.slice(-48), 0.35 + Math.abs(Math.sin(Date.now() * 0.015)) * 0.6])
    }, 180)
    return () => window.clearInterval(timer)
  }, [listening, voiceSaid])

  const mobileTab: 'home' | 'diario' | 'stats' | 'profile' = tab === 'coach' ? 'home' : tab
  const mobileSwipe = useSwipePages({
    ids: ['home', 'diario', 'stats', 'profile'] as const,
    value: mobileTab,
    onValueChange: (next) => onTabChange(next),
    animated,
    disabled: desktop || tab === 'coach',
  })

  const logLunch = () => {
    if (lunchLogged) return
    setLunchLogged(true)
    setNotices((list) => [
      ...list.filter((n) => n.id !== 'phazly-lunch'),
      {
        id: 'phazly-lunch',
        text: 'Registrato «Pranzo» (667 kcal)',
        undo: {
          label: 'Annulla',
          onClick: () => {
            setLunchLogged(false)
            setNotices((cur) => cur.filter((n) => n.id !== 'phazly-lunch'))
          },
        },
      },
    ])
  }

  const baseDay = DAY_TOTALS[selectedDay] ?? DAY_TOTALS.thu!
  const day =
    selectedDay === 'thu' && lunchLogged
      ? {
          ...baseDay,
          consumed: baseDay.consumed + 667,
          p: baseDay.p + 46,
          c: baseDay.c + 78,
          f: baseDay.f + 18,
          fi: baseDay.fi + 9,
        }
      : baseDay
  const remaining = Math.max(0, day.target - day.consumed)
  const mealsLoggedCount = lunchLogged ? 3 : 2

  const stickyMacros = (
    <div className="grid w-full grid-cols-5 gap-2 text-center">
      {[
        { label: 'Kcal', value: day.consumed, target: day.target, primary: true, color: undefined },
        { label: 'P', value: day.p, target: 148, color: 'coral' },
        { label: 'C', value: day.c, target: 241, color: 'amber' },
        { label: 'G', value: day.f, target: 73, color: 'blue' },
        { label: 'F', value: day.fi, target: 32, color: 'teal' },
      ].map((m) => (
        <Column key={m.label} align="center" gap="xs">
          <Text variant="caption" numeric truncate>
            {m.label} {m.primary ? <Count figure value={m.value} showZero /> : m.value}
          </Text>
          <Progress size="sm" value={m.value} max={m.target} color={m.color} aria-label={m.label} />
        </Column>
      ))}
    </div>
  )

  const head =
    tab === 'home' ? (
      <PageHead
        level={titleLevel}
        title="Buon pomeriggio, Marco"
        description="Giovedì 10 dicembre · È ora di pranzo"
        collapse={48}
        stickySource={heroMacrosRef}
        stickyBar={stickyMacros}
        stickyBarLabel="Torna al riepilogo calorie"
        end={
          <Button variant="ghost" size="icon" aria-label="Coach AI" onClick={() => onTabChange('coach')}>
            <Icon name="ai" />
          </Button>
        }
      />
    ) : tab === 'diario' ? (
      <PageHead
        level={titleLevel}
        title="Diario"
        description="Dicembre 2026"
        collapse={48}
        end={
          <Button variant="outline" size="sm" shape="pill" onClick={logLunch} disabled={lunchLogged} disabledReason={lunchLogged ? 'Pranzo già registrato oggi' : undefined}>
            {lunchLogged ? 'Pranzo ok' : 'Registra pranzo'}
          </Button>
        }
      >
        <DayStrip aria-label="Giorni della settimana" items={WEEK_DAYS} value={selectedDay} onValueChange={setSelectedDay} />
      </PageHead>
    ) : tab === 'coach' ? (
      <PageHead
        level={titleLevel}
        title="Coach AI"
        description="Adattamento giornaliero"
        end={
          <Button variant="ghost" size="sm" onClick={() => onTabChange('home')}>
            <Icon name="back" />
            Home
          </Button>
        }
      />
    ) : tab === 'stats' ? (
      <PageHead
        level={titleLevel}
        title="Statistiche"
        collapse={48}
        end={
          <ToggleGroup aria-label="Periodo" value={period} onValueChange={(v) => v && setPeriod(v as typeof period)}>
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
            <Heading size="page" level={titleLevel}>Buon pomeriggio, Marco</Heading>
            <Text variant="note">Giovedì 10 dicembre · È ora di pranzo</Text>
          </Column>
          <Button variant="outline" size="sm" onClick={() => onTabChange('coach')}>
            <Icon name="ai" />
            Chiedi al Coach
          </Button>
        </Split>
      ) : null}

      <Card gap="lg">
        <Column align="center" gap="lg">
          <ProgressRing
            size="lg"
            value={day.consumed}
            max={day.target}
            aria-label={`${day.consumed} di ${day.target} calorie`}
            caption="kcal rimaste"
          >
            <Count figure value={remaining} showZero format={fmtInt} />
          </ProgressRing>

          <div ref={heroMacrosRef} className="@container/nutrients w-full">
            <div className="grid grid-cols-2 gap-2 text-center @[16rem]/nutrients:grid-cols-4">
              {[
                { label: 'Proteine', value: day.p, target: 148, color: 'coral' },
                { label: 'Carbo', value: day.c, target: 241, color: 'amber' },
                { label: 'Grassi', value: day.f, target: 73, color: 'blue' },
                { label: 'Fibre', value: day.fi, target: 32, color: 'teal' },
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
          </div>

          <Text variant="note">
            Ottimo ritmo: la cena chiude la giornata con le proteine che mancano.
          </Text>
        </Column>
      </Card>

      <Column gap="sm">
        <Heading size="card" level={2}>Alternative per stasera</Heading>
        <CardCarousel
          aria-label="Alternative per cena"
          items={RECIPE_PICKS}
          index={recipeIndex}
          onIndexChange={setRecipeIndex}
          animated={animated}
          getKey={(item) => item.id}
          getLabel={(item) => item.title}
        >
          {(item) => {
            const liked = savedRecipes.includes(item.id)
            return (
              <>
                <Cluster justify="between" align="center" gap="sm">
                  <Badge variant="secondary">{item.meal}</Badge>
                  <Cluster gap="xs" align="center">
                    <Text variant="note">{item.prep}</Text>
                    <Button
                      variant="ghost"
                      color="red"
                      size="icon-sm"
                      pop
                      animated={animated}
                      aria-pressed={liked}
                      aria-label={liked ? `Rimuovi ${item.title} dai preferiti` : `Salva ${item.title} nei preferiti`}
                      onClick={() =>
                        setSavedRecipes((prev) =>
                          prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id],
                        )
                      }
                    >
                      <Icon name="love" filled={liked} />
                    </Button>
                  </Cluster>
                </Cluster>
                <Heading level={3} size="card">{item.title}</Heading>
                <Text variant="soft" numeric>{item.macro}</Text>
              </>
            )
          }}
        </CardCarousel>
      </Column>
    </Column>
  )

  const homeRail = (
    <Column gap="lg">
      <Card
        title="Piano alimentare"
        end={`${mealsLoggedCount} di 4 registrati`}
        gap="sm"
      >
        <ItemList aria-label="Pasti di oggi" divided flush className="@container/meals">
          <ItemRow
            wrapDescription
            title="Colazione"
            description="Yogurt greco, avena e mirtilli"
            leading={<Text variant="note" numeric>08:00</Text>}
            meta="476 kcal"
            done
            onClick={() => {}}
          />
          <ItemRow
            className={lunchLogged ? undefined : "@max-sm/meals:flex-col @max-sm/meals:pb-(--row-pad) @max-sm/meals:[&>[data-slot=item-row-actions]]:justify-end"}
            wrapDescription
            title="Pranzo"
            description="Pasta integrale con pollo e zucchine"
            leading={<Text variant="note" numeric>13:00</Text>}
            meta="667 kcal"
            done={lunchLogged}
            current={!lunchLogged}
            actions={
              !lunchLogged ? (
                <Button variant="outline" size="xs" onClick={logLunch}>
                  Registra pasto
                </Button>
              ) : undefined
            }
            onClick={logLunch}
          />
          <ItemRow
            wrapDescription
            title="Spuntino"
            description="Mandorle tostate e mela"
            leading={<Text variant="note" numeric>16:30</Text>}
            meta="280 kcal"
            done
            onClick={() => {}}
          />
          <ItemRow
            wrapDescription
            title="Cena"
            description="Calamari alla piastra con patate"
            leading={<Text variant="note" numeric>20:00</Text>}
            meta="786 kcal"
            onClick={() => {}}
          />
        </ItemList>
      </Card>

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
        <Page wide>
          {desktop ? (
            <div className="grid items-start gap-6 @3xl/content:grid-cols-[minmax(0,1.65fr)_minmax(19rem,1fr)]">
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
                      <Heading size="page" level={titleLevel}>Diario</Heading>
                      <Text variant="note">Dicembre 2026</Text>
                    </Column>
                    <Button variant="outline" size="sm" shape="pill" onClick={logLunch} disabled={lunchLogged} disabledReason={lunchLogged ? 'Pranzo già registrato oggi' : undefined}>
                      {lunchLogged ? 'Pranzo registrato' : 'Registra pranzo'}
                    </Button>
                  </Split>
                  <DayStrip aria-label="Giorni della settimana" items={WEEK_DAYS} value={selectedDay} onValueChange={setSelectedDay} />
                </>
              ) : null}
              <Cluster wrap={false} gap="lg" align="center">
                <ProgressRing
                  size="md"
                  value={day.consumed}
                  max={day.target}
                  aria-label={`${day.consumed} di ${day.target} kcal`}
                  caption={`di ${fmtInt(day.target)}`}
                >
                  <Count figure value={day.consumed} showZero format={fmtInt} />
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
              <Card variant="section" gap="xs">
                <ItemList aria-label="Pasti del diario" divided flush>
                  <ItemRow
                    title="Colazione"
                    description="08:00 · 1 alimento"
                    meta={{ value: '476', total: '/ 476 kcal' }}
                    actions={
                      <Button variant="outline" size="icon" aria-label="Aggiungi a colazione" onClick={(e) => { setQuickAddOrigin(e.currentTarget); setQuickAddOpen(true) }}>
                        <Icon name="plus" />
                      </Button>
                    }
                    onClick={() => {}}
                  />
                  <ItemRow
                    title="Pranzo"
                    description={lunchLogged ? '13:00 · Pasta integrale con pollo' : 'Adesso · 13:00 · Dal piano: Pasta...'}
                    current={!lunchLogged}
                    done={lunchLogged}
                    meta={{ value: lunchLogged ? '667' : '0', total: '/ 667 kcal', empty: !lunchLogged }}
                    actions={
                      <>
                        {!lunchLogged ? (
                          <Button variant="outline" size="icon" aria-label="Ho seguito il piano per pranzo" onClick={logLunch}>
                            <Icon name="check" />
                          </Button>
                        ) : null}
                        <Button variant="outline" size="icon" aria-label="Aggiungi a pranzo" onClick={(e) => { setQuickAddOrigin(e.currentTarget); setQuickAddOpen(true) }}>
                          <Icon name="plus" />
                        </Button>
                      </>
                    }
                    onClick={logLunch}
                  />
                  <ItemRow
                    title="Spuntino"
                    description="16:30 · 1 alimento"
                    meta={{ value: '280', total: '/ 280 kcal' }}
                    actions={
                      <Button variant="outline" size="icon" aria-label="Aggiungi a spuntino" onClick={(e) => { setQuickAddOrigin(e.currentTarget); setQuickAddOpen(true) }}>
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
                      <Button variant="outline" size="icon" aria-label="Aggiungi a cena" onClick={(e) => { setQuickAddOrigin(e.currentTarget); setQuickAddOpen(true) }}>
                        <Icon name="plus" />
                      </Button>
                    }
                    onClick={() => {}}
                  />
                </ItemList>
              </Card>

              <Cluster justify="between" align="end" gap="md">
                <Column gap="sm">
                  <Text variant="caption">Dai tuoi recenti</Text>
                  <ChipStrip
                    aria-label="Alimenti recenti"
                    items={[
                      { value: 'yogurt', label: 'Yogurt greco con mango e mandorle', pressed: false },
                      { value: 'uova', label: 'Uova con pane di segale', pressed: false },
                      { value: 'pollo', label: 'Pollo alla piastra', pressed: false },
                    ]}
                    onToggle={() => {
                      setQuickAddOrigin(null)
                      setQuickAddOpen(true)
                    }}
                  />
                </Column>
                <SpeedDial
                  label="Aggiunta rapida diario"
                  variant="outline"
                  animated={animated}
                  items={[
                    { id: 'meal', label: 'Registra pranzo', icon: 'meal', onSelect: logLunch },
                    {
                      id: 'voice',
                      label: 'Dettatura vocale',
                      icon: 'mic',
                      onSelect: () => {
                        setQuickAddOrigin(null)
                        setVoiceOpen(true)
                        setVoiceSaid(0)
                        setListening(true)
                        setQuickAddOpen(true)
                      },
                    },
                    { id: 'photo', label: 'Scatta foto', icon: 'camera', onSelect: () => { setQuickAddOrigin(null); setQuickAddOpen(true) } },
                  ]}
                />
              </Cluster>
            </Column>
          </div>
        </Page>
      ) : null}

      {tab === 'coach' ? (
        <Page>
          <div className="flex h-128 max-w-2xl flex-col">
            <Chat
              label="Coach nutrizionale Phazly"
              messages={coachMessages}
              busy={coachBusy}
              suggestions={[
                { id: 'sg-1', label: 'Sostituisci i calamari di stasera' },
                { id: 'sg-2', label: 'Spuntino pre-allenamento 250 kcal' },
              ]}
              placeholder="Chiedi una sostituzione o un bilancio macro…"
              onSend={(text) => {
                const next: ChatMessage[] = [...coachMessages, { id: `u-${Date.now()}`, from: 'user', text }]
                setCoachMessages(next)
                setCoachBusy(true)
                if (coachTimerRef.current !== null) window.clearTimeout(coachTimerRef.current)
                coachTimerRef.current = window.setTimeout(() => {
                  coachTimerRef.current = null
                  setCoachMessages([
                    ...next,
                    {
                      id: `a-${Date.now()}`,
                      from: 'assistant',
                      time: 'ora',
                      text: `Perfetto per «${text}»: mantieni **50 g di proteine** e **65 g di carboidrati** così resti entro le ${fmtInt(remaining)} kcal residue di oggi.`,
                    },
                  ])
                  setCoachBusy(false)
                }, 650)
              }}
              onStop={() => {
                if (coachTimerRef.current !== null) {
                  window.clearTimeout(coachTimerRef.current)
                  coachTimerRef.current = null
                }
                setCoachBusy(false)
              }}
            />
          </div>
        </Page>
      ) : null}

      {tab === 'stats' ? (
        <Page>
          {desktop ? (
            <Split>
              <Heading size="page" level={titleLevel}>Statistiche</Heading>
              <ToggleGroup aria-label="Periodo" value={period} onValueChange={(v) => v && setPeriod(v as typeof period)}>
                <ToggleGroupItem value="day">Giorno</ToggleGroupItem>
                <ToggleGroupItem value="week">Sett.</ToggleGroupItem>
                <ToggleGroupItem value="month">Mese</ToggleGroupItem>
                <ToggleGroupItem value="year">Anno</ToggleGroupItem>
              </ToggleGroup>
            </Split>
          ) : null}

          <div className={desktop ? 'grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-6' : 'flex flex-col gap-4'}>
            <Column gap="md">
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
              </Section>

              <Separator />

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

              <Column gap="xs">
                <Text variant="caption">Calendario costanza (28 giorni streak)</Text>
                {/* Calendar is the grid of a date picker: the root holds the month shown and the chosen day. */}
                <DatePicker.Root inline locale="it-IT" startOfWeek={1} fixedWeeks defaultFocusedValue={parseDate('2026-12-10')} translations={calendarWords(ITALIAN_WORDS)} className="w-fit">
                  <Calendar />
                </DatePicker.Root>
              </Column>
            </Column>
          </div>
        </Page>
      ) : null}

      {tab === 'profile' ? (
        <Page>
          <Cluster wrap={false} gap="md" align="center">
            {avatarChoice ? (
              <span className="block size-10 shrink-0">
                <GeneratedAvatar seed={avatarChoice.seed} label={avatarChoice.displayName} />
              </span>
            ) : (
              <Avatar name="Marco" size="md" />
            )}
            <Column gap="xs">
              <Heading size="page" level={titleLevel}>{avatarChoice?.displayName ?? 'Marco'}</Heading>
              <Text variant="note">Definizione · settimana 5 di 12</Text>
            </Column>
            <Spacer />
            <Badge>Elite</Badge>
          </Cluster>

          <ChipStrip
            aria-label="Sezioni del profilo"
            wrap
            items={[
              { value: 'essentials', label: 'Essenziali', pressed: profileSection === 'essentials' },
              { value: 'plan', label: 'Il mio piano', pressed: profileSection === 'plan' },
              { value: 'account', label: 'Avatar & account', pressed: profileSection === 'account' },
            ]}
            onToggle={setProfileSection}
          />
          <Separator />

          {profileSection === 'account' ? (
            <AvatarPicker defaultValue={{ displayName: 'Marco' }} onComplete={setAvatarChoice} />
          ) : (
            <div className="@container/profile">
              <div className="grid grid-cols-1 items-start gap-6 @2xl/profile:grid-cols-2 @2xl/profile:gap-8">
              <Column gap="lg">
                <Column gap="sm">
                  <Split>
                    <Column gap="xs">
                      <Text variant="note">Fase attuale</Text>
                      <Heading size="page" level={2}>Definizione</Heading>
                    </Column>
                    <Text variant="note">settimana 5 di 12</Text>
                  </Split>
                  <ToggleGroup aria-label="Fase" value={phase} onValueChange={(v) => v && setPhase(v)} fill>
                    <ToggleGroupItem value="definizione">Definizione</ToggleGroupItem>
                    <ToggleGroupItem value="mantenimento">Mantenimento</ToggleGroupItem>
                    <ToggleGroupItem value="massa">Massa</ToggleGroupItem>
                  </ToggleGroup>
                </Column>

                <FieldDefaults variant="quiet">
                  <FieldGroup variant="raised" aria-label="Obiettivi nutrizionali">
                    <FieldRow label="Target giornaliero">
                      <Text numeric variant="strong">2.209 kcal</Text>
                    </FieldRow>
                    <FieldRow label="Proteine minime">
                      <Text numeric variant="strong">148 g</Text>
                    </FieldRow>
                  </FieldGroup>
                </FieldDefaults>
              </Column>

              <Column gap="sm">
                <Heading size="label" level={2}>Preferenze giornaliere</Heading>
                <SettingRow
                  label="Promemoria pasti"
                  description="Avvisa 15 minuti prima di ogni pasto"
                  control={
                    <Switch
                      bouncy
                      animated={animated}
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
                      bouncy
                      animated={animated}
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
                      bouncy
                      animated={animated}
                      checked={prefs.smartTips}
                      onCheckedChange={(v) => setPrefs((p) => ({ ...p, smartTips: v }))}
                      aria-label="Suggerimenti smart in Home"
                    />
                  }
                />
              </Column>
            </div>
            </div>
          )}
        </Page>
      ) : null}
    </>
  )

  const quickAddSheet = (
    <Sheet
      open={quickAddOpen}
      onOpenChange={(open) => {
        setQuickAddOpen(open)
        if (!open) {
          setVoiceOpen(false)
          setListening(false)
        }
      }}
    >
      <SheetContent side="bottom" origin={quickAddOrigin} animated={animated}>
        <SheetHeader>
          <SheetTitle>Aggiungi al diario</SheetTitle>
          <SheetDescription>Scegli il pasto e registra in un tocco o a voce.</SheetDescription>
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
            {voiceOpen ? (
              <Column gap="sm">
                <Dictation
                  label="Dettatura pasto"
                  listening={listening}
                  levels={voiceLevels}
                  text={VOICE_SAMPLE.slice(0, voiceSaid).join(' ')}
                  placeholder="Premi il microfono e descrivi il piatto…"
                  onStart={() => {
                    setVoiceSaid(0)
                    setVoiceLevels([])
                    setListening(true)
                  }}
                  onStop={() => setListening(false)}
                  animated={animated}
                />
                <Cluster justify="end" gap="sm">
                  <Button variant="ghost" size="sm" onClick={() => setVoiceOpen(false)}>
                    Indietro
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      logLunch()
                      setQuickAddOpen(false)
                      setVoiceOpen(false)
                    }}
                  >
                    Salva nel diario
                  </Button>
                </Cluster>
              </Column>
            ) : (
              <ItemList aria-label="Metodi di inserimento" divided flush>
                <ItemRow
                  title="Conferma pasto dal piano (Pranzo · 667 kcal)"
                  description="Pasta integrale con pollo e zucchine"
                  leading={<Icon name="check" />}
                  onClick={() => {
                    logLunch()
                    setQuickAddOpen(false)
                  }}
                />
                <ItemRow
                  title="Dettatura vocale"
                  description="Descrivi cosa hai mangiato a voce"
                  leading={<Icon name="mic" />}
                  onClick={() => {
                    setVoiceOpen(true)
                    setVoiceSaid(0)
                    setListening(true)
                  }}
                />
                <ItemRow
                  title="Scatta una foto"
                  description="Riconosce il piatto e stima porzioni e macro"
                  leading={<Icon name="camera" />}
                  onClick={() => setQuickAddOpen(false)}
                />
              </ItemList>
            )}
          </Column>
        </SheetBody>
      </SheetContent>
    </Sheet>
  )

  if (desktop) {
    return (
      <>
        <ThemeShell
          frame="feed"
          pageHead={{ level: titleLevel }}
          desktop
          animated={animated}
          brand="Phazly"
          places={[
            { id: 'home', label: 'Home', icon: 'home' },
            { id: 'diario', label: 'Diario', icon: 'notebook' },
            { id: 'coach', label: 'Coach AI', icon: 'ai' },
            { id: 'stats', label: 'Stats', icon: 'stats' },
            { id: 'profile', label: 'Profilo', icon: 'account' },
          ]}
          place={tab}
          onPlaceChange={(next) => onTabChange(next as KineticPlaceId)}
          sidebarExtra={
            <div className="px-2 pt-3">
              <Button variant="outline" onClick={() => setQuickAddOpen(true)} className="w-full">
                <Icon name="plus" />
                Aggiungi
              </Button>
            </div>
          }
          sidebarFooter={<SidebarAccount name="Marco" description="Definizione · sett. 5" />}
        >
          {tab === 'coach' ? <PlaceTitle>Coach AI</PlaceTitle> : null}
          {body}
        </ThemeShell>
        {quickAddSheet}
        <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((l) => l.filter((n) => n.id !== id))} animated={animated} />
      </>
    )
  }

  return (
    <>
      <AppShell
        contentLabel="Contenuto principale"
        titleBar={head}
        bottomBar={
          tab === 'coach' ? undefined : (
            <BottomTabs
              aria-label="Navigazione principale"
              value={mobileTab}
              onValueChange={(next) => onTabChange(next as KineticPlaceId)}
              swipe={mobileSwipe.area}
              action={
                tab === 'profile' && profileSection === 'account'
                  ? undefined
                  : {
                      label: 'Aggiungi alimento o pasto',
                      expanded: quickAddOpen,
                      onClick: () => setQuickAddOpen(true),
                    }
              }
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
          )
        }
      >
        <div ref={mobileSwipe.page} {...mobileSwipe.area} className="flex h-full min-h-0 flex-col">
          <ScrollArea
            aria-label="Contenuto scorrevole"
            fill
            onRefresh={async () => {
              await new Promise((resolve) => setTimeout(resolve, 350))
            }}
          >
            {body}
          </ScrollArea>
        </div>
      </AppShell>
      {quickAddSheet}
      <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((l) => l.filter((n) => n.id !== id))} animated={animated} />
    </>
  )
}

export function KineticDemo(props: KineticDemoProps) {
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <KineticDemoInner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
