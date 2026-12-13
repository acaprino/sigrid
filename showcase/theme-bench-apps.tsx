// Two small test apps for the themes, drawn in any theme by the theme pages and the theme bench: `SpecimenApp` lays
// every control out in its states (resting, chosen, disabled, invalid, loading, failed) so a theme is checked at a
// glance, and `FrontDeskApp` is a short service-desk flow (a queue, a request form that validates, a confirmation)
// that exercises lists, fields, dialogs and feedback together.
import * as React from 'react'
import { frameById, type ThemePresetId, type ThemeScheme } from '../src/index'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  Heading,
  Icon,
  Input,
  Kbd,
  Loading,
  Page,
  Progress,
  ProgressRing,
  RadioGroup,
  RadioGroupItem,
  Select,
  Skeleton,
  Slider,
  Spacer,
  Split,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  Text,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
} from '../src/primitives'
import { ConfirmDialog, Dialog, FormField, ItemGroup, ItemList, ItemRow, Metric, SearchField, SettingRow, Toasts, type ToastItem } from '../src/components'
import { ThemeShell, ToolbarButton, type ThemePlace } from '../src/layout'
import { CommandPalette, CommandsProvider, useCommand } from '../src/assemblies'

export type BenchAppProps = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  themePreset?: ThemePresetId | null
  desktop?: boolean
  place?: string
  onPlaceChange?: (place: string) => void
  animated?: boolean
  keysIn?: string
}

/** A theme's own frame, or the workspace frame on the neutral base. */
const shellTargetOf = (themePreset: ThemePresetId | null | undefined) => (themePreset ? { theme: themePreset } : { frame: frameById('workspace') })

function useNotices() {
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const notify = React.useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setNotices((list) => [...list.slice(-2), { id, text }])
  }, [])
  const dismiss = React.useCallback((id: string) => setNotices((list) => list.filter((n) => n.id !== id)), [])
  return { notices, notify, dismiss }
}

function SchemeTool({ scheme, onToggleScheme }: Pick<BenchAppProps, 'scheme' | 'onToggleScheme'>) {
  return (
    <ToolbarButton
      label={scheme === 'dark' ? 'Switch to light scheme' : 'Switch to dark scheme'}
      icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
      variant="quiet"
      onClick={onToggleScheme}
    />
  )
}

// ---------------------------------------------------------------------------------------------------------------------
// Specimen: every control in its states.

export const SPECIMEN_PLACES = [
  { id: 'controls', label: 'Controls', icon: 'sliders' },
  { id: 'fields', label: 'Fields', icon: 'fileText' },
  { id: 'surfaces', label: 'Surfaces', icon: 'layers' },
  { id: 'states', label: 'States', icon: 'info' },
] as const satisfies readonly ThemePlace[]

const BADGE_TONES = ['success', 'warning', 'danger', 'info'] as const
const BUTTON_VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive'] as const

function SpecimenInner({ scheme, onToggleScheme, themePreset, desktop = true, place: controlledPlace, onPlaceChange, animated = true }: BenchAppProps) {
  const [internalPlace, setInternalPlace] = React.useState<string>('controls')
  const place = SPECIMEN_PLACES.some((p) => p.id === controlledPlace) ? controlledPlace! : internalPlace
  const setPlace = (next: string) => {
    setInternalPlace(next)
    onPlaceChange?.(next)
  }
  const { notices, notify, dismiss } = useNotices()
  const [toggle, setToggle] = React.useState('week')
  const [tab, setTab] = React.useState('general')
  const [volume, setVolume] = React.useState(60)
  const [plan, setPlan] = React.useState('team')
  const [region, setRegion] = React.useState('eu')
  const [checks, setChecks] = React.useState({ a: true, b: false })
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')

  return (
    <>
      <ThemeShell
        {...shellTargetOf(themePreset)}
        desktop={desktop}
        animated={animated}
        brand="Specimen"
        places={SPECIMEN_PLACES}
        place={place}
        onPlaceChange={setPlace}
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        {place === 'controls' ? (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>Controls</Heading> : null}
              <Card title="Buttons" description="Each variant resting, then disabled" data-primary-free="">
                <Cluster gap="sm" wrap>
                  {BUTTON_VARIANTS.map((variant) => <Button key={variant} variant={variant} onClick={() => notify(`Pressed ${variant}.`)}>{variant === 'default' ? 'Primary' : variant[0]!.toUpperCase() + variant.slice(1)}</Button>)}
                </Cluster>
                <Cluster gap="sm" wrap>
                  {BUTTON_VARIANTS.map((variant) => <Button key={variant} variant={variant} disabled>{variant === 'default' ? 'Primary' : variant[0]!.toUpperCase() + variant.slice(1)}</Button>)}
                </Cluster>
                <Cluster gap="sm" wrap align="center">
                  <Button size="lg">Large</Button>
                  <Button>Default</Button>
                  <Button size="sm">Small</Button>
                  <Button size="xs">Extra small</Button>
                  <Button loading loadingText="Saving">Save</Button>
                  <Button variant="outline">
                    <Icon name="plus" />
                    With icon
                  </Button>
                  <Button variant="outline">
                    Confirm
                    <Kbd>Enter</Kbd>
                  </Button>
                  <Tooltip label="Refresh">
                    <Button variant="outline" size="icon" aria-label="Refresh" onClick={() => notify('Refreshed.')}><Icon name="refresh" /></Button>
                  </Tooltip>
                </Cluster>
              </Card>
              <Card title="Choices" description="Segments, tabs, checks, radios, switches and a slider">
                <Cluster gap="lg" wrap align="center">
                  <ToggleGroup aria-label="Range" value={toggle} onValueChange={(next) => next && setToggle(next)} animated={animated}>
                    <ToggleGroupItem value="day">Day</ToggleGroupItem>
                    <ToggleGroupItem value="week">Week</ToggleGroupItem>
                    <ToggleGroupItem value="month">Month</ToggleGroupItem>
                  </ToggleGroup>
                  <Tabs value={tab} onValueChange={setTab} animated={animated}>
                    <TabsList aria-label="Sample settings">
                      <TabsTrigger value="general">General</TabsTrigger>
                      <TabsTrigger value="members">Members</TabsTrigger>
                      <TabsTrigger value="billing" disabled>Billing</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </Cluster>
                <Cluster gap="lg" wrap align="start">
                  <Column gap="sm">
                    <Checkbox label="Email me a summary" checked={checks.a} onCheckedChange={(on) => setChecks((c) => ({ ...c, a: on === true }))} />
                    <Checkbox label="Include archived items" checked={checks.b} onCheckedChange={(on) => setChecks((c) => ({ ...c, b: on === true }))} />
                    <Checkbox label="Locked by your plan" checked disabled />
                  </Column>
                  <RadioGroup aria-label="Plan" value={plan} onValueChange={setPlan}>
                    <RadioGroupItem value="solo">Solo</RadioGroupItem>
                    <RadioGroupItem value="team">Team</RadioGroupItem>
                    <RadioGroupItem value="company" disabled>Company</RadioGroupItem>
                  </RadioGroup>
                  <Column gap="sm">
                    <Cluster gap="sm" align="center"><Switch defaultChecked aria-label="Sync on" /><Text>Sync on</Text></Cluster>
                    <Cluster gap="sm" align="center"><Switch aria-label="Sync off" /><Text>Sync off</Text></Cluster>
                    <Cluster gap="sm" align="center"><Switch disabled aria-label="Sync unavailable" /><Text variant="note">Unavailable</Text></Cluster>
                  </Column>
                </Cluster>
                <Slider aria-label="Volume" min={0} max={100} value={volume} onValueChange={setVolume} />
              </Card>
              <Card title="Menu and window" description="A menu with shortcuts and a modal window">
                <Cluster gap="sm" wrap>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline">
                        Actions
                        <Icon name="chevronDown" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-56" animated={animated}>
                      <DropdownMenuItem onSelect={() => notify('Duplicated.')}>
                        Duplicate
                        <DropdownMenuShortcut>Ctrl D</DropdownMenuShortcut>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => notify('Link copied.')}>Copy link</DropdownMenuItem>
                      <DropdownMenuItem disabled>Move to…</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => notify('Archived.')}>Archive</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button variant="outline" onClick={() => setDialogOpen(true)}>Open a window</Button>
                </Cluster>
              </Card>
            </Column>
          </Page>
        ) : place === 'fields' ? (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>Fields</Heading> : null}
              <Card title="Text and choice" description="Resting, with help, invalid and disabled">
                <div className="grid grid-cols-1 gap-4 @xl/content:grid-cols-2">
                  <FormField label="Workspace name" help="Shown in the title bar."><Input defaultValue="Northline" /></FormField>
                  <FormField label="Contact address" error="Write an address with an @." required><Input defaultValue="ada.northline" /></FormField>
                  <FormField label="Region">
                    <Select
                      aria-label="Region"
                      value={region}
                      onValueChange={(next) => next && setRegion(next)}
                      options={[
                        { value: 'eu', label: 'Europe' },
                        { value: 'us', label: 'United States' },
                        { value: 'apac', label: 'Asia Pacific' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Billing code" help="Set by your administrator."><Input defaultValue="NL-2026-0041" disabled /></FormField>
                </div>
                <FormField label="Notes"><Textarea rows={3} placeholder="Add details for the team" /></FormField>
                <SearchField aria-label="Search fields" placeholder="Search…" value={search} onValueChange={setSearch} />
              </Card>
              <Card title="Settings rows" description="A name at the start, its control at the end">
                <Column gap="xs">
                  <SettingRow label="Weekly digest" description="A summary every Monday at 08:00" control={<Switch defaultChecked aria-label="Weekly digest" />} />
                  <SettingRow label="Language" description="English (United Kingdom)" onClick={() => notify('Language options opened.')} />
                  <SettingRow label="Two-step sign-in" description="Required by your organisation" control={<Switch checked disabled aria-label="Two-step sign-in" />} />
                </Column>
              </Card>
            </Column>
          </Page>
        ) : place === 'surfaces' ? (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>Surfaces</Heading> : null}
              <div className="grid grid-cols-2 gap-4 @2xl/content:grid-cols-4">
                <Metric label="Open requests" value={128} delta={{ value: '+6%', direction: 'up', tone: 'neutral' }} sparkline={[90, 96, 104, 99, 112, 121, 128]} />
                <Metric label="First reply" value="42 min" delta={{ value: '-11%', direction: 'down', tone: 'success' }} caption="median" />
                <Metric label="Resolved today" value={57} delta={{ value: '0%', direction: 'flat' }} />
                <Metric label="Satisfaction" value="94.6%" delta={{ value: '-0.8 pt', direction: 'down' }} />
              </div>
              <Card title="Type and status" description="The text levels and the status tones">
                <Column gap="sm">
                  <Heading size="section" level={3}>Section heading</Heading>
                  <Text>Body text reads at the theme's base size, with <Text as="span" variant="strong">strong words</Text> where a name matters.</Text>
                  <Text variant="soft">Soft text carries secondary detail without leaving the reading line.</Text>
                  <Text variant="note">A note sits under a title or beside a figure.</Text>
                </Column>
                <Cluster gap="sm" wrap>
                  {BADGE_TONES.map((tone) => <Badge key={tone} tone={tone}>{tone[0]!.toUpperCase() + tone.slice(1)}</Badge>)}
                  <Badge>Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="outline">Outline</Badge>
                </Cluster>
              </Card>
              <Card title="Table" description="Headings, numbers at the end and a chosen row">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead align="end">Open</TableHead>
                      <TableHead align="end">Closed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      ['Ada Marsh', 'Lead', 14, 212],
                      ['Leo Santos', 'Agent', 22, 187],
                      ['Noor Haddad', 'Agent', 9, 240],
                    ].map(([name, role, open, closed], index) => (
                      <TableRow key={name} data-state={index === 1 ? 'selected' : undefined}>
                        <TableCell>
                          <Cluster gap="sm" align="center"><Avatar name={String(name)} size="sm" decorative /><Text variant="strong">{name}</Text></Cluster>
                        </TableCell>
                        <TableCell>{role}</TableCell>
                        <TableCell align="end">{open}</TableCell>
                        <TableCell align="end">{closed}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </Column>
          </Page>
        ) : (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>States</Heading> : null}
              <div className="grid grid-cols-1 gap-4 @2xl/content:grid-cols-2">
                <Card title="Loading" description="The shapes of what is on its way">
                  <Loading label="Loading the list" immediate>
                    <Column gap="sm">
                      <Skeleton line width="60%" />
                      <Skeleton line width="90%" />
                      <Skeleton line width="75%" />
                    </Column>
                  </Loading>
                </Card>
                <Card title="Nothing here yet" description="An empty place says what to do next">
                  <Column gap="sm" align="start">
                    <Text variant="note">No saved views. Save the filters you use most to find them here.</Text>
                    <Button variant="outline" size="sm" onClick={() => notify('View saved.')}>Save this view</Button>
                  </Column>
                </Card>
                <Card title="Progress" description="Under way, unknown, done and failed">
                  <Column gap="md">
                    <Progress value={42} aria-label="Import" showValue />
                    <Progress value={null} aria-label="Sync" />
                    <Progress value={100} aria-label="Export" showValue />
                    <Progress value={64} status="error" aria-label="Upload" showValue />
                  </Column>
                </Card>
                <Card title="Rings" description="A share of a whole, in three sizes">
                  <Cluster gap="lg" align="center" wrap>
                    <ProgressRing value={72} aria-label="Storage used" size="lg" showValue />
                    <ProgressRing value={38} aria-label="Budget used" showValue />
                    <ProgressRing value={90} aria-label="Quota used" size="sm" />
                  </Cluster>
                </Card>
              </div>
              <Card title="Feedback" description="A message that confirms, and one that names a failure">
                <Cluster gap="sm" wrap>
                  <Button variant="outline" onClick={() => notify('Changes saved.')}>Show a confirmation</Button>
                  <Button variant="outline" onClick={() => notify('Could not reach the server. Your changes are kept and will be sent again.')}>Show a failure</Button>
                </Cluster>
              </Card>
            </Column>
          </Page>
        )}
      </ThemeShell>
      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Rename the workspace"
        description="The new name shows in the title bar and in every invitation."
        animated={animated}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { setDialogOpen(false); notify('Workspace renamed.') }}>Rename</Button>
          </>
        }
      >
        <FormField label="Name"><Input defaultValue="Northline" /></FormField>
      </Dialog>
      <CommandPalette animated={animated} />
      <Toasts items={notices} inline onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function SpecimenApp(props: BenchAppProps) {
  return (
    <CommandsProvider palette={false} keysIn={props.keysIn}>
      <SpecimenInner {...props} />
    </CommandsProvider>
  )
}

// ---------------------------------------------------------------------------------------------------------------------
// Front Desk: a queue, a request form that validates, and a confirmation before closing a request.

export const FRONT_DESK_PLACES = [
  { id: 'queue', label: 'Queue', icon: 'tasks' },
  { id: 'request', label: 'New request', icon: 'plus' },
  { id: 'rules', label: 'Rules', icon: 'settings' },
] as const satisfies readonly ThemePlace[]

type Urgency = 'low' | 'normal' | 'high'
type Ticket = { readonly id: string; readonly title: string; readonly from: string; readonly area: string; readonly urgency: Urgency; readonly age: string; readonly waiting: boolean }

const INITIAL_TICKETS: readonly Ticket[] = [
  { id: 'k1', title: 'Badge reader offline at the north entrance', from: 'Ada Marsh', area: 'Facilities', urgency: 'high', age: '12 min', waiting: true },
  { id: 'k2', title: 'New starter needs a laptop for Monday', from: 'Leo Santos', area: 'IT', urgency: 'normal', age: '1 h', waiting: true },
  { id: 'k3', title: 'Meeting room 4 display flickers', from: 'Noor Haddad', area: 'Facilities', urgency: 'low', age: '3 h', waiting: true },
  { id: 'k4', title: 'Expense report rejected twice', from: 'Maya Chen', area: 'Finance', urgency: 'normal', age: 'Yesterday', waiting: false },
  { id: 'k5', title: 'VPN certificate expires on Friday', from: 'Sam Okoro', area: 'IT', urgency: 'high', age: 'Yesterday', waiting: false },
]

const URGENCY: Readonly<Record<Urgency, { readonly label: string; readonly tone: 'info' | 'danger' | undefined }>> = {
  low: { label: 'Low', tone: undefined },
  normal: { label: 'Normal', tone: 'info' },
  high: { label: 'High', tone: 'danger' },
}

function FrontDeskInner({ scheme, onToggleScheme, themePreset, desktop = true, place: controlledPlace, onPlaceChange, animated = true }: BenchAppProps) {
  const [internalPlace, setInternalPlace] = React.useState<string>('queue')
  const place = FRONT_DESK_PLACES.some((p) => p.id === controlledPlace) ? controlledPlace! : internalPlace
  const setPlace = (next: string) => {
    setInternalPlace(next)
    onPlaceChange?.(next)
  }
  const { notices, notify, dismiss } = useNotices()
  const [tickets, setTickets] = React.useState<readonly Ticket[]>(INITIAL_TICKETS)
  const [filter, setFilter] = React.useState<'all' | 'high'>('all')
  const [closing, setClosing] = React.useState<Ticket | null>(null)
  const [form, setForm] = React.useState({ title: '', area: 'it', urgency: 'normal' as Urgency, details: '', notify: true })
  const [submitted, setSubmitted] = React.useState(0)
  const titleError = submitted > 0 && form.title.trim().length < 6 ? 'Describe the request in a few words (at least 6 characters).' : undefined

  const waiting = tickets.filter((ticket) => ticket.waiting)
  const places: readonly ThemePlace[] = FRONT_DESK_PLACES.map((p) => (p.id === 'queue' ? { ...p, count: waiting.length, countLabel: 'waiting' } : p))
  const shown = tickets.filter((ticket) => filter === 'all' || ticket.urgency === 'high')

  useCommand({ id: 'frontdesk.new', label: 'New request', group: 'Front Desk', icon: <Icon name="plus" />, run: () => setPlace('request') })

  const submit = () => {
    setSubmitted((n) => n + 1)
    if (form.title.trim().length < 6) return false
    const next: Ticket = { id: `k-${Date.now()}`, title: form.title.trim(), from: 'You', area: form.area === 'it' ? 'IT' : form.area === 'facilities' ? 'Facilities' : 'Finance', urgency: form.urgency, age: 'Now', waiting: true }
    setTickets((list) => [next, ...list])
    setForm((f) => ({ ...f, title: '', details: '' }))
    setSubmitted(0)
    setPlace('queue')
    notify('Request sent. It is first in the queue.')
    return true
  }

  const row = (ticket: Ticket) => (
    <ItemRow
      key={ticket.id}
      title={ticket.title}
      wrapTitle
      description={`${ticket.from} · ${ticket.area}`}
      leading={<Avatar name={ticket.from} size="sm" decorative />}
      meta={ticket.age}
      end={<Badge variant="secondary" tone={URGENCY[ticket.urgency].tone}>{URGENCY[ticket.urgency].label}</Badge>}
      actions={<Button variant="ghost" size="sm" onClick={() => setClosing(ticket)}>Close</Button>}
      onClick={() => notify(`${ticket.title}: assigned to you.`)}
    />
  )

  return (
    <>
      <ThemeShell
        {...shellTargetOf(themePreset)}
        desktop={desktop}
        animated={animated}
        brand="Front Desk"
        places={places}
        place={place}
        onPlaceChange={setPlace}
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        {place === 'queue' ? (
          <Page>
            <Column gap="lg">
              {desktop ? (
                <Split>
                  <Column gap="xs">
                    <Heading size="page" level={2}>Queue</Heading>
                    <Text variant="note">{`${waiting.length} waiting · oldest first within each group`}</Text>
                  </Column>
                  <Button size="sm" onClick={() => setPlace('request')}>
                    <Icon name="plus" />
                    New request
                  </Button>
                </Split>
              ) : null}
              <ToggleGroup aria-label="Urgency" value={filter} onValueChange={(next) => next && setFilter(next as 'all' | 'high')} animated={animated}>
                <ToggleGroupItem value="all">All</ToggleGroupItem>
                <ToggleGroupItem value="high">High urgency</ToggleGroupItem>
              </ToggleGroup>
              {shown.length === 0 ? (
                <Card>
                  <Column gap="sm" align="start">
                    <Text variant="note">The queue is clear. New requests appear here as they arrive.</Text>
                    <Button variant="outline" size="sm" onClick={() => setTickets(INITIAL_TICKETS)}>Reload the sample queue</Button>
                  </Column>
                </Card>
              ) : (
                <Card pad="sm">
                  <ItemList aria-label="Requests" divided animated={animated}>
                    <ItemGroup title="Waiting" count={shown.filter((t) => t.waiting).length}>{shown.filter((t) => t.waiting).map(row)}</ItemGroup>
                    <ItemGroup title="In progress" count={shown.filter((t) => !t.waiting).length}>{shown.filter((t) => !t.waiting).map(row)}</ItemGroup>
                  </ItemList>
                </Card>
              )}
            </Column>
          </Page>
        ) : place === 'request' ? (
          <Page>
            <Column gap="lg">
              {desktop ? (
                <Column gap="xs">
                  <Heading size="page" level={2}>New request</Heading>
                  <Text variant="note">One field is enough to send it: the rest helps the desk route it.</Text>
                </Column>
              ) : null}
              <Card>
                <FormField label="What do you need?" required error={titleError} errorKey={submitted} animated={animated}>
                  <Input value={form.title} placeholder="A laptop for a new starter" onChange={(event) => setForm((f) => ({ ...f, title: event.target.value }))} />
                </FormField>
                <div className="grid grid-cols-1 gap-4 @xl/content:grid-cols-2">
                  <FormField label="Area">
                    <Select
                      aria-label="Area"
                      value={form.area}
                      onValueChange={(area) => area && setForm((f) => ({ ...f, area }))}
                      options={[
                        { value: 'it', label: 'IT' },
                        { value: 'facilities', label: 'Facilities' },
                        { value: 'finance', label: 'Finance' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Urgency">
                    <ToggleGroup aria-label="Urgency" value={form.urgency} onValueChange={(urgency) => urgency && setForm((f) => ({ ...f, urgency: urgency as Urgency }))} animated={animated}>
                      <ToggleGroupItem value="low">Low</ToggleGroupItem>
                      <ToggleGroupItem value="normal">Normal</ToggleGroupItem>
                      <ToggleGroupItem value="high">High</ToggleGroupItem>
                    </ToggleGroup>
                  </FormField>
                </div>
                <FormField label="Details" help="Where, since when, who is affected.">
                  <Textarea rows={4} value={form.details} onChange={(event) => setForm((f) => ({ ...f, details: event.target.value }))} />
                </FormField>
                <Checkbox label="Email me when someone picks it up" checked={form.notify} onCheckedChange={(on) => setForm((f) => ({ ...f, notify: on === true }))} />
                <Cluster gap="sm">
                  <Spacer />
                  <Button variant="ghost" onClick={() => setPlace('queue')}>Cancel</Button>
                  <Button onAction={submit}>Send request</Button>
                </Cluster>
              </Card>
            </Column>
          </Page>
        ) : (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>Rules</Heading> : null}
              <Card title="Routing" description="Where a request goes when it arrives">
                <Column gap="xs">
                  <SettingRow label="Assign by area" description="IT, Facilities and Finance each get their own queue" control={<Switch defaultChecked aria-label="Assign by area" />} />
                  <SettingRow label="Escalate high urgency" description="Page the duty lead after 30 minutes without a reply" control={<Switch defaultChecked aria-label="Escalate high urgency" />} />
                  <SettingRow label="Quiet hours" description="19:00 to 08:00, weekdays" onClick={() => notify('Quiet hours opened.')} />
                </Column>
              </Card>
            </Column>
          </Page>
        )}
      </ThemeShell>
      <ConfirmDialog
        open={closing !== null}
        onOpenChange={(open) => {
          if (!open) setClosing(null)
        }}
        title={closing ? `Close “${closing.title}”?` : 'Close the request?'}
        description="The person who sent it is told it is closed. This cannot be undone."
        confirmLabel="Close request"
        animated={animated}
        onConfirm={() => {
          if (!closing) return
          setTickets((list) => list.filter((ticket) => ticket.id !== closing.id))
          notify('Request closed.')
          setClosing(null)
        }}
      />
      <CommandPalette animated={animated} />
      <Toasts items={notices} inline onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function FrontDeskApp(props: BenchAppProps) {
  return (
    <CommandsProvider palette={false} keysIn={props.keysIn}>
      <FrontDeskInner {...props} />
    </CommandsProvider>
  )
}
