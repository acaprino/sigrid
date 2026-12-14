// Live demos for @acaprino/sigrid/assemblies and statistical charts.
import * as React from 'react'
import { COLORS, WordsProvider, cn, useLocale } from '../../src/index'
import {
  Badge, Button, Card as SampleCard, Checkbox, Cluster, Column, Count, Dot, Heading, Icon,
  Input, RadioGroup, RadioGroupItem, Separator, Switch, Text, Thumbnail, ToggleGroup, ToggleGroupItem, Tooltip,
} from '../../src/primitives'
import { DescriptionList, Empty, FormField, ItemList, ItemRow, MarkdownBlocks, Message, Note, Reasoning, SearchField, Suggestions, Toasts, ToolCall, type ToastItem } from '../../src/components'
import {
  AgentSteering, AttachmentMarks, AttachmentViewer, AttachmentsSection, AuthForm, CardCarousel,
  Chat, ContactForm, Conversation, Lightbox, PromptInput, SwipeDeck, Tree, Wizard,
  type AttachmentView, type AuthMode, type ChatMessage, type PromptInputMark, type SteeringNote, type SteeringStep,
  type SwipeDeckLayout, type TreeNode,
} from '../../src/assemblies'
import { FileMap, Treemap } from '../../src/assemblies/Treemap'
import { Heatmap, type HeatmapDay } from '../../src/assemblies/Heatmap'
import { BarChart, ComboChart, LineChart, PieChart, RadialGauge } from '../../src/chart'
import { Cell, Code, Row, Section, See } from '../parts'
import { isOpenDemo } from '../look-state'
import { ATTACHMENTS, PICTURES, PIXEL } from './shared'
import { SETUP_STEPS } from './components'


/** A project's files: two folders given whole, one whose rows load when it opens (and fail the first time). */
const TREE_FILES: readonly TreeNode[] = [
  {
    id: 'src',
    name: 'src',
    icon: 'folder',
    openIcon: 'folderOpen',
    children: [
      { id: 'src/components', name: 'components', icon: 'folder', openIcon: 'folderOpen', children: [
        { id: 'src/components/button.tsx', name: 'button.tsx', icon: 'file', meta: '6 KB' },
        { id: 'src/components/tree.tsx', name: 'tree.tsx', icon: 'file', meta: '14 KB' },
      ] },
      { id: 'src/index.ts', name: 'index.ts', icon: 'file', meta: '9 KB' },
    ],
  },
  { id: 'docs', name: 'docs', icon: 'folder', openIcon: 'folderOpen', children: [{ id: 'docs/patterns.md', name: 'patterns.md', icon: 'file', meta: '21 KB' }] },
  { id: 'remote', name: 'remote', icon: 'folder', openIcon: 'folderOpen', hasChildren: true },
  { id: 'package.json', name: 'package.json', icon: 'file', meta: '3 KB' },
  { id: 'README.md', name: 'README.md', icon: 'file', meta: '30 KB' },
]

/** The same files with one that cannot be touched, for the tree that follows the focus. */
const TREE_FILES_DISABLED: readonly TreeNode[] = [
  { id: 'notes.md', name: 'notes.md', icon: 'file', meta: '2 KB' },
  { id: 'plan.md', name: 'plan.md', icon: 'file', meta: '5 KB' },
  { id: 'secret.env', name: 'secret.env', icon: 'file', meta: '1 KB', disabled: true },
  { id: 'report.md', name: 'report.md', icon: 'file', meta: '12 KB' },
]

/** Five thousand files in fifty folders of a hundred, for the tree that draws only the rows in sight. */
const TREE_MANY: readonly TreeNode[] = Array.from({ length: 50 }, (_, folder): TreeNode => ({
  id: `folder-${folder}`,
  name: `folder ${folder + 1}`,
  icon: 'folder',
  openIcon: 'folderOpen',
  children: Array.from({ length: 100 }, (_, file): TreeNode => ({ id: `folder-${folder}/file-${file}`, name: `file ${folder + 1}.${file + 1}`, icon: 'file' })),
}))

/** An outline: no icons, and a count of what each part holds (R5). */
export const TREE_OUTLINE: readonly TreeNode[] = [
  { id: 'intro', name: 'Introduction', children: [{ id: 'intro/why', name: 'Why a toolkit' }, { id: 'intro/how', name: 'How to read it' }] },
  { id: 'rules', name: 'The rules', count: 14 },
  { id: 'parts', name: 'The parts', count: 62 },
]

/** The rows of `remote`, after a second: the first try fails, so the row says so and the next opening tries again. */
function remoteRows(): (node: TreeNode) => Promise<readonly TreeNode[]> {
  let tries = 0
  return () =>
    new Promise((done, fail) => {
      tries += 1
      const first = tries === 1
      setTimeout(() => (first ? fail(new Error('offline')) : done([
        { id: 'remote/main', name: 'main', icon: 'folder', openIcon: 'folderOpen', children: [{ id: 'remote/main/build.log', name: 'build.log', icon: 'file', meta: '120 KB' }] },
        { id: 'remote/release.yml', name: 'release.yml', icon: 'file', meta: '2 KB' },
      ])), 1000)
    })
}

/** The app's own filter: the whole path holds the text. The same function counts the finds. */
const byPath = (node: TreeNode, text: string) => node.id.toLowerCase().includes(text.trim().toLowerCase())
const treeNodes = (list: readonly TreeNode[]): TreeNode[] => list.flatMap((node) => [node, ...treeNodes(node.children ?? [])])

export function Trees({ animated }: { animated: boolean }) {
  const [chosen, setChosen] = React.useState<string | null>('src/components/tree.tsx')
  const [path, setPath] = React.useState('src/comp')
  const [opened, setOpened] = React.useState<string | null>(null)
  const load = React.useMemo(remoteRows, [])
  const finds = path.trim() === '' ? null : treeNodes(TREE_FILES).filter((node) => byPath(node, path)).length
  return (
    <Section
      id="tree"
      title="Tree"
      note="Nested rows on Ark UI's TreeView, for files and folders or any hierarchy: a name, one of Sigrid's icons (a folder that opens shows open), a short fact in tabular figures, a count. The rows of every list of things: the chosen one has the tint and the accent bar. One Tab stop; the arrows move, open and close, Home and End reach the ends, the first letters typed reach a name, Enter or a press chooses. A branch whose rows the app loads says «Loading», and if the load fails it says so and stays closed: opening it again tries again (here the first try fails). The field filters by name, opens what leads to a find, and gives back what the person had opened when it is cleared; an app can drive the filter and find by its own rule (here the path)."
    >
      <Row label="with a filter">
        <div data-sample="tree" className="flex h-96 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Sample files" nodes={TREE_FILES} search selected={chosen} onSelect={setChosen} defaultExpanded={['src', 'src/components']} loadChildren={load} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="the app's filter, by path">
        <div className="flex h-96 w-72 max-w-full flex-col gap-2 rounded-lg bg-raised p-2 shadow-sm">
          <SearchField value={path} onValueChange={setPath} aria-label="Find a file by path" placeholder="Find a file by path" className="shrink-0" />
          <p role="status" className="px-(--row-pad) text-xs text-ink-mute tabular-nums">{finds === null ? 'Every file' : `${finds} found`}</p>
          <Tree aria-label="Sample files by path" nodes={TREE_FILES} query={path} match={byPath} loadChildren={load} animated={animated} className="min-h-0 flex-1" />
        </div>
      </Row>
      <Row label="a list and its details: the choice follows the focus, Enter opens, a row is disabled">
        <div data-sample="tree-follow" className="flex h-64 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Sample files that follow the focus" nodes={TREE_FILES_DISABLED} followFocus onOpen={(id) => setOpened(id)} animated={animated} className="h-full" />
        </div>
        <Text as="p" variant="note">{opened === null ? 'Press Enter on a file to open it' : `Opened ${opened}`}</Text>
      </Row>
      <Row label="five thousand rows (virtual)">
        <div data-sample="tree-virtual" className="flex h-64 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Five thousand rows" nodes={TREE_MANY} virtual defaultExpanded={TREE_MANY.map((node) => node.id)} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="no icons">
        <div className="w-60">
          <Tree aria-label="Sample outline" nodes={TREE_OUTLINE} defaultExpanded={['intro']} animated={animated} />
        </div>
      </Row>
    </Section>
  )
}


const CHAT_SUGGESTIONS = [
  { id: 'sum', label: 'Summarise the open tasks' },
  { id: 'late', label: 'What is late this week?' },
  { id: 'plan', label: 'Plan tomorrow in three steps', icon: 'tasks' as const },
]

type Turn = { id: number; from: 'user' | 'assistant'; text: string }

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

/** What the sample capture box recognizes while it is written: a day (the accent), a time and a person. The app's own reading does this. */
const CAPTURE_PIECES: { pattern: RegExp; color?: string }[] = [
  { pattern: /\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi },
  { pattern: /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/gi, color: 'amber' },
  { pattern: /@\w+/g, color: 'teal' },
]

function captureMarks(text: string): PromptInputMark[] {
  return CAPTURE_PIECES.flatMap(({ pattern, color }) =>
    [...text.matchAll(pattern)].map((found) => {
      const start = found.index ?? 0
      return { start, end: start + found[0].length, color }
    }),
  )
}

/** `PromptInput` written as lines, one thing a line: Enter makes a new line, Ctrl+Enter adds them, and what is recognized is coloured under the words. */
function CapturePrompt() {
  const [draft, setDraft] = React.useState('Call @maya tomorrow at 10am\nBook the room for Friday')
  const [added, setAdded] = React.useState<string[]>([])
  const keys = React.useId()
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <PromptInput
        value={draft}
        onValueChange={setDraft}
        onSubmit={(text) => setAdded(text.split('\n').filter((line) => line.trim() !== ''))}
        enter="newline"
        marks={captureMarks(draft)}
        label="Capture"
        describedBy={keys}
        sendLabel="Add"
        placeholder="One thing a line"
      />
      <Text id={keys} variant="caption">
        Enter starts a new line; Ctrl+Enter (Cmd+Enter on a Mac) adds the lines.{added.length > 0 ? ` Added: ${added.join('; ')}.` : ''}
      </Text>
    </div>
  )
}

export function ChatParts() {
  const [turns, setTurns] = React.useState<Turn[]>([
    { id: 1, from: 'user', text: 'What is late this week?' },
    { id: 2, from: 'assistant', text: 'Two tasks are past their date:\n\n- **Send the invoice** to Acme, due Monday\n- **Book the room** for the review, due yesterday\n\nThe rest of the week is on time.' },
  ])
  const [draft, setDraft] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [vote, setVote] = React.useState<'up' | 'down' | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const send = (text: string) => {
    setTurns((all) => [...all, { id: Date.now(), from: 'user', text }])
    setBusy(true)
    timer.current = setTimeout(() => {
      setTurns((all) => [...all, { id: Date.now(), from: 'assistant', text: `You asked: «${text}». This answer is a sample: the app writes the real one.` }])
      setBusy(false)
    }, 1500)
  }
  const stop = () => {
    clearTimeout(timer.current)
    setBusy(false)
  }
  return (
    <Section id="chat" collapsible title="Chat, Conversation, Message, PromptInput, Suggestions, Reasoning, ToolCall" note="A chat with an assistant: Chat is the whole of it, drawn from the messages the app holds; under it are its parts, for an app that needs another arrangement. The thread follows the latest message while the reader is at its end, and shows a button back to it when the reader goes up. What the user wrote is a quiet block at the end of the row; an answer is plain text on the page, with Markdown, and under it quiet actions that never change place. The field grows with the text up to eight lines; Enter sends and Shift+Enter makes a new line; its one button sends and, while an answer is written, stops it in the same place (R14). A field written as lines makes a new line with Enter and sends with Ctrl+Enter, and colours the pieces the app recognized under the words as they are written. Suggestions are quiet chips that fill the field. A reasoning and a tool's call stay behind a row each. Nothing loops: no typing dots, no shimmer, no spinner.">
      <Row label="a conversation">
        <div className="flex h-96 w-full max-w-2xl flex-col gap-3">
          <Conversation label="Chat with the assistant" busy={busy}>
            {turns.map((turn, index) =>
              turn.from === 'user' ? (
                <Message key={turn.id} from="user">
                  {turn.text}
                </Message>
              ) : (
                <Message key={turn.id} from="assistant" time="10:42" copyText={turn.text} onRetry={() => {}} vote={index === 1 ? vote : undefined} onVote={index === 1 ? setVote : undefined}>
                  {index === 1 ? (
                    <>
                      <Reasoning seconds={4}>The user asks for what is late. I compare each due date with today and keep the ones before it.</Reasoning>
                      <ToolCall name="Search tasks" summary="2 results" input={'{ "due": "before:today", "done": false }'} output={'[{ "title": "Send the invoice" }, { "title": "Book the room" }]'} />
                      <MarkdownBlocks text={turn.text} />
                    </>
                  ) : (
                    turn.text
                  )}
                </Message>
              ),
            )}
            {busy ? <Reasoning busy>Reading the request…</Reasoning> : null}
          </Conversation>
          <Suggestions items={CHAT_SUGGESTIONS} onSelect={(item) => setDraft(item.label)} />
          <PromptInput
            value={draft}
            onValueChange={setDraft}
            onSubmit={send}
            busy={busy}
            onStop={stop}
            placeholder="Ask about your tasks"
            maxLength={2000}
            tools={
              <Tooltip label="Attach a file">
                <Button variant="ghost" size="icon-sm" aria-label="Attach a file">
                  <Icon name="attach" />
                </Button>
              </Tooltip>
            }
          />
        </div>
      </Row>
      <Row label="PromptInput written as lines, with marks">
        <CapturePrompt />
      </Row>
      <Row label="Chat: the whole of it, from data">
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
          <See view="assemblies" id="document-assistant">DocumentAssistant (search selected sources)</See>
          <See view="components" id="model-selector">ModelSelector and context budget</See>
          <See view="components" id="cited-answer">CitedAnswer (check supporting passages)</See>
          <See view="components" id="response-stream">ResponseStream (live streamed answer)</See>
          <See view="components" id="tool-call-card">ToolCallCard &amp; ToolCallGroup (grouped JSON tool calls)</See>
          <See view="components" id="agent-trail">AgentTrail (phased steps and approval gates)</See>
          <See view="components" id="decision-inbox">DecisionInbox (triage queue)</See>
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

const INVITES = [
  { id: 'inv-1', badge: 'Hosting', title: 'Design review dinner', when: 'Thu, 19:30', where: 'Studio courtyard', people: 'Ada, Grace, Alan' },
  { id: 'inv-2', badge: 'Invited', title: 'Release retrospective', when: 'Fri, 15:00', where: 'Room 4B · Hybrid', people: 'Linus, Margaret' },
  { id: 'inv-3', badge: 'Going', title: 'Saturday coffee walk', when: 'Sat, 10:00', where: 'Central park gate', people: 'Barbara, Edsger' },
  { id: 'inv-4', badge: 'Optional', title: 'Architecture office hours', when: 'Mon, 11:00', where: 'Main hall', people: 'Donald, Ken' },
]

export function CardCarousels({ animated }: { animated: boolean }) {
  const [fanIndex, setFanIndex] = React.useState(0)
  return (
    <Section
      id="card-carousel"
      title="CardCarousel"
      note="A horizontal deck browsed one card at a time without removing cards: fan (default) shows previous and next cards peeking tilted on either side; stack layers up to two upcoming cards behind the front card. Drag, click a peeking card, use Left/Right/Home/End keys, or use the fixed buttons below. No autoplay loop, no blur, no gradients."
    >
      <Row label="fan layout (default): neighbour cards peek tilted at either side">
        <div className="w-full max-w-xl">
          <CardCarousel
            aria-label="Upcoming invites"
            items={INVITES}
            index={fanIndex}
            onIndexChange={setFanIndex}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => item.title}
          >
            {(item) => (
              <>
                <Cluster justify="between" gap="sm">
                  <Badge variant="secondary">{item.badge}</Badge>
                  <Text variant="note">{item.when}</Text>
                </Cluster>
                <Heading level={3}>{item.title}</Heading>
                <Text as="p">{item.where}</Text>
                <Text variant="note">{item.people}</Text>
              </>
            )}
          </CardCarousel>
        </div>
      </Row>
      <Row label="stack layout: layered deck with non-looping edges">
        <div className="w-full max-w-md">
          <CardCarousel
            aria-label="Site snapshots"
            items={PICTURES}
            layout="stack"
            loop={false}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => item.alt}
          >
            {(item) => (
              <>
                <img src={item.src} alt={item.alt} draggable={false} className="aspect-video w-full rounded-md object-cover" />
                <Heading level={3}>{item.alt}</Heading>
                {item.caption ? <Text variant="note">{item.caption}</Text> : null}
              </>
            )}
          </CardCarousel>
        </div>
      </Row>
    </Section>
  )
}


const REVENUE = [
  { month: 'Jan', recorded: 8200, planned: 9800 },
  { month: 'Feb', recorded: 10840, planned: 11000 },
  { month: 'Mar', recorded: 10150, planned: 11800 },
  { month: 'Apr', recorded: 13420, planned: 12500 },
  { month: 'May', recorded: 13870, planned: 13200 },
  { month: 'Jun', recorded: 16000, planned: 14600 },
]
const BOOKINGS = [
  { month: 'Jan', revenue: 8200, costs: 5100, occupancy: 41 },
  { month: 'Feb', revenue: 10840, costs: 5600, occupancy: 52 },
  { month: 'Mar', revenue: 10150, costs: 5900, occupancy: 49 },
  { month: 'Apr', revenue: 13420, costs: 6400, occupancy: 66 },
  { month: 'May', revenue: 13870, costs: 6800, occupancy: 71 },
  { month: 'Jun', revenue: 16000, costs: 7300, occupancy: 84 },
]
const PERCENT = (value: number) => `${value}%`
const CHANNELS = [
  { name: 'Direct sales', value: 8400 },
  { name: 'Subscriptions', value: 5200 },
  { name: 'Partners', value: 2400 },
]
const COMPLETION = [{ name: 'Sales', value: 80 }, { name: 'Support', value: 58 }]
const EURO = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format
const EURO_PRECISE = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' }).format

export function StatisticalCharts() {
  return (
    <Section id="statistical-charts" title="Statistical charts" note="Compare series, mark a target and show how the total breaks down.">
      <div className="grid w-full min-w-0 gap-4 min-[920px]:grid-cols-2">
        <div className="min-w-0 p-4 min-[920px]:col-span-2">
          <Column gap="md">
            <Heading size="section">Monthly revenue</Heading>
            <LineChart aria-label="Monthly revenue" data={REVENUE} xKey="month" height={264} formatAxis={EURO} formatValue={EURO_PRECISE}
              series={[{ key: 'recorded', label: 'Actual revenue' }, { key: 'planned', label: 'Forecast', dashed: true }]}
              referencePoints={[{ category: 'Mar', value: 10150, label: 'Review' }]}
              referenceLines={[{ value: 16000, label: 'Half-year target' }]} />
          </Column>
        </div>
        <div className="min-w-0 p-4 min-[920px]:col-span-2">
          <Column gap="md">
            <Heading size="section">Revenue, costs and occupancy</Heading>
            <ComboChart aria-label="Revenue, costs and occupancy" data={BOOKINGS} xKey="month" height={264} formatAxis={EURO} formatEndAxis={PERCENT}
              formatValue={(value, key) => key === 'occupancy' ? PERCENT(value) : EURO_PRECISE(value)}
              series={[{ key: 'revenue', label: 'Revenue' }, { key: 'costs', label: 'Costs' }, { key: 'occupancy', label: 'Occupancy', as: 'line', axis: 'end' }]}
              referenceBands={[{ from: 'May', to: 'Jun', label: 'High season', along: 'category' }]}
              referenceLines={[{ value: 60, label: 'Occupancy threshold', axis: 'end' }]} />
          </Column>
        </div>
        <div className="min-w-0 p-4">
          <Column gap="md">
            <Heading size="section">Revenue by channel</Heading>
            <BarChart aria-label="Revenue by channel" data={CHANNELS} xKey="name" horizontal formatAxis={EURO} formatValue={EURO_PRECISE}
              series={[{ key: 'value', label: 'Revenue' }]} height={212} />
          </Column>
        </div>
        <div className="min-w-0 p-4">
          <Column gap="md">
            <Heading size="section">June by channel</Heading>
            <PieChart aria-label="June by channel" data={CHANNELS} centerValue={EURO(16000)} centerLabel="Total revenue" formatValue={EURO_PRECISE} height={212} />
          </Column>
        </div>
        <div className="min-w-0 p-4">
          <Column gap="md">
            <Heading size="section">Progress</Heading>
            <RadialGauge arc needle aria-label="First target" data={COMPLETION.slice(0, 1)} centerValue="80%" centerLabel="Sales" height={212} />
            <RadialGauge aria-label="Progress" data={COMPLETION} centerValue="80%" centerLabel="Sales" formatValue={(value) => `${value}%`} height={212} />
          </Column>
        </div>
      </div>
    </Section>
  )
}

/** The largest folders of a 512 GB drive: the map's shares are of the drive, not of these folders alone. */
const DRIVE_FOLDERS = [
  { id: 'users', label: 'Users', value: 148 },
  { id: 'windows', label: 'Windows', value: 41 },
  { id: 'program-files', label: 'Program Files', value: 36 },
  { id: 'program-data', label: 'ProgramData', value: 12 },
  { id: 'pagefile', label: 'pagefile.sys', value: 16 },
]
const gigabytes = (value: number) => `${value} GB`

const LANGUAGES = [
  { id: 'ts', label: 'TypeScript', value: 412 },
  { id: 'py', label: 'Python', value: 268 },
  { id: 'rs', label: 'Rust', value: 143 },
  { id: 'md', label: 'Markdown', value: 96 },
  { id: 'json', label: 'JSON', value: 71 },
  { id: 'css', label: 'CSS', value: 38 },
  { id: 'yaml', label: 'YAML', value: 22 },
  { id: 'sh', label: 'Shell', value: 9 },
  { id: 'toml', label: 'TOML', value: 6 },
  { id: 'sql', label: 'SQL', value: 4 },
]

const REPO_FILES = [
  ['viewer/app/model.ts', 604, 'TypeScript'], ['viewer/app/premap-screen.tsx', 260, 'TypeScript'], ['viewer/app/premap.ts', 233, 'TypeScript'], ['viewer/app/plan.ts', 230, 'TypeScript'],
  ['viewer/app/main.tsx', 187, 'TypeScript'], ['viewer/app/commands.ts', 185, 'TypeScript'], ['viewer/app/graph-screen.tsx', 183, 'TypeScript'], ['viewer/app/project-screen.tsx', 177, 'TypeScript'],
  ['viewer/pipeline/data.ts', 183, 'TypeScript'], ['viewer/pipeline/tree.ts', 104, 'TypeScript'], ['viewer/pipeline/main.tsx', 81, 'TypeScript'], ['viewer/index.html', 24, 'HTML'],
  ['daodan/scan/files.py', 412, 'Python'], ['daodan/scan/read.py', 388, 'Python'], ['daodan/scan/stack.py', 301, 'Python'], ['daodan/graph/assemble.py', 520, 'Python'],
  ['daodan/graph/calls.py', 344, 'Python'], ['daodan/graph/entries.py', 190, 'Python'], ['daodan/server.py', 260, 'Python'], ['daodan/cli.py', 140, 'Python'],
  ['apps/desktop/src-tauri/src/main.rs', 310, 'Rust'], ['apps/desktop/src-tauri/src/window.rs', 150, 'Rust'], ['apps/desktop/src-tauri/tauri.conf.json', 60, 'JSON'],
  ['tests/test_scan.py', 280, 'Python'], ['tests/test_graph.py', 240, 'Python'], ['docs/pipeline.md', 180, 'Markdown'], ['docs/setup.md', 90, 'Markdown'],
  ['README.md', 120, 'Markdown'], ['pyproject.toml', 48, 'TOML'], ['LICENSE', 21, 'Text'],
].map(([path, size, kind]) => ({ path: path as string, size: size as number, kind: kind as string }))

export function Treemaps() {
  const [chosen, setChosen] = React.useState<string | null>('py')
  const [file, setFile] = React.useState<string | null>('viewer/app/model.ts')
  const [scanned, setScanned] = React.useState(0)
  const languages = React.useMemo(() => LANGUAGES.map((item, at) => ({ ...item, value: item.value + scanned * (at % 3 === 1 ? 140 : at % 3 === 2 ? 60 : 10) })), [scanned])
  const files = (value: number) => `${value} files`
  return (
    <Section id="treemap" title="Treemap" note="A whole and the weight of its parts: each part is a tile whose area is its share. For many parts of very different weight, where a pie has too many slices. The colours are Sigrid's: each part takes one of the eighteen tints, on the quiet steps of its scale in the page's scheme and tone, so no tile is a saturated block and all weigh the same to the eye. A tile too small for its name shows none: every part is in the legend and in a tooltip. The parts beyond maxItems are one neutral tile, Other. With onSelect a tile is a button. Nothing moves.">
      <Row label="the files of a repository by language: a tile is a button">
        <div className="w-full max-w-2xl">
          <Treemap aria-label="Files by language" items={languages} formatValue={files} selected={chosen} onSelect={setChosen} />
          <div className="pt-3">
            <Button variant="outline" size="sm" onClick={() => setScanned((n) => (n + 1) % 4)}>
              Scan on (the parts change, the tiles move)
            </Button>
          </div>
        </div>
      </Row>
      <Row label="in a narrow place, the smallest parts together">
        <div className="w-72">
          <Treemap aria-label="Files by language, narrow" items={LANGUAGES} formatValue={files} maxItems={5} height={200} />
        </div>
      </Row>
      <Row label="the folders of a drive, each share of the whole drive (total), as the list beside it says">
        <div className="w-full max-w-2xl">
          <Treemap aria-label="Drive C: by size" items={DRIVE_FOLDERS} formatValue={gigabytes} total={512} />
        </div>
      </Row>
      <Row label="FileMap: the files of a repository, in the frames of their folders and the tints of their kinds">
        <div className="w-full max-w-3xl">
          <FileMap aria-label="Repository" files={REPO_FILES} formatValue={(lines) => `${lines} lines`} selected={file} onSelect={setFile} />
        </div>
      </Row>
      <Row label="no data">
        <div className="w-72">
          <Treemap aria-label="Nothing" items={[]} height={120} />
        </div>
      </Row>
    </Section>
  )
}

/** Deterministic daily activity for the showcase heatmap so screenshots and tests stay repeatable. */
function sampleHeatmapYear(year: number): HeatmapDay[] {
  const days: HeatmapDay[] = []
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year, 11, 31)
  const total = Math.round((end - start) / 86_400_000) + 1
  for (let i = 0; i < total; i++) {
    const d = new Date(start + i * 86_400_000)
    const dow = d.getUTCDay()
    const seed = (i * 37 + year * 13 + (dow === 0 || dow === 6 ? 11 : 0)) % 29
    const value = seed < 11 ? 0 : seed < 18 ? 1 + (seed % 3) : seed < 24 ? 4 + (seed % 5) : 9 + (seed % 7)
    if (value === 0) continue
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
    days.push({ date: iso, value })
  }
  return days
}

const HEATMAP_2026 = sampleHeatmapYear(2026)
const HEATMAP_2025 = sampleHeatmapYear(2025)

export function Heatmaps() {
  const [year, setYear] = React.useState<'2026' | '2025'>('2026')
  const [chosen, setChosen] = React.useState<string | null>('2026-03-18')
  const data = year === '2026' ? HEATMAP_2026 : HEATMAP_2025
  const commits = (value: number) => (value === 0 ? 'No commits' : value === 1 ? '1 commit' : `${value} commits`)

  return (
    <Section
      id="heatmap"
      title="Heatmap"
      note="A calendar heatmap: daily activity laid out in columns of weeks across a year or a custom range. By default the five intensity steps follow the active theme's accent over any surface; with hue they take four perceptually even steps of Sigrid's twelve-step hueScale in light and dark. Keyboard focus enters once (roving tabIndex) and moves with the arrow keys, Home, End, PageUp and PageDown; Escape dismisses the raised tooltip."
    >
      <Row label="full year, active theme accent, selectable days">
        <div className="w-full max-w-4xl">
          <div className="pb-3">
            <ToggleGroup
              aria-label="Year"
              value={year}
              onValueChange={(next) => {
                if (next === '2026' || next === '2025') {
                  setYear(next)
                  setChosen(`${next}-03-18`)
                }
              }}
            >
              <ToggleGroupItem value="2026">2026</ToggleGroupItem>
              <ToggleGroupItem value="2025">2025</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <Heatmap
            aria-label={`Commits in ${year}`}
            data={data}
            year={Number(year)}
            locale="en-US"
            formatValue={commits}
            selected={chosen}
            onSelect={(date) => setChosen((prev) => (prev === date ? null : date))}
          />
        </div>
      </Row>
      <Row label="custom range, Monday start, named hue (emerald)">
        <div className="w-full max-w-2xl">
          <Heatmap
            aria-label="Focus minutes, first half of 2026"
            data={HEATMAP_2026}
            from="2026-01-01"
            to="2026-06-30"
            weekStart={1}
            hue="emerald"
            locale="en-US"
            formatValue={(v) => (v === 0 ? 'No focus time' : `${v * 15} min`)}
          />
        </div>
      </Row>
      <Row label="inline footer readout without floating tooltip (showTooltip={false})">
        <div className="w-full max-w-xl">
          <Heatmap
            aria-label="Deploys, Q1 2026"
            data={HEATMAP_2026}
            from="2026-01-01"
            to="2026-03-31"
            hue="blue"
            locale="en-US"
            showTooltip={false}
            formatValue={(v) => (v === 0 ? 'No deploys' : v === 1 ? '1 deploy' : `${v} deploys`)}
          />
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


export function Lightboxes({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [at, setAt] = React.useState(0)
  const [origin, setOrigin] = React.useState<{ imageId: string; element: HTMLImageElement }>()
  const thumbnails = React.useRef(new Map<string, HTMLImageElement>())
  return (
    <Section id="lightbox" title="Lightbox" note="Open a thumbnail to follow the same picture into its larger view. The arrow keys change the picture and Escape closes the viewer.">
      <Row label="three pictures">
        <div className="flex flex-wrap gap-2">
          {PICTURES.map((picture, index) => (
            <button key={picture.id} type="button" aria-label={`Open: ${picture.alt}`} onClick={() => {
              const element = thumbnails.current.get(picture.id)
              setOrigin(element ? { imageId: picture.id, element } : undefined)
              setAt(index)
              setOpen(true)
            }} className="h-20 w-32 overflow-hidden rounded-md shadow-xs outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <img ref={(element) => { if (element) thumbnails.current.set(picture.id, element); else thumbnails.current.delete(picture.id) }} src={picture.src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
        <Lightbox open={open} onOpenChange={setOpen} animated={animated} title="Photos of the site" images={PICTURES} index={at} onIndexChange={setAt} origin={origin} />
      </Row>
    </Section>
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
    <Section id="attachments" title="AttachmentsSection, AttachmentMarks and Thumbnail" note="Choose or drop several files to add them to the list. Simulate an upload error to see a blurred preview, then retry to show the full thumbnail.">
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
      <Row label="marks">
        <Cell label="one kind">
          <AttachmentMarks kinds={['file']} count={1} />
        </Cell>
        <Cell label="several kinds">
          <AttachmentMarks kinds={['file', 'link', 'email']} count={3} />
        </Cell>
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
  React.useEffect(() => {
    if (viewerKind !== 'waiting') return
    const timer = window.setTimeout(() => setViewerKind('ready'), 800)
    return () => window.clearTimeout(timer)
  }, [viewerKind])
  return (
    <Section id="attachment-viewer" title="AttachmentViewer" note="Preview an attachment with page navigation, zoom, rotation, and loading and error states.">
      <Row label="open">
        <Button variant="outline" onClick={() => setViewerKind('ready')}>Preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('waiting')}>Load preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('error')}>Error state</Button>
      </Row>
      <AttachmentViewer
        open={viewerKind !== null}
        onOpenChange={(open) => { if (!open) setViewerKind(null) }}
        title="Quarterly report.pdf"
        status={viewerKind === 'loading' || viewerKind === 'waiting' ? { kind: 'loading', label: 'Opening the document…' } : viewerKind === 'error' ? { kind: 'error', message: 'This file could not be opened here.' } : { kind: 'ready' }}
        pages={PICTURES.slice(0, 2).map((picture) => ({ width: 800, height: 500, src: picture.src }))}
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

