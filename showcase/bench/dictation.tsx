// Isolated bench for `Dictation`: the page and the card over the same session, the words heard, the things they become, a
// correction, a thing taken away, the pause, the end of the session and the page at rest. The plain card is in
// `attachments-voice`.
import * as React from 'react'
import { Dictation, type DictationItem, type DictationLevels } from '../../src/assemblies'
import type { TextMark } from '../../src/assemblies'
import { Button, Column } from '../../src/primitives'

const FIRST = 'Allora, domani alle nove devo chiamare il dentista'
const SECOND = `${FIRST} poi comprare la vernice per la ringhiera di casa, è urgente`
const THIRD = `${SECOND} anzi no, il dentista facciamolo giovedì`

const mark = (heard: string, piece: string, color: string): TextMark[] => {
  const start = heard.indexOf(piece)
  return start < 0 ? [] : [{ start, end: start + piece.length, color }]
}

const DENTIST: DictationItem = { id: 'dentist', title: 'Chiamare il dentista', facts: [{ id: 'date', text: 'Domani 09:00', color: 'blue' }] }
const PAINT: DictationItem = { id: 'paint', title: 'Comprare la vernice per la ringhiera', facts: [{ id: 'priority', text: 'P1', color: 'red' }, { id: 'place', text: 'Casa' }] }

/** A voice as an app keeps it: read by the part itself, never drawn with the page. */
function source() {
  let levels: readonly number[] = [0.2]
  const listeners = new Set<() => void>()
  const read: DictationLevels = {
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    read: () => levels,
  }
  return { ...read, say: (level: number) => { levels = [...levels, level]; listeners.forEach((listener) => listener()) } }
}

export default function DictationBench() {
  const [heard, setHeard] = React.useState('')
  const [items, setItems] = React.useState<readonly DictationItem[]>([])
  const [state, setState] = React.useState<'rest' | 'listening' | 'paused' | 'done'>('listening')
  const [form, setForm] = React.useState<'page' | 'card'>('page')
  const [below, setBelow] = React.useState(false)
  const [voice] = React.useState(source)
  const marks = [...mark(heard, 'domani alle nove', 'blue'), ...mark(heard, 'è urgente', 'red'), ...mark(heard, 'giovedì', 'blue')]
  const steps: Record<string, () => void> = {
    'say-first': () => setHeard(FIRST),
    'land-first': () => setItems([DENTIST]),
    'say-second': () => setHeard(SECOND),
    'land-second': () => setItems((now) => [...now, PAINT]),
    'say-third': () => setHeard(THIRD),
    correct: () => setItems((now) => now.map((item) => (item.id === 'dentist' ? { ...item, updated: true, facts: [{ id: 'date', text: 'Giovedì 09:00', color: 'blue' }] } : item))),
    settle: () => setItems((now) => now.map((item) => ({ ...item, updated: undefined }))),
    loud: () => voice.say(1),
    quiet: () => voice.say(0),
    pause: () => setState('paused'),
    resume: () => setState('listening'),
    done: () => setState('done'),
    rest: () => setState('rest'),
    card: () => setForm('card'),
    below: () => setBelow(true),
  }
  return (
    <Column gap="lg" data-testid="dictation-session">
      <div className="flex flex-wrap gap-2">
        {Object.entries(steps).map(([name, run]) => (
          <button key={name} type="button" data-testid={name} onClick={run} className="min-h-11 rounded-md border border-line px-3 text-sm">
            {name}
          </button>
        ))}
      </div>
      <div className={form === 'page' ? 'h-[38rem]' : 'max-w-xl'}>
        <Dictation
          layout={form}
          ground="silk"
          list={below ? 'below' : undefined}
          listening={state === 'listening'}
          paused={state === 'paused'}
          onStart={() => setState('listening')}
          onStop={() => setState('paused')}
          text={heard}
          marks={marks}
          items={items}
          levels={voice}
          elapsed={12}
          placeholder="Dimmi…"
          summary={state === 'done' ? '2 cose fuori dalla testa' : undefined}
          onRemove={(id) => setItems((now) => now.filter((item) => item.id !== id))}
          actions={<Button variant="outline" size={form === 'page' ? 'lg' : 'sm'} onClick={() => setItems([])}>Scarta</Button>}
          finish={<Button size={form === 'page' ? 'lg' : 'sm'} onClick={() => setState('done')}>{items.length > 0 ? `Salva ${items.length}` : 'Fine'}</Button>}
        >
          {state === 'rest' ? <p data-testid="at-rest">Che cosa hai in mente?</p> : undefined}
        </Dictation>
      </div>
    </Column>
  )
}
