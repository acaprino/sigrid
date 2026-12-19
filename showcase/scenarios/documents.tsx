// Local interactions for documents scenarios 041–050.
import { useState } from 'react'
import { Column, Progress } from '../../src/primitives'
import { act, alt, choose, field, check, toggle, range, note, status, facts, photo } from './controls'

export function Case041() {
  const [page, set] = useState('Page 2')
  const [scan, fix] = useState(false)
  const [ocr, edit] = useState('TotaI €4B')
  const [saved, save] = useState(false)
  return saved ? (
    <>
      {status('3 pages exported')}
      {facts({ 'Page 1': 'Cover', 'Page 2': ocr, 'Page 3': 'Signature' })}
    </>
  ) : (
    <>
      {choose('Document', ['Page 1', 'Page 2', 'Page 3'], page, set)}
      {page === 'Page 2' ? (
        <>
          {note(scan ? 'Clear scan · Page 2' : 'Blurred total on page 2')}
          {alt('Rescan page 2', () => {
            fix(true)
            edit('Total €48')
          })}
          {field('Recognized text', ocr, edit)}
        </>
      ) : (
        note(page === 'Page 1' ? 'Original cover' : 'Original signature')
      )}
      {act('Export reviewed pages', () => save(true), !scan || !ocr.trim())}
    </>
  )
}

export function Case042() {
  const [renamed, set] = useState(false)
  const [ready, retry] = useState(false)
  return (
    <>
      {facts({
        'Plan.pdf': 'Imported',
        'Plan (copy)': renamed ? 'Saved as Plan 2.pdf' : 'Duplicate',
        'Notes.pdf': ready ? 'Imported' : 'Interrupted',
      })}
      {!renamed && alt('Keep both files', () => set(true))}
      {!ready && act('Retry Notes.pdf only', () => retry(true))}
      {ready && renamed && status('3 files imported · no duplicates')}
    </>
  )
}

export function Case043() {
  const [date, set] = useState(false)
  const [price, update] = useState(false)
  const [saved, save] = useState(false)
  return (
    <>
      {note('Original · 12 May · €240')}
      {!saved && (
        <>
          {check('Use revised date · 14 May', date, set)}
          {check('Use revised fee · €270', price, update)}
        </>
      )}
      {status((saved ? 'Merged' : 'Preview') + ' · ' + (date ? '14 May' : '12 May') + ' · ' + (price ? '€270' : '€240'))}
      {!saved && act('Merge selected revisions', () => save(true))}
    </>
  )
}

export function Case044() {
  const [format, set] = useState('PDF')
  const [dest, pick] = useState('Drive')
  const [stage, go] = useState(0)
  return stage === 0 ? (
    <>
      {choose('Format', ['PDF', 'DOCX', 'TXT'], format, set)}
      {choose('Destination', ['Drive', 'Downloads'], dest, pick)}
      {act('Start export', () => go(1))}
    </>
  ) : (
    <>
      {facts({ Format: format, Destination: dest })}
      <Progress value={stage === 1 ? 60 : 100} aria-label="Export progress" />
      {stage === 1 ? (
        <>
          {status('Interrupted at 60%')}
          {act('Resume export', () => go(2))}
        </>
      ) : (
        status('Manuscript.' + format.toLowerCase() + ' saved to ' + dest)
      )}
    </>
  )
}

export function Case045() {
  const [a, set] = useState(true)
  const [b, take] = useState(true)
  const [phase, go] = useState(0)
  return phase === 2 ? (
    <>
      {status('Moved to Archive · ' + [a ? 'Map 2.pdf' : '', b ? 'Notes.txt' : ''].filter(Boolean).join(', '))}
      {alt('Undo move', () => go(0))}
    </>
  ) : phase === 1 ? (
    <>
      {status('Archive already contains Map.pdf')}
      {act('Rename to Map 2.pdf and move', () => go(2))}
    </>
  ) : (
    <>
      {note('Inbox')}
      {check('Map.pdf', a, set)}
      {check('Notes.txt', b, take)}
      {act('Move to Archive', () => go(a ? 1 : 2), !a && !b)}
    </>
  )
}

export function Case046() {
  const [digits, set] = useState('')
  const [ok, verify] = useState(false)
  return (
    <>
      {note('Sample card · 49 18 42')}
      {facts({ Recognized: '49 1? 42', Preview: '49 1' + digits + ' 42' })}
      {ok ? (
        status('Number verified · 491' + digits + '42')
      ) : (
        <>
          {field('Uncertain digit', digits, (v) => set(v.replace(/\D/g, '').slice(-1)))}
          {act('Verify digit', () => verify(true), digits !== '8')}
        </>
      )}
    </>
  )
}

export function Case047() {
  const [scale, set] = useState(125)
  const [shot, take] = useState(125)
  return (
    <>
      <div className="overflow-hidden rounded-md">
        <div style={{ transform: 'scale(' + scale / 100 + ')' }}>{photo('lofoten')}</div>
      </div>
      {range('Zoom', scale, set, 75, 150, '%')}
      {status(shot > 100 ? 'Edges clipped. Zoom out and retake.' : 'All edges visible')}
      {act('Retake photo', () => take(scale))}
    </>
  )
}

export function Case048() {
  const [manual, set] = useState(false)
  const [q, edit] = useState('')
  const [result, pick] = useState('')
  const items = ['Sea cliff', 'Coastal arch', 'Harbour', 'Bridge']
  return (
    <>
      {photo('faroe')}
      {toggle('Search manually', manual, set)}
      {manual && field('Object name', q, edit)}
      {(manual ? items.filter((s) => s.toLowerCase().includes(q.toLowerCase())) : items.slice(0, 2)).map((s) => (
        <div key={s}>{alt(s, () => pick(s))}</div>
      ))}
      {status(result ? 'Identified · ' + result : 'Select a match')}
    </>
  )
}

export function Case049() {
  const [changed, set] = useState(false)
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Column gap="xs">
          {note('Front · Island pass')}
          {photo('hebrides')}
        </Column>
        <Column gap="xs">
          {note('Back · ' + (changed ? 'Tide chart' : 'Wrong pass'))}
          {photo(changed ? 'faroe' : 'cover')}
        </Column>
      </div>
      {changed ? status('Both sides verified. Front unchanged.') : act('Replace back only', () => set(true))}
    </>
  )
}

export function Case050() {
  const [email, set] = useState('lea@example.test')
  const [phone, pick] = useState('555 0108')
  const [merged, save] = useState(false)
  return (
    <>
      {note('Lea Rossi · 2 records')}
      {merged ? (
        <>
          {status('One contact saved')}
          {facts({ Email: email, Phone: phone })}
        </>
      ) : (
        <>
          {choose('Email', ['lea@example.test', 'lr@example.test'], email, set)}
          {choose('Phone', ['555 0108', '555 0162'], phone, pick)}
          {act('Merge contacts', () => save(true))}
        </>
      )}
    </>
  )
}
