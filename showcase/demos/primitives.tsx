// Live demos for @acaprino/sigrid/primitives.
import * as React from 'react'
import { ActionDisplayProvider, COLORS, DEFAULT_ACTION_DISPLAY, isActionDisplay, markHueAttrs, usePhone, type ActionDisplay } from '../../src/index'
import {
  Avatar, Badge, Button, Card as SampleCard, Cell as LayoutCell, Checkbox, Cluster, Column, Combobox, Count, Dot,
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuHeader,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
  DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
  FrameSurface, Grid, Heading, Icon, Input, Kbd, Loading, Logo, MorphIcon, NumberField, Picture, PinInput, Popover, PopoverAnchor,
  PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger, Progress, ProgressRing,
  ProgressSegments, RadioGroup, RadioGroupItem, Select, Separator, Sheet, SheetContent, SheetDescription,
  SheetFooter, SheetHeader, SheetTitle, Shortcut, Skeleton, Slider, SlideToConfirm, Sparkbars, Sparkline, Swatches, Switch,
  Tabs, TabsContent, TabsList, TabsTrigger, Text, Textarea, ToggleGroup, ToggleGroupItem, Tooltip, type FrameSize,
  type FrameSurfaceHandle,
} from '../../src/primitives'
import {
  CopyButton, DescriptionList, Empty, FieldGroup, FieldRow, FormField, ItemList, ItemRow, Metric, Note, SearchField,
} from '../../src/components'
import { StatusBar, StatusCell } from '../../src/layout'
import { CommandsProvider, KeyHints, PALETTE_COMMAND, useCommand } from '../../src/assemblies'
import { Cell, Row, Section, See } from '../parts'
import { isOpenDemo } from '../look-state'
import {
  Forced, PEOPLE, SAMPLE_FACE, SAMPLE_LOGO, SAMPLE_PICTURE, SELECT_GROUPS, SELECT_OPTIONS, stateProps, STATES,
  TONE_SAMPLES, type State,
} from './shared'

const VARIANTS = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] as const
const SIZES = ['xs', 'sm', 'default', 'lg'] as const
const ICON_SIZES = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const

/** A button that stays busy for two seconds and emits a commit when the save finishes. */
function SaveDemo({ onSave, disabled = false }: { onSave?: () => void; disabled?: boolean }) {
  const save = async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 2000))
    onSave?.()
  }
  return (
    <Button confirmText="Saved" loadingText="Saving…" onAction={save} disabled={disabled} disabledReason={disabled ? 'Enter a workspace name' : undefined} data-sample="button-loading-demo">
      Save changes
    </Button>
  )
}

export function Buttons({ animated }: { animated: boolean }) {
  const [workspace, setWorkspace] = React.useState('Studio')
  const [draft, setDraft] = React.useState(workspace)
  const [deleted, setDeleted] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [plusOpen, setPlusOpen] = React.useState(false)
  const [liked, setLiked] = React.useState(false)
  const [likes, setLikes] = React.useState(48)
  const [slot, setSlot] = React.useState('')
  const [playing, setPlaying] = React.useState(false)
  const [actionMode, setActionMode] = React.useState<ActionDisplay>(DEFAULT_ACTION_DISPLAY)
  return (
    <Section id="button" title="Button" note="At most one solid primary action per region (R3), with outline, secondary, ghost, link, destructive, async loading, and press-and-hold confirmation built in." example={
        <Column gap="lg">
          <Column gap="sm">
            <Text variant="kicker">Interactive variants</Text>
            <Cluster gap="sm" wrap>
              <Button animated={animated} onAction={async () => { await new Promise((r) => setTimeout(r, 600)) }} confirmText="Saved">Primary</Button>
              <Button variant="outline" animated={animated}>Outline</Button>
              <Button variant="secondary" animated={animated}>Secondary</Button>
              <Button variant="ghost" animated={animated}>Ghost</Button>
              <Button variant="destructive" hold animated={animated} onAction={() => setDeleted(true)}>
                {deleted ? 'Deleted' : 'Hold to delete'}
              </Button>
              {deleted ? <Button variant="link" size="sm" onClick={() => setDeleted(false)}>Reset</Button> : null}
            </Cluster>
          </Column>
          <Separator decorative />
          <Column gap="sm">
            <Text variant="kicker">Async save with busy lock & confirmation</Text>
            <div className="flex w-full max-w-md flex-col gap-3">
              <FormField label={`Workspace name (${workspace})`}><Input value={draft} onChange={(event) => setDraft(event.target.value)} /></FormField>
              <Cluster justify="end"><SaveDemo onSave={() => setWorkspace(draft.trim())} disabled={!draft.trim()} /></Cluster>
            </div>
          </Column>
        </Column>
      }>
      {VARIANTS.map((variant) => (
        <Row key={variant} label={variant}>
          {STATES.map((state) => (
            <Cell key={state} label={state}>
              <Button variant={variant} animated={animated} data-sample={`button-${variant}-${state}`} {...stateProps(state)}>
                {variant === 'destructive' ? 'Delete' : 'Save changes'}
              </Button>
            </Cell>
          ))}
        </Row>
      ))}
      <Row label="loading">
        <Cell label="label kept">
          <Button loading data-sample="button-loading">
            Save changes
          </Button>
        </Cell>
        <Cell label="loadingText">
          <Button loading loadingText="Saving…" data-sample="button-loading-text">
            Save changes
          </Button>
        </Cell>
        <Cell label="outline, loadingText">
          <Button variant="outline" loading loadingText="Sending…" data-sample="button-loading-outline">
            Send
          </Button>
        </Cell>
        <Cell label="secondary, loadingText">
          <Button variant="secondary" loading loadingText="Refreshing…" data-sample="button-loading-secondary">
            Refresh
          </Button>
        </Cell>
        <Cell label="click: 2 s busy">
          <SaveDemo />
        </Cell>
      </Row>
      <Row label="sizes" align="end">
        {SIZES.map((size) => (
          <Cell key={size} label={size}>
            <Button size={size} variant="outline" data-sample={`button-size-${size}`}>
              Button
            </Button>
          </Cell>
        ))}
        {ICON_SIZES.map((size) => (
          <Cell key={size} label={size}>
            <Button size={size} variant="outline" aria-label="Settings" data-sample={`button-size-${size}`}>
              <Icon name="settings" />
            </Button>
          </Cell>
        ))}
      </Row>
      <Row label="content">
        <Cell label="icon">
          <Button variant="outline">
            <Icon name="plus" />
            New item
          </Button>
        </Cell>
        <Cell label="key hint">
          <Button>
            Looks good
            <Kbd>Enter</Kbd>
          </Button>
        </Cell>
        <Cell label="key hint, outline">
          <Button variant="outline">
            Skip
            <Kbd>S</Kbd>
          </Button>
        </Cell>
        <Cell label="as a link">
          <Button asChild variant="link">
            <a href="#button">Read the guide</a>
          </Button>
        </Cell>
      </Row>
      <Row label="action display">
        <Column gap="sm" width="prose">
          <ToggleGroup
            aria-label="Action display mode"
            value={actionMode}
            onValueChange={(next) => { if (isActionDisplay(next)) setActionMode(next) }}
            animated={animated}
          >
            <ToggleGroupItem value="icons">Icons</ToggleGroupItem>
            <ToggleGroupItem value="both">Icons & labels</ToggleGroupItem>
            <ToggleGroupItem value="labels">Labels only</ToggleGroupItem>
          </ToggleGroup>
          <ActionDisplayProvider value={actionMode}>
            <Cluster gap="sm" wrap align="center" data-sample="button-action-display">
              <Button variant="ghost" size="sm" icon={<Icon name="check" />} animated={animated}>Done</Button>
              <Button variant="ghost" size="sm" icon={<Icon name="close" />} animated={animated}>Remove</Button>
              <CopyButton value="sigrid" variant="outline" animated={animated} />
              <Button variant="destructive" size="sm" icon={<Icon name="delete" />} animated={animated}>Delete</Button>
              <Button variant="outline" size="sm" icon={<Icon name="check" />} actionDisplay="both" animated={animated}>Always both</Button>
            </Cluster>
          </ActionDisplayProvider>
        </Column>
      </Row>
      <Row label="tactile motion">
        <Cell label="magnetic (Rich)">
          <Button magnetic animated={animated} data-sample="button-magnetic">
            Upgrade plan
          </Button>
        </Cell>
        <Cell label="expandable">
          <Button variant="outline" expandLabel="New project" animated={animated} data-sample="button-expandable">
            <Icon name="plus" />
          </Button>
        </Cell>
        <Cell label="menu morph">
          <Button
            variant="outline"
            size="icon"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            animated={animated}
            data-sample="button-morph-menu"
            onClick={() => setMenuOpen((was) => !was)}
          >
            <MorphIcon name="menu" active={menuOpen} animated={animated} />
          </Button>
        </Cell>
        <Cell label="plus morph">
          <Button
            variant="outline"
            size="icon"
            aria-label={plusOpen ? 'Close quick add' : 'Quick add'}
            aria-expanded={plusOpen}
            animated={animated}
            data-sample="button-morph-plus"
            onClick={() => setPlusOpen((was) => !was)}
          >
            <MorphIcon name="plus" active={plusOpen} animated={animated} />
          </Button>
        </Cell>
      </Row>
      <Row label="opt-in micro-buttons">
        <Cell label="spinner → check (morph)">
          <Cluster gap="xs">
            <Button
              morph
              animated={animated}
              confirmText="Table booked"
              data-sample="button-morph-confirm"
              onAction={async () => { await new Promise((resolve) => setTimeout(resolve, 900)) }}
            >
              Book table
            </Button>
            <Button
              morph
              variant="outline"
              animated={animated}
              data-sample="button-morph-check"
              onAction={async () => { await new Promise((resolve) => setTimeout(resolve, 800)) }}
            >
              Confirm
            </Button>
          </Cluster>
        </Cell>
        <Cell label="hold to fill">
          <Button
            hold
            holdText="Keep holding…"
            confirmText="Sent €240"
            animated={animated}
            data-sample="button-hold-fill"
            onAction={() => {}}
          >
            Hold to send €240
          </Button>
        </Cell>
        <Cell label="heart pop">
          <Button
            variant="ghost"
            color="red"
            pop
            animated={animated}
            aria-pressed={liked}
            data-sample="button-pop"
            onClick={() => {
              setLiked((was) => !was)
              setLikes((count) => count + (liked ? -1 : 1))
            }}
          >
            <Icon name="love" filled={liked} />
            <Count value={likes} rolling={animated} />
          </Button>
        </Cell>
        <Cell label="says why gray">
          <Cluster gap="xs" align="center" wrap>
            <ToggleGroup aria-label="Class time" value={slot} onValueChange={setSlot} animated={animated}>
              <ToggleGroupItem value="09:00">09:00</ToggleGroupItem>
              <ToggleGroupItem value="11:30">11:30</ToggleGroupItem>
            </ToggleGroup>
            <Button
              disabled={!slot}
              disabledReason="Pick a time first"
              confirmText="Booked"
              animated={animated}
              data-sample="button-disabled-reason"
              onAction={() => setSlot('')}
            >
              Book class
            </Button>
          </Cluster>
        </Cell>
        <Cell label="glass and frosted (over media)">
          <div className="relative w-56 overflow-hidden rounded-lg border border-line">
            <Picture src={SAMPLE_PICTURE} alt="Coastline preview" ratio="wide" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Button
                variant="outline"
                size="icon-lg"
                shape="pill"
                glass="dark"
                animated={animated}
                aria-label={playing ? 'Pause preview' : 'Play preview'}
                aria-pressed={playing}
                data-sample="button-glass"
                onClick={() => setPlaying((was) => !was)}
              >
                <Icon name={playing ? 'pause' : 'play'} />
              </Button>
            </div>
            <div className="absolute bottom-2 left-2">
              <Button
                variant="outline"
                size="xs"
                shape="pill"
                glass="frosted"
                animated={animated}
                onClick={() => setPlaying((was) => !was)}
              >
                {playing ? 'Playing · 0:18' : 'Coastline · 1:42'}
              </Button>
            </div>
          </div>
        </Cell>
      </Row>
    </Section>
  )
}

export function Badges() {
  const variants = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const
  return (
    <Section id="badge" title="Badge" note="Show the state of an item." example={
        <div className="flex items-center justify-between gap-3">
          <Heading size="card">Release notes</Heading>
          <Badge tone="success">Published</Badge>
        </div>
      }>
      <Row label="variants">
        {variants.map((variant) => (
          <Cell key={variant} label={variant}>
            <Badge variant={variant} data-sample={`badge-${variant}`}>
              Label 12
            </Badge>
          </Cell>
        ))}
      </Row>
      <Row label="as a link, hover">
        {variants.map((variant) => (
          <Cell key={variant} label={variant}>
            <Badge asChild variant={variant}>
              <a href="#badge" data-force="hover" className="touch-area">
                Label
              </a>
            </Badge>
          </Cell>
        ))}
      </Row>
      <Row label="tone">
        {TONE_SAMPLES.map(([tone, word]) => (
          <Cell key={tone} label={tone}>
            <Badge tone={tone} data-sample={`badge-tone-${tone}`}>
              {word}
            </Badge>
          </Cell>
        ))}
      </Row>
    </Section>
  )
}

export function Fields() {
  const fieldStates: State[] = ['default', 'hover', 'focus', 'disabled', 'invalid']
  return (
    <Section id="input" title="Input and Textarea" note="Edit the details of a workspace." example={
        <>
          <Heading size="card">Workspace details</Heading>
          <FormField label="Name"><Input defaultValue="Studio notes" /></FormField>
          <FormField label="Description"><Textarea defaultValue="Notes from the field sessions." /></FormField>
        </>
      }>
      <Row label="Input">
        <Cell label="placeholder">
          <Input aria-label="Sample empty" placeholder="Search by name" className="w-56" data-sample="input-placeholder" />
        </Cell>
        {fieldStates.map((state) => (
          <Cell key={state} label={state}>
            <Input aria-label={`Sample ${state}`} defaultValue="Quarterly report" className="w-56" data-sample={`input-${state}`} {...stateProps(state)} />
          </Cell>
        ))}
      </Row>
      <Row label="Input types">
        <Cell label="time">
          <Input aria-label="Sample time" type="time" defaultValue="09:00" className="w-auto" />
        </Cell>
        <Cell label="number">
          <Input aria-label="Sample number" type="number" defaultValue={2} className="w-20" />
        </Cell>
        <Cell label="file">
          <Input aria-label="Sample file" type="file" className="w-72" />
        </Cell>
      </Row>
      <Row label="Textarea">
        <Cell label="placeholder">
          <Textarea aria-label="Sample empty note" placeholder="What's on your mind?" className="w-64" data-sample="textarea-placeholder" />
        </Cell>
        {fieldStates.map((state) => (
          <Cell key={state} label={state}>
            <Textarea aria-label={`Sample note ${state}`} defaultValue="Ask the supplier to move the delivery" className="w-64" data-sample={`textarea-${state}`} {...stateProps(state)} />
          </Cell>
        ))}
      </Row>
    </Section>
  )
}

export function Switches({ animated }: { animated: boolean }) {
  const [sync, setSync] = React.useState(true)
  const [livingRoom, setLivingRoom] = React.useState(true)
  const [kitchen, setKitchen] = React.useState(false)
  return (
    <Section id="switch" title="Switch" note="Change a setting on this device. Opt into bouncy spring overshoot and a larger tactile track when a room or preference switch wants extra physical feedback." example={
        <>
          <Heading size="card">Sync settings</Heading>
          <Switch checked={sync} onCheckedChange={setSync} animated={animated}>Sync on this device</Switch>
          <Text variant="caption">{sync ? 'Edits are shared across your devices.' : 'Edits stay on this device.'}</Text>
        </>
      }>
      <Row label="states">
        <Cell label="off">
          <Switch aria-label="Sample off" animated={animated} />
        </Cell>
        <Cell label="on">
          <Switch aria-label="Sample on" defaultChecked animated={animated} />
        </Cell>
        <Cell label="disabled">
          <Switch aria-label="Sample disabled" disabled />
        </Cell>
        <Cell label="disabled on">
          <Switch aria-label="Sample disabled on" disabled defaultChecked />
        </Cell>
        <Cell label="invalid">
          <Switch aria-label="Sample invalid" invalid />
        </Cell>
      </Row>
      <Row label="with a label">
        <Switch checked={sync} onCheckedChange={setSync} animated={animated}>
          Sync on this device
        </Switch>
      </Row>
      <Row label="bouncy & large (opt-in)">
        <Cell label="bouncy">
          <Switch bouncy checked={livingRoom} onCheckedChange={setLivingRoom} animated={animated} data-sample="switch-bouncy">
            Living room
          </Switch>
        </Cell>
        <Cell label="bouncy, size lg">
          <Switch bouncy size="lg" checked={kitchen} onCheckedChange={setKitchen} animated={animated} data-sample="switch-bouncy-lg">
            Kitchen lights
          </Switch>
        </Cell>
      </Row>
    </Section>
  )
}

export function TabSets({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState('general')
  return (
    <Section id="tabs" title="Tabs" note="Switch between settings panels with the arrow keys." example={
        <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-full max-w-sm">
          <TabsList aria-label="Sample settings" scroll>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="accounts">Accounts</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
            <TabsTrigger value="later" disabled>
              Later
            </TabsTrigger>
          </TabsList>
          <TabsContent value="general">
            <p className="text-sm text-ink-soft">New projects open in list view.</p>
          </TabsContent>
          <TabsContent value="accounts">
            <p className="text-sm text-ink-soft">Signed in to your studio workspace.</p>
          </TabsContent>
          <TabsContent value="advanced">
            <p className="text-sm text-ink-soft">Local backups are enabled.</p>
          </TabsContent>
        </Tabs>
      }>
    </Section>
  )
}

const RUNS = [
  { id: 'r1', who: 'Ana Ruiz', what: 'Deploy to production', when: '2 min ago' },
  { id: 'r2', who: 'Li Wei', what: 'Nightly build', when: '1 h ago' },
  { id: 'r3', who: 'Omar Haddad', what: 'Lint and test', when: 'Yesterday' },
]

export function SkeletonSection() {
  const [state, setState] = React.useState<'ready' | 'initial' | 'refreshing'>('ready')
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const load = (ms: number, firstLoad = false) => {
    if (timer.current !== null) clearTimeout(timer.current)
    setState(current => firstLoad || current === 'initial' ? 'initial' : 'refreshing')
    timer.current = setTimeout(() => {
      timer.current = null
      setState('ready')
    }, ms)
  }
  React.useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current) }, [])
  return (
    <Section id="skeleton" title="Skeleton and Loading" note="The first load reserves space for the rows. Refresh keeps the current list visible." example={
        <div data-sample="skeleton-list" className="flex w-full max-w-md flex-col gap-3">
          <Heading size="card" level={2}>Recent runs</Heading>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => load(2000, true)}>
              First load (<bdi>2 s</bdi>)
            </Button>
            <Button variant="ghost" size="sm" onClick={() => load(150)}>
              Refresh (<bdi>150 ms</bdi>)
            </Button>
          </div>
          {state !== 'initial' ? (
            <ul aria-busy={state === 'refreshing'} className="flex flex-col gap-3">
              {RUNS.map((run) => (
                <li key={run.id} className="flex items-center gap-3">
                  <Avatar name={run.who} />
                  <span className="flex min-w-0 flex-1 flex-col text-sm">
                    <span className="truncate font-medium text-ink">{run.what}</span>
                    <span className="text-xs text-ink-mute">{run.who} · <bdi className="whitespace-nowrap">{run.when}</bdi></span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Loading label="Loading the runs" className="flex flex-col gap-3">
              {[168, 112, 136].map((wide) => (
                <div key={wide} className="flex items-center gap-3">
                  <Skeleton shape="round" width={32} />
                  <span className="flex min-w-0 flex-1 flex-col text-sm">
                    <Skeleton line width={wide} />
                    <span className="text-xs">
                      <Skeleton line width={108} height={10} />
                    </span>
                  </span>
                </div>
              ))}
            </Loading>
          )}
        </div>
      }>
      <Row label="the shapes">
        <div data-sample="skeleton-shapes" className="flex w-full max-w-md flex-col gap-4">
          <Loading immediate label="Loading the article" className="flex flex-col gap-3">
            <Skeleton width={220} height={20} />
            <span className="flex flex-col text-sm">
              <Skeleton line />
              <Skeleton line />
              <Skeleton line width="60%" />
            </span>
            <span className="flex items-center gap-2">
              <Skeleton width={64} height={24} />
              <Skeleton width={88} height={32} />
            </span>
            <Skeleton height={120} />
          </Loading>
        </div>
      </Row>
    </Section>
  )
}

export function ProgressSection() {
  const [sent, setSent] = React.useState(40)
  const [running, setRunning] = React.useState(false)
  const complete = sent >= 100
  React.useEffect(() => {
    if (!running || complete) return
    const timer = window.setInterval(() => setSent(value => Math.min(100, value + 5)), 450)
    return () => window.clearInterval(timer)
  }, [running, complete])

  const toggleTransfer = () => {
    if (complete) {
      setSent(0)
      setRunning(true)
    } else {
      setRunning(value => !value)
    }
  }

  return (
    <Section id="progress" title="Progress" note="A file transfer with a known size." example={
        <div data-sample="progress-transfer">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-paper-2 text-ink-soft">
              <Icon name="video" className="size-5" />
            </span>
            <div className="min-w-0">
              <Heading level={2} size="card">Site survey.mov</Heading>
              <Text variant="caption">Workspace uploads</Text>
            </div>
          </div>
          <div className="pt-6 pb-4">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span role="status" className="text-sm font-medium text-ink">{complete ? 'Uploaded' : running ? 'Uploading' : 'Upload paused'}</span>
              <span aria-hidden="true" className="font-mono text-xs font-medium text-ink-soft tabular-nums">{sent}%</span>
            </div>
            <Progress aria-label="Upload" value={sent} className="[&>[data-slot=progress-text]]:sr-only" />
          </div>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-2">
            <span className="text-xs text-ink-soft tabular-nums">{Math.round(212 * sent / 100)} of 212 MB</span>
            <Button variant="ghost" size="sm" onAction={toggleTransfer}>
              <Icon name={running && !complete ? 'pause' : 'play'} />
              {complete ? 'Replay' : running ? 'Pause' : 'Resume'}
            </Button>
          </div>
        </div>
    }>
      <Row label="Task states">
        <div className="grid w-full min-w-0 grid-cols-1 gap-4 @lg/showcase:grid-cols-3">
          <Column gap="sm">
            <Text variant="strong">Scan attachments</Text>
            <Progress aria-label="Scan attachments" value={null} />
          </Column>
          <Column gap="sm">
            <Text variant="strong">Index notes</Text>
            <Progress aria-label="Index notes" value={100} />
          </Column>
          <Column gap="sm">
            <Text variant="strong">Import recordings</Text>
            <Progress aria-label="Import recordings" value={35} status="error" />
          </Column>
        </div>
      </Row>
      <Row label="Custom range colours">
        <div data-sample="progress-color" className="flex w-full max-w-md flex-col gap-3">
          {([['Proteins', 50, 132, 'red'], ['Carbohydrates', 83, 243, 'amber'], ['Fats', 26, 77, 'blue'], ['Fibre', 9, 20, 'emerald']] as const).map(([name, value, max, hue]) => (
            <Cell className="w-full" key={name} label={`${name}: ${value} of ${max}`}>
              <Progress aria-label={name} value={value} max={max} size="sm" color={hue} />
            </Cell>
          ))}
          <div className="flex items-center gap-4">
            <ProgressRing aria-label="Proteins" value={50} max={132} color="red" showValue />
            <ProgressSegments aria-label="Fats" value={3} max={8} color="blue" />
          </div>
        </div>
      </Row>
      <Row label="Inline status">
        <div data-sample="progress-inline" className="flex min-h-10 w-full max-w-md flex-wrap items-center gap-2 rounded-md bg-paper-2 px-3 py-2">
          <Badge variant="secondary">Cleaning</Badge>
          <Progress aria-label="Cleaning" value={sent} size="sm" inline showValue />
          <Text variant="muted" truncate>Cargo cache</Text>
        </div>
      </Row>
      <Row label="Rings">
        <Cell label="Standard">
          <ProgressRing aria-label="Ring, a quarter" value={25} showValue />
        </Cell>
        <Cell label="Small">
          <ProgressRing aria-label="Ring, small" size="sm" value={70} showValue />
        </Cell>
        <Cell label="Countdown">
          <ProgressRing aria-label="Time left" value={16} max={30} countdown valueText="16 seconds left">
            16
          </ProgressRing>
        </Cell>
        <Cell label="Finished">
          <ProgressRing aria-label="Ring, done" value={100} />
        </Cell>
        <Cell label="Interrupted">
          <ProgressRing aria-label="Ring, failed" value={40} status="error" showValue />
        </Cell>
        <Cell label="Unknown duration">
          <ProgressRing aria-label="Ring, not known" value={null} />
        </Cell>
        <Cell label="Large: the one figure a screen is about, with what it is under it">
          <ProgressRing aria-label="Energy eaten today" size="lg" value={747} max={2200} valueText="1,453 kcal left of 2,200" caption="kcal left">
            1,453
          </ProgressRing>
        </Cell>
      </Row>
      <Row label="Segments">
        <div className="flex w-full max-w-md flex-col gap-4">
          <Cell className="w-full" label="6 of 10">
            <ProgressSegments aria-label="Level" value={6} showValue />
          </Cell>
          <Cell className="w-full" label="3 of 5, small">
            <ProgressSegments aria-label="Level, small" size="sm" max={5} value={3} />
          </Cell>
          <Cell className="w-full" label="Parts of unlike size, done in any order">
            <ProgressSegments aria-label="Meals logged" size="lg" valueText="692 of 2,163 kcal"
              parts={[{ id: 'breakfast', value: 426, done: true }, { id: 'lunch', value: 710 }, { id: 'snack', value: 266, done: true }, { id: 'dinner', value: 761 }]} />
          </Cell>
          <Cell className="w-full" label="done">
            <ProgressSegments aria-label="Level, done" value={10} showValue />
          </Cell>
        </div>
      </Row>
      <Row label="motion study">
        <Button asChild variant="outline" size="sm">
          <a href="progress-study.html">
            Open progress motion study
            <Icon name="external" />
          </a>
        </Button>
      </Row>
    </Section>
  )
}

export function Sliders() {
  const [volume, setVolume] = React.useState(40)
  return (
    <Section id="slider" title="Slider" note="Drag to see the volume above the thumb, or use the arrow keys to adjust it." example={
        <Column gap="2xl">
          <div className="flex items-center justify-between gap-3">
            <Heading size="card">Playback volume</Heading>
            <span className="font-mono text-sm tabular-nums">{volume}%</span>
          </div>
          <Slider aria-label="Playback volume" value={volume} min={0} max={100} onValueChange={setVolume} valueBubble formatValue={v => `${v}%`} />
        </Column>
      }>
      <Row label="slider">
        <div className="flex w-64 flex-col gap-2">
          <Slider aria-label="Sample volume" value={volume} min={0} max={100} step={10} onValueChange={setVolume} formatValue={v => `${v}%`} />
          <span className="text-2xs text-ink-mute tabular-nums">{volume}%</span>
        </div>
        <div className="w-64">
          <Slider aria-label="Sample disabled" value={70} min={0} max={100} onValueChange={() => {}} disabled />
        </div>
      </Row>
    </Section>
  )
}

export function Logos() {
  return (
    <Section id="logo" title="Logo" note="Identify a connected service." example={
        <Cluster wrap={false}>
          <Logo src={SAMPLE_LOGO} icon="package" decorative size="md" />
          <Column gap="xs"><Text variant="strong">Package registry</Text><Text variant="caption">Connected service</Text></Column>
        </Cluster>
      }>
      <Row label="logo: a small square picture, with the icon it falls back to">
        <Cell label="sm, 16px"><Logo src={SAMPLE_LOGO} name="Sample service" /></Cell>
        <Cell label="md, 20px"><Logo src={SAMPLE_LOGO} name="Sample service, larger" size="md" /></Cell>
        <Cell label="lg, 44px"><Logo src={SAMPLE_LOGO} name="Sample service, at the head of a card" size="lg" /></Cell>
        {/* An address that answers nothing: the icon stays in the box. */}
        <Cell label="missing picture"><Logo src="missing-logo.svg" icon="layers" name="A service whose picture is missing" /></Cell>
        <Cell label="beside its name">
          <div className="flex items-center gap-2">
            <Logo src={SAMPLE_LOGO} icon="package" decorative />
            <span className="text-sm">Sample library</span>
          </div>
        </Cell>
      </Row>
    </Section>
  )
}

export function Sparklines() {
  return (
    <Section id="sparkline" title="Sparkline and Sparkbars" note="Use short pure-SVG series to show the direction, discrete volume, or win/loss balance of a metric without loading Recharts. Describe the trend in its accessible label.">
      <Row label="Sparkline: continuous trend lines and flat areas">
        <Cell label="Orders"><Sparkline values={[12, 16, 15, 21, 18, 24, 28]} label="Orders rose from 12 to 28" highlightLast /></Cell>
        <Cell label="Open tickets"><Sparkline values={[22, 23, 18, 14, 17, 15, 12]} label="Open tickets fell from 22 to 12" tone="neutral" area /></Cell>
      </Row>
      <Row label="Sparkbars: discrete daily bars and win/loss around zero">
        <Cell label="Deploys"><Sparkbars values={[3, 5, 2, 7, 4, 8, 11]} label="Daily deployments rose to 11" highlightLast /></Cell>
        <Cell label="Net flow"><Sparkbars values={[8, -4, 6, -7, 12, -2, 15]} label="Net flow across seven days" tone="success" negativeTone="danger" /></Cell>
      </Row>
    </Section>
  )
}

export function Avatars() {
  return (
    <Section id="avatar" title="Avatar" note="Identify a person in a workspace." example={
        <Cluster wrap={false}>
          <Avatar name="Ada Lovelace" />
          <Column gap="xs"><Text variant="strong">Ada Lovelace</Text><Text variant="caption">Workspace owner</Text></Column>
        </Cluster>
      }>
      <Row label="avatar: the height of a control of its size">
        <Cell label="md"><Avatar name="Ada Lovelace" /></Cell>
        <Cell label="sm"><Avatar name="Alan Turing" size="sm" /></Cell>
        <Cell label="xs"><Avatar name="Grace" size="xs" /></Cell>
        <Cell label="with a picture"><Avatar name="Sample picture" src={SAMPLE_FACE} /></Cell>
        <Cell label="beside its name">
          <div className="flex items-center gap-2">
            <Avatar name="Ada Lovelace" size="xs" decorative />
            <span className="text-sm">Ada Lovelace</span>
          </div>
        </Cell>
      </Row>
    </Section>
  )
}

export function Checkboxes({ animated }: { animated: boolean }) {
  const values = [false, true, 'indeterminate'] as const
  const states: State[] = ['default', 'hover', 'focus', 'disabled', 'invalid']
  return (
    <Section id="checkbox" title="Checkbox" note="Choose what to include in an export." example={
        <>
          <Heading size="card">Export options</Heading>
          <Column gap="sm"><Checkbox label="Include attachments" defaultChecked animated={animated} /><Checkbox label="Include comments" animated={animated} /></Column>
        </>
      }>
      {values.map((value) => (
        <Row key={String(value)} label={value === 'indeterminate' ? 'indeterminate' : value ? 'checked' : 'unchecked'}>
          {states.map((state) => (
            <Cell key={state} label={state}>
              {/* The box draws the states, not the hidden input that takes the props: the forced state goes on the box. */}
              <Forced state={state === 'hover' || state === 'focus' ? state : undefined} selector='[data-slot="checkbox-control"]'>
                <Checkbox aria-label={`Sample ${state}`} defaultChecked={value} animated={animated} data-sample={`checkbox-${String(value)}-${state}`} {...(state === 'disabled' || state === 'invalid' ? stateProps(state) : {})} />
              </Forced>
            </Cell>
          ))}
        </Row>
      ))}
      <Row label="with a label">
        <div className="flex items-center gap-2">
          <Checkbox id="cb-label" defaultChecked animated={animated} />
          <label htmlFor="cb-label" className="text-sm">
            Remember this device
          </label>
        </div>
      </Row>
    </Section>
  )
}

export function Radios() {
  const [value, setValue] = React.useState('week')
  return (
    <Section id="radio" title="RadioGroup" note="Set how often a reminder repeats." example={
        <>
          <Heading size="card">Repeat reminder</Heading>
          <RadioGroup aria-label="Repeat reminder" value={value} onValueChange={setValue}><RadioGroupItem value="day">Daily</RadioGroupItem><RadioGroupItem value="week">Weekly</RadioGroupItem><RadioGroupItem value="month">Monthly</RadioGroupItem></RadioGroup>
        </>
      }>
      <Row label="vertical">
        <RadioGroup aria-label="Repeat" value={value} onValueChange={setValue}>
          <RadioGroupItem value="day">Every day</RadioGroupItem>
          <RadioGroupItem value="week" data-sample="radio-checked">
            Every week
          </RadioGroupItem>
          <Forced state="focus" selector='[data-slot="radio-group-item"]'>
            <RadioGroupItem value="month" data-sample="radio-focus">
              Every month (focus)
            </RadioGroupItem>
          </Forced>
          <RadioGroupItem value="year" disabled>
            Every year (disabled)
          </RadioGroupItem>
        </RadioGroup>
      </Row>
      <Row label="horizontal">
        <RadioGroup aria-label="Row height" orientation="horizontal" defaultValue="one">
          <RadioGroupItem value="one">One line</RadioGroupItem>
          <RadioGroupItem value="two">Two lines</RadioGroupItem>
        </RadioGroup>
      </Row>
      <See view="primitives" id="swatches">See Swatches for color choices</See>
    </Section>
  )
}

export function Toggles({ animated }: { animated: boolean }) {
  const [view, setView] = React.useState('list')
  return (
    <Section id="toggle-group" title="ToggleGroup" note="Set the view used when you open a project." example={
        <>
          <Heading size="card">Project view</Heading>
          <Cluster><ToggleGroup aria-label="Project view" value={view} onValueChange={setView} animated={animated}><ToggleGroupItem value="list">List</ToggleGroupItem><ToggleGroupItem value="board">Board</ToggleGroupItem><ToggleGroupItem value="calendar">Calendar</ToggleGroupItem></ToggleGroup></Cluster>
        </>
      }>
      <Row label="states">
        <Cell label="default">
          <ToggleGroup aria-label="View" value={view} onValueChange={setView} animated={animated}>
            <ToggleGroupItem value="list">List</ToggleGroupItem>
            <ToggleGroupItem value="board">Board</ToggleGroupItem>
            <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
          </ToggleGroup>
        </Cell>
        <Cell label="hover on Board">
          <Forced state="hover" selector='[data-slot="toggle-group-item"]:nth-child(2)'>
            <ToggleGroup aria-label="View" value="list" onValueChange={() => {}} className="self-start">
              <ToggleGroupItem value="list">List</ToggleGroupItem>
              <ToggleGroupItem value="board">Board</ToggleGroupItem>
              <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
            </ToggleGroup>
          </Forced>
        </Cell>
        <Cell label="focus on List">
          <Forced state="focus" selector='[data-slot="toggle-group-item"]:first-child'>
            <ToggleGroup aria-label="View" value="list" onValueChange={() => {}} className="self-start">
              <ToggleGroupItem value="list">List</ToggleGroupItem>
              <ToggleGroupItem value="board">Board</ToggleGroupItem>
            </ToggleGroup>
          </Forced>
        </Cell>
        <Cell label="disabled item">
          <ToggleGroup aria-label="Scheme" value="light" onValueChange={() => {}}>
            <ToggleGroupItem value="light">Light</ToggleGroupItem>
            <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
            <ToggleGroupItem value="auto" disabled>
              Auto
            </ToggleGroupItem>
          </ToggleGroup>
        </Cell>
      </Row>
    </Section>
  )
}

export function Selects() {
  const [value, setValue] = React.useState('shared')
  const [place, setPlace] = React.useState('travel')
  const [folder, setFolder] = React.useState('')
  const states: State[] = ['default', 'hover', 'focus']
  return (
    <Section id="select" title="Select" note="Choose the view that opens in the file browser." example={
        <>
          <Heading size="card">File browser</Heading>
          <FormField label="Default view"><Select aria-label="Default view" options={SELECT_OPTIONS} value={value} onValueChange={setValue} /></FormField>
        </>
      }>
      <Row label="states">
        {states.map((state) => (
          <Cell key={state} label={state}>
            <Forced state={state} selector='[data-slot="select-trigger"]'>
              <div className="w-56">
                <Select aria-label="View" options={SELECT_OPTIONS} value={value} onValueChange={setValue} />
              </div>
            </Forced>
          </Cell>
        ))}
        <Cell label="disabled">
          <div className="w-56" data-sample="select-disabled">
            <Select aria-label="View" options={SELECT_OPTIONS} value={value} onValueChange={setValue} disabled />
          </div>
        </Cell>
        <Cell label="invalid">
          <div className="w-56" data-sample="select-invalid">
            <Select aria-label="View" options={SELECT_OPTIONS} value="" placeholder="Choose a view" onValueChange={setValue} invalid />
          </div>
        </Cell>
      </Row>
      <Row label="variants">
        <Cell label="sm">
          <Select aria-label="View" size="sm" options={SELECT_OPTIONS} value={value} onValueChange={setValue} />
        </Cell>
        <Cell label="placeholder">
          <div className="w-56">
            <Select aria-label="Folder" options={SELECT_OPTIONS} value={folder} placeholder="Choose a folder" onValueChange={setFolder} />
          </div>
        </Cell>
        <Cell label="groups, marks and tags">
          <div className="w-64" data-open-target="select">
            <Select
              aria-label="Where"
              options={[{ value: 'none', label: 'No folder', color: '' }]}
              groups={SELECT_GROUPS}
              value={place}
              onValueChange={setPlace}
              renderMark={(o) => (o.color ? <span aria-hidden="true" {...markHueAttrs(o.color)} className="size-2 shrink-0 rounded-full bg-(--mark-dot)" /> : <span aria-hidden="true" className="size-2 shrink-0" />)}
            />
          </div>
        </Cell>
        <Cell label="preview cards">
          <div className="w-56">
            <Select
              aria-label="Layout view"
              options={[
                { value: 'shared', label: 'Split list', description: 'Rows beside detail', kind: 'split' as const },
                { value: 'recent', label: 'Board lanes', description: 'Columns by stage', kind: 'board' as const },
                { value: 'mine', label: 'Gallery cards', description: 'Visual preview grid', kind: 'grid' as const },
                { value: 'starred', label: 'Focus sheet', description: 'One calm column', kind: 'sheet' as const },
              ]}
              value={value}
              onValueChange={setValue}
              renderMark={(o) => <Icon name={o.kind === 'board' ? 'structure' : o.kind === 'grid' ? 'layout' : o.kind === 'sheet' ? 'file' : 'inbox'} />}
              renderPreview={(o) => (
                <div className="flex h-12 w-full gap-1 rounded-sm bg-paper p-2 outline-1 -outline-offset-1 outline-(--image-outline)">
                  {o.kind === 'board' ? (
                    <>
                      <span className="flex-1 rounded-sm border border-line bg-raised" />
                      <span className="flex-1 rounded-sm border border-accent-mark bg-selected" />
                      <span className="flex-1 rounded-sm border border-line bg-raised" />
                    </>
                  ) : o.kind === 'grid' ? (
                    <div className="grid flex-1 grid-cols-2 gap-1">
                      <span className="rounded-sm bg-selected" />
                      <span className="rounded-sm bg-ink/10" />
                      <span className="rounded-sm bg-ink/10" />
                      <span className="rounded-sm bg-accent-soft" />
                    </div>
                  ) : o.kind === 'sheet' ? (
                    <div className="mx-auto flex w-20 flex-col gap-1 rounded-sm border border-line bg-raised p-1">
                      <span className="h-1.5 w-3/4 rounded-sm bg-ink/30" />
                      <span className="h-1 w-full rounded-sm bg-ink/15" />
                    </div>
                  ) : (
                    <>
                      <div className="flex w-10 flex-col gap-1">
                        <span className="h-2 rounded-sm bg-selected" />
                        <span className="h-2 rounded-sm bg-ink/10" />
                      </div>
                      <span className="flex-1 rounded-sm border border-line bg-raised" />
                    </>
                  )}
                </div>
              )}
            />
          </div>
        </Cell>
      </Row>
    </Section>
  )
}

export function Menus({ animated }: { animated: boolean }) {
  const [showHidden, setShowHidden] = React.useState(false)
  const [sort, setSort] = React.useState('date')
  const open = isOpenDemo('menu')
  const files = ['Site survey.mov', '.settings', 'Field notes.md'].filter((name) => showHidden || !name.startsWith('.'))
  if (sort === 'name') files.sort((a, b) => a.localeCompare(b))
  return (
    <Section id="menu" title="DropdownMenu" note="Change the order and visibility of files." example={
      <>
        <Cluster justify="between">
          <Heading size="card">Project files</Heading>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild><Button variant="outline">View options</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" animated={animated}>
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
                <DropdownMenuRadioItem value="date">Most recent</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={showHidden} onCheckedChange={setShowHidden}>Show hidden files</DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Cluster>
        <Column as="ul" gap="sm" aria-label="Project files">
          {files.map((name) => <li key={name}><Text>{name}</Text></li>)}
        </Column>
      </>
    }>
      <Row label="Menu item states">
        <div className={open ? 'min-h-[30rem]' : undefined}>
          <DropdownMenu defaultOpen={open} modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64" animated={animated}>
              <DropdownMenuLabel>Item</DropdownMenuLabel>
              <DropdownMenuGroup>
                <Forced attrs={{ 'data-highlighted': '' }}>
                  <DropdownMenuItem data-sample="menu-item-highlighted">
                    <Icon name="folderOpen" />
                    Open
                    <DropdownMenuShortcut>Enter</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </Forced>
                <DropdownMenuItem data-sample="menu-item">
                  <Icon name="move" />
                  Move to…
                  <DropdownMenuShortcut>M</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem disabled><Icon name="copy" />Duplicate</DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger><Icon name="share" />Share</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem><Icon name="link" />Copy the link</DropdownMenuItem>
                    <DropdownMenuItem><Icon name="mail" />Send by email</DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={showHidden} onCheckedChange={setShowHidden}>
                <Icon name="show" />Show hidden
              </DropdownMenuCheckboxItem>
              <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
                <DropdownMenuRadioItem value="date"><Icon name="date" />By date</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name"><Icon name="font" />By name</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" data-sample="menu-item-destructive">
                <Icon name="delete" />
                Delete
                <DropdownMenuShortcut>Del</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Row>
      <Row label="the menu of someone: its header">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline"><Avatar name="Giulia Conti" size="xs" decorative />Giulia Conti</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" animated={animated}>
            <DropdownMenuHeader
              data-sample="menu-header"
              leading={<Avatar name="Giulia Conti" size="sm" decorative />}
              title="Giulia Conti"
              lines={['@giulia', 'giulia.conti@a-rather-long-company-name.example']}
            />
            <DropdownMenuSeparator />
            <DropdownMenuItem><Icon name="profile" />Profile</DropdownMenuItem>
            <DropdownMenuItem><Icon name="settings" />Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem><Icon name="signOut" />Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Row>
    </Section>
  )
}

/** A card that hangs from a search field, not from a button: the field keeps the focus, and a press on it keeps the card. */
function FieldPopover({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor className="w-64">
        <SearchField aria-label="Sample search with filters" placeholder="Search and filter" value={query} onValueChange={setQuery} onFocus={() => setOpen(true)} />
      </PopoverAnchor>
      <PopoverContent initialFocus={false} width="md" align="start" data-sample="popover-field" animated={animated}>
        <PopoverHeader>
          <PopoverTitle>Filters</PopoverTitle>
          <PopoverDescription>The field keeps the focus while this is open; Esc or a press elsewhere closes it, with a fade.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  )
}

export function Popovers({ animated }: { animated: boolean }) {
  const open = isOpenDemo('popover')
  return (
    <Section id="popover" title="Popover and Tooltip" note="Open notifications to read recent activity." example={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading size="card" level={2}>Activity</Heading>
          <Popover defaultOpen={open}>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <Icon name="notifications" />
                Notifications
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" data-sample="popover" animated={animated}>
              <PopoverHeader>
                <PopoverTitle>3 new comments</PopoverTitle>
                <PopoverDescription>One of them mentions you.</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>
        </div>
      }>
      <Row label="under a field">
        <FieldPopover animated={animated} />
      </Row>
      <Row label="tooltip">
        <Tooltip label="Search" shortcut="Ctrl F" animated={animated}>
          <Button variant="ghost" size="icon" aria-label="Search" data-open-target="tooltip">
            <Icon name="search" />
          </Button>
        </Tooltip>
      </Row>
    </Section>
  )
}

function KeyHintsSample() {
  const [canArchive, setCanArchive] = React.useState(true)
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <Switch checked={canArchive} onCheckedChange={setCanArchive}>
        Selection active (shows Archive hint)
      </Switch>
      <CommandsProvider palette={false} keysIn="[data-sample='key-hints']">
        <KeyHintsCommands canArchive={canArchive} />
        <div data-sample="key-hints" className="overflow-hidden rounded-lg border border-line bg-paper px-4">
          <StatusBar>
            <StatusCell>3 items</StatusCell>
            <StatusCell end>
              <KeyHints ids={['sample.new', 'sample.archive', PALETTE_COMMAND, { keys: 'F6', label: 'Next region' }]} />
            </StatusCell>
          </StatusBar>
        </div>
      </CommandsProvider>
    </div>
  )
}

function KeyHintsCommands({ canArchive }: { canArchive: boolean }) {
  useCommand({ id: 'sample.new', label: 'New', keys: 'N', run: () => {} })
  useCommand({ id: 'sample.archive', label: 'Archive', keys: 'E', when: canArchive, run: () => {} })
  return null
}

export function Keys() {
  const phone = usePhone()
  return (
    <Section id="kbd" title="Kbd, Shortcut and KeyHints" note="Read a keyboard shortcut alongside its action, or surface active commands in a window footer with KeyHints." example={
        <>
          <div className="flex items-center justify-between gap-3">
            <Text variant="strong">Command palette</Text>
            <Shortcut keys={['Ctrl', 'K']} />
          </div>
          {phone && <Text variant="caption">Keyboard hints are hidden on touch phones; a key named in a sentence stays.</Text>}
        </>
      }>
      {!phone && <>
        {/* One key: `size` is deprecated and every size draws the same. */}
        <Row label="Kbd">
          <Kbd data-sample="kbd">Ctrl K</Kbd>
        </Row>
        <Row label="Shortcut">
          <Cell label="held together">
            <Shortcut keys={['Ctrl', 'Enter']} />
          </Cell>
          <Cell label="one after the other">
            <Shortcut keys={['G', 'T']} separator="then" />
          </Cell>
        </Row>
      </>}
      {/* `inText`: the key is a word of the sentence, so it stays on a phone too. */}
      <Row label="in a line">
        <p className="text-sm text-ink-soft">
          Press <Kbd inText>N</Kbd> to add an item, <Kbd inText>Z</Kbd> to undo.
        </p>
      </Row>
      {!phone && (
        <Row label="KeyHints (live footer shortcuts)">
          <KeyHintsSample />
        </Row>
      )}
    </Section>
  )
}

/**
 * The parts an app composes a screen of with no class of its own, beside the layout parts: a card, a heading, a dot, a
 * line, the facts of one thing, a choice of a settings page, a row of the sidebar's head or foot, the button that opens
 * the sidebar's drawer; and the props that spare a class (`Empty fill`, `ToggleGroup fill`, `Progress inline`,
 * `Checkbox label`). Each sample is written as an app writes it.
 */
export function Composition({ animated }: { animated: boolean }) {
  const [ridgeOpen, setRidgeOpen] = React.useState(false)
  const [when, setWhen] = React.useState('today')
  const [revenue, setRevenue] = React.useState(48250)
  const [tasksDone, setTasksDone] = React.useState<Record<string, boolean>>({ a: true, b: false, c: false })
  const formatEuro = React.useCallback((n: number) => `€${Math.round(n).toLocaleString('en-US')}`, [])
  return (
    <Section id="composition" title="Card, Heading, Dot and Separator" note="Group related content on one surface." example={
        <>
          <Heading size="card" icon={<Icon name="folder" />}>Project files</Heading>
          <Separator decorative />
          <Cluster gap="sm"><Dot tone="success" /><Text variant="caption">Synced just now</Text></Cluster>
        </>
      }>
      <Row label="card and heading">
        <SampleCard as="section" aria-label="Now">
          <Heading size="label" level={3} icon={<Icon name="now" />}>
            Now
          </Heading>
          <Heading size="small" level={4}>
            Read the terms of the new contract
          </Heading>
          <Cluster>
            <Button>Complete</Button>
            <Button variant="ghost">Postpone</Button>
          </Cluster>
        </SampleCard>
        <SampleCard pad="sm" gap="sm">
          <Heading size="label" level={3}>
            Home
          </Heading>
          {/* Rows inside a card are quiet rows with hairlines, never cards in a card (R4). */}
          <ItemList aria-label="Home">
            <ItemRow plain title="Kitchen renovation" />
            <ItemRow plain title="Electricity contract" />
          </ItemList>
        </SampleCard>
        <Column gap="xs">
          <Heading size="page" level={3}>
            Page
          </Heading>
          <Heading size="section" level={3}>
            Section
          </Heading>
          <Heading size="card" level={3}>
            Card
          </Heading>
          <Heading size="small" level={3}>
            Small
          </Heading>
        </Column>
      </Row>
      <Row label="The lake card is a summary. The chevron on Ridge path opens route details.">
        <Grid min="md" stretch={false}>
          {/* Each card at the top of its cell: a card with its picture at the side keeps its own height. */}
          <LayoutCell align="start">
            <SampleCard as="article" media={<Picture src={SAMPLE_PICTURE} alt="" ratio="wide" />} title="Lake at dawn" description="Two hours on foot from the hut, mostly flat" end={<Badge variant="secondary">6 km</Badge>}>
              <DescriptionList values="end" aria-label="The walk" items={[{ name: 'Climb', value: '180 m' }, { name: 'Time', value: '2 h 10' }]} />
            </SampleCard>
          </LayoutCell>
          <LayoutCell align="start">
            <SampleCard as="article" media={<Picture src={SAMPLE_PICTURE} alt="" />} mediaSide="start" title="Ridge path" description="Open ground, wind in the afternoon" end={<Badge variant="secondary">11 km</Badge>} onClick={() => setRidgeOpen(true)}>
              <DescriptionList values="end" aria-label="The walk" items={[{ name: 'Climb', value: '640 m' }, { name: 'Time', value: '4 h 30' }]} />
            </SampleCard>
          </LayoutCell>
        </Grid>
        <Sheet open={ridgeOpen} onOpenChange={setRidgeOpen}>
          <SheetContent animated={animated}>
            <SheetHeader>
              <SheetTitle>Ridge path</SheetTitle>
              <SheetDescription>Start at the hut, follow the ridge to the pass and return through the forest.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
        <Column gap="sm">
          <Cluster gap="sm" align="end">
            <Picture src={SAMPLE_PICTURE} alt="" size="sm" />
            <Picture src={SAMPLE_PICTURE} alt="" size="md" />
            <Picture src={SAMPLE_PICTURE} alt="" size="lg" />
            <Picture src={null} alt="No picture yet" size="lg" />
          </Cluster>
          <Text variant="caption">Picture: 40, 56 and 80px for a row, and its place with no file</Text>
        </Column>
      </Row>
      <Row label="expandable card, pointer light & fluid counter">
        <Grid min="md" stretch={false}>
          <SampleCard
            as="article"
            title="Mobile redesign"
            description="3 tasks in this milestone"
            end={<Badge variant="secondary">In progress</Badge>}
            spotlight
            animated={animated}
            expandable={
              <Column gap="xs">
                <Checkbox label="Audit spacing scale" checked={tasksDone.a} onCheckedChange={(v) => setTasksDone((s) => ({ ...s, a: v === true }))} animated={animated} />
                <Checkbox label="Refine expandable project card" checked={tasksDone.b} onCheckedChange={(v) => setTasksDone((s) => ({ ...s, b: v === true }))} animated={animated} />
                <Checkbox label="Verify touch targets at 390px" checked={tasksDone.c} onCheckedChange={(v) => setTasksDone((s) => ({ ...s, c: v === true }))} animated={animated} />
              </Column>
            }
          >
            <Text variant="caption">Click the card title to expand its tasks in place; move the pointer across the surface in Rich motion.</Text>
          </SampleCard>
          <SampleCard spotlight animated={animated}>
            <Metric
              variant="plain"
              label="Monthly revenue"
              value={revenue}
              interpolate
              format={formatEuro}
              animated={animated}
              delta={{ value: '+14%', direction: 'up' }}
              caption="vs last month"
            />
            <Cluster gap="xs">
              <Button size="sm" variant="outline" animated={animated} onClick={() => setRevenue((n) => Math.max(0, n - 1450))}>
                −€1,450
              </Button>
              <Button size="sm" variant="outline" animated={animated} onClick={() => setRevenue((n) => n + 2850)}>
                +€2,850
              </Button>
            </Cluster>
          </SampleCard>
        </Grid>
      </Row>
      <Row label="dot and separator">
        <Column gap="sm">
          <Cluster gap="xs">
            <Dot color={COLORS[3]} />
            <Text>A colour the person chose</Text>
          </Cluster>
          <Cluster gap="xs">
            <Dot tone="success" />
            <Text>Resources: available</Text>
          </Cluster>
          <Cluster gap="xs">
            <Dot tone="warning" />
            <Text>Waiting for an answer</Text>
          </Cluster>
          <Separator />
        </Column>
      </Row>
      <Row label="the props">
        <Column gap="md">
          <ToggleGroup aria-label="When" value={when} onValueChange={setWhen} fill animated={animated}>
            <ToggleGroupItem value="today">Today</ToggleGroupItem>
            <ToggleGroupItem value="tomorrow">Tomorrow</ToggleGroupItem>
            <ToggleGroupItem value="week">In a week</ToggleGroupItem>
          </ToggleGroup>
          <Cluster>
            <Badge variant="secondary">Analyzing</Badge>
            <Progress aria-label="Analysis" value={36} size="sm" inline showValue />
          </Cluster>
          <Checkbox label="Print the contract" defaultChecked animated={animated} />
          <Empty fill title="Nothing here" description="An empty view, as tall as its region." />
        </Column>
      </Row>
    </Section>
  )
}

export function Sheets({ animated }: { animated: boolean }) {
  const [side, setSide] = React.useState<'right' | 'left'>(isOpenDemo('sheet-left') ? 'left' : 'right')
  const [details, setDetails] = React.useState(isOpenDemo('sheet') || isOpenDemo('sheet-left'))
  const [panel, setPanel] = React.useState(false)
  const [file, setFile] = React.useState({ title: 'Quarterly report', notes: '' })
  const [draft, setDraft] = React.useState(file)
  const openDetails = (edge: 'right' | 'left') => {
    setDraft(file)
    setSide(edge)
    setDetails(true)
  }
  const save = () => {
    setFile({ ...draft, title: draft.title.trim() })
    setDetails(false)
  }
  return (
    <Section id="sheet" title="Sheet" note="Inspect a file in a side panel." example={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading size="card" icon={<Icon name="file" />}>{file.title}</Heading>
          <Button variant="outline" onClick={() => openDetails('right')}>Details</Button>
        </div>
      }>
      <Row label="open">
        <Button variant="outline" onClick={() => openDetails('right')}>Open from the right</Button>
        <Button variant="outline" onClick={() => openDetails('left')}>Open from the left</Button>
      </Row>
      <Sheet open={details} onOpenChange={setDetails}>
        <SheetContent side={side} animated={animated}>
          <SheetHeader>
            <SheetTitle>Details</SheetTitle>
            <SheetDescription>Edit the file title and notes.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-3 px-4">
            <FormField label="Title"><Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></FormField>
            <FormField label="Notes"><Textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></FormField>
          </div>
          <SheetFooter>
            <Button onAction={save} disabled={!draft.title.trim()} disabledReason="Enter a file title">Save</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Row label="panel beside the page">
        <Button variant="outline" onClick={() => setPanel(true)}>
          Open a panel
        </Button>
        <Sheet open={panel} onOpenChange={setPanel} modal={false}>
          <SheetContent animated={animated}>
            <SheetHeader>
              <SheetTitle>A panel beside the page</SheetTitle>
              <SheetDescription>No backdrop: the page under it scrolls and takes clicks.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
        <Tooltip label="Search" shortcut="Ctrl K">
          <Button variant="outline" size="icon" aria-label="Search">
            <Icon name="all" />
          </Button>
        </Tooltip>
      </Row>
    </Section>
  )
}

function DirectoryPicker() {
  const [query, setQuery] = React.useState('')
  const [value, setValue] = React.useState<string | null>(null)
  const [result, setResult] = React.useState({ query: '', options: PEOPLE })

  React.useEffect(() => {
    if (query === '') return
    const timer = window.setTimeout(() => {
      setResult({ query, options: PEOPLE.filter((person) => person.label.toLowerCase().includes(query.toLowerCase())) })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [query])

  const settled = query === '' || result.query === query
  return (
    <FormField label="Directory" help="Search by name. Type “offline” to see a connection error." className="w-64 max-w-full">
      <Combobox options={query === '' ? PEOPLE : result.options} value={value} onValueChange={setValue} onQuery={setQuery}
        loading={!settled} error={settled && query.toLowerCase() === 'offline' ? 'Directory unavailable.' : false}
        placeholder="Search people" />
    </FormField>
  )
}

export function Comboboxes() {
  const [person, setPerson] = React.useState<string | null>('ada')
  return (
    <Section id="combobox" title="Combobox" note="Type to filter a list, then choose a match. The directory example also shows loading, no results and a failed search.">
      <Row label="combobox">
        <FormField label="Assignee" className="w-64">
          <Combobox options={PEOPLE} value={person} onValueChange={setPerson} placeholder="Nobody" />
        </FormField>
        <FormField label="Reviewer" error="Choose a person." className="w-64">
          <Combobox options={PEOPLE} value={null} onValueChange={() => {}} placeholder="Nobody" />
        </FormField>
        <DirectoryPicker />
      </Row>
    </Section>
  )
}

export function SwatchPickers() {
  const [color, setColor] = React.useState<string>(COLORS[10])
  return (
    <Section id="swatches" title="Swatches" note="Choose a color from a set of named swatches.">
      <Row label="palette">
        <Swatches value={color} onChange={setColor} />
      </Row>
      <See view="components" id="color-picker">See ColorPicker for full spectrum and hex picking</See>
      <See view="components" id="color-fan">See ColorFan for a deck of shades</See>
    </Section>
  )
}

/** A surface for pictures an app pushes, and the input it tells back: here a grid at the box's own size and a dot where the person presses. */
/** A frame for the sample: the box's size and where the person pressed, drawn with the page's own colours (`--color-*`). */
async function sampleFrame(size: FrameSize, mark: { x: number; y: number } | null): Promise<ImageBitmap> {
  const style = getComputedStyle(document.documentElement)
  const cssToken = (name: string) => style.getPropertyValue(name).trim() || 'CanvasText'
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(size.width * size.dpr))
  canvas.height = Math.max(1, Math.round(size.height * size.dpr))
  const context = canvas.getContext('2d')!
  context.scale(size.dpr, size.dpr)
  context.fillStyle = cssToken('--color-paper')
  context.fillRect(0, 0, size.width, size.height)
  context.strokeStyle = cssToken('--color-border')
  for (let x = 0; x <= size.width; x += 40) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, size.height); context.stroke() }
  for (let y = 0; y <= size.height; y += 40) { context.beginPath(); context.moveTo(0, y); context.lineTo(size.width, y); context.stroke() }
  context.fillStyle = cssToken('--color-ink')
  context.font = `14px ${cssToken('--font-sans')}`
  context.fillText(`${Math.round(size.width)} × ${Math.round(size.height)} px`, 12, 24)
  if (mark) {
    context.fillStyle = cssToken('--color-accent')
    context.beginPath()
    context.arc(mark.x, mark.y, 6, 0, Math.PI * 2)
    context.fill()
  }
  return createImageBitmap(canvas)
}

export function FrameSurfaces() {
  const surface = React.useRef<FrameSurfaceHandle>(null)
  const [last, setLast] = React.useState('Nothing pressed yet')
  const draw = (size: FrameSize, mark: { x: number; y: number } | null) => { void sampleFrame(size, mark).then((frame) => surface.current?.draw(frame)) }
  return (
    <Section id="frame-surface" title="FrameSurface" note="A box that shows pictures the app pushes to it with `draw` (JPEG bytes or a bitmap) and tells the app its size, once it holds still, and what the person does on it: here the app draws a grid at the box's own size and a dot where it is pressed. `fit=contain` keeps a picture whole in the box, with the quiet ground around it.">
      <Row label="a stream the app draws">
        <div data-sample="frame-surface" className="h-56 w-full max-w-md overflow-hidden rounded-lg border border-line">
          <FrameSurface
            ref={surface}
            label="Drawing"
            onSize={(size) => draw(size, null)}
            onPointer={(event) => {
              if (event.kind !== 'down') return
              setLast(`Pressed at ${Math.round(event.x)}, ${Math.round(event.y)}`)
              const size = surface.current?.size
              if (size) draw(size, { x: event.x, y: event.y })
            }}
          />
        </div>
        <Text variant="note">{last}</Text>
      </Row>
    </Section>
  )
}

export function SlideToConfirms({ animated }: { animated: boolean }) {
  const [booked, setBooked] = React.useState(false)
  const [wiped, setWiped] = React.useState(false)
  const [rejectedNote, setRejectedNote] = React.useState('Slide to simulate a rejected server check.')
  return (
    <Section
      id="slide-to-confirm"
      title="SlideToConfirm"
      note="High-stakes confirmation where a stray tap must never commit. Drag the thumb across the track (or focus the track and press End / Enter) to commit, release early to spring back."
    >
      <Row label="ticket booking">
        <div className="w-full max-w-sm">
          <SampleCard pad="md" gap="md">
            <Cluster justify="between" align="center">
              <Column gap="xs">
                <Text variant="kicker">Nozomi 24 · Car 7</Text>
                <Heading size="card">Kyoto → Tokyo</Heading>
              </Column>
              <Badge variant={booked ? undefined : 'secondary'} tone={booked ? 'success' : undefined}>{booked ? 'Seat 16A' : '€89'}</Badge>
            </Cluster>
            <SlideToConfirm
              label="Slide to confirm"
              confirmedLabel="Confirmed"
              confirmed={booked}
              animated={animated}
              data-sample="slide-confirm-booking"
              onConfirm={async () => {
                await new Promise((resolve) => setTimeout(resolve, 450))
                setBooked(true)
              }}
            />
            {booked ? (
              <Cluster justify="between" align="center">
                <Text variant="caption">Boarding pass saved to Wallet.</Text>
                <Button variant="link" size="sm" onClick={() => setBooked(false)}>Reset</Button>
              </Cluster>
            ) : null}
          </SampleCard>
        </div>
      </Row>
      <Row label="destructive & refusal">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <SlideToConfirm
            variant="destructive"
            label="Slide to purge cache"
            confirmedLabel="Cache purged"
            confirmed={wiped}
            animated={animated}
            data-sample="slide-confirm-destructive"
            onConfirm={() => setWiped(true)}
          />
          {wiped ? <Button variant="link" size="sm" className="self-start" onClick={() => setWiped(false)}>Reset purge</Button> : null}
        </div>
        <div className="flex w-full max-w-sm flex-col gap-2">
          <SlideToConfirm
            label="Slide to test server refusal"
            animated={animated}
            onConfirm={async () => {
              await new Promise((resolve) => setTimeout(resolve, 300))
              setRejectedNote('Server declined the transfer — track snapped back.')
              return false
            }}
          />
          <Text variant="caption" role="status">{rejectedNote}</Text>
        </div>
      </Row>
    </Section>
  )
}

export function NumberFields() {
  const [guests, setGuests] = React.useState(2)
  const [water, setWater] = React.useState(3)
  const [hours, setHours] = React.useState(1.5)
  return (
    <Section id="number-field" title="NumberField" note="A small quantity with − and + at its sides. Press or hold a button, use the arrows, or type the number. Each button turns off at its limit.">
      <Row label="In a form">
        <div className="w-full max-w-md">
          <SampleCard pad="md" gap="md">
            <FormField label="Guests" help="Up to 12 at one table."><NumberField min={1} max={12} value={guests} onValueChange={setGuests} /></FormField>
            <FormField label="Hours" help="Half an hour at a time."><NumberField min={0.5} max={8} step={0.5} value={hours} onValueChange={setHours} /></FormField>
          </SampleCard>
        </div>
      </Row>
      <Row label="In a settings row">
        <div className="w-full max-w-md">
          <FieldGroup>
            <FieldRow label="Glasses of water"><NumberField max={20} value={water} onValueChange={setWater} /></FieldRow>
          </FieldGroup>
        </div>
      </Row>
      <Row label="Soft and disabled">
        <NumberField aria-label="Copies" variant="soft" min={1} max={99} value={guests} onValueChange={setGuests} />
        <NumberField aria-label="Locked copies" min={1} max={99} value={4} onValueChange={setGuests} disabled />
      </Row>
    </Section>
  )
}

const DEMO_OTP = '491307'

export function PinInputs({ animated }: { animated: boolean }) {
  const [value, setValue] = React.useState('')
  const [attempts, setAttempts] = React.useState(0)
  const [error, setError] = React.useState<string | null>(null)
  const [verified, setVerified] = React.useState(false)
  const [shortPin, setShortPin] = React.useState('12')

  const verifyCode = (code: string) => {
    if (code === DEMO_OTP) {
      setVerified(true)
      setError(null)
      return true
    }
    setVerified(false)
    setAttempts((n) => n + 1)
    setError('Wrong code. Try 491307.')
    return false
  }

  return (
    <Section
      id="pin-input"
      title="PinInput"
      note="Segmented verification code input with paste, Backspace, arrow navigation, and horizontal recoil shake on every failed attempt. Valid demo code: 491307."
    >
      <Row label="6-digit OTP with shake on error">
        <div className="w-full max-w-md">
          <SampleCard pad="md" gap="md">
            <Column gap="xs">
              <Heading size="card">Verify your sign-in</Heading>
              <Text variant="soft">Enter the 6-digit code sent to your device (demo code: 491307).</Text>
            </Column>
            <PinInput
              label="Verification code"
              length={6}
              otp
              value={value}
              onValueChange={(next) => {
                setValue(next)
                if (verified) setVerified(false)
                if (error && next.length < 6) setError(null)
              }}
              onComplete={verifyCode}
              invalid={Boolean(error)}
              error={error ?? undefined}
              errorKey={attempts}
              animated={animated}
              data-sample="pin-input-otp"
            />
            <Cluster gap="xs" wrap align="center">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setValue('000000')
                  verifyCode('000000')
                }}
              >
                Try wrong code
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setValue(DEMO_OTP)
                  verifyCode(DEMO_OTP)
                }}
              >
                Fill valid code
              </Button>
              {value || error || verified ? (
                <Button
                  size="sm"
                  variant="link"
                  onClick={() => {
                    setValue('')
                    setError(null)
                    setVerified(false)
                  }}
                >
                  Reset
                </Button>
              ) : null}
            </Cluster>
            {verified ? <Note tone="success" title="Device verified" /> : null}
          </SampleCard>
        </div>
      </Row>
      <Row label="4-digit masked & disabled">
        <PinInput
          label="Vault PIN"
          length={4}
          mask
          value={shortPin}
          onValueChange={setShortPin}
          animated={animated}
          data-sample="pin-input-masked"
        />
        <PinInput label="Locked code" length={4} value="8204" disabled />
      </Row>
    </Section>
  )
}
