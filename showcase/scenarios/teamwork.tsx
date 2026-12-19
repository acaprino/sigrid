// Local interactions for teamwork scenarios 051–060.
import { useState } from 'react'
import { act, alt, choose, area, check, toggle, note, status, facts, reorder } from './controls'

export function Case051() {
  const [who, pick] = useState('Team')
  const [level, role] = useState('View')
  const [state, set] = useState(0)
  const [test, verify] = useState('')
  return (
    <>
      {state === 0 ? (
        <>
          {choose('Audience', ['Team', 'Guests'], who, pick)}
          {choose('Access', ['View', 'Edit'], level, role)}
          {act('Create link', () => set(1))}
        </>
      ) : (
        <>
          {facts({ Audience: who, Permission: state === 2 ? 'None' : level })}
          {state === 1 &&
            act('Revoke link', () => {
              set(2)
              verify('')
            })}
          {alt('Test link', () => verify(state === 2 ? 'Access denied' : who + ' can ' + level.toLowerCase()))}
          {status(test)}
        </>
      )}
    </>
  )
}

export function Case052() {
  const [time, set] = useState('10:00')
  const [saved, save] = useState(false)
  return (
    <>
      {facts({ 'Mon 4': '10:00', 'Mon 11': saved ? time : '10:00 · Conflict', 'Mon 18': '10:00' })}
      {saved ? (
        status('Only Monday 11 changed')
      ) : (
        <>
          {choose('New time on Monday 11', ['10:00', '11:30', '14:00'], time, set)}
          {act('Move this occurrence', () => save(true), time === '10:00')}
        </>
      )}
    </>
  )
}

export function Case053() {
  const [owner, pick] = useState('Unassigned')
  const [stage, set] = useState('Backlog')
  const [warn, show] = useState(false)
  return (
    <>
      {facts({ Card: 'Design review', Column: stage })}
      {choose('Owner', ['Unassigned', 'Aya', 'Lee'], owner, (v) => {
        pick(v)
        show(false)
        if (v === 'Unassigned') set('Backlog')
      })}
      {warn && status('Assign an owner before moving this card.')}
      {act('Move to In progress', () => (owner === 'Unassigned' ? show(true) : set('In progress')), stage === 'In progress')}
    </>
  )
}

export function Case054() {
  const [draft, edit] = useState('See you at noon')
  const [queued, set] = useState(false)
  const [online, connect] = useState(false)
  const [sent, send] = useState(false)
  return (
    <>
      {toggle('Online', online, (v) => {
        connect(v)
        if (v && queued) send(true)
      })}
      {!queued && !sent ? area('Message', draft, edit) : note(draft)}
      {status(sent ? 'Delivered · 1 message' : queued ? 'Queued offline' : 'Draft')}
      {act(
        sent ? 'Retry same message' : queued ? 'Retry delivery' : 'Send message',
        () => (online ? send(true) : set(true)),
        !draft.trim(),
      )}
    </>
  )
}

export function Case055() {
  const [next, pick] = useState('09:00')
  const [saved, set] = useState(false)
  return (
    <>
      {facts({ Rule: 'Every Friday at 09:00', Next: saved ? next : '09:00', 'Following Friday': '09:00' })}
      {!saved && choose('Snooze until', ['09:00', '10:00', '14:00'], next, pick)}
      {saved ? status('Only the next reminder changed') : act('Snooze once', () => set(true), next === '09:00')}
    </>
  )
}

export function Case056() {
  const [input, set] = useState('Tickets\nCheck dates\nPack')
  const [saved, save] = useState(false)
  const lines = input
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return saved ? (
    <>
      {status(lines.length + ' tasks saved')}
      {note(lines.join(' → '))}
    </>
  ) : (
    <>
      {area('One task per line', input, set)}
      {reorder(lines, (v) => set(v.join('\n')))}
      {act('Save tasks', () => save(true), !lines.length)}
    </>
  )
}

export function Case057() {
  const [owner, set] = useState('You')
  const [left, leave] = useState(false)
  return (
    <>
      {facts({ Owner: owner, Administrators: left ? 1 : owner === 'You' ? 1 : 2 })}
      {owner === 'You' && note('Appoint a new owner before leaving.')}
      {!left && choose('Transfer ownership', ['You', 'Ana', 'Lee'], owner, set)}
      {left
        ? status('You left the team. ' + owner + ' remains an administrator.')
        : act('Leave group', () => leave(true), owner === 'You')}
    </>
  )
}

export function Case058() {
  const [stage, set] = useState(0)
  return (
    <>
      {note('Private community · Local runners')}
      {status(['Invitation required', 'Pending approval', 'Request withdrawn'][stage])}
      {stage === 1 ? alt('Withdraw request', () => set(2)) : act('Request access', () => set(1))}
    </>
  )
}

export function Case059() {
  const [active, set] = useState('Home')
  const [updated, change] = useState(true)
  return (
    <>
      {choose('Preview screen', ['Home', 'Library'], active, set)}
      {status(updated ? 'Proposed version' : 'Original restored')}
      {active === 'Home'
        ? facts({ Welcome: 'Lea', Layout: updated ? 'Today and next task' : 'Inbox' })
        : facts({ Collections: updated ? 'Grid' : 'List', Books: 12 })}
      {alt(updated ? 'Restore previous version' : 'Review proposal', () => change(!updated))}
    </>
  )
}

export function Case060() {
  const [include, set] = useState(false)
  const [text, edit] = useState('Export stopped on page 2')
  const [sent, send] = useState(false)
  return (
    <>
      {!sent && (
        <>
          {area('Support message', text, edit)}
          {check('Attach diagnostics', include, set)}
        </>
      )}
      {note('Report preview')}
      {facts({ Message: text, Context: include ? 'Export · E42 · page 2' : 'No diagnostics' })}
      {sent ? status('Sample support request recorded') : act('Confirm report', () => send(true), !text.trim())}
    </>
  )
}
