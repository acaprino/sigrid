// Live demos for @acaprino/sigrid/assemblies.
import * as React from 'react'
import { WordsProvider } from '../../src/index'
import {
  Button, Cluster, Heading, Input, RadioGroup, RadioGroupItem, Text, Thumbnail, ToggleGroup, ToggleGroupItem,
} from '../../src/primitives'
import {
  DescriptionList, Empty, FormField, Toasts, ToolCall, type ToastItem,
} from '../../src/components'
import {
  AgentSteering, AttachmentsSection, AttachmentViewer, AuthForm, Chat, ContactForm, SwipeDeck, type AttachmentView,
  type AuthMode, type ChatMessage, type SteeringNote, type SteeringStep, type SwipeDeckLayout, Wizard,
} from '../../src/assemblies'
import { Cell, Row, Section, See } from '../parts'
import { isOpenDemo } from '../look-state'
import { ATTACHMENTS, PICTURES, PIXEL } from './shared'
import { SETUP_STEPS } from './components'

const FIRST_TURNS: ChatMessage[] = [
  { id: 'm1', from: 'user', text: 'Which invoices are still open?' },
  {
    id: 'm2',
    from: 'assistant',
    time: '10:42',
    reasoning: 'I look for invoices that were sent and have no payment against them.',
    reasoningSeconds: 3,
    tools: [{ id: 't1', name: 'Search invoices', summary: '2 results', input: '{ "paid": false }', output: '[{ "number": 104 }, { "number": 107 }]' }],
    text: 'Two invoices are open:\n\n- **104**, Acme, due on Friday\n- **107**, Globex, due next week',
  },
  { id: 'm3', from: 'user', text: 'Send a reminder for 104.' },
  { id: 'm4', from: 'assistant', text: '', tools: [{ id: 't2', name: 'Send the email', status: 'error', summary: 'no connection' }], error: 'The reminder was not sent' },
]

/** `Chat` wired to a model that is a timer: the app holds the messages and adds to them. */
function WholeChat() {
  const [messages, setMessages] = React.useState(FIRST_TURNS)
  const [busy, setBusy] = React.useState(false)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const answer = (after: ChatMessage[], about: string) => {
    const id = `a${Date.now()}`
    setMessages([...after, { id, from: 'assistant', text: '', reasoning: 'Reading the request…' }])
    setBusy(true)
    const patch = (part: Partial<ChatMessage>) => setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...part } : m)))
    timers.current = [
      setTimeout(() => patch({ reasoning: 'Reading the request. It is a sample, so I answer with its own words.', reasoningSeconds: 1, text: 'You asked:' }), 900),
      setTimeout(() => {
        patch({ text: `You asked: «${about}». This answer is a sample: the app writes the real one.`, time: 'now' })
        setBusy(false)
      }, 1800),
    ]
  }
  return (
    <Chat
      label="Chat about the invoices"
      messages={messages}
      busy={busy}
      onSend={(text) => answer([...messages, { id: `u${Date.now()}`, from: 'user', text }], text)}
      onStop={() => {
        timers.current.forEach(clearTimeout)
        setBusy(false)
      }}
      onRetry={(message) => answer(messages.filter((m) => m.id !== message.id), 'the same again')}
      onVote={(message, vote) => setMessages((all) => all.map((m) => (m.id === message.id ? { ...m, vote } : m)))}
      suggestions={[{ id: 's1', label: 'What is due this week?' }, { id: 's2', label: 'Draft a reminder' }]}
      placeholder="Ask about the invoices"
    />
  )
}

export function ChatParts() {
  return (
    <Section id="chat" collapsible title="Chat" note="Supply messages, suggestions and callbacks to Chat. Try sending a message, stopping the reply or retrying it.">
      <Row label="Chat">
        <div className="flex h-96 w-full max-w-2xl flex-col">
          <WholeChat />
        </div>
      </Row>
      <Row label="a tool's call, its four states">
        <div className="flex w-full max-w-xl flex-col gap-1">
          <ToolCall name="Read the calendar" status="pending" />
          <ToolCall name="Search the web" status="running" summary="sigrid design tokens" />
          <ToolCall name="Read file" status="success" summary="src/app.ts" input="src/app.ts" output={'export function App() {\n  return null\n}'} />
          <ToolCall name="Send the email" status="error" summary="no connection" output="The server did not answer in 30 s." />
        </div>
      </Row>
      <Row label="related agent components">
        <Cluster gap="sm" wrap>
          <See view="components" id="conversation">Conversation and PromptInput</See>
          <See view="assemblies" id="document-assistant">DocumentAssistant (search selected sources)</See>
          <See view="components" id="model-selector">ModelSelector and context budget</See>
          <See view="components" id="cited-answer">CitedAnswer (check supporting passages)</See>
          <See view="assemblies" id="response-stream">ResponseStream (live streamed answer)</See>
          <See view="components" id="tool-call-card">ToolCallCard &amp; ToolCallGroup (grouped JSON tool calls)</See>
          <See view="assemblies" id="agent-trail">AgentTrail (phased steps and approval gates)</See>
          <See view="assemblies" id="decision-inbox">DecisionInbox (triage queue)</See>
          <See view="components" id="change-summary">ChangeSummary (compact scan deltas)</See>
          <See view="assemblies" id="agent-steering">AgentSteering (plan and steer queue)</See>
          <See view="assemblies" id="agent-handoff">AgentHandoff (multi-agent relay)</See>
          <See view="assemblies" id="trace-waterfall">TraceWaterfall (span timeline)</See>
        </Cluster>
      </Row>
    </Section>
  )
}

type Request = { id: string; who: string; what: string; when: string }
const REQUESTS: Request[] = [
  { id: 'r1', who: 'Ada Lovelace', what: 'Access to the billing project', when: 'Asked today' },
  { id: 'r2', who: 'Grace Hopper', what: 'A seat in the design tool', when: 'Asked yesterday' },
  { id: 'r3', who: 'Alan Turing', what: 'Two days of leave next week', when: 'Asked on Monday' },
]

export function Deck({ animated }: { animated: boolean }) {
  const [left, setLeft] = React.useState(REQUESTS)
  const [last, setLast] = React.useState('')
  const [layout, setLayout] = React.useState<SwipeDeckLayout>('stack')
  // Each decision is done at once and offers Undo in a notice, which puts the card back on top of the pile (R12).
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  return (
    <Section id="swipe-deck" title="SwipeDeck" note="A pile decided one card at a time, each to one of two sides. In stack layout (default), up to two upcoming cards peek cleanly below the top card and rise live as you drag; flat keeps them flush. Drag the card past the mark (or flick it), press the left or right arrow with the card in focus, or press one of the two fixed buttons below.">
      <Row label="requests to review">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <div>
            <ToggleGroup aria-label="Deck layout" value={layout} onValueChange={(next) => (next === 'stack' || next === 'flat') && setLayout(next)} animated={animated}>
              <ToggleGroupItem value="stack">Stack</ToggleGroupItem>
              <ToggleGroupItem value="flat">Flat</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <SwipeDeck
            label="Requests to review"
            items={left}
            layout={layout}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => `${item.who}: ${item.what}`}
            leftLabel="Refuse"
            rightLabel="Approve"
            leftIcon="close"
            rightIcon="check"
            onSwipe={(item, direction) => {
              const said = `${item.who}: ${direction === 'left' ? 'refused' : 'approved'}`
              const id = `${item.id}-${Date.now()}`
              setLeft((all) => all.filter((other) => other.id !== item.id))
              setLast(said)
              setNotices([{
                id,
                text: said,
                undo: {
                  onClick: () => {
                    setLeft((all) => [item, ...all.filter((other) => other.id !== item.id)])
                    setLast(`${item.who}: back in the pile`)
                    setNotices((all) => all.filter((notice) => notice.id !== id))
                  },
                },
              }])
            }}
            empty={<Empty title="All reviewed" action={<Button variant="outline" onClick={() => setLeft(REQUESTS)}>Start again</Button>} />}
          >
            {(item) => (
              <>
                <Text variant="note">{item.when}</Text>
                <Heading level={3}>{item.who}</Heading>
                <Text as="p">{item.what}</Text>
              </>
            )}
          </SwipeDeck>
          <Text variant="note">{last || 'Nothing decided yet.'}</Text>
          {notices.length > 0 ? <Toasts items={notices} inline animated={animated} onDismiss={(id) => setNotices((all) => all.filter((notice) => notice.id !== id))} /> : null}
        </div>
      </Row>
    </Section>
  )
}

const STEERING_PLAN: SteeringStep[] = [
  { id: 'list', label: 'List the files', status: 'done', meta: '4 s' },
  { id: 'read', label: 'Read the code', status: 'running', meta: '212 of 640', progress: 33, notes: [{ id: 'n0', text: 'Leave the generated folders out.' }] },
  { id: 'link', label: 'Link the calls' },
  { id: 'report', label: 'Write the report' },
]

/** `AgentSteering` wired to a run that is a button: «Next step» stands for the agent starting its next step. */
export function Steering({ animated }: { animated: boolean }) {
  const [steps, setSteps] = React.useState(STEERING_PLAN)
  const [queue, setQueue] = React.useState<SteeringNote[]>([{ id: 'n1', text: 'Count the tests apart from the code.' }])
  const [paused, setPaused] = React.useState(false)
  const at = steps.findIndex((step) => step.status === 'running')
  const note = (text: string): SteeringNote => ({ id: `n${Date.now()}`, text })
  const give = (index: number, notes: readonly SteeringNote[]) =>
    setSteps((all) => all.map((step, i) => (i === index ? { ...step, notes: [...(step.notes ?? []), ...notes] } : step)))
  const next = () => {
    setSteps((all) => all.map((step, i) => (i === at ? { ...step, status: 'done', progress: undefined } : i === at + 1 ? { ...step, status: 'running', notes: [...(step.notes ?? []), ...queue] } : step)))
    setQueue([])
  }
  return (
    <Section id="agent-steering" title="AgentSteering" note="An agent at work, steered while it runs. Its plan is a path of steps; a note written in the field waits for the next step (Enter, or the solid button: the one primary, R3) or is applied to the step under way at once (Ctrl+Enter, or Now). A note the agent took stays under the step that took it, so a reader sees which instruction changed which step. Pause and Resume are one button in one place; once the run has ended it and the field are off, not left out (R14). The app holds the run as data and says the time in its own words; nothing moves by itself.">
      <Row label="a run under way">
        <div className="flex w-full max-w-md flex-col gap-4">
          <AgentSteering
            title="Map the repository"
            agent="Scanner"
            elapsed="2 min 10 s"
            steps={steps}
            queue={queue}
            status={at === -1 ? 'done' : paused ? 'paused' : 'running'}
            animated={animated}
            onQueue={(text) => setQueue((all) => [...all, note(text)])}
            onInterrupt={(text, id) => {
              if (id !== undefined) setQueue((all) => all.filter((item) => item.id !== id))
              give(at, [id === undefined ? note(text) : { id, text }])
            }}
            onRemove={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
            onPause={() => setPaused(true)}
            onResume={() => setPaused(false)}
          />
          <div>
            <Button variant="outline" size="sm" disabled={at === -1} onClick={next}>
              Next step (the agent's part)
            </Button>
          </div>
        </div>
      </Row>
      <Row label="ended: the field and the button are off, in their places">
        <div className="w-full max-w-md" data-primary-free="">
          <AgentSteering title="Map the repository" agent="Scanner" elapsed="6 min 2 s" status="done" steps={STEERING_PLAN.map((step) => ({ ...step, status: 'done' as const, progress: undefined }))} queue={[]} onQueue={() => {}} onInterrupt={() => {}} onPause={() => {}} onResume={() => {}} />
        </div>
      </Row>
    </Section>
  )
}

const GOALS = [
  { value: 'plan', label: 'Plan my week' },
  { value: 'team', label: 'Work with a team' },
  { value: 'look', label: 'Just looking' },
] as const

export function Wizards({ animated }: { animated: boolean }) {
  const [at, setAt] = React.useState(0)
  const [name, setName] = React.useState('')
  const [goal, setGoal] = React.useState('plan')
  const [busy, setBusy] = React.useState(false)
  const [done, setDone] = React.useState(false)
  return (
    <Section id="wizard" title="Wizard" note="A path of steps taken one at a time: one question on the screen, the path above it, and two buttons at its foot that never move. Back is off on the first step; the solid button says Continue until the last step and then the app's own word. A step not answered yet keeps the person there; a step already done is a button of the path, and going back loses no answer, since the answers are the app's. Enter in a field goes on. When the step changes its title takes the focus, and with motion on the step comes in from the side it was asked from.">
      <Row label="a first setup">
        <div className="w-full max-w-xl">
          {done ? (
            <Empty title={`Welcome, ${name}`} action={<Button variant="outline" onClick={() => { setDone(false); setAt(0) }}>Start again</Button>} />
          ) : (
            <Wizard
              label="Setup"
              animated={animated}
              steps={SETUP_STEPS.map((step) => (step.id === 'who' ? { ...step, canContinue: name.trim() !== '', blockedReason: 'Write a name to go on' } : step))}
              current={at}
              onCurrentChange={setAt}
              finishLabel="Start"
              busy={busy}
              onFinish={() => {
                setBusy(true)
                setTimeout(() => { setBusy(false); setDone(true) }, 900)
              }}
            >
              {(step) =>
                step.id === 'who' ? (
                  <FormField label="Name">
                    <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ada" />
                  </FormField>
                ) : step.id === 'what' ? (
                  <RadioGroup aria-label="Goal" value={goal} onValueChange={setGoal}>
                    {GOALS.map((item) => <RadioGroupItem key={item.value} value={item.value}>{item.label}</RadioGroupItem>)}
                  </RadioGroup>
                ) : (
                  <DescriptionList aria-label="What you chose" items={[{ name: 'Name', value: name }, { name: 'Goal', value: GOALS.find((item) => item.value === goal)?.label ?? goal }]} />
                )
              }
            </Wizard>
          )}
        </div>
      </Row>
    </Section>
  )
}

const AUTH_PROVIDERS = [{ id: 'acme', name: 'Acme', icon: 'key' }, { id: 'globex', name: 'Globex', icon: 'globe' }] as const

export function AuthForms({ animated }: { animated: boolean }) {
  const [mode, setMode] = React.useState<AuthMode>('signUp')
  const [busy, setBusy] = React.useState(false)
  const [sentTo, setSentTo] = React.useState<string | undefined>(undefined)
  const [error, setError] = React.useState<string | undefined>(undefined)
  const [last, setLast] = React.useState('Nothing sent yet.')
  return (
    <Section id="auth-form" title="AuthForm" note="The form a person signs in or signs up with, the same in every app, in three forms: an address and a password, the same with a name, or an address alone for a link that opens the account (the form then says where to look). The accounts kept elsewhere come first, each with its logo, then «or», then the fields. One solid button. What is wrong is said under its field when the form is sent, and the focus goes to the first; a refusal of the server is a note above the fields (sign in with wrong@example.com to see one). It asks for as little as it can: the rest is asked after, in a Wizard.">
      <Row label="the three forms">
        <div className="flex w-full flex-col gap-4">
          {/* Under the page's h1 and the preview's h2: the form's title is an h3. */}
          <AuthForm
            mode={mode}
            headingLevel={3}
            animated={animated}
            onModeChange={(next) => { setMode(next); setSentTo(undefined); setError(undefined) }}
            busy={busy}
            error={error}
            sentTo={sentTo}
            askName
            providers={AUTH_PROVIDERS}
            onProvider={(id) => setLast(`Went on with ${AUTH_PROVIDERS.find((item) => item.id === id)?.name ?? id}.`)}
            onForgot={() => setMode('link')}
            onSubmit={(values, sent) => {
              setBusy(true)
              setError(undefined)
              setTimeout(() => {
                setBusy(false)
                if (sent === 'signIn' && values.email.startsWith('wrong')) setError('That address and password do not match')
                else if (sent === 'link') setSentTo(values.email)
                else setLast(sent === 'signUp' ? `Account made for ${values.name ? `${values.name}, ` : ''}${values.email}.` : `Signed in as ${values.email}.`)
              }, 900)
            }}
          />
          <Text variant="note">{last}</Text>
        </div>
      </Row>
    </Section>
  )
}

export function ContactForms({ animated }: { animated: boolean }) {
  const refused = React.useRef(false)
  return (
    <Section
      id="contact-form"
      title="ContactForm"
      icon="mail"
      note="Try retry@example.com to see how the form keeps your draft when sending fails."
      unframed
      example={
        <WordsProvider words={{ contact: { sent: 'Sample message accepted' } }}>
          <ContactForm
            title="Contact support"
            description="Send a sample message to try the form."
            animated={animated}
            onSubmit={async ({ email }) => {
              await new Promise<void>((resolve) => setTimeout(resolve, 600))
              if (email === 'retry@example.com' && !refused.current) {
                refused.current = true
                return false
              }
            }}
          />
        </WordsProvider>
      }
    />
  )
}

// Small and full versions of the same cover, encoded in Thumbnail's accepted format.
const COVER_PREVIEW = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAgMAAAC5YVYYAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAIElEQVR42mNgYGBgEGBicGDgYGBiamJS0GTcz8D4nwEAExEC7Ga7mv4AAAAASUVORK5CYII='
const COVER_THUMBNAIL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgAgMAAAAOFJJnAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAdklEQVR42pXOsQ3CQBBE0Xcrn3QhAQVYRC7DJZiAfg7KcRWURAEIEywEBA6Y6Gu0mv38nQsBxZwwOCRgD54eCZv7z1r73px6bukvRCA6LQQTY2hZhRGTa76I27FYUy2yqqIZSLHzosxirOoyYN0yUT8OZduVfwOb2RSWdiDqewAAAABJRU5ErkJggg=='

export function Files() {
  const [list, setList] = React.useState(ATTACHMENTS)
  const nextId = React.useRef(0)
  const coverReady = list.some(({ id, state }) => id === 'upload-cover' && state === 'ready')
  const attach = (files: readonly File[], confirm: (ids: readonly string[]) => void) => {
    const added = files.map((file): AttachmentView<string> => {
      const id = `selected-${nextId.current++}`
      return { id, kind: 'file', title: file.name, detail: `${Math.ceil(file.size / 1024)} KB`, href: null, state: 'ready', open: null, remove: `remove-${id}` }
    })
    confirm(added.map(({ id }) => id))
    setList((current) => [...current, ...added])
  }
  return (
    <Section id="attachments" title="AttachmentsSection and Thumbnail" note="Choose or drop several files to add them to the list. Simulate an upload error to see a blurred preview, then retry to show the full thumbnail.">
      <Row label="section">
        <div className="w-full max-w-md">
          <Button variant="outline" size="sm" onClick={() => setList((current) => [
            ...current.filter((item) => item.id !== 'upload-notes' && item.id !== 'upload-cover'),
            { id: 'upload-notes', kind: 'file', title: 'Meeting notes.pdf', detail: null, href: null, open: null, remove: 'remove-upload-notes', state: 'ready' },
            { id: 'upload-cover', kind: 'file', title: 'Cover photo.jpg', detail: null, href: null, open: null, remove: 'remove-upload-cover', state: 'failed', retry: 'retry-cover', thumbnail: true },
          ])}>Simulate upload error</Button>
          <AttachmentsSection<string>
            attachments={list}
            onAction={(a) => {
              if (a === 'retry-cover') setList((current) => current.map((item) => item.id === 'upload-cover' ? { ...item, state: 'ready', retry: null } : item))
              if (a.startsWith('remove-')) setList((l) => l.filter((x) => `remove-${x.id}` !== a))
            }}
            onAttach={(payload, confirm) => { if (payload.kind === 'files') attach(payload.files, confirm) }}
            maxFileBytes={50 * 1024 * 1024}
            thumbnails={coverReady ? { 'upload-cover': COVER_THUMBNAIL } : undefined}
            thumbnailPreviews={{ 'upload-cover': COVER_PREVIEW }}
            onNeedThumbnail={undefined}
          />
        </div>
      </Row>
      <Row label="thumbnail">
        <Cell label="sheet, image">
          <Thumbnail src={PIXEL} kind="file" size="sheet" label="file" />
        </Cell>
        <Cell label="sheet, waiting">
          <Thumbnail src={null} kind="file" size="sheet" label="file" />
        </Cell>
        <Cell label="row, waiting">
          <Thumbnail src={null} kind="link" size="row" label="link" />
        </Cell>
      </Row>
    </Section>
  )
}

export function ViewerDemo({ animated }: { animated: boolean }) {
  const [viewerKind, setViewerKind] = React.useState<'ready' | 'loading' | 'waiting' | 'error' | null>(() => isOpenDemo('viewer') ? 'ready' : isOpenDemo('viewer-loading') ? 'loading' : isOpenDemo('viewer-error') ? 'error' : null)
  const [zoom, setZoom] = React.useState(1)
  const [rotation, setRotation] = React.useState(0)
  const [inlineZoom, setInlineZoom] = React.useState(1)
  const [inlineRotation, setInlineRotation] = React.useState(0)
  React.useEffect(() => {
    if (viewerKind !== 'waiting') return
    const timer = window.setTimeout(() => setViewerKind('ready'), 800)
    return () => window.clearTimeout(timer)
  }, [viewerKind])
  const pages = PICTURES.slice(0, 2).map((picture) => ({ width: 800, height: 500, src: picture.src }))
  return (
    <Section id="attachment-viewer" title="AttachmentViewer" note="Preview an attachment in a sheet or inline inside a pane, with page navigation, zoom, rotation, scroll sync and loading/error states.">
      <Row label="sheet">
        <Button variant="outline" onClick={() => setViewerKind('ready')}>Preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('waiting')}>Load preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('error')}>Error state</Button>
      </Row>
      <Row label="inline">
        <div className="w-full max-w-xl">
          <AttachmentViewer
            presentation="inline"
            bounded
            title="Quarterly report (inline).pdf"
            status={{ kind: 'ready' }}
            pages={pages}
            zoom={inlineZoom}
            onZoomChange={setInlineZoom}
            rotation={inlineRotation}
            onRotationChange={setInlineRotation}
            onOpenOriginal={() => {}}
            animated={animated}
          />
        </div>
      </Row>
      <AttachmentViewer
        open={viewerKind !== null}
        onOpenChange={(open) => { if (!open) setViewerKind(null) }}
        title="Quarterly report.pdf"
        status={viewerKind === 'loading' || viewerKind === 'waiting' ? { kind: 'loading', label: 'Opening the document…' } : viewerKind === 'error' ? { kind: 'error', message: 'This file could not be opened here.' } : { kind: 'ready' }}
        pages={pages}
        zoom={zoom}
        onZoomChange={setZoom}
        rotation={rotation}
        onRotationChange={setRotation}
        onOpenOriginal={() => {}}
        animated={animated}
      />
    </Section>
  )
}
