// Isolated bench for `LiveCapture` and `VoiceRecorder layout="dock"`: the words heard, the things they become, a
// correction, a thing taken away, the pause and the end of the session.
import * as React from 'react'
import { LiveCapture, LiveCaptureBar, type LiveCaptureItem, type LiveCaptureState } from '../../src/assemblies'
import type { TextMark } from '../../src/assemblies'
import { Button, Column, SilkStage } from '../../src/primitives'

const FIRST = 'Allora, domani alle nove devo chiamare il dentista'
const SECOND = `${FIRST} poi comprare la vernice per la ringhiera di casa, è urgente`
const THIRD = `${SECOND} anzi no, il dentista facciamolo giovedì`

const mark = (heard: string, piece: string, color: string): TextMark[] => {
  const start = heard.indexOf(piece)
  return start < 0 ? [] : [{ start, end: start + piece.length, color }]
}

const DENTIST: LiveCaptureItem = { id: 'dentist', title: 'Chiamare il dentista', facts: [{ id: 'date', text: 'Domani 09:00', color: 'blue' }] }
const PAINT: LiveCaptureItem = { id: 'paint', title: 'Comprare la vernice per la ringhiera', facts: [{ id: 'priority', text: 'P1', color: 'red' }, { id: 'place', text: 'Casa' }] }

export default function LiveCaptureBench() {
  const [heard, setHeard] = React.useState('')
  const [items, setItems] = React.useState<readonly LiveCaptureItem[]>([])
  const [state, setState] = React.useState<LiveCaptureState>('listening')
  const [level, setLevel] = React.useState(0.2)
  const marks = [...mark(heard, 'domani alle nove', 'blue'), ...mark(heard, 'è urgente', 'red'), ...mark(heard, 'giovedì', 'blue')]
  const steps: Record<string, () => void> = {
    'say-first': () => setHeard(FIRST),
    'land-first': () => setItems([DENTIST]),
    'say-second': () => setHeard(SECOND),
    'land-second': () => setItems((now) => [...now, PAINT]),
    'say-third': () => setHeard(THIRD),
    correct: () => setItems((now) => now.map((item) => (item.id === 'dentist' ? { ...item, updated: true, facts: [{ id: 'date', text: 'Giovedì 09:00', color: 'blue' }] } : item))),
    settle: () => setItems((now) => now.map((item) => ({ ...item, updated: undefined }))),
    loud: () => setLevel(1),
    quiet: () => setLevel(0),
    pause: () => setState('paused'),
    resume: () => setState('listening'),
    done: () => setState('done'),
  }
  return (
    <Column gap="lg" data-testid="live-capture-section">
      <div className="flex flex-wrap gap-2">
        {Object.entries(steps).map(([name, run]) => (
          <button key={name} type="button" data-testid={name} onClick={run} className="min-h-11 rounded-md border border-line px-3 text-sm">
            {name}
          </button>
        ))}
      </div>
      <div className="h-[30rem]">
        <SilkStage lit={state === 'listening'} level={state === 'listening' ? level : 0}>
        <LiveCapture
          heard={heard}
          marks={marks}
          items={items}
          state={state}
          placeholder="Dimmi…"
          summary="2 cose fuori dalla testa"
          onRemove={(id) => setItems((now) => now.filter((item) => item.id !== id))}
        />
        </SilkStage>
      </div>
      <LiveCaptureBar
        listening={state === 'listening'}
        level={state === 'listening' ? level : 0}
        elapsed={12}
        onToggle={() => setState((now) => (now === 'listening' ? 'paused' : 'listening'))}
        start={<Button variant="outline" size="lg" onClick={() => setItems([])}>Scarta</Button>}
        end={<Button size="lg" onClick={() => setState('done')}>{items.length > 0 ? `Salva ${items.length}` : 'Fine'}</Button>}
      />
    </Column>
  )
}
