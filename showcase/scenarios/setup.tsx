// Local interactions for setup scenarios 011–020.
import { useLayoutEffect, useRef, useState } from 'react'
import { Cluster, Progress, Split } from '../../src/primitives'
import { act, alt, choose, field, check, toggle, range, note, status, facts, photo, dateAfter, money } from './controls'

export function Case011() {
  const sampleCount = '1250'
  const sensorCount = 450
  const [mode, set] = useState('Denied')
  const [draft, edit] = useState(sampleCount)
  const [manual, save] = useState(0)
  const count = Number(draft)
  const invalid = !draft || !Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(count + sensorCount)
  const sensor = mode === 'Enabled' ? sensorCount : 0
  return (
    <>
      {status('Motion access · ' + mode)}
      {mode === 'Denied' ? (
        act('Enter steps manually', () => set('Manual'))
      ) : mode === 'Manual' ? (
        <>
          {field('Steps today', draft, edit, 'number', invalid ? 'Enter a whole number of steps, zero or more.' : undefined)}
          {act(
            'Save count',
            () => {
              save(count)
              set('Saved')
            },
            invalid,
          )}
          {alt('Discard changes', () => {
            edit(sampleCount)
            set('Denied')
          })}
        </>
      ) : (
        facts({
          'Manual steps': manual,
          'Sensor steps': sensor,
          Total: manual + sensor,
        })
      )}
      {(mode === 'Denied' || mode === 'Saved') && alt('Enable sensor', () => set('Enabled'))}
    </>
  )
}

export function Case012() {
  const [target, set] = useState(1800)
  const [demo, live] = useState(true)
  return (
    <>
      {range('Monthly target', target, set, 500, 3500, ' €', 50)}
      {facts({ Target: money(target * 100), Spent: money(demo ? 34000 : 0), Available: money((target - (demo ? 340 : 0)) * 100) })}
      {demo ? (
        <>
          {note('Sample expenses · Rent and groceries')}
          {act('Leave demo mode', () => live(false))}
        </>
      ) : (
        status('Fresh budget. No sample transactions.')
      )}
    </>
  )
}

const setupKey = 'sigrid:case-013'
const roles = ['Designer', 'Developer']
const sizes = ['Solo', '2–10', '11+']
function readSetup() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(setupKey) ?? 'null')
    if (roles.includes(saved?.role) && sizes.includes(saved?.size)) return saved as { role: string; size: string }
  } catch {
    /* Storage is optional in embedded previews. */
  }
}
export function clearSetup() {
  try {
    sessionStorage.removeItem(setupKey)
  } catch {
    /* Memory-only run. */
  }
}

export function Case013() {
  const [saved] = useState(readSetup)
  const [step, set] = useState(saved ? 2 : 0)
  const [role, edit] = useState(saved?.role ?? 'Designer')
  const [size, team] = useState(saved?.size ?? 'Solo')
  const [memoryOnly, warn] = useState(false)
  const content = useRef<HTMLDivElement>(null)
  const previous = useRef(step)
  useLayoutEffect(() => {
    if (previous.current === step) return
    previous.current = step
    content.current?.querySelector<HTMLElement>('[role="combobox"], button, [tabindex="-1"]')?.focus()
  }, [step])
  function pause() {
    try {
      sessionStorage.setItem(setupKey, JSON.stringify({ role, size }))
    } catch {
      warn(true)
    }
    set(2)
  }
  return (
    <div ref={content} className="flex flex-col gap-3">
      {step === 0 ? (
        <>
          {choose('Your role', roles, role, edit)}
          {act('Continue setup', () => set(1))}
        </>
      ) : (
        <>
          {facts({ Role: role })}
          {step === 2 ? (
            <>
              {status('Paused before team size')}
              {note(
                memoryOnly
                  ? 'Storage unavailable. Resume before leaving this page.'
                  : 'Saved in this tab until you finish or restart.',
              )}
              {act('Resume setup', () => set(1))}
            </>
          ) : step === 3 ? (
            <div tabIndex={-1}>{status('Workspace ready · ' + size)}</div>
          ) : (
            <>
              {choose('Team size', sizes, size, team)}
              {alt('Pause setup', pause)}
              {act('Finish setup', () => {
                clearSetup()
                set(3)
              })}
            </>
          )}
        </>
      )}
    </div>
  )
}

export function Case014() {
  const [count, set] = useState(0)
  const [mode, notify] = useState('Ask')
  return (
    <>
      {facts({ Reminders: count })}
      {count > 0 && mode === 'Ask' ? (
        <>
          {note('Would you like an alert when the reminder is due?')}
          {act('Allow alerts', () => notify('Enabled'))}
          {alt('Not now', () => notify('Deferred'))}
        </>
      ) : (
        <>
          {count > 0 && status('Alerts · ' + mode)}
          {act('Create reminder', () => set(count + 1))}
          {mode === 'Deferred' && alt('Enable in settings', () => notify('Enabled'))}
        </>
      )}
    </>
  )
}

export function Case015() {
  const [granted, set] = useState(['faroe'])
  return (
    <>
      {['faroe', 'azores', 'lofoten'].map((k) => (
        <Split key={k}>
          <div className="w-24">{photo(k)}</div>
          {check(k, granted.includes(k), (v) => set(v ? [...granted, k] : granted.filter((n) => n !== k)))}
        </Split>
      ))}
      {status('Visible to the app · ' + (granted.join(', ') || 'No photos'))}
    </>
  )
}

export function Case016() {
  const [dev, set] = useState(false)
  const [focus, edit] = useState('')
  const [team, change] = useState('Studio North')
  return (
    <>
      {field('Team name', team, change)}
      {toggle('Developer role', dev, (v) => {
        set(v)
        edit('')
      })}
      {field(dev ? 'Which language?' : 'Which design tool?', focus, edit)}
      {status(team + ' · ' + (dev ? 'Developer' : 'Designer') + ' · ' + (focus || 'Choose your tools'))}
    </>
  )
}

export function Case017() {
  const [days, set] = useState(['Mon', 'Thu'])
  const [start, change] = useState('2027-01-04')
  const [freq, every] = useState('Weekly')
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const schedule = Array.from({ length: 14 }, (_, i) => i)
    .filter((i) => start && (i < 7 || freq === 'Weekly') && days.includes(names[new Date(dateAfter(start, i)).getUTCDay()]!))
    .map((i) => dateAfter(start, i))
  return (
    <>
      {field('Start date', start, change, 'date')}
      {choose('Repeat', ['Weekly', 'Every other week'], freq, every)}
      <Cluster gap="sm" wrap>
        {names.map((n) => (
          <span key={n}>{check(n, days.includes(n), (v) => set(v ? [...days, n] : days.filter((d) => d !== n)))}</span>
        ))}
      </Cluster>
      {status('First fortnight · ' + (schedule.join(', ') || 'Choose days and date'))}
    </>
  )
}

export function Case018() {
  const [stage, set] = useState(0)
  const [selected, answer] = useState('Select an answer')
  return stage === 0 ? (
    <>
      {note('Check your Italian level now or after lesson one.')}
      {act('Start placement quiz', () => set(2))}
      {alt('Try a lesson first', () => set(1))}
    </>
  ) : stage === 1 ? (
    <>
      {note('Lesson one · A ticket = un biglietto')}
      {act('Finish lesson', () => set(3))}
    </>
  ) : stage === 3 ? (
    act('Take the deferred quiz', () => set(2))
  ) : (
    <>
      {choose('A ticket', ['Select an answer', 'Un biglietto', 'Un libro'], selected, answer)}
      {selected !== 'Select an answer' && status(selected === 'Un biglietto' ? 'Ready for unit two' : 'Review unit one')}
    </>
  )
}

export function Case019() {
  const [masked, set] = useState(false)
  const [sent, send] = useState(false)
  const text = 'Prepare a quote for ' + (masked ? '[person] · [email]' : 'Ana · ana@example.test')
  return (
    <>
      {note(sent ? 'Sample request log' : 'Outgoing prompt')}
      {status(text)}
      {!sent && (
        <>
          {toggle('Mask personal details', masked, set)}
          {act('Simulate first request', () => send(true))}
        </>
      )}
    </>
  )
}

export function Case020() {
  const [effort, set] = useState(3)
  const [saved, save] = useState(false)
  return (
    <>
      {range(
        'Intensity',
        effort,
        (v) => {
          set(v)
          save(false)
        },
        1,
        5,
      )}
      <Progress value={effort * 20} aria-label="Effort" />
      {facts({ 'Active time': 40 - 5 * effort + ' min', 'Cool-down': '5 min' })}
      {status((saved ? 'Scheduled · ' : 'Estimated · ') + (45 - 5 * effort) + ' minutes')}
      {act('Schedule workout', () => save(true), saved)}
    </>
  )
}
