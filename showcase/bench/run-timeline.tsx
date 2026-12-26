// Isolated bench for `RunTimeline` (a run at work, finished, failed and not started; the parts of a step, the details
// of a span, a controlled clock, the heaviest spans, Italian words, resizing, RTL and adaptivity).
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src/index'
import { RunTimeline, type RunTimelineStep } from '../../src/assemblies'
import { Button, Cluster, Column, Heading, Icon, Text, ToggleGroup, ToggleGroupItem } from '../../src/primitives'

type Scene = 'live' | 'done' | 'failed' | 'idle'

const s = (seconds: number) => seconds * 1000

const HEAD: readonly RunTimelineStep[] = [
  { id: 'fetch', name: 'Fetch sources', icon: <Icon name="folder" className="size-4" />, status: 'done', start: 0, end: s(4), detail: '1,284 files' },
  {
    id: 'read', name: 'Read code', icon: <Icon name="code" className="size-4" />, status: 'done', start: s(4), end: s(42),
    children: [
      { id: 'read-java', name: 'java', status: 'done', start: s(4), end: s(23), detail: '212 files' },
      { id: 'read-python', name: 'python', status: 'done', start: s(23), end: s(36), detail: '148 files' },
      { id: 'read-other', name: 'other files', status: 'done', start: s(36), end: s(42), detail: '924 files' },
    ],
  },
  { id: 'stack', name: 'Detect stack', status: 'done', start: s(42), end: s(54), detail: '44 technologies' },
  { id: 'modules', name: 'Modules', status: 'skipped', start: s(54), statusLabel: 'Up to date', detail: '12 modules' },
]

const LIVE: readonly RunTimelineStep[] = [
  ...HEAD,
  {
    id: 'index', name: 'Index calls', icon: <Icon name="link" className="size-4" />, status: 'running', start: s(54),
    children: [
      { id: 'index-css', name: 'stylesheet', status: 'done', start: s(54), end: s(72) },
      { id: 'index-python', name: 'python', status: 'done', start: s(72), end: s(317), facts: [{ name: 'Tool', value: 'scip-python 0.6.8' }] },
      { id: 'index-java', name: 'java', status: 'running', start: s(317), detail: 'Indexing, 61%' },
    ],
  },
  { id: 'routes', name: 'Entry points', status: 'pending' },
  {
    id: 'tests', name: 'Run tests', icon: <Icon name="terminal" className="size-4" />, status: 'pending',
    children: [
      { id: 'tests-python', name: 'python tests', status: 'pending' },
      { id: 'tests-java', name: 'java tests', status: 'pending' },
    ],
  },
  { id: 'report', name: 'Write the report', status: 'pending' },
]

const TAIL: readonly RunTimelineStep[] = [
  {
    id: 'index', name: 'Index calls', icon: <Icon name="link" className="size-4" />, status: 'done', start: s(54), end: s(905),
    children: [
      { id: 'index-css', name: 'stylesheet', status: 'done', start: s(54), end: s(72) },
      { id: 'index-python', name: 'python', status: 'done', start: s(72), end: s(317), facts: [{ name: 'Tool', value: 'scip-python 0.6.8' }] },
      { id: 'index-java', name: 'java', status: 'done', start: s(317), end: s(905) },
    ],
  },
  { id: 'routes', name: 'Entry points', status: 'done', start: s(905), end: s(931), detail: '37 routes' },
]

const DONE: readonly RunTimelineStep[] = [
  ...HEAD,
  ...TAIL,
  {
    id: 'tests', name: 'Run tests', icon: <Icon name="terminal" className="size-4" />, status: 'done', start: s(931), end: s(1614),
    children: [
      { id: 'tests-python', name: 'python tests', status: 'failed', start: s(931), end: s(1012), error: 'sqlalchemy==1.4.54 has no usable wheel.' },
      { id: 'tests-java', name: 'java tests', status: 'done', start: s(1012), end: s(1614) },
    ],
  },
  { id: 'report', name: 'Write the report', status: 'done', start: s(1614), end: s(1672), detail: '3 findings' },
]

const FAILED: readonly RunTimelineStep[] = [
  ...HEAD,
  ...TAIL,
  { id: 'tests', name: 'Run tests', icon: <Icon name="terminal" className="size-4" />, status: 'failed', start: s(931), end: s(1012), error: 'The container ran out of memory.' },
  { id: 'report', name: 'Write the report', status: 'pending' },
]

const IDLE: readonly RunTimelineStep[] = [
  { id: 'fetch', name: 'Fetch sources', status: 'pending' },
  { id: 'read', name: 'Read code', status: 'pending' },
  { id: 'report', name: 'Write the report', status: 'pending' },
]

const SCENES: Record<Scene, readonly RunTimelineStep[]> = { live: LIVE, done: DONE, failed: FAILED, idle: IDLE }
const SCENE_NAMES: Record<Scene, string> = { live: 'Live', done: 'Done', failed: 'Failed', idle: 'Idle' }

export default function RunTimelineBench() {
  const [scene, setScene] = React.useState<Scene>('live')
  const [language, setLanguage] = React.useState<'en' | 'it'>('en')
  const [expanded, setExpanded] = React.useState('index')
  const [open, setOpen] = React.useState('none')
  const [changes, setChanges] = React.useState(0)

  return (
    <WordsProvider {...(language === 'it' ? { words: ITALIAN_WORDS, locale: 'it-IT' } : { locale: 'en-US' })}>
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1}>RunTimeline bench</Heading>
          <Text variant="muted" data-testid="run-timeline-telemetry">
            scene:{scene} expanded:{expanded || 'none'} open:{open} changes:{changes}
          </Text>
        </Column>

        <Column as="section" gap="md" data-testid="run-timeline-main-section">
          <Heading level={2}>A run and its steps</Heading>
          <Cluster gap="sm" wrap>
            {(['live', 'done', 'failed', 'idle'] as const).map((id) => (
              <Button key={id} variant="outline" size="sm" aria-pressed={scene === id} onClick={() => setScene(id)}>
                {SCENE_NAMES[id]}
              </Button>
            ))}
          </Cluster>
          <ToggleGroup aria-label="Language" value={language} onValueChange={(next: 'en' | 'it') => setLanguage(next)}>
            <ToggleGroupItem value="en">English</ToggleGroupItem>
            <ToggleGroupItem value="it">Italiano</ToggleGroupItem>
          </ToggleGroup>
          <RunTimeline
            key={scene}
            title="Analysis"
            subtitle="bank-of-anthos · main"
            steps={SCENES[scene]}
            {...(scene === 'live' ? { now: s(522) } : {})}
            onExpandedChange={(ids) => {
              setExpanded(ids.join(','))
              setChanges((n) => n + 1)
            }}
            onOpenChange={(id) => {
              setOpen(id ?? 'none')
              setChanges((n) => n + 1)
            }}
          />
        </Column>
      </Column>
    </WordsProvider>
  )
}
