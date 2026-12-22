// A session of speaking played by itself: the words arrive as a transcription gives them, the things a model makes of
// them land in the list, a later sentence corrects one of them, and the session ends with what it was worth.
import * as React from 'react'
import { LiveCapture, LiveCaptureBar, type LiveCaptureItem, type LiveCaptureState } from '../src/assemblies'
import type { TextMark } from '../src/components'
import { Button, Icon, SilkStage, Text } from '../src/primitives'
import { Section } from './parts'

type Beat = { say: string; marks?: readonly { piece: string; color: string }[]; items?: (now: readonly LiveCaptureItem[]) => readonly LiveCaptureItem[] }

const add = (item: LiveCaptureItem) => (now: readonly LiveCaptureItem[]) => [...now.map((one) => ({ ...one, updated: undefined })), item]

const BEATS: readonly Beat[] = [
  { say: 'So, tomorrow at nine I have to call the dentist', marks: [{ piece: 'tomorrow at nine', color: 'blue' }], items: add({ id: 'dentist', title: 'Call the dentist', facts: [{ id: 'date', text: 'Tomorrow, 09:00', color: 'blue' }] }) },
  { say: 'then buy the paint for the railing at home, it is urgent', marks: [{ piece: 'urgent', color: 'red' }], items: add({ id: 'paint', title: 'Buy the paint for the railing', facts: [{ id: 'priority', text: 'Urgent', color: 'red' }, { id: 'place', text: 'Home' }] }) },
  { say: 'an idea: a video with all the cousins for the birthday', marks: [{ piece: 'an idea', color: 'violet' }], items: add({ id: 'video', title: 'Video with all the cousins for the birthday', facts: [{ id: 'kind', text: 'Idea', color: 'violet' }] }) },
  { say: 'no wait, the dentist is better on Thursday', marks: [{ piece: 'Thursday', color: 'blue' }], items: (now) => now.map((item) => (item.id === 'dentist' ? { ...item, updated: true, facts: [{ id: 'date', text: 'Thursday, 09:00', color: 'blue' }] } : item)) },
]
/** Each beat is said, then understood a moment later, as with a transcription and a model behind it. */
const BEAT_MS = 2600
const UNDERSTOOD_MS = 900

export function LiveCaptureShowcase({ animated }: { animated: boolean }) {
  const [state, setState] = React.useState<LiveCaptureState>('paused')
  const [beat, setBeat] = React.useState(0)
  const [items, setItems] = React.useState<readonly LiveCaptureItem[]>([])
  const [level, setLevel] = React.useState(0)
  const [tenths, setTenths] = React.useState(0)
  const over = beat >= BEATS.length

  React.useEffect(() => {
    if (state !== 'listening' || over) return
    const next = setTimeout(() => setBeat((n) => n + 1), beat === 0 ? 600 : BEAT_MS)
    return () => clearTimeout(next)
  }, [state, beat, over])
  React.useEffect(() => {
    const understood = BEATS[beat - 1]?.items
    if (!understood) return
    const land = setTimeout(() => setItems(understood), UNDERSTOOD_MS)
    return () => clearTimeout(land)
  }, [beat])
  React.useEffect(() => {
    if (state !== 'listening') return setLevel(0)
    const voice = setInterval(() => {
      setTenths((n) => n + 1)
      setLevel(Math.abs(Math.sin(Date.now() / 130)) * (0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 700))))
    }, 100)
    return () => clearInterval(voice)
  }, [state])

  const heard = BEATS.slice(0, beat).map(({ say }) => say).join('. ')
  const marks: TextMark[] = BEATS.slice(0, beat).flatMap((one) => (one.marks ?? []).map(({ piece, color }) => {
    const start = heard.lastIndexOf(piece)
    return { start, end: start + piece.length, color }
  }))
  const restart = () => {
    setBeat(0)
    setItems([])
    setTenths(0)
  }
  return (
    <Section id="live-capture" title="LiveCapture" unframed note="Speak, and see it understood. The words heard travel to the title of the thing they become, the list makes room, and a later sentence corrects a thing where it is.">
      <div className="flex w-full flex-col gap-4">
        <div className="h-112">
          <SilkStage lit={state === 'listening'} level={level} animated={animated}>
          <LiveCapture
            heard={heard}
            marks={marks}
            items={items}
            state={state}
            summary={`${items.length} things out of your head`}
            placeholder="Press the microphone…"
            empty={<Text variant="soft">What you say turns into things here.</Text>}
            onRemove={(id) => setItems((now) => now.filter((item) => item.id !== id))}
            animated={animated}
          />
          </SilkStage>
        </div>
        <LiveCaptureBar
          listening={state === 'listening'}
          level={level}
          elapsed={Math.floor(tenths / 10)}
          onToggle={() => {
            if (state === 'done') restart()
            setState(state === 'listening' ? 'paused' : 'listening')
          }}
          start={<Button variant="outline" size="lg" animated={animated} onClick={() => { restart(); setState('paused') }}><Icon name="close" />Discard</Button>}
          end={<Button size="lg" animated={animated} disabled={items.length === 0 || state === 'done'} onClick={() => setState('done')}><Icon name="check" />{items.length > 0 ? `Save ${items.length}` : 'Save'}</Button>}
          animated={animated}
        />
      </div>
    </Section>
  )
}
