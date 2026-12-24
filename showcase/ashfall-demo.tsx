// Live Ashfall (Quiet Editorial Workspace) example: reproduces 3-column Mail, Tasks/Records with Inspector,
// team schedule and airy hairline Settings/Admin using only Sigrid's `ThemeShell theme="ashfall"` and standard parts.
import * as React from 'react'
import { useExampleState } from './example-state'
import { PlaceTitle, useTitleLevel } from './title-level'
import { useDashboardChartHeight } from './dashboard'
import { COLORS, ITALIAN_WORDS, WordsProvider, type ThemeScheme } from '../src/index'
import {
  Avatar,
  Badge,
  Button,
  DropdownMenuItem,
  Card,
  Checkbox,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Input,
  Page,
  RadioGroup,
  RadioGroupItem,
  Select,
  Separator,
  Spacer,
  Split,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  Sparkline,
} from '../src/primitives'
import { CopyButton, Empty, FormField, ItemList, ItemRow, SearchField, SettingRow, Toasts, type ToastItem } from '../src/components'
import { BarChart } from '../src/chart'
import {
  ContentSplit,
  Inspector,
  NavItem,
  Panel,
  SidebarAccount,
  SidebarGroup,
  ThemeShell,
  ToolbarButton,
  type MenubarMenu,
  type ThemePlace,
} from '../src/layout'
import {
  AttachmentViewer,
  CommandPalette,
  CommandsProvider,
  Schedule,
  Wizard,
  formatKeys,
  useCommand,
  useCommandPalette,
  type ScheduleEvent,
  type ScheduleRow,
  type ScheduleSlot,
} from '../src/assemblies'

export type AshfallPlaceId = 'overview' | 'records' | 'mail' | 'agenda' | 'settings'
type PlaceId = AshfallPlaceId
type MailFilter = 'all' | 'unread' | 'flagged'

const REVENUE_SERIES = [42, 48, 45, 53, 58, 54, 62, 66, 63, 71, 74, 79]
const RESPONSE_SERIES = [2.4, 2.2, 2.3, 2.0, 1.9, 1.8, 1.7, 1.6, 1.6, 1.5, 1.4, 1.4]
const SLA_SERIES = [95.2, 96.1, 95.8, 96.9, 97.2, 97.4, 97.8, 98.0, 97.9, 98.2, 98.3, 98.4]
const WEEKLY_TICKETS = [
  { day: 'Lun', chiuse: 24 },
  { day: 'Mar', chiuse: 31 },
  { day: 'Mer', chiuse: 28 },
  { day: 'Gio', chiuse: 36 },
  { day: 'Ven', chiuse: 29 },
  { day: 'Sab', chiuse: 12 },
  { day: 'Dom', chiuse: 8 },
]

type MailMessage = {
  id: string
  from: string
  address: string
  subject: string
  preview: string
  time: string
  unread: boolean
  flagged: boolean
  folder: string
  attachment?: { name: string; size: string }
  body: readonly string[]
}

type TaskRecord = {
  id: string
  title: string
  group: 'today' | 'tomorrow' | 'week'
  project: string
  due: string
  tag: string
  priority: 'p1' | 'p2' | 'p3' | 'none'
  done: boolean
  notes: string
  subtasks: readonly { id: string; label: string; done: boolean }[]
}

const INITIAL_MAIL: readonly MailMessage[] = [
  {
    id: 'm1',
    from: 'Elena Conti',
    address: 'elena.conti@studio-venti.it',
    subject: 'Revisione contratto fornitura Q1',
    preview: 'Ti mando la bozza aggiornata con le tre clausole riviste ieri.',
    time: '10:42',
    unread: true,
    flagged: true,
    folder: 'Contratti',
    attachment: { name: 'Contratto-fornitura-v4.pdf', size: '1,4 MB' },
    body: [
      'Ciao Alfio,',
      'ti mando la bozza aggiornata con le tre clausole di recesso e i tempi di attivazione rivisti ieri in chiamata.',
      'Ho evidenziato i passaggi da confermare prima della firma di venerdì: dimmi se la formulazione del punto 4.2 ti convince o se preferisci semplificarla.',
      'A presto, Elena',
    ],
  },
  {
    id: 'm2',
    from: 'Marco Rinaldi',
    address: 'm.rinaldi@northline.eu',
    subject: 'Verbale riunione trimestrale',
    preview: 'In allegato le decisioni approvate e le scadenze della settimana.',
    time: '09:15',
    unread: true,
    flagged: false,
    folder: 'Progetti',
    attachment: { name: 'Verbale-Q4.docx', size: '320 KB' },
    body: [
      'Buongiorno a tutti,',
      'qui sotto il riepilogo operativo della riunione di stamattina con le priorità concordate per le prossime due settimane.',
      'Nessuna azione richiesta entro oggi: verifichiamo lo stato martedì alle 10:00.',
    ],
  },
  {
    id: 'm3',
    from: 'Amministrazione',
    address: 'amministrazione@studio-venti.it',
    subject: 'Chiusura note spese novembre',
    preview: 'Ricordiamo di caricare i giustificativi entro giovedì alle 18:00.',
    time: 'Ieri',
    unread: false,
    flagged: false,
    folder: 'Amministrazione',
    body: [
      'Gentili colleghi,',
      'ricordiamo di caricare eventuali ricevute residue di novembre entro giovedì alle 18:00 per la contabilizzazione mensile.',
    ],
  },
  {
    id: 'm4',
    from: 'Giulia Ferri',
    address: 'g.ferri@studio-venti.it',
    subject: 'Piano editoriale gennaio',
    preview: 'Ho ridotto la scaletta a quattro uscite essenziali, come concordato.',
    time: 'Ieri',
    unread: false,
    flagged: true,
    folder: 'Progetti',
    body: [
      'Ciao,',
      'ho ripulito il calendario lasciando solo quattro uscite ad alto impatto. Fammi sapere se l’ordine dei temi torna.',
    ],
  },
  {
    id: 'm5',
    from: 'Servizio IT',
    address: 'it@studio-venti.it',
    subject: 'Rinnovo certificati VPN completato',
    preview: 'Nessuna interruzione prevista, i profili si aggiornano in automatico.',
    time: '8 dic',
    unread: false,
    flagged: false,
    folder: 'Sistema',
    body: [
      'Il rinnovo annuale dei certificati è stato completato con successo. Non è necessaria alcuna azione manuale sui dispositivi.',
    ],
  },
]

const INITIAL_TASKS: readonly TaskRecord[] = [
  {
    id: 't0',
    title: 'Corsa mattutina',
    group: 'today',
    project: 'Personale',
    due: '07:00',
    tag: 'salute',
    priority: 'none',
    done: false,
    notes: '6 km ritmo aerobico al parco.',
    subtasks: [],
  },
  {
    id: 't1',
    title: 'Revisione contratto fornitura Q1',
    group: 'today',
    project: 'Contratti',
    due: '09:00',
    tag: 'contratti',
    priority: 'p1',
    done: false,
    notes: 'Verificare le tre clausole di recesso prima della chiamata con lo studio.',
    subtasks: [
      { id: 's1', label: 'Stampare la bozza aggiornata', done: true },
      { id: 's2', label: 'Segnare le clausole da chiarire', done: false },
      { id: 's3', label: 'Confermare tempi di attivazione', done: false },
      { id: 's4', label: 'Inviare approvazione finale', done: false },
    ],
  },
  {
    id: 't2',
    title: 'Rispondere alle email clienti',
    group: 'today',
    project: 'Progetti',
    due: '12:00',
    tag: 'ufficio',
    priority: 'p2',
    done: false,
    notes: 'Chiudere i thread aperti da ieri pomeriggio.',
    subtasks: [],
  },
  {
    id: 't3',
    title: 'Allineamento piano con il cliente',
    group: 'today',
    project: 'Progetti',
    due: '13:00',
    tag: 'clienti',
    priority: 'p2',
    done: false,
    notes: 'Tre punti: consegne Q1, rischi aperti, calendario gennaio.',
    subtasks: [],
  },
  {
    id: 't4',
    title: 'Approvare preventivo cloud annuale',
    group: 'tomorrow',
    project: 'Infrastruttura',
    due: '08:30',
    tag: 'ufficio',
    priority: 'p2',
    done: false,
    notes: 'Controllare fascia storage inclusa.',
    subtasks: [],
  },
  {
    id: 't5',
    title: 'Riunione di avanzamento progetto',
    group: 'tomorrow',
    project: 'Progetti',
    due: '14:00',
    tag: 'team',
    priority: 'p3',
    done: false,
    notes: 'Rivedere milestone di fine mese.',
    subtasks: [],
  },
  {
    id: 't6',
    title: 'Chiudere proposta commerciale',
    group: 'week',
    project: 'Contratti',
    due: 'Lun',
    tag: 'clienti',
    priority: 'p1',
    done: false,
    notes: 'Allegare piano economico e cronoprogramma.',
    subtasks: [],
  },
]

const TEAM_USERS = [
  { name: 'Elena Conti', handle: '@elena', email: 'elena.conti@studio-venti.it', devices: '2 / 5', lastSeen: 'Oggi, 10:42' },
  { name: 'Marco Rinaldi', handle: '@marco', email: 'm.rinaldi@northline.eu', devices: '3 / 5', lastSeen: 'Oggi, 09:15' },
  { name: 'Giulia Ferri', handle: '@giulia', email: 'g.ferri@studio-venti.it', devices: '1 / 5', lastSeen: 'Ieri, 17:30' },
] as const

const STUDIO_TEAMS: readonly ScheduleRow[] = [
  { id: 'contratti', label: 'Contratti', color: COLORS[4] },
  { id: 'progetti', label: 'Progetti', color: COLORS[3] },
  { id: 'clienti', label: 'Clienti', color: COLORS[5] },
]

const INITIAL_AGENDA: readonly ScheduleEvent[] = [
  { id: 'ev-1', title: 'Revisione clausole Q1', start: '2026-12-10T09:30', end: '2026-12-10T11:00', color: COLORS[4], meta: 'Sala A', row: 'contratti' },
  { id: 'ev-2', title: 'Allineamento cliente Northline', start: '2026-12-10T13:00', end: '2026-12-10T14:00', color: COLORS[5], meta: 'Call', row: 'clienti' },
  { id: 'ev-3', title: 'Chiusura milestone dicembre', start: '2026-12-11T10:00', end: '2026-12-11T11:30', color: COLORS[3], row: 'progetti' },
  { id: 'ev-4', title: 'Firma fornitura annuale', start: '2026-12-11', end: '2026-12-12', allDay: true, color: COLORS[4], row: 'contratti' },
]

export type AshfallDemoProps = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  desktop?: boolean
  initialPlace?: PlaceId
  place?: PlaceId
  onPlaceChange?: (place: PlaceId) => void
  animated?: boolean
  keysIn?: string
}

function AshfallDemoInner({ scheme, onToggleScheme, desktop = true, initialPlace = 'overview', place: controlledPlace, onPlaceChange, animated = true }: AshfallDemoProps) {
  const [dashboard, chartHeight] = useDashboardChartHeight(desktop, 150)
  const sparklineHeight = Math.max(28, Math.round(chartHeight * 0.145))
  const [internalPlace, setInternalPlace] = React.useState<PlaceId>(initialPlace)
  const place = controlledPlace ?? internalPlace
  const setPlace = React.useCallback((next: PlaceId) => {
    setInternalPlace(next)
    onPlaceChange?.(next)
  }, [onPlaceChange])
  const titleLevel = useTitleLevel()
  const [messages, setMessages] = useExampleState<readonly MailMessage[]>('messages', INITIAL_MAIL)
  const [mailFilter, setMailFilter] = useExampleState<MailFilter>('mailFilter', 'all')
  const [mailQuery, setMailQuery] = useExampleState('mailQuery', '')
  const [activeMailId, setActiveMailId] = useExampleState<string>('activeMailId', 'm1')
  const [mailPane, setMailPane] = useExampleState<'aside' | 'main'>('mailPane', 'aside')
  const [panes, setPanes] = React.useState<1 | 2>(desktop ? 2 : 1)
  const [replyText, setReplyText] = useExampleState('replyText', '')

  const [tasks, setTasks] = useExampleState<readonly TaskRecord[]>('tasks', INITIAL_TASKS)
  const [quickTask, setQuickTask] = useExampleState('quickTask', '')
  const [selectedTaskId, setSelectedTaskId] = useExampleState<string | null>('selectedTaskId', desktop ? 't1' : null)

  const [settings, setSettings] = useExampleState('settings', {
    endpoint: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    dailyDigest: true,
    quietHours: true,
    autoArchive: false,
  })
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const [viewerOpen, setViewerOpen] = React.useState(false)
  const [viewerZoom, setViewerZoom] = React.useState(1)
  const [viewerRotation, setViewerRotation] = React.useState(0)
  const [agendaEvents, setAgendaEvents] = useExampleState<readonly ScheduleEvent[]>('agendaEvents', INITIAL_AGENDA)
  const [wizardStep, setWizardStep] = useExampleState('wizardStep', 0)
  const [workspaceName, setWorkspaceName] = useExampleState('workspaceName', 'Studio Venti · Milano')
  const [workspacePlan, setWorkspacePlan] = useExampleState('workspacePlan', 'team')
  const [workspaceQuery, setWorkspaceQuery] = useExampleState('workspaceQuery', '')
  const [searchOpen, setSearchOpen] = React.useState(false)
  const palette = useCommandPalette()

  const [activated, setActivated] = useExampleState('activated', false)
  const activatedTitle = React.useRef<HTMLSpanElement>(null)
  const nameField = React.useRef<HTMLInputElement>(null)
  // The button just pressed leaves with its screen: the focus goes on to what took its place, here and not in a comparison.
  const followFocus = React.useRef(false)
  React.useEffect(() => {
    if (!followFocus.current) return
    followFocus.current = false
    ;(activated ? activatedTitle : nameField).current?.focus()
  }, [activated])
  const notify = React.useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setNotices((list) => [...list.slice(-2), { id, text }])
  }, [])

  const unreadCount = messages.filter((m) => m.unread).length
  const openTaskCount = tasks.filter((t) => !t.done).length

  // The names of the places are short enough for a tab of the bar at the foot of a phone (about 60px at 12px), so
  // none is cut there; the same names hold on a computer.
  const places: readonly ThemePlace[] = [
    { id: 'overview', label: 'Sintesi', icon: 'stats' },
    { id: 'records', label: 'Oggi', icon: 'check', count: openTaskCount, countLabel: openTaskCount === 1 ? 'aperta' : 'aperte' },
    { id: 'mail', label: 'Posta', icon: 'mail', count: unreadCount, countLabel: unreadCount === 1 ? 'non letto' : 'non letti' },
    { id: 'agenda', label: 'Agenda', icon: 'date' },
    { id: 'settings', label: 'Opzioni', icon: 'settings' },
  ]

  useCommand({ id: 'clean.search', label: 'Cerca nel workspace', group: 'Strumenti', keys: 'Ctrl+K', icon: <Icon name="search" />, run: () => setSearchOpen(true) })
  useCommand({ id: 'clean.overview', label: 'Vai a Sintesi', group: 'Viste', icon: <Icon name="stats" />, run: () => setPlace('overview') })
  useCommand({ id: 'clean.mail', label: 'Vai a Posta', group: 'Viste', icon: <Icon name="mail" />, run: () => setPlace('mail') })
  useCommand({ id: 'clean.records', label: 'Vai a Oggi', group: 'Viste', icon: <Icon name="check" />, run: () => setPlace('records') })
  useCommand({ id: 'clean.agenda', label: 'Vai ad Agenda', group: 'Viste', icon: <Icon name="date" />, run: () => setPlace('agenda') })
  useCommand({ id: 'clean.settings', label: 'Vai a Opzioni', group: 'Viste', icon: <Icon name="settings" />, run: () => setPlace('settings') })

  const visibleMail = React.useMemo(() => {
    const q = mailQuery.trim().toLowerCase()
    return messages.filter((m) => {
      if (mailFilter === 'unread' && !m.unread) return false
      if (mailFilter === 'flagged' && !m.flagged) return false
      if (q && !m.from.toLowerCase().includes(q) && !m.subject.toLowerCase().includes(q) && !m.preview.toLowerCase().includes(q)) return false
      return true
    })
  }, [messages, mailFilter, mailQuery])

  const visibleTasks = React.useMemo(() => {
    const q = workspaceQuery.trim().toLowerCase()
    if (!q) return tasks
    return tasks.filter((t) => t.title.toLowerCase().includes(q) || t.project.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q))
  }, [tasks, workspaceQuery])

  const activeMail = visibleMail.find((m) => m.id === activeMailId) ?? visibleMail[0] ?? null
  const activeTask = visibleTasks.find((t) => t.id === selectedTaskId) ?? null

  const addQuickTask = () => {
    const label = quickTask.trim()
    if (!label) return
    const next: TaskRecord = {
      id: `t-${Date.now()}`,
      title: label,
      group: 'today',
      project: 'Oggi',
      due: 'Oggi',
      tag: 'ufficio',
      priority: 'none',
      done: false,
      notes: '',
      subtasks: [],
    }
    setTasks((prev) => [next, ...prev])
    setSelectedTaskId(next.id)
    setQuickTask('')
  }

  const openMail = (m: MailMessage) => {
    setActiveMailId(m.id)
    if (m.unread) {
      setMessages((prev) => prev.map((item) => (item.id === m.id ? { ...item, unread: false } : item)))
    }
    if (panes === 1) setMailPane('main')
  }

  const toggleTaskDone = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }

  const updateTask = (id: string, patch: Partial<TaskRecord>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }

  const sendReply = () => {
    if (!replyText.trim() || !activeMail) return
    setReplyText('')
    notify(`Risposta inviata a ${activeMail.from}.`)
  }


  const menuOf = (id: string, label: string, entries: readonly (readonly [string, () => void])[]): MenubarMenu => ({
    id,
    label,
    items: <>{entries.map(([text, run]) => <DropdownMenuItem key={text} inset onSelect={run}>{text}</DropdownMenuItem>)}</>,
  })
  const menus: MenubarMenu[] = [
    menuOf('file', 'File', [['Nuova pratica', () => notify('Nuova pratica creata.')], ['Esporta…', () => notify('Esportazione avviata.')]]),
    menuOf('view', 'Vista', [['Sintesi', () => setPlace('overview')], ['Posta', () => setPlace('mail')], [scheme === 'dark' ? 'Tema chiaro' : 'Tema scuro', onToggleScheme]]),
    menuOf('tools', 'Strumenti', [['Comandi…', () => palette.setOpen(true)], ['Opzioni', () => setPlace('settings')]]),
    menuOf('help', 'Aiuto', [['Guida rapida', () => notify('Guida aperta.')]]),
  ]

  return (
    <>
      <ThemeShell
        frame="workspace"
        desktop={desktop}
        animated={animated}
        brand="Venti Workspace"
        menus={menus}
        menusLabel="Menu dell'applicazione"
        search={{
          label: 'Cerca nel workspace',
          placeholder: searchOpen || workspaceQuery !== '' ? 'Cerca pratiche, posta…' : 'Cerca…',
          shortcut: formatKeys('Ctrl+K'),
          value: workspaceQuery,
          onValueChange: (q) => {
            setWorkspaceQuery(q)
            setMailQuery(q)
          },
          open: searchOpen,
          onOpenChange: setSearchOpen,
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
        sidebarExtra={
          <SidebarGroup label="Aree" icon={<Icon name="folder" />}>
            <NavItem icon={<Icon name="folder" />} onClick={() => setPlace('records')}>Contratti</NavItem>
            <NavItem icon={<Icon name="folder" />} onClick={() => setPlace('records')}>Progetti</NavItem>
            <NavItem icon={<Icon name="folder" />} onClick={() => setPlace('records')}>Amministrazione</NavItem>
          </SidebarGroup>
        }
        sidebarFooter={
          <SidebarAccount name="Alfio Caprino" description="Studio Venti" />
        }
        inspector={
          place === 'records' ? (
            <Inspector
              title={activeTask ? `Oggi · ${activeTask.due}` : 'Dettaglio'}
              open={activeTask !== null}
              onOpenChange={(open) => {
                if (!open) setSelectedTaskId(null)
              }}
              footer={
                activeTask ? (
                  <>
                    <Text variant="note">{activeTask.project}</Text>
                    <Spacer />
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedTaskId(null); notify('Attività rimossa.') }}>
                      Elimina
                    </Button>
                    <Button size="sm" onClick={() => notify('Modifiche salvate.')}>Salva</Button>
                  </>
                ) : undefined
              }
            >
              {activeTask ? (
                <Column gap="lg">
                  <Column gap="xs">
                    <Heading size="section" level={2}>{activeTask.title}</Heading>
                    <Text variant="note">{activeTask.notes || 'Aggiungi una nota o una checklist qui sotto.'}</Text>
                  </Column>
                  {activeTask.subtasks.length > 0 ? (
                    <ItemList aria-label="Sotto-attività" divided flush>
                      {activeTask.subtasks.map((st) => (
                        <ItemRow
                          key={st.id}
                          title={st.label}
                          done={st.done}
                          control={
                            <Checkbox
                              checked={st.done}
                              onCheckedChange={(v) =>
                                updateTask(activeTask.id, {
                                  subtasks: activeTask.subtasks.map((x) => (x.id === st.id ? { ...x, done: v === true } : x)),
                                })
                              }
                              aria-label={st.label}
                            />
                          }
                          onClick={() =>
                            updateTask(activeTask.id, {
                              subtasks: activeTask.subtasks.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x)),
                            })
                          }
                        />
                      ))}
                    </ItemList>
                  ) : null}
                  <Separator />
                  <FormField label="Progetto">
                    <Select
                      value={activeTask.project}
                      onValueChange={(project) => updateTask(activeTask.id, { project })}
                      options={[
                        { value: 'Contratti', label: 'Contratti' },
                        { value: 'Progetti', label: 'Progetti' },
                        { value: 'Infrastruttura', label: 'Infrastruttura' },
                        { value: 'Personale', label: 'Personale' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Priorità">
                    <ToggleGroup
                      aria-label="Priorità"
                      value={activeTask.priority}
                      onValueChange={(p) => updateTask(activeTask.id, { priority: p as TaskRecord['priority'] })}
                    >
                      <ToggleGroupItem value="p1">P1</ToggleGroupItem>
                      <ToggleGroupItem value="p2">P2</ToggleGroupItem>
                      <ToggleGroupItem value="p3">P3</ToggleGroupItem>
                      <ToggleGroupItem value="none">Nessuna</ToggleGroupItem>
                    </ToggleGroup>
                  </FormField>
                </Column>
              ) : null}
            </Inspector>
          ) : undefined
        }
      >
        {desktop && place !== 'overview' && place !== 'agenda' ? <PlaceTitle>{places.find((p) => p.id === place)?.label}</PlaceTitle> : null}
        {place === 'overview' ? (
          <Page wide>
            <div ref={dashboard} className="@container/venti flex min-w-0 flex-col gap-4">
              {desktop ? (
                <Split>
                  <Column gap="xs">
                    <Heading size="page" level={titleLevel}>Panoramica studio</Heading>
                    <Text variant="note">Giovedì 10 dicembre · Trimestre Q4</Text>
                  </Column>
                  <Cluster gap="sm" wrap>
                    <Button variant="outline" size="sm" onClick={() => notify('Report CSV esportato.')}>Esporta</Button>
                    <Button size="sm" onClick={() => setPlace('records')}>
                      <Icon name="plus" />
                      Nuova pratica
                    </Button>
                  </Cluster>
                </Split>
              ) : null}

              {/* Bento row 1: container-responsive 4 KPI tiles on wide viewports, 2x2 on narrow phones */}
              <div className="grid grid-cols-2 gap-3 @2xl/venti:grid-cols-4">
                <Card pad="md" gap="xs">
                  <Text variant="note">Pratiche aperte</Text>
                  <Cluster wrap align="center" justify="between" gap="xs">
                    <Heading size="section" level={2}>18</Heading>
                    <Badge tone="success">+12%</Badge>
                  </Cluster>
                  <Sparkline values={REVENUE_SERIES} label="Trend pratiche" tone="accent" height={sparklineHeight} />
                </Card>
                <Card pad="md" gap="xs">
                  <Text variant="note">Tempo risposta</Text>
                  <Cluster wrap align="center" justify="between" gap="xs">
                    <Heading size="section" level={2}>1,4 h</Heading>
                    <Badge tone="success">-18%</Badge>
                  </Cluster>
                  <Sparkline values={RESPONSE_SERIES} label="Tempo risposta" tone="neutral" height={sparklineHeight} />
                </Card>
                <Card pad="md" gap="xs">
                  <Text variant="note">Posta da leggere</Text>
                  <Cluster wrap align="center" justify="between" gap="xs">
                    <Heading size="section" level={2}><Count figure value={unreadCount} showZero /></Heading>
                    <Badge variant="secondary">{unreadCount} nuove</Badge>
                  </Cluster>
                  <Text variant="caption">Ultima: Elena · 10:42</Text>
                </Card>
                <Card pad="md" gap="xs">
                  <Text variant="note">SLA rispettato</Text>
                  <Cluster wrap align="center" justify="between" gap="xs">
                    <Heading size="section" level={2}>98,4%</Heading>
                    <Badge tone="success">+0,6%</Badge>
                  </Cluster>
                  <Sparkline values={SLA_SERIES} label="SLA" tone="success" height={sparklineHeight} />
                </Card>
              </div>

              {/* Bento row 2: 2:1 asymmetric grid on wide frames, stacked on narrow phones */}
              <div className="grid grid-cols-1 gap-3 @4xl/venti:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Card title="Pratiche chiuse · settimana" description="Totale 168 attività completate" end={<Badge variant="secondary">7–13 dic</Badge>}>
                  <BarChart
                    aria-label="Pratiche chiuse per giorno"
                    data={WEEKLY_TICKETS}
                    xKey="day"
                    series={[{ key: 'chiuse', label: 'Chiuse' }]}
                    height={chartHeight}
                    showLegend={false}
                  />
                </Card>

                <Card title="In scadenza oggi" end={<Button variant="ghost" size="xs" onClick={() => setPlace('records')}>Tutte</Button>} gap="sm">
                  <ItemList aria-label="Scadenze di oggi" divided flush className="flex-1 [&>li]:flex-1">
                    {visibleTasks.filter((t) => t.group === 'today').map((t) => (
                      <ItemRow
                        key={t.id}
                        wrapTitle
                        title={t.title}
                        meta={<Text variant="note" numeric>{t.due}</Text>}
                        actions={<CopyButton value={t.title} label={'Copia titolo · ' + t.title} size="icon-sm" />}
                        done={t.done}
                        control={<Checkbox checked={t.done} onCheckedChange={() => toggleTaskDone(t.id)} aria-label={t.title} />}
                        onClick={() => { setSelectedTaskId(t.id); setPlace('records') }}
                      />
                    ))}
                  </ItemList>
                </Card>
              </div>

              {/* Bento row 3: 1:1 grid on wide frames, stacked on narrow phones */}
              <div className="grid grid-cols-1 gap-3 @2xl/venti:grid-cols-2">
                <Card title="Team attivo" end={<Badge variant="secondary">3 online</Badge>}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Membro</TableHead>
                        <TableHead>Dispositivi</TableHead>
                        <TableHead>Ultimo accesso</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {TEAM_USERS.map((u) => (
                        <TableRow key={u.handle}>
                          <TableCell><Text variant="strong">{u.name}</Text></TableCell>
                          <TableCell><Text numeric>{u.devices}</Text></TableCell>
                          <TableCell>{u.lastSeen}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>

                <Card title="Posta recente" end={<Button variant="ghost" size="xs" onClick={() => setPlace('mail')}>Apri posta</Button>} gap="sm">
                  <ItemList aria-label="Messaggi recenti" divided flush>
                    {visibleMail.slice(0, 3).map((m) => (
                      <ItemRow
                        key={m.id}
                        leading={<Avatar name={m.from} size="sm" />}
                        title={m.from}
                        wrapDescription
                        description={m.subject}
                        meta={m.time}
                        unread={m.unread}
                        onClick={() => { openMail(m); setPlace('mail') }}
                      />
                    ))}
                  </ItemList>
                </Card>
              </div>
            </div>
          </Page>
        ) : place === 'mail' ? (
          <ContentSplit
            width="lg"
            asideLabel="Elenco messaggi"
            show={mailPane}
            onPanesChange={setPanes}
            aside={
              <Panel
                title="Posta in arrivo"
                hideHeader={!desktop}
                subtitle={`${visibleMail.length} messaggi · ${unreadCount} non letti`}
                tools={
                  <Column gap="sm" fill>
                    <SearchField
                      aria-label="Cerca nella posta"
                      placeholder="Cerca messaggi…"
                      value={mailQuery}
                      onValueChange={setMailQuery}
                    />
                    <ToggleGroup aria-label="Filtro posta" value={mailFilter} onValueChange={(v) => setMailFilter(v as MailFilter)} fill>
                      <ToggleGroupItem value="all">Tutti</ToggleGroupItem>
                      <ToggleGroupItem value="unread">Non letti</ToggleGroupItem>
                      <ToggleGroupItem value="flagged">In evidenza</ToggleGroupItem>
                    </ToggleGroup>
                  </Column>
                }
              >
                <Column pad="sm">
                  <ItemList aria-label="Messaggi" divided>
                    {visibleMail.map((m) => (
                      <ItemRow
                        key={m.id}
                        leading={<Avatar name={m.from} size="sm" />}
                        title={m.from}
                        description={`${m.subject} — ${m.preview}`}
                        meta={m.time}
                        unread={m.unread}
                        current={m.id === activeMail?.id}
                        onClick={() => openMail(m)}
                      />
                    ))}
                  </ItemList>
                </Column>
              </Panel>
            }
          >
            {activeMail ? (
              <Panel
                title={activeMail.subject}
                subtitle={`${activeMail.from} · ${activeMail.time}`}
                actions={
                  <Cluster gap="xs">
                    {panes === 1 ? (
                      <Button variant="ghost" size="sm" onClick={() => setMailPane('aside')}>
                        <Icon name="back" />
                        Elenco
                      </Button>
                    ) : null}
                    <Button variant="outline" size="sm" onClick={() => notify('Messaggio archiviato.')}>
                      Archivia
                    </Button>
                  </Cluster>
                }
              >
                <Page>
                  <Column width="prose" gap="lg">
                  <Cluster wrap={false} gap="md" align="center">
                    <Avatar name={activeMail.from} size="sm" />
                    <Column gap="xs">
                      <Text variant="strong">{activeMail.from}</Text>
                      <Text variant="note">{activeMail.address}</Text>
                    </Column>
                    <Spacer />
                    <CopyButton
                      value={activeMail.address}
                      label="Copia email"
                      copiedLabel="Copiata"
                      showLabel
                      confirmFill
                      variant="outline"
                      size="xs"
                    />
                    <Badge variant="secondary">{activeMail.folder}</Badge>
                  </Cluster>

                  <Separator />

                  <Column gap="md">
                    {activeMail.body.map((p, idx) => (
                      <Text key={`${activeMail.id}-${idx}`} as="p" variant="soft">
                        {p}
                      </Text>
                    ))}
                  </Column>

                  {activeMail.attachment ? (
                    <Card>
                      <Split>
                        <Cluster gap="sm" align="center">
                          <Icon name="file" />
                          <Column gap="xs">
                            <Text variant="strong">{activeMail.attachment.name}</Text>
                            <Text variant="caption">{activeMail.attachment.size}</Text>
                          </Column>
                        </Cluster>
                        <Button variant="outline" size="sm" onClick={() => setViewerOpen(true)}>
                          Anteprima
                        </Button>
                      </Split>
                    </Card>
                  ) : null}

                  <Column gap="sm">
                    <Textarea
                      aria-label="Testo risposta"
                      placeholder={`Rispondi a ${activeMail.from}…`}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <Cluster>
                      <Spacer />
                      <Button variant="ghost" size="sm" onClick={() => setReplyText('')}>Annulla</Button>
                      <Button
                        size="sm"
                        disabled={!replyText.trim()}
                        disabledReason="Scrivi prima una risposta"
                        animated={animated}
                        onClick={sendReply}
                      >
                        Invia
                        <Icon name="send" />
                      </Button>
                    </Cluster>
                  </Column>
                  </Column>
                </Page>
              </Panel>
            ) : null}
          </ContentSplit>
        ) : place === 'records' ? (
          <Panel
            title="Oggi"
            hideHeader={!desktop}
            subtitle={`${openTaskCount} attività`}
            tools={
              <Column fill>
                <Input
                  aria-label="Aggiungi attività"
                  placeholder="+ Aggiungi attività in Oggi…"
                  value={quickTask}
                  onChange={(e) => setQuickTask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addQuickTask()
                  }}
                />
              </Column>
            }
          >
            <Column pad="lg" gap="lg">
              {(
                [
                  { id: 'today', label: 'Oggi' },
                  { id: 'tomorrow', label: 'Domani' },
                  { id: 'week', label: 'Prossimi 7 giorni' },
                ] as const
              ).map((grp) => {
                const list = visibleTasks.filter((t) => t.group === grp.id)
                if (list.length === 0) return null
                return (
                  <Column key={grp.id} gap="xs">
                    <Cluster gap="sm" align="center">
                      <Text variant="strong">{grp.label}</Text>
                      <Text variant="note" numeric>{list.length}</Text>
                    </Cluster>
                    <ItemList aria-label={grp.label} divided flush>
                      {list.map((t) => (
                        <ItemRow
                          key={t.id}
                          title={t.title}
                          meta={<Text variant="note" numeric>{t.due}</Text>}
                          done={t.done}
                          current={t.id === activeTask?.id}
                          control={
                            <Checkbox
                              checked={t.done}
                              onCheckedChange={() => toggleTaskDone(t.id)}
                              aria-label={t.title}
                            />
                          }
                          onClick={() => setSelectedTaskId(t.id)}
                        />
                      ))}
                    </ItemList>
                  </Column>
                )
              })}
            </Column>
          </Panel>
        ) : place === 'agenda' ? (
          <Page>
            <Column gap="md">
              <Heading level={desktop ? titleLevel : 2} size="section">Agenda dello studio</Heading>
              <div className="h-128 overflow-hidden rounded-md border border-line">
                <Schedule
                  aria-label="Calendario Studio Venti"
                  events={agendaEvents}
                  rows={STUDIO_TEAMS}
                  rowsLabel="Area"
                  defaultView="week"
                  defaultDate="2026-12-10"
                  today="2026-12-10"
                  nowMinutes={10 * 60 + 45}
                  startHour={8}
                  endHour={19}
                  animated={animated}
                  onSlotSelect={(slot: ScheduleSlot) => {
                    const created: ScheduleEvent = {
                      id: `ag-${Date.now()}`,
                      title: 'Nuovo appuntamento',
                      start: slot.allDay ? slot.date : `${slot.date}T${slot.startTime ?? '10:00'}`,
                      end: slot.allDay ? slot.date : `${slot.date}T${slot.endTime ?? '11:00'}`,
                      allDay: slot.allDay,
                      color: COLORS[3],
                      row: slot.row ?? undefined,
                    }
                    setAgendaEvents((prev) => [...prev, created])
                    notify('Appuntamento aggiunto in Agenda.')
                  }}
                />
              </div>
            </Column>
          </Page>
        ) : (
          <Page>
            <Column width="page" gap="lg">
              <Card title="Nuova sede o reparto" description="Configurazione guidata che conserva le risposte tornando indietro.">
                {activated ? (
                  <Empty
                    title={<span ref={activatedTitle} tabIndex={-1} className="outline-hidden">Reparto «{workspaceName}» attivato</span>}
                    description={workspacePlan === 'team' ? 'Posta, pratiche e agenda sono condivise con il team.' : 'Contratti e allegati firmati vanno in archivio.'}
                    action={
                      <Button
                        variant="outline"
                        onAction={() => {
                          followFocus.current = true
                          setWizardStep(0)
                          setWorkspaceName('')
                          setActivated(false)
                        }}
                      >
                        Aggiungi un altro
                      </Button>
                    }
                  />
                ) : (
                  <Wizard
                    label="Configurazione reparto"
                    current={wizardStep}
                    onCurrentChange={setWizardStep}
                    finishLabel="Attiva reparto"
                    animated={animated}
                    onFinish={() => {
                      followFocus.current = true
                      setActivated(true)
                    }}
                    steps={[
                      {
                        id: 'ws-name',
                        label: 'Reparto',
                        title: 'Nome del reparto',
                        canContinue: workspaceName.trim().length > 0,
                        blockedReason: 'Inserisci un nome valido',
                      },
                      { id: 'ws-plan', label: 'Profilo', title: 'Scegli il profilo operativo' },
                    ]}
                  >
                    {(step) =>
                      step.id === 'ws-name' ? (
                        <FormField label="Nome reparto">
                          <Input
                            ref={nameField}
                            aria-label="Nome reparto"
                            value={workspaceName}
                            onChange={(e) => setWorkspaceName(e.target.value)}
                          />
                        </FormField>
                      ) : (
                        <RadioGroup
                          aria-label="Profilo operativo"
                          value={workspacePlan}
                          onValueChange={setWorkspacePlan}
                        >
                          <RadioGroupItem value="team">
                            Studio condiviso — posta a 3 colonne, pratiche e agenda team
                          </RadioGroupItem>
                          <RadioGroupItem value="audit">
                            Conformità &amp; archivio — conservazione contratti e firma allegati
                          </RadioGroupItem>
                        </RadioGroup>
                      )
                    }
                  </Wizard>
                )}
              </Card>
            <Card title="Utenti dello studio" description="Accessi attivi e dispositivi autorizzati." end={<Badge variant="secondary">3 attivi</Badge>}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Dispositivi</TableHead>
                    <TableHead>Ultimo accesso</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TEAM_USERS.map((u) => (
                    <TableRow key={u.handle}>
                      <TableCell><Text variant="strong">{u.name}</Text></TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell><Text numeric>{u.devices}</Text></TableCell>
                      <TableCell>{u.lastSeen}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            <Card title="Servizio AI" description="Riordina le note e prepara le bozze di risposta.">
              <Grid min="md" gap="md">
                <FormField label="Indirizzo endpoint">
                  <Input value={settings.endpoint} onChange={(e) => setSettings((s) => ({ ...s, endpoint: e.target.value }))} />
                </FormField>
                <FormField label="Modello">
                  <Input value={settings.model} onChange={(e) => setSettings((s) => ({ ...s, model: e.target.value }))} />
                </FormField>
              </Grid>
              <Separator />
              <Column gap="xs">
                <SettingRow
                  label="Riepilogo mattutino"
                  description="Una sintesi delle pratiche in scadenza alle 08:30"
                  control={<Switch bouncy animated={animated} checked={settings.dailyDigest} onCheckedChange={(dailyDigest) => setSettings((s) => ({ ...s, dailyDigest }))} aria-label="Riepilogo mattutino" />}
                />
                <SettingRow
                  label="Ore di silenzio"
                  description="Sospende le notifiche fuori dall'orario di lavoro"
                  control={<Switch bouncy animated={animated} checked={settings.quietHours} onCheckedChange={(quietHours) => setSettings((s) => ({ ...s, quietHours }))} aria-label="Ore di silenzio" />}
                />
                <SettingRow
                  label="Archivio automatico"
                  description="Sposta le conversazioni chiuse dopo 30 giorni"
                  control={<Switch bouncy animated={animated} checked={settings.autoArchive} onCheckedChange={(autoArchive) => setSettings((s) => ({ ...s, autoArchive }))} aria-label="Archivio automatico" />}
                />
              </Column>
              <Cluster>
                <Spacer />
                <Button
                  morph
                  variant="outline"
                  confirmText="Salvato"
                  animated={animated}
                  onAction={async () => {
                    await new Promise((resolve) => setTimeout(resolve, 600))
                    notify('Impostazioni salvate.')
                  }}
                >
                  Salva modifiche
                </Button>
              </Cluster>
            </Card>
            </Column>
          </Page>
        )}
      </ThemeShell>
      <AttachmentViewer
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        title="Contratto-fornitura-v4.pdf"
        status={{ kind: 'ready' }}
        pages={[{ width: 800, height: 500, src: '/photos/cover.jpg' }]}
        zoom={viewerZoom}
        onZoomChange={setViewerZoom}
        rotation={viewerRotation}
        onRotationChange={setViewerRotation}
        animated={animated}
      />
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} animated={animated} />
    </>
  )
}

export function AshfallDemo(props: AshfallDemoProps) {
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <AshfallDemoInner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
