// Dictation: one part, whose layout and look are its props. A session plays by itself, so every form can be compared: the
// words arrive as a transcription gives them, the things a model makes of them land in the list, a later sentence
// corrects one of them, and the session ends with what it was worth. Under it, the browser's own microphone.
import * as React from 'react'
import { Dictation, useDictation, type DictationItem, type DictationProps } from '../src/assemblies'
import { CodeBox } from '../src/code'
import { CopyButton } from '../src/components'
import type { TextMark } from '../src/components'
import { Button, Icon, Select, Switch, Text } from '../src/primitives'
import { Row, Section } from './parts'

type Beat = { say: string; marks?: readonly { piece: string; color: string }[]; items?: (now: readonly DictationItem[]) => readonly DictationItem[] }

const add = (item: DictationItem) => (now: readonly DictationItem[]) => [...now.map((one) => ({ ...one, updated: undefined })), item]

const BEATS: readonly Beat[] = [
  { say: 'So, tomorrow at nine I have to call the dentist', marks: [{ piece: 'tomorrow at nine', color: 'blue' }], items: add({ id: 'dentist', title: 'Call the dentist', facts: [{ id: 'date', text: 'Tomorrow, 09:00', color: 'blue' }] }) },
  { say: 'then buy the paint for the railing at home, it is urgent', marks: [{ piece: 'urgent', color: 'red' }], items: add({ id: 'paint', title: 'Buy the paint for the railing', facts: [{ id: 'priority', text: 'Urgent', color: 'red' }, { id: 'place', text: 'Home' }] }) },
  { say: 'an idea: a video with all the cousins for the birthday', marks: [{ piece: 'an idea', color: 'violet' }], items: add({ id: 'video', title: 'Video with all the cousins for the birthday', facts: [{ id: 'kind', text: 'Idea', color: 'violet' }] }) },
  { say: 'no wait, the dentist is better on Thursday', marks: [{ piece: 'Thursday', color: 'blue' }], items: (now) => now.map((item) => (item.id === 'dentist' ? { ...item, updated: true, facts: [{ id: 'date', text: 'Thursday, 09:00', color: 'blue' }] } : item)) },
]
/** Each beat is said, then understood a moment later, as with a transcription and a model behind it. */
const BEAT_MS = 2600
const UNDERSTOOD_MS = 900


const LOOKS = {
  layout: ['card', 'page'],
  ground: ['none', 'silk'],
  voice: ['wave', 'halo', 'both', 'none'],
  size: ['sm', 'md', 'lg'],
  list: ['beside', 'below'],
  color: ['accent', 'teal', 'violet', 'amber'],
} as const
type Look = { [K in keyof typeof LOOKS]: (typeof LOOKS)[K][number] }
const PAGE: Look = { layout: 'page', ground: 'silk', voice: 'halo', size: 'md', list: 'beside', color: 'accent' }
/** What the part does by itself in each layout: a prop left at it is not written in the code. */
const DEFAULTS = {
  card: { ground: 'none', voice: 'both', size: 'md', list: 'below', color: 'accent' },
  page: { ground: 'none', voice: 'halo', size: 'md', list: 'beside', color: 'accent' },
} as const

function codeOf(look: Look, things: boolean): string {
  const { layout, ...rest } = look
  const chosen = Object.entries(rest).filter(([name, value]) => DEFAULTS[layout][name as keyof typeof rest] !== value)
  const props = [...(layout === 'page' ? [['layout', 'page'] as const] : []), ...chosen].map(([name, value]) => `${name}="${value}"`)
  return `<Dictation {...useDictation()}${props.length > 0 ? ` ${props.join(' ')}` : ''}${things ? ' marks={recognized} items={caught}' : ''} />`
}

function Playground({ animated }: { animated: boolean }) {
  const [look, setLook] = React.useState<Look>(PAGE)
  const [things, setThings] = React.useState(true)
  const [state, setState] = React.useState<'rest' | 'listening' | 'paused' | 'done'>('rest')
  const [beat, setBeat] = React.useState(0)
  const [items, setItems] = React.useState<readonly DictationItem[]>([])
  const [levels, setLevels] = React.useState<readonly number[]>([])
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
    if (state !== 'listening') return
    const voice = setInterval(() => {
      setTenths((n) => n + 1)
      const level = Math.abs(Math.sin(Date.now() / 130)) * (0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 700)))
      setLevels((now) => [...now.slice(-95), level])
    }, 100)
    return () => clearInterval(voice)
  }, [state])

  const text = BEATS.slice(0, beat).map(({ say }) => say).join('. ')
  const marks: TextMark[] = BEATS.slice(0, beat).flatMap((one) => (one.marks ?? []).map(({ piece, color }) => {
    const start = text.lastIndexOf(piece)
    return { start, end: start + piece.length, color }
  }))
  const restart = (to: typeof state) => {
    setBeat(0)
    setItems([])
    setLevels([])
    setTenths(0)
    setState(to)
  }
  const page = look.layout === 'page'
  const session = state !== 'rest'
  const shared: Partial<DictationProps> = things
    ? { marks, items, onRemove: (id) => setItems((now) => now.filter((item) => item.id !== id)), empty: <Text variant="soft">What you say turns into things here.</Text> }
    : {}
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        {(Object.keys(LOOKS) as (keyof Look)[]).map((name) => (
          <label key={name} className="flex flex-col gap-1 text-xs text-ink-soft">
            {name}
            <Select aria-label={name} options={LOOKS[name].map((value) => ({ value, label: value }))} value={look[name]} onValueChange={(value) => setLook((now) => ({ ...now, [name]: value }))} />
          </label>
        ))}
        <label className="flex min-h-(--control-md) items-center gap-2 text-sm">
          <Switch checked={things} onCheckedChange={setThings} />
          items
        </label>
      </div>
      <div className={page ? 'h-144 overflow-hidden rounded-lg border border-line' : 'max-w-xl'}>
        <Dictation
          {...shared}
          layout={look.layout}
          ground={look.ground}
          voice={look.voice}
          size={look.size}
          list={look.list}
          color={look.color === 'accent' ? undefined : look.color}
          listening={state === 'listening'}
          paused={state === 'paused'}
          onStart={() => (state === 'paused' ? setState('listening') : restart('listening'))}
          onStop={() => setState('paused')}
          text={text}
          levels={levels}
          elapsed={session ? Math.floor(tenths / 10) : undefined}
          placeholder={session ? 'Go ahead…' : 'Press the microphone to hear the sample'}
          summary={state === 'done' ? `${items.length} things out of your head` : undefined}
          actions={session ? <Button variant={page ? 'outline' : 'ghost'} size={page ? 'lg' : 'sm'} animated={animated} onClick={() => restart('rest')}><Icon name="close" />Discard</Button> : undefined}
          finish={session && things && state !== 'done' ? <Button size={page ? 'lg' : 'sm'} animated={animated} disabled={items.length === 0} onClick={() => setState('done')}><Icon name="check" />{items.length > 0 ? `Save ${items.length}` : 'Save'}</Button> : undefined}
          animated={animated}
        />
      </div>
      <CodeBox code={codeOf(look, things)} language="tsx" />
    </div>
  )
}

/** The browser's own microphone and speech recognition. */
function LiveDictation({ animated }: { animated: boolean }) {
  const dictation = useDictation()
  return (
    <div className="w-full">
      <div className="max-w-xl">
        <Dictation
          {...dictation}
          animated={animated}
          placeholder={dictation.supported.speech ? 'Press the microphone and speak' : 'Press the microphone: this browser shows the voice, and an app adds its own transcription'}
          actions={
            <>
              <CopyButton variant="ghost" size="icon-sm" value={dictation.text} disabled={dictation.text === ''} />
              <Button variant="ghost" size="sm" disabled={dictation.text === ''} onClick={dictation.reset}>
                Clear
              </Button>
            </>
          }
        />
      </div>
    </div>
  )
}

export function DictationShowcase({ animated }: { animated: boolean }) {
  return (
    <Section id="dictation" title="Dictation" unframed note="Speak instead of typing, on a card or on a whole page. With items, the words heard travel to the title of the thing they become and a later sentence corrects it where it is. Choose the look and copy it.">
      <Row label="a sample session: layout and look">
        <Playground animated={animated} />
      </Row>
      <Row label="with useDictation: the browser's microphone">
        <LiveDictation animated={animated} />
      </Row>
    </Section>
  )
}
