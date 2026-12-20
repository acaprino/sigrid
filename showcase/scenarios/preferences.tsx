// Local interactions for preferences scenarios 031–040.
import { useState, useRef, useEffect } from 'react'
import { DEFAULT_IMPORTED_LOOK, previewThemeProps } from '../flow-look'
import { act, alt, choose, field, check, toggle, range, note, status, facts, dayTime } from './controls'

export function Case031() {
  const [state, set] = useState(0)
  return (
    <>
      {status((state ? 2 : 3) + ' unread')}
      {state === 1 ? (
        <>
          {note('This meeting was cancelled. The invitation has expired.')}
          {act('Return to alerts', () => set(2))}
        </>
      ) : (
        <>
          {alt(state ? 'Read · Meeting' : 'Unread · Meeting', () => set(1))}
          {note('Unread · Welcome guide')}
          {note('Unread · New comment')}
        </>
      )}
    </>
  )
}

export function Case032() {
  const [mail, set] = useState(true)
  const [phone, push] = useState(true)
  const [orders, track] = useState(true)
  return (
    <>
      {toggle('News by email', mail, set)}
      {toggle('News on phone', phone, push)}
      {toggle('Order updates by email', orders, track)}
      {status('News · ' + ([mail ? 'Email' : '', phone ? 'Phone' : ''].filter(Boolean).join(' + ') || 'Off'))}
    </>
  )
}

export function Case033() {
  const [stage, set] = useState(0)
  return (
    <>
      {facts({ 'Personal recommendations': stage === 2 ? 'Off' : 'On', 'Saved items': 'Available' })}
      {stage === 0 ? (
        act('Review consent', () => set(1))
      ) : stage === 1 ? (
        <>
          {note('Recommendations will stop. Saved items will remain.')}
          {alt('Keep sharing', () => set(0))}
          {act('Stop sharing', () => set(2))}
        </>
      ) : (
        status('Sharing revoked')
      )}
    </>
  )
}

export function Case034() {
  const [q, set] = useState('sound')
  const [active, open] = useState('')
  const target = useRef<HTMLDivElement>(null)
  const [enabled, enable] = useState<Record<string, boolean>>({})
  useEffect(() => {
    if (active) target.current?.querySelector<HTMLElement>('[role="switch"]')?.focus()
  }, [active])
  return (
    <>
      {field('Search settings', q, (v) => {
        set(v)
        open('')
      })}
      {['Sound effects', 'Email alerts']
        .filter((v) => v.toLowerCase().includes(q.toLowerCase()))
        .map((v) => (
          <div key={v}>{alt('Open ' + v, () => open(v))}</div>
        ))}
      {active && (
        <div ref={target}>
          {note(active === 'Sound effects' ? 'Audio' : 'Notifications')}
          {toggle(active, enabled[active] ?? true, (next) => enable({ ...enabled, [active]: next }))}
        </div>
      )}
    </>
  )
}

export function Case035() {
  const [mode, set] = useState('Light')
  const [dark, system] = useState(true)
  const result = mode === 'System' ? (dark ? 'Dark' : 'Light') : mode
  const { attrs, style } = previewThemeProps({ ...DEFAULT_IMPORTED_LOOK, scheme: result === 'Dark' ? 'dark' : 'light' })
  return (
    <>
      {choose('Appearance', ['Light', 'Dark', 'System'], mode, set)}
      {toggle('Simulate dark system', dark, system)}
      <div {...attrs} style={style} className="rounded-md border border-line bg-paper p-4 text-ink">
        Preview · {result}
      </div>
      {status('Active scheme · ' + result)}
    </>
  )
}

export function Case036() {
  const [size, set] = useState('Small')
  return (
    <>
      {choose('Widget size', ['Small', 'Medium', 'Large'], size, set)}
      {facts({
        Today: '5 events',
        ...(size !== 'Small' ? { 'Next event': '10:00 · Review' } : {}),
        ...(size === 'Large' ? { Location: 'Studio', Guests: 4 } : {}),
      })}
      {status(size === 'Small' ? 'Summary only' : size === 'Medium' ? 'Summary and next event' : 'All details visible')}
    </>
  )
}

export function Case037() {
  const topics = ['Music', 'Travel', 'Food']
  const [hidden, set] = useState<string[]>([])
  return (
    <>
      {topics.map((t) => (
        <div key={t}>{check('Hide ' + t, hidden.includes(t), (v) => set(v ? [...hidden, t] : hidden.filter((h) => h !== t)))}</div>
      ))}
      {status('Feed · ' + (topics.filter((t) => !hidden.includes(t)).join(' / ') || 'Empty'))}
      {alt('Restore all topics', () => set([]))}
    </>
  )
}

export function Case038() {
  const [mins, set] = useState(10)
  const [paused, pause] = useState(false)
  return (
    <>
      {note('Sample time · 14:25')}
      {paused ? (
        <>
          {status('Blocking resumes at ' + dayTime(865 + mins))}
          {alt('Resume blocking now', () => pause(false))}
        </>
      ) : (
        <>
          {range('Take a break', mins, set, 5, 30, ' min', 5)}
          {act('Start break', () => pause(true))}
        </>
      )}
    </>
  )
}

export function Case039() {
  const [sound, set] = useState(true)
  const [dark, change] = useState(false)
  const [done, save] = useState(false)
  return done ? (
    <>
      {status('Preferences updated')}
      {facts({ Sound: sound ? 'On' : 'Muted', Theme: dark ? 'Light' : 'Dark' })}
    </>
  ) : (
    <>
      {check('Reset sound', sound, set)}
      {check('Reset theme', dark, change)}
      {facts({ Sound: sound ? 'Muted → On' : 'Muted', Theme: dark ? 'Dark → Light' : 'Dark' })}
      {act('Reset selected groups', () => save(true), !sound && !dark)}
    </>
  )
}

export function Case040() {
  const [size, set] = useState(100)
  return (
    <>
      {range('Reading size', size, set, 100, 200, '%', 10)}
      <div style={{ fontSize: `calc(var(--text-base) * ${size / 100})` }} className="leading-normal wrap-anywhere">
        <p>International telecommunications allowance</p>
        <p className="tabular-nums">€1,246,819.35</p>
        <p>Wednesday, 30 September</p>
      </div>
    </>
  )
}
