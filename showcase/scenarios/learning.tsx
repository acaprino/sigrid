// Local interactions for learning scenarios 111–120.
import { useState, useEffect, useRef } from 'react'
import { Column, Sparkline } from '../../src/primitives'
import { act, alt, choose, field, area, check, range, note, status, facts, photo } from './controls'

export function Case111() {
  const [word, set] = useState('peer')
  const [active, select] = useState(false)
  const [msg, report] = useState('')
  const speaking = useRef(false)
  useEffect(
    () => () => {
      if (speaking.current) window.speechSynthesis.cancel()
    },
    [],
  )
  function replay() {
    const voice = window.speechSynthesis?.getVoices().find((v) => v.localService && v.lang.startsWith('en'))
    if (!voice) {
      report('Offline speech unavailable. Sample cue · The ferry leaves the pier.')
      return
    }
    if (speaking.current) return
    const line = new SpeechSynthesisUtterance('The ferry leaves the pier')
    speaking.current = true
    line.onend = line.onerror = () => {
      speaking.current = false
    }
    line.voice = voice
    window.speechSynthesis.speak(line)
    report('Replaying 00:14–00:16')
  }
  return (
    <>
      {note('00:14 · The ferry leaves the ' + word + '.')}
      {active ? (
        <>
          {alt('Replay 00:14–00:16', replay)}
          {status(msg)}
          {field('Correct word', word, set)}
          {act('Save correction', () => select(false), !word.trim())}
        </>
      ) : (
        alt('Edit word · ' + word, () => select(true))
      )}
    </>
  )
}

export function Case112() {
  const [position, set] = useState(2)
  const [source, open] = useState(false)
  const queries = ['Who can attend?', 'When does it open?', 'Where is the entrance?']
  const quotes = ['Admission is open to everyone.', 'Doors open at 09:00.', 'Use the north gate.']
  return source ? (
    <>
      {note('Visitor guide · Section ' + (position + 1))}
      {status(quotes[position])}
      {alt('Back to question', () => open(false))}
    </>
  ) : (
    <>
      {range('Question', position + 1, (n) => set(n - 1), 1, 3)}
      {status(queries[position])}
      {note(['Everyone', 'At nine', 'North gate'][position])}
      {act('View citation', () => open(true))}
    </>
  )
}

export function Case113() {
  const [text, edit] = useState('Could you summarize')
  const [voice, set] = useState(true)
  const [done, send] = useState(false)
  return (
    <>
      {voice ? (
        <>
          {status('Voice preview · ' + text)}
          {alt('Continue dictation', () => edit(text + ' the notes'))}
          {act('Switch to typing', () => set(false))}
        </>
      ) : done ? (
        status('Turn saved · ' + text)
      ) : (
        <>
          {area('Continue this turn', text, edit)}
          {act('Save message', () => send(true), !text.trim())}
        </>
      )}
    </>
  )
}

export function Case114() {
  const [first, set] = useState(true)
  const [second, pick] = useState(false)
  const [merged, save] = useState(false)
  return (
    <>
      {note('Original · We should start now. Please click here.')}
      {!merged && (
        <>
          {check('Use “Let’s begin.”', first, set)}
          {check('Use “Open the guide.”', second, pick)}
        </>
      )}
      {status([first ? 'Let’s begin.' : 'We should start now.', second ? 'Open the guide.' : 'Please click here.'].join(' '))}
      {merged
        ? alt('Restore original', () => {
            set(false)
            pick(false)
            save(false)
          })
        : act('Apply accepted edits', () => save(true))}
    </>
  )
}

export function Case115() {
  const variants = ['hebrides', 'faroe', 'azores', 'lofoten', 'cover']
  const [ids, set] = useState([0, 1])
  const [pinned, pin] = useState(0)
  return (
    <>
      {note('Sample variants · Existing landscape assets')}
      <div className="grid grid-cols-2 gap-3">
        {ids.map((n, i) => (
          <Column gap="xs" key={i}>
            {photo(variants[n]!)}
            {alt(pinned === i ? 'Pinned' : 'Keep this', () => pin(i), pinned === i)}
          </Column>
        ))}
      </div>
      {act('Regenerate unpinned option', () =>
        set(ids.map((n, i) => (i === pinned ? n : (n + 1 + (variants[(n + 1) % 5] === variants[ids[pinned]!] ? 1 : 0)) % 5))),
      )}
      {status('Kept ' + variants[ids[pinned]!] + ' · Other option ' + variants[ids[1 - pinned]!])}
    </>
  )
}

export function Case116() {
  const [topics, set] = useState(['Travel', 'Food'])
  const [active, open] = useState('')
  const [result, show] = useState('')
  const correct = active === 'Travel' ? 'Train' : 'Apple'
  return active ? (
    <>
      {note(active === 'Travel' ? 'Translate “treno”' : 'Translate “mela”')}
      {['Train', 'Apple'].map((word) => (
        <div key={word}>
          {alt(word, () => {
            if (word === correct) {
              set(topics.filter((t) => t !== active))
              open('')
              show('Correct')
            } else show('Try again')
          })}
        </div>
      ))}
      {status(result)}
    </>
  ) : (
    <>
      {status((result ? result + ' · ' : '') + topics.length + (topics.length === 1 ? ' mistake left' : ' mistakes left'))}
      {note('Correct answers excluded')}
      {topics.map((t) => (
        <div key={t}>
          {alt('Review ' + t, () => {
            open(t)
            show('')
          })}
        </div>
      ))}
    </>
  )
}

export function Case117() {
  const [edit, set] = useState(false)
  const [answer, change] = useState('18')
  const correct = answer === '15'
  return (
    <>
      {note('1 · 8 + 7 = 15')}
      {note('2 · 15 × 2 = 30')}
      {edit ? field('3 · 30 ÷ 2', answer, change, 'number') : note('3 · 30 ÷ 2 = 18')}
      {status(correct ? 'Corrected · Step 4 gives 15 + 2 = 17' : 'First error · Step 3')}
      {!edit && act('Resume at step 3', () => set(true))}
    </>
  )
}

export function Case118() {
  const [keep, set] = useState('Watch')
  const [merged, save] = useState(false)
  return (
    <>
      {note('Same ride · Saturday at 10:15')}
      {!merged && (
        <>
          {facts({ Watch: '12.3 km · 42 min', Phone: '12.5 km · 43 min' })}
          {choose('Keep recording', ['Watch', 'Phone'], keep, set)}
          {act('Remove duplicate', () => save(true))}
        </>
      )}
      {merged && status('One ride · ' + keep + ' · ' + (keep === 'Watch' ? '12.3 km' : '12.5 km'))}
    </>
  )
}

export function Case119() {
  const [start, set] = useState('23:30')
  const [end, pick] = useState('07:00')
  const parse = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
  const span = (parse(end) - parse(start) + 1440) % 1440
  return (
    <>
      {field('Fell asleep', start, set, 'time')}
      {field('Woke up', end, pick, 'time')}
      {start && end && span > 0 ? (
        <>
          <Sparkline label="Sleep minutes" values={[420, 460, 380, 445, 480, 425, span]} height={60} />
          {status((parse(end) < parse(start) ? 'Next day · ' : 'Same day · ') + Math.floor(span / 60) + ' h ' + (span % 60) + ' min')}
          {note('7-night average · ' + ((2610 + span) / 420).toFixed(2) + ' h')}
        </>
      ) : (
        status('Choose a valid sleep interval')
      )}
    </>
  )
}

export function Case120() {
  const [count, set] = useState(2)
  const [list, save] = useState<string[]>([])
  return (
    <>
      {range('Servings', count, set, 1, 8)}
      {[
        ['Pasta', 90],
        ['Tomatoes', 120],
        ['Basil', 5],
      ].map(([item, n]) => (
        <div key={item}>
          {check(item + ' · ' + Number(n) * count + ' g', list.includes(String(item)), (v) =>
            save(v ? [...list, String(item)] : list.filter((t) => t !== item)),
          )}
        </div>
      ))}
      {status(list.length + ' of 3 ingredients ready')}
    </>
  )
}
