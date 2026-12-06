// A simulated desktop workspace for following an agent run, steering its plan, and reviewing its terminal and files.
import * as React from 'react'
import { WordsProvider, colorTheme, focusInvalid } from '../src/index'
import { Badge, Button, Cell, Cluster, Column, Heading, Icon, Input, Select, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Dialog, FormField, MarkdownBlocks, Note } from '../src/components'
import { AppShell, ContentSplit, DrawerButton, NavItem, Sidebar, SidebarGroup, ToolbarBrand, ToolbarSpacer, useAppShell } from '../src/layout'
import { AgentSteering, CommandsProvider, Tree, useCommand, type SteeringNote, type SteeringStep, type TreeNode } from '../src/assemblies'
import { Dock, type DockviewApi, type IDockviewPanelProps } from '../src/dock'
import { CodeView } from '../src/code'
import { Terminal, type TerminalHandle } from '../src/terminal'
import { AppBar, Host, appKeys, type AppProps } from './hosts'

// design-check-ignore-next-line color-value: Runbench's suite accent is passed to the theme engine.
const THEME = colorTheme({ id: 'runbench', label: 'Runbench', color: '#b8326a', spot: 'balanced' })
const PROJECTS = ['billing-service', 'checkout-web'] as const
type Project = (typeof PROJECTS)[number]
type RunStatus = 'running' | 'paused' | 'done'

type Session = {
  id: string
  title: string
  project: Project
  agent: string
  status: RunStatus
  steps: readonly SteeringStep[]
  queue: readonly SteeringNote[]
  output: readonly string[]
  draft?: string
}

const STATUS = {
  paused: { label: 'Paused', icon: 'pause', tone: 'spot' },
  running: { label: 'Running', icon: 'play', tone: 'spot' },
  done: { label: 'Complete', icon: 'check', tone: 'success' },
} as const

const INITIAL_SESSIONS: readonly Session[] = [
  {
    id: 'billing-retries', title: 'Billing retries', project: 'billing-service', agent: 'Codex', status: 'paused', queue: [],
    steps: [
      { id: 'read', label: 'Inspect the existing retry policy', status: 'done' },
      { id: 'decide', label: 'Confirm which failures to retry', status: 'running' },
      { id: 'verify', label: 'Verify the policy with tests', status: 'todo' },
    ],
    output: [
      '\x1b[2mCodex · billing-service\x1b[0m',
      '',
      '$ git status --short',
      ' M src/retry.ts',
      '',
      '$ npm test -- retries',
      '\x1b[32m7 tests passed\x1b[0m',
      '',
      '\x1b[33mPaused for input\x1b[0m',
      'Should this policy retry rate limits as well as timeouts?',
    ],
  },
  {
    id: 'checkout-tests', title: 'Checkout test suite', project: 'checkout-web', agent: 'OpenCode', status: 'running', queue: [],
    steps: [
      { id: 'read', label: 'Reproduce the flaky test', status: 'done' },
      { id: 'decide', label: 'Replace the fixed wait with a stable assertion', status: 'running' },
      { id: 'verify', label: 'Repeat the checkout suite', status: 'todo' },
    ],
    output: ['\x1b[2mOpenCode · checkout-web\x1b[0m', '', '$ npm test -- checkout', '\x1b[33mPayment button assertion timed out on run 3\x1b[0m'],
  },
  {
    id: 'invoice-layout', title: 'Invoice layout check', project: 'billing-service', agent: 'Claude Code', status: 'done', queue: [],
    steps: [
      { id: 'read', label: 'Compare invoice fixtures', status: 'done' },
      { id: 'verify', label: 'Verify the printed totals', status: 'done', meta: '8 passed' },
    ],
    output: ['\x1b[2mClaude Code · billing-service\x1b[0m', '', '$ npm test -- invoice', '\x1b[32m8 tests passed\x1b[0m'],
  },
]

const SOURCES: Record<Project, Readonly<Record<string, string>>> = {
  'billing-service': {
    'docs/billing.md': '# Billing retries\n\nRetry a charge only when the failure is temporary. Cap attempts at five and add jitter to avoid a burst of simultaneous retries.\n\n## Decision pending\n\nShould rate-limit responses follow the same policy as request timeouts?',
    'src/retry.ts': 'const MAX_ATTEMPTS = 5\n\nexport function shouldRetry(status: number, attempt: number): boolean {\n  return attempt < MAX_ATTEMPTS && status === 408\n}',
    'test/retry.spec.ts': "import { shouldRetry } from '../src/retry'\n\ntest('stops after the fifth attempt', () => {\n  expect(shouldRetry(408, 5)).toBe(false)\n})",
  },
  'checkout-web': {
    'docs/checkout.md': '# Checkout tests\n\nThe payment form should wait for a ready total before enabling payment.\n\nUse a visible assertion so the checkout test can run on slow machines.',
    'src/payment.ts': 'export function canPay(total: number, isReady: boolean): boolean {\n  return isReady && total > 0\n}',
    'test/checkout.spec.ts': "test('checkout is ready to pay', async () => {\n  await expect(page.getByRole('button', { name: 'Pay' })).toBeEnabled()\n})",
  },
}

type WorkPanel = 'plan' | 'terminal' | 'files'
const WORK_PANELS: readonly { id: WorkPanel; title: string; icon: 'tasks' | 'terminal' | 'folder' }[] = [
  { id: 'plan', title: 'Plan', icon: 'tasks' },
  { id: 'terminal', title: 'Terminal', icon: 'terminal' },
  { id: 'files', title: 'Files', icon: 'folder' },
]
const addWork = (api: DockviewApi, item: (typeof WORK_PANELS)[number], position?: Parameters<DockviewApi['addPanel']>[0]['position']) =>
  api.addPanel({ id: item.id, title: item.title, component: 'work', params: { icon: item.icon, closable: false }, position })
// On a desktop the plan sits beside the terminal and the files; in a drawer, the three are tabs of one group.
function layDesktop(api: DockviewApi) {
  addWork(api, WORK_PANELS[0]!)
  addWork(api, WORK_PANELS[1]!, { referencePanel: 'plan', direction: 'right' })
  addWork(api, WORK_PANELS[2]!, { referencePanel: 'terminal', direction: 'within' })
  api.getPanel('terminal')?.api.setActive()
  api.getPanel('plan')?.api.setActive()
}
function layCompact(api: DockviewApi) {
  for (const item of WORK_PANELS) addWork(api, item)
  api.getPanel('plan')?.api.setActive()
}

/** What a panel of the session draws: the session's, read where Dockview puts the panel. */
const SessionPanels = React.createContext<(id: WorkPanel) => React.ReactNode>(() => null)
function WorkPanelBody({ api }: IDockviewPanelProps) {
  const draw = React.useContext(SessionPanels)
  return draw(api.id as WorkPanel)
}
const WORK_COMPONENTS = { work: WorkPanelBody }

function ProjectFiles({ project }: { project: Project }) {
  const sources = SOURCES[project]
  const paths = Object.keys(sources)
  const nodes: TreeNode[] = paths.map((path) => {
    const [folder, name] = path.split('/') as [string, string]
    return { id: folder, name: folder, icon: 'folder', openIcon: 'folderOpen', children: [{ id: path, name, icon: 'file' }] }
  })
  const [file, setFile] = React.useState(paths[0]!)
  const [panes, setPanes] = React.useState<1 | 2>(2)
  const [show, setShow] = React.useState<'aside' | 'main'>('aside')
  const [mode, setMode] = React.useState('source')
  const markdown = file.endsWith('.md')
  const pick = (path: string) => {
    if (sources[path] === undefined) return
    setFile(path)
    setShow('main')
  }
  return (
    <ContentSplit
      width="sm"
      asideLabel="Repository files"
      show={show}
      onPanesChange={setPanes}
      aside={
        <Column pad="md" gap="md">
          <Heading size="small" icon={<Icon name="folder" />}>Repository files</Heading>
          <Tree aria-label={`${project} files`} nodes={nodes} selected={file} onSelect={pick} defaultExpanded={['docs', 'src', 'test']} />
        </Column>
      }
    >
      <Column fill pad="md" gap="md">
        <Cluster justify="between">
          {panes === 1 ? <Button variant="ghost" size="sm" onClick={() => setShow('aside')}><Icon name="back" /> Files</Button> : null}
          <Cell grow><Text mono truncate>{file}</Text></Cell>
          {markdown ? (
            <ToggleGroup aria-label="File view" value={mode} onValueChange={setMode}>
              <ToggleGroupItem value="source">Source</ToggleGroupItem>
              <ToggleGroupItem value="preview">Preview</ToggleGroupItem>
            </ToggleGroup>
          ) : null}
        </Cluster>
        <Cell grow>
          {markdown && mode === 'preview' ? <MarkdownBlocks text={sources[file]!} /> : <CodeView aria-label={`Source of ${file}`} fileName={file} value={sources[file]!} readOnly />}
        </Cell>
      </Column>
    </ContentSplit>
  )
}

function SessionTerminal({ session }: { session: Session }) {
  const terminal = React.useRef<TerminalHandle>(null)
  const sent = React.useRef<{ instance: NonNullable<TerminalHandle['terminal']>; count: number }>(null)
  React.useEffect(() => {
    const handle = terminal.current
    const instance = handle?.terminal
    if (!instance) return
    const alreadySent = sent.current?.instance === instance ? sent.current.count : 0
    const newLines = session.output.slice(alreadySent)
    if (!newLines.length) return
    handle.write(`${newLines.join('\r\n')}\r\n`)
    sent.current = { instance, count: session.output.length }
  }, [session.output])
  return (
    <Column fill pad="md" gap="md">
      <Cluster justify="between" gap="xs">
        <Text mono>{session.project}</Text>
        <Text variant="note">Simulated output</Text>
      </Cluster>
      <Cell grow><Terminal ref={terminal} aria-label={`${session.title} terminal output`} readOnly /></Cell>
    </Column>
  )
}

function advance(session: Session): Session {
  const current = session.steps.findIndex((step) => step.status === 'running')
  if (current < 0 || session.status !== 'running') return session
  const next = current + 1
  const complete = next === session.steps.length
  const steps = session.steps.map((step, index): SteeringStep => {
    if (index === current) return { ...step, status: 'done', notes: complete ? [...(step.notes ?? []), ...session.queue] : step.notes }
    if (index === next) return { ...step, status: 'running', notes: session.queue }
    return step
  })
  const progress = complete ? '\x1b[32mRun complete\x1b[0m' : `Started: ${steps[next]!.label}`
  return { ...session, status: complete ? 'done' : 'running', steps, queue: [], output: [...session.output, `Completed: ${steps[current]!.label}`, progress] }
}

function RunPlan({ session, animated, update, nextId }: { session: Session; animated: boolean; update: (change: (current: Session) => Session) => void; nextId: () => string }) {
  const initialQuestion = session.id === 'billing-retries' && session.status === 'paused' && !session.steps[1]?.notes?.length
  const queue = (text: string) => {
    const note = { id: nextId(), text }
    update((current) => ({ ...current, queue: [...current.queue, note] }))
  }
  const apply = (text: string, queuedId?: string) => {
    const note = { id: queuedId ?? nextId(), text }
    update((current) => ({
      ...current,
      queue: current.queue.filter((entry) => entry.id !== note.id),
      steps: current.steps.map((step) => step.status === 'running' ? { ...step, notes: [...(step.notes ?? []), note] } : step),
      output: [...current.output, `Instruction applied: ${text.replace(/\s+/g, ' ')}`],
    }))
  }
  const setStatus = (status: 'paused' | 'running') => update((current) => ({ ...current, status, output: [...current.output, status === 'paused' ? 'Run paused' : 'Run resumed'] }))
  const lastStep = session.steps[session.steps.length - 1]?.status === 'running'
  return (
    <Column pad="lg" gap="lg">
      {initialQuestion ? <Note title="Needs your input">Should this policy retry rate limits as well as timeouts? Send your answer, then resume the run.</Note> : null}
      {session.status === 'done' ? <Note tone="success" title="Run complete">The plan and terminal output are ready to review.</Note> : null}
      <WordsProvider words={initialQuestion ? { steering: { field: 'Answer the agent', send: 'Send answer', queued: 'Answer applied' } } : undefined}>
        <AgentSteering
          key={session.id}
          title="Agent run"
          agent={session.agent}
          steps={session.steps}
          queue={session.queue}
          draft={session.draft ?? ''}
          onDraftChange={(draft) => update((current) => ({ ...current, draft }))}
          status={session.status}
          onQueue={initialQuestion ? apply : queue}
          onInterrupt={initialQuestion ? undefined : apply}
          onRemove={(id) => update((current) => ({ ...current, queue: current.queue.filter((note) => note.id !== id) }))}
          onPause={() => setStatus('paused')}
          onResume={initialQuestion ? undefined : () => setStatus('running')}
          placeholder={initialQuestion ? 'Tell the agent which failures to retry.' : 'Leave the agent an instruction…'}
          maxLength={240}
          animated={animated}
        />
      </WordsProvider>
      {session.status !== 'done' ? (
        <Cluster justify="end">
          <Button variant="outline" size="sm" disabled={session.status === 'paused'} disabledReason="Resume the run to advance the simulation." onClick={() => update(advance)}>
            <Icon name={lastStep ? 'check' : 'play'} /> {lastStep ? 'Finish sample run' : 'Advance sample run'}
          </Button>
        </Cluster>
      ) : null}
    </Column>
  )
}

function SessionDock({ session, animated, update, nextId }: React.ComponentProps<typeof RunPlan>) {
  const compact = useAppShell().sidebar === 'drawer'
  const draw = (id: WorkPanel): React.ReactNode => {
    if (id === 'plan') return <RunPlan session={session} animated={animated} update={update} nextId={nextId} />
    if (id === 'terminal') return <SessionTerminal key={session.id} session={session} />
    return <ProjectFiles key={session.project} project={session.project} />
  }
  return (
    <Column fill>
      <Column pad="md" gap="xs">
        <Cluster justify="between" gap="xs">
          <Heading size="page" level={3}>{session.title}</Heading>
          <Badge tone={STATUS[session.status].tone}>{STATUS[session.status].label}</Badge>
        </Cluster>
        <Text as="p" variant="note" mono>{session.project}</Text>
      </Column>
      <Cell grow>
        <SessionPanels.Provider value={draw}>
          <Dock
            // A drawer and a desktop each lay the panels out their own way: the dock is made again when one becomes the other.
            key={compact ? 'compact' : 'desktop'}
            label="Session panels"
            animated={animated}
            components={WORK_COMPONENTS}
            defaultLayout={compact ? layCompact : layDesktop}
            groupActions={compact ? false : ['maximize']}
            disableFloatingGroups={compact}
          />
        </SessionPanels.Provider>
      </Cell>
    </Column>
  )
}

function NewSession({ open, onOpenChange, defaultProject, onStart, animated }: { open: boolean; onOpenChange: (open: boolean) => void; defaultProject: Project; onStart: (title: string, project: Project) => void; animated: boolean }) {
  const formId = React.useId()
  const [title, setTitle] = React.useState('')
  const [project, setProject] = React.useState(defaultProject)
  const [error, setError] = React.useState(false)
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New session"
      description="Choose a repository and give the agent one task."
      animated={animated}
      footer={<><Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button><Button form={formId} type="submit">Start session</Button></>}
    >
      <form id={formId} noValidate onSubmit={(event) => {
        event.preventDefault()
        const goal = title.trim()
        if (!goal) {
          setError(true)
          requestAnimationFrame(() => focusInvalid())
          return
        }
        onStart(goal, project)
      }}>
        <Column gap="md">
          <FormField label="Repository" required>
            <Select value={project} onValueChange={(value) => { if (PROJECTS.includes(value as Project)) setProject(value as Project) }} options={PROJECTS.map((name) => ({ value: name, label: name }))} />
          </FormField>
          <FormField label="Task" required error={error ? 'Enter a task for this session.' : undefined}>
            <Input placeholder="Check invoice totals" maxLength={80} value={title} onChange={(event) => { setTitle(event.target.value); setError(false) }} />
          </FormField>
        </Column>
      </form>
    </Dialog>
  )
}

export function Runbench(props: Pick<AppProps, 'animated' | 'density' | 'look'>) {
  return (
    <CommandsProvider keysIn={appKeys('runbench')} palette={false}>
      <RunbenchApp {...props} />
    </CommandsProvider>
  )
}

function RunbenchApp({ animated, density, look }: Pick<AppProps, 'animated' | 'density' | 'look'>) {
  const [sessions, setSessions] = React.useState(INITIAL_SESSIONS)
  const [activeId, setActiveId] = React.useState(INITIAL_SESSIONS[0]!.id)
  const [sidebar, setSidebar] = React.useState(false)
  const [adding, setAdding] = React.useState(false)
  const [dialogSession, setDialogSession] = React.useState(0)
  const serial = React.useRef(0)
  const nextId = () => `demo-${++serial.current}`
  const session = sessions.find((item) => item.id === activeId)!
  const update = (change: (current: Session) => Session) => setSessions((list) => list.map((item) => item.id === activeId ? change(item) : item))
  useCommand({
    id: 'runbench.session.new', label: 'New session',
    run: () => {
      if (adding) return
      setDialogSession((current) => current + 1)
      setAdding(true)
    },
  })

  const start = (title: string, project: Project) => {
    const id = nextId()
    setSessions((list) => [...list, {
      id, title, project, agent: 'Codex', status: 'running', queue: [],
      steps: [
        { id: 'read', label: 'Review the request and repository', status: 'running' },
        { id: 'work', label: 'Make the change', status: 'todo' },
        { id: 'verify', label: 'Verify the result', status: 'todo' },
      ],
      output: [`\x1b[2mCodex · ${project}\x1b[0m`, '', `Task: ${title}`, 'Started: Review the request and repository'],
    }])
    setActiveId(id)
    setAdding(false)
  }

  return (
    <Host app="runbench" device="desktop" host="native" animated={animated} theme={THEME} look={look} density={density} address="runbench.example" wide>
      <AppShell
        desktop
        frame="sheet"
        contentLabel="Runbench workspace"
        defaultSidebarWidth={216}
        maxSidebarWidth={288}
        titleBar={
          <AppBar device="desktop" host="native" label="Runbench">
            <DrawerButton label="Open sessions" onOpen={() => setSidebar(true)} animated={animated} />
            <ToolbarBrand name="Runbench" />
            <ToolbarSpacer />
            <Button command="runbench.session.new" size="sm" variant="outline"><Icon name="plus" /> New session</Button>
          </AppBar>
        }
        sidebar={
          <Sidebar aria-label="Sessions" open={sidebar} onOpenChange={setSidebar} animated={animated}>
            {PROJECTS.map((project) => (
              <SidebarGroup key={project} label={project} icon={<Icon name="folder" />} collapsible>
                {sessions.filter((item) => item.project === project).map((item) => (
                  <NavItem key={item.id} current={item.id === activeId} icon={<Icon name={STATUS[item.status].icon} />} description={STATUS[item.status].label} onClick={() => setActiveId(item.id)}>{item.title}</NavItem>
                ))}
              </SidebarGroup>
            ))}
          </Sidebar>
        }
        footer={<Text>Local simulation</Text>}
      >
        <SessionDock session={session} animated={animated} update={update} nextId={nextId} />
        <NewSession key={dialogSession} open={adding} onOpenChange={setAdding} defaultProject={session.project} onStart={start} animated={animated} />
      </AppShell>
    </Host>
  )
}

