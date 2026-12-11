// Browse source studies, then walk through their mobile screens using the current Sigrid theme.
import * as React from 'react'
import { Button, Checkbox, Cluster, Column, Heading, Icon, Input, RadioGroup, RadioGroupItem, Separator, Slider, Text } from '../src/primitives'
import { FormField } from '../src/components'
import { Go, Page, See, useShowcaseLinks } from './parts'
import { FlowIndex, screenAddress } from './flow-index'
import { resolvePlates, type Specimen, type StudyInput } from './flow-responses'
import { FlowSpecimen } from './flow-specimen'
import { FlowIntake, readImports, type StudyStorage } from './flow-intake'
import { studies, studyPhotos, type FlowStudy, type StudyScreen } from './flow-studies'

const episodePhotos = [studyPhotos.hebrides, studyPhotos.faroe]

function Screen({ screen, final, task, setTask, position = 12, setPosition, onAdvance, headingId }: {
  screen: StudyScreen
  headingId?: string | undefined
  final?: boolean
  task: string
  setTask: (value: string) => void
  position?: number
  setPosition?: (value: number) => void
  onAdvance?: (() => void) | undefined
}) {
  const [plan, setPlan] = React.useState('Yearly')
  const [done, setDone] = React.useState<number[]>([])
  const items = screen.items ?? []
  const tasks = final ? [task.trim() || 'Sketch tomorrow’s route', ...items] : items
  return (
    <div data-flow-screen={screen.layout} className="break-words [overflow-wrap:anywhere] flex min-h-72 w-full min-w-0 flex-col gap-5 rounded-lg bg-paper p-5 text-ink shadow-sm">
      <Column gap="xs">
        {screen.layout !== 'note' && <Text variant="note">{screen.detail}</Text>}
        <Heading id={headingId} tabIndex={headingId ? -1 : undefined} size="section" level={3} icon={screen.layout === 'tasks' ? <Icon name="sun" /> : undefined}>{screen.title}</Heading>
      </Column>
      {screen.layout === 'note' && screen.detail && <Text as="p" variant="soft" pre>{screen.detail}</Text>}
      {screen.layout === 'tasks' && <Column gap="sm">{tasks.map((item, index) => (
        <Checkbox key={index} label={item} checked={done.includes(final ? index - 1 : index)}
          onCheckedChange={checked => {
            const taskIndex = final ? index - 1 : index
            setDone(current => checked ? [...current, taskIndex] : current.filter(value => value !== taskIndex))
          }} />
      ))}</Column>}
      {screen.layout === 'capture' && <FormField label="Task name"><Input value={task} onChange={event => setTask(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && task.trim()) onAdvance?.() }} /></FormField>}
      {screen.layout === 'episodes' && <Column gap="md">{items.map((item, i) => <div key={item} className="flex items-center gap-3">
        <img src={episodePhotos[i]} alt="" className={i === 0 ? 'size-16 shrink-0 rounded-md object-cover' : 'size-10 shrink-0 rounded-sm object-cover'} />
        <Column gap="xs"><Text variant="strong">{item}</Text><Text variant="caption">{i === 0 ? (24 - position) + ' min remaining' : '24 min'}</Text></Column>
      </div>)}</Column>}
      {screen.layout === 'player' && <Column gap="md">
        <img src={episodePhotos[0]} alt="North Atlantic shoreline" className="aspect-video w-full rounded-md object-cover" />
        <Slider aria-label="Listening position in minutes" min={0} max={24} value={position} onValueChange={value => setPosition?.(value)} />
        <Text variant="note">{position}:00 / 24:00</Text>
      </Column>}
      {screen.layout === 'plans' && <RadioGroup aria-label="Plan interval" value={plan} onValueChange={setPlan} className="gap-3">
        {items.map(item => <RadioGroupItem key={item} value={item}>{item}</RadioGroupItem>)}
      </RadioGroup>}
      {screen.layout === 'reader' && <div className="flex flex-1 items-center gap-4 rounded-md bg-paper-2 p-4">
        <Icon name="library" className="size-10 shrink-0 text-accent" />
        <Column gap="xs"><Text variant="strong">{items[0] ?? 'Free library'}</Text><Text variant="note">{items[1] ?? 'Books and reading sessions'}</Text></Column>
      </div>}
      {screen.action && <div className="mt-auto"><Button disabled={screen.layout === 'capture' && !task.trim()} onClick={onAdvance}>{screen.action}<Icon name="moveRight" /></Button></div>}
    </div>
  )
}

function Reconstruction({ flow, index, plate, onInput, ...interaction }: {
  flow: FlowStudy
  index: number
  plate?: Specimen | undefined
  onInput?: (input: StudyInput) => void
} & Omit<React.ComponentProps<typeof Screen>, 'screen' | 'final'>) {
  const screen = flow.screens[index]!
  if (screen.specimen && flow.style) {
    return <FlowSpecimen plate={plate ?? screen.specimen} onChange={onInput} headingId={interaction.headingId} style={flow.style}
      brand={flow.reference} category={flow.category ?? ''} />
  }
  return <Screen screen={screen} final={index === flow.screens.length - 1} {...interaction} />
}

function Walkthrough({ flow, index, id }: { flow: FlowStudy; index: number; id: string }) {
  const go = React.useContext(Go)
  const link = useShowcaseLinks()
  const [task, setTask] = React.useState('Sketch tomorrow’s route')
  const [position, setPosition] = React.useState(12)
  const [inputs, setInputs] = React.useState<Record<number, StudyInput>>({})
  const plates = React.useMemo(() => flow.templates && resolvePlates(flow.templates, inputs), [flow, inputs])
  const screen = flow.screens[index]!
  const stepId = (i: number) => screenAddress(flow, i)
  const next = index + 1 < flow.screens.length ? stepId(index + 1) : ''
  return (
    <Column gap="xl">
      <div className="pt-4"><See back view="ux-flows">UX flow gallery</See></div>
      <Column gap="xs"><Text variant="note">{flow.reference}</Text><Heading size="page">{flow.title}</Heading></Column>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="rounded-lg bg-paper-2 p-4">
            <Reconstruction headingId={id + '-title'} flow={flow} index={index} plate={plates?.[index]} onInput={input => setInputs(current => ({ ...current, [index]: input }))} task={task} setTask={setTask} position={position} setPosition={setPosition} onAdvance={() => go('ux-flows', next)} />
          </div>
          <Cluster gap="sm" wrap><Text variant="note">Screen {index + 1} of {flow.screens.length}</Text>
            {index > 0 && <Button asChild size="sm" variant="ghost"><a {...link('ux-flows', stepId(index - 1))}>Previous screen</a></Button>}
            <Button asChild size="sm" variant="outline"><a {...link('ux-flows', next)}>{next ? 'Next screen' : 'Back to gallery'}</a></Button>
          </Cluster>
        </div>
        <Column gap="lg">
          <Column gap="sm"><Heading size="small" level={2}>Screen sequence</Heading>
            <nav aria-label="Screen sequence" className="flex flex-col items-start gap-1">
              {flow.screens.map((step, i) => <Button key={i} size="sm" variant={i === index ? 'outline' : 'ghost'} asChild>
                <a {...link('ux-flows', stepId(i))} aria-current={i === index ? 'step' : undefined}><span className="tabular-nums text-ink-mute">{i + 1}</span>{step.title}</a>
              </Button>)}
            </nav>
          </Column>
          <Separator decorative />
          <Column gap="sm"><Text as="p" variant="soft">{flow.note}</Text>
            {flow.style && <Text variant="note">Original Sigrid workflow with illustrative content, inspired by the Stringers brand study.</Text>}
            <a className="inline-flex items-center gap-2 text-sm text-accent underline" href={flow.source} target="_blank" rel="noreferrer">Stringers reference<Icon name="external" /></a>
            {screen.original && <a className="inline-flex items-center gap-2 text-sm text-accent underline" href={screen.original} target="_blank" rel="noreferrer">Original screen<Icon name="external" /></a>}
          </Column>
        </Column>
      </div>
    </Column>
  )
}

export function FlowGallery({ id, storage }: { id: string; storage?: StudyStorage }) {
  const go = React.useContext(Go)
  const [imports, setImports] = React.useState(() => readImports(storage))
  React.useEffect(() => {
    const refresh = () => setImports(readImports(storage))
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [storage])
  const catalog = React.useMemo(() => [...studies, ...imports], [imports])
  const [slug, step] = id.split('/')
  const flow = catalog.find(item => item.id === slug)
  const parsed = Number(step ?? 1) - 1
  const index = Number.isInteger(parsed) && flow?.screens[parsed] ? parsed : 0
  const canonical = flow && screenAddress(flow, index)
  React.useEffect(() => {
    if (canonical && canonical !== id) go('ux-flows', canonical, true)
  }, [canonical, id, go])
  let detail: React.ReactNode
  if (id === 'flow-intake') {
    detail = <FlowIntake storage={storage} onSave={saved => {
      setImports(readImports(storage))
      go('ux-flows', saved)
    }} />
  } else if (flow) {
    detail = <Walkthrough key={flow.id} flow={flow} id={id} index={index} />
  } else if (id) {
    detail = <Page title="Study unavailable" lead="Imported studies are stored in the browser where they were saved."><See back view="ux-flows">UX flow gallery</See></Page>
  }
  return <>
    <FlowIndex catalog={catalog} hidden={Boolean(id)} preview={(study, index) =>
      <Reconstruction flow={study} index={index} task="" setTask={() => {}} />} />
    {detail}
  </>
}
