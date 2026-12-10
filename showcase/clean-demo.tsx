// Live Clean (Office / Professional / Modern) direction preview: reproduces the three model office workflows from
// docs/specs/style-directions.md §8.3 & §12 (3-column Mail after Qamille, Tasks/Records with Inspector after Ethel,
// and airy hairline Settings/Admin) using only Sigrid's `DirectionShell direction="clean"` and standard components.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider, directionFrame, type ThemeScheme } from '../src/index'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  Grid,
  Heading,
  Icon,
  Input,
  Page,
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
} from '../src/primitives'
import { FormField, ItemList, ItemRow, SearchField, SettingRow, Toasts, type ToastItem } from '../src/components'
import {
  ContentSplit,
  DirectionShell,
  Inspector,
  NavItem,
  Panel,
  SidebarAccount,
  SidebarGroup,
  ToolbarButton,
  type DirectionPlace,
} from '../src/layout'
import { CommandPalette, CommandsProvider, formatKeys, useCommand, useCommandPalette } from '../src/assemblies'

export const OFFICE_SEEDS = [
  { id: 'indigo', label: 'Indigo (Linear / Qamille)', color: '#4f46e5' },
  { id: 'graphite', label: 'Obsidian (Vercel / Notion)', color: '#18181b' },
  { id: 'blue', label: 'Cobalt (Stripe)', color: '#2563eb' },
  { id: 'teal', label: 'Teal (Ethel)', color: '#00857a' },
  { id: 'green', label: 'Forest', color: '#058527' },
] as const

type PlaceId = 'mail' | 'records' | 'settings'
type MailFilter = 'all' | 'unread' | 'flagged'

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
    id: 't1',
    title: 'Leggere i termini del nuovo contratto',
    project: 'Contratto elettrico',
    due: 'Oggi',
    tag: 'contratti',
    priority: 'p1',
    done: false,
    notes: 'Controllare clausola di rinnovo automatico e penale di uscita anticipata.',
    subtasks: [
      { id: 's1', label: 'Stampare la bozza aggiornata', done: true },
      { id: 's2', label: 'Segnare le clausole da chiarire', done: false },
      { id: 's3', label: 'Chiamare il referente amministrativo', done: false },
    ],
  },
  {
    id: 't2',
    title: 'Approvare preventivo fornitore cloud',
    project: 'Infrastruttura',
    due: 'Domani',
    tag: 'ufficio',
    priority: 'p2',
    done: false,
    notes: 'Verificare scaglione storage incluso nel piano annuale.',
    subtasks: [
      { id: 's4', label: 'Confrontare fascia attuale', done: true },
      { id: 's5', label: 'Confermare ordine via email', done: false },
    ],
  },
  {
    id: 't3',
    title: 'Preparare agenda allineamento clienti',
    project: 'Progetti',
    due: 'Ven 12 dic',
    tag: 'clienti',
    priority: 'p3',
    done: false,
    notes: 'Tre punti fissi: stato consegne, rischi aperti, calendario gennaio.',
    subtasks: [],
  },
  {
    id: 't4',
    title: 'Archiviare fatture trimestre Q3',
    project: 'Amministrazione',
    due: 'Completato',
    tag: 'archivio',
    priority: 'none',
    done: true,
    notes: 'Caricate nella cartella condivisa con indice CSV.',
    subtasks: [],
  },
]

const TEAM_USERS = [
  { name: 'Elena Conti', handle: '@elena', email: 'elena.conti@studio-venti.it', devices: '2 / 5', lastSeen: 'Oggi, 10:42' },
  { name: 'Marco Rinaldi', handle: '@marco', email: 'm.rinaldi@northline.eu', devices: '3 / 5', lastSeen: 'Oggi, 09:15' },
  { name: 'Giulia Ferri', handle: '@giulia', email: 'g.ferri@studio-venti.it', devices: '1 / 5', lastSeen: 'Ieri, 17:30' },
] as const

export type CleanDemoProps = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  useDirectionFrame?: boolean
  desktop?: boolean
  initialPlace?: PlaceId
}

function CleanDemoInner({ scheme, onToggleScheme, useDirectionFrame = true, desktop = true, initialPlace = 'mail' }: CleanDemoProps) {
  const [place, setPlace] = React.useState<PlaceId>(initialPlace)
  const [messages, setMessages] = React.useState<readonly MailMessage[]>(INITIAL_MAIL)
  const [mailFilter, setMailFilter] = React.useState<MailFilter>('all')
  const [mailQuery, setMailQuery] = React.useState('')
  const [activeMailId, setActiveMailId] = React.useState<string>('m1')
  const [mailPane, setMailPane] = React.useState<'aside' | 'main'>('aside')
  const [panes, setPanes] = React.useState<1 | 2>(desktop ? 2 : 1)
  const [replyText, setReplyText] = React.useState('')

  const [tasks, setTasks] = React.useState<readonly TaskRecord[]>(INITIAL_TASKS)
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(desktop ? 't1' : null)

  const [settings, setSettings] = React.useState({
    endpoint: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    dailyDigest: true,
    quietHours: true,
    autoArchive: false,
  })
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const palette = useCommandPalette()

  const notify = React.useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setNotices((list) => [...list.slice(-2), { id, text }])
  }, [])

  const unreadCount = messages.filter((m) => m.unread).length
  const openTaskCount = tasks.filter((t) => !t.done).length

  const places: readonly DirectionPlace[] = [
    { id: 'mail', label: 'Posta', icon: 'mail', count: unreadCount, countLabel: 'non letti' },
    { id: 'records', label: 'Pratiche', icon: 'check', count: openTaskCount, countLabel: 'aperte' },
    { id: 'settings', label: 'Impostazioni', icon: 'settings' },
  ]

  useCommand({ id: 'clean.mail', label: 'Vai a Posta', group: 'Viste', icon: <Icon name="mail" />, run: () => setPlace('mail') })
  useCommand({ id: 'clean.records', label: 'Vai a Pratiche', group: 'Viste', icon: <Icon name="check" />, run: () => setPlace('records') })
  useCommand({ id: 'clean.settings', label: 'Vai a Impostazioni', group: 'Viste', icon: <Icon name="settings" />, run: () => setPlace('settings') })

  const visibleMail = React.useMemo(() => {
    const q = mailQuery.trim().toLowerCase()
    return messages.filter((m) => {
      if (mailFilter === 'unread' && !m.unread) return false
      if (mailFilter === 'flagged' && !m.flagged) return false
      if (q && !m.from.toLowerCase().includes(q) && !m.subject.toLowerCase().includes(q) && !m.preview.toLowerCase().includes(q)) return false
      return true
    })
  }, [messages, mailFilter, mailQuery])

  const activeMail = visibleMail.find((m) => m.id === activeMailId) ?? visibleMail[0] ?? null
  const activeTask = tasks.find((t) => t.id === selectedTaskId) ?? null
  const focusTask = tasks.find((t) => !t.done) ?? tasks[0]!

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

  const shellTarget = useDirectionFrame
    ? { direction: 'clean' as const }
    : { frame: directionFrame('clean') }

  return (
    <>
      <DirectionShell
        {...shellTarget}
        brand="Studio Desk"
        places={places}
        place={place}
        onPlaceChange={(id) => setPlace(id as PlaceId)}
        tools={
          <>
            <ToolbarButton
              label={scheme === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
              icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
              variant="quiet"
              onClick={onToggleScheme}
            />
            <ToolbarButton
              label="Comandi"
              icon={<Icon name="search" />}
              shortcut={formatKeys('Ctrl+K')}
              variant="quiet"
              onClick={() => palette.setOpen(true)}
            >
              Comandi
            </ToolbarButton>
          </>
        }
        sidebarExtra={
          <SidebarGroup label="Aree">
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
              title={activeTask?.title ?? 'Dettaglio pratica'}
              open={activeTask !== null}
              onOpenChange={(open) => {
                if (!open) setSelectedTaskId(null)
              }}
              footer={
                activeTask ? (
                  <>
                    <Button variant="ghost" onClick={() => { setSelectedTaskId(null); notify('Pratica rimossa.') }}>
                      Elimina
                    </Button>
                    <Spacer />
                    <Button onClick={() => notify('Modifiche salvate.')}>Salva</Button>
                  </>
                ) : undefined
              }
            >
              {activeTask ? (
                <Column gap="lg">
                  <FormField label="Titolo">
                    <Input value={activeTask.title} onChange={(e) => updateTask(activeTask.id, { title: e.target.value })} />
                  </FormField>
                  <FormField label="Note">
                    <Textarea value={activeTask.notes} onChange={(e) => updateTask(activeTask.id, { notes: e.target.value })} />
                  </FormField>
                  <FormField label="Progetto">
                    <Select
                      value={activeTask.project}
                      onValueChange={(project) => updateTask(activeTask.id, { project })}
                      options={[
                        { value: 'Contratto elettrico', label: 'Contratto elettrico' },
                        { value: 'Infrastruttura', label: 'Infrastruttura' },
                        { value: 'Progetti', label: 'Progetti' },
                        { value: 'Amministrazione', label: 'Amministrazione' },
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
                  {activeTask.subtasks.length > 0 ? (
                    <Column gap="sm">
                      <Heading size="label" level={3}>Sotto-attività</Heading>
                      <ItemList aria-label="Sotto-attività" flush>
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
                    </Column>
                  ) : null}
                </Column>
              ) : null}
            </Inspector>
          ) : undefined
        }
        overlays={<CommandPalette />}
      >
        {place === 'mail' ? (
          <ContentSplit
            width="lg"
            asideLabel="Elenco messaggi"
            show={mailPane}
            onPanesChange={setPanes}
            aside={
              <Panel
                title="Posta in arrivo"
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
                    <Badge variant="secondary">{activeMail.folder}</Badge>
                  </Cluster>

                  <Separator />

                  <Column gap="md">
                    {activeMail.body.map((p, idx) => (
                      <Text key={idx} as="p" variant="soft">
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
                        <Button variant="outline" size="sm" onClick={() => notify(`Aperto ${activeMail.attachment!.name}`)}>
                          Apri
                        </Button>
                      </Split>
                    </Card>
                  ) : null}

                  <Card title="Risposta rapida" gap="md">
                    <Textarea
                      aria-label="Testo risposta"
                      placeholder={`Rispondi a ${activeMail.from}…`}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <Cluster>
                      <Spacer />
                      <Button variant="outline" size="sm" onClick={() => setReplyText('')}>Annulla</Button>
                      <Button size="sm" onClick={sendReply}>
                        <Icon name="send" />
                        Invia risposta
                      </Button>
                    </Cluster>
                  </Card>
                  </Column>
                </Page>
              </Panel>
            ) : null}
          </ContentSplit>
        ) : place === 'records' ? (
          <Page>
            <Column width="page" gap="lg">
            {/* Now focus card: hairline border, zero shadow; yields solid accent to docked Inspector (R3) */}
            <Card>
              <Split>
                <Column gap="xs">
                  <Text variant="kicker">Adesso</Text>
                  <Heading size="card" level={2}>{focusTask.title}</Heading>
                  <Text variant="note">{focusTask.project} · {focusTask.due}</Text>
                </Column>
                <Cluster gap="sm">
                  <Button variant="outline" onClick={() => setSelectedTaskId(focusTask.id)}>Dettagli</Button>
                  <Button variant={activeTask ? 'outline' : 'default'} onClick={() => { toggleTaskDone(focusTask.id); notify('Pratica completata.') }}>
                    Completa
                  </Button>
                </Cluster>
              </Split>
            </Card>

            <Card title="Pratiche di oggi" end={`${openTaskCount} aperte`} gap="sm">
              <ItemList aria-label="Elenco pratiche" divided flush>
                {tasks.map((t) => (
                  <ItemRow
                    key={t.id}
                    title={t.title}
                    description={`${t.project} · ${t.due}`}
                    end={<Badge variant="secondary">{t.tag}</Badge>}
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
            </Card>
            </Column>
          </Page>
        ) : (
          <Page>
            <Column width="page" gap="lg">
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
                  control={<Switch checked={settings.dailyDigest} onCheckedChange={(dailyDigest) => setSettings((s) => ({ ...s, dailyDigest }))} aria-label="Riepilogo mattutino" />}
                />
                <SettingRow
                  label="Ore di silenzio"
                  description="Sospende le notifiche fuori dall'orario di lavoro"
                  control={<Switch checked={settings.quietHours} onCheckedChange={(quietHours) => setSettings((s) => ({ ...s, quietHours }))} aria-label="Ore di silenzio" />}
                />
                <SettingRow
                  label="Archivio automatico"
                  description="Sposta le conversazioni chiuse dopo 30 giorni"
                  control={<Switch checked={settings.autoArchive} onCheckedChange={(autoArchive) => setSettings((s) => ({ ...s, autoArchive }))} aria-label="Archivio automatico" />}
                />
              </Column>
              <Cluster>
                <Spacer />
                <Button onClick={() => notify('Impostazioni salvate.')}>Salva modifiche</Button>
              </Cluster>
            </Card>
            </Column>
          </Page>
        )}
      </DirectionShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} />
    </>
  )
}

export function CleanDemo(props: CleanDemoProps) {
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider>
        <CleanDemoInner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
