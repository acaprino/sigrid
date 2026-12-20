// Local interactions for access scenarios 001–010.
import { useState } from 'react'
import { isEmailAddress } from '../../src/internal/email'
import { Column, Cluster } from '../../src/primitives'
import { act, alt, destructive, choose, field, area, check, toggle, range, note, status, facts } from './controls'

export function Case001() {
  const [step, set] = useState(0)
  const [code, type] = useState('')
  return (
    <>
      {facts({ Account: 'lee@example.test', Destination: 'Trip notes' })}
      {step === 0 ? (
        <>
          {status('Your code expired.')}
          {act('Send a new code', () => set(1))}
        </>
      ) : step === 1 ? (
        <>
          {note('Sample inbox · 305812')}
          {field(
            'Demo code',
            code,
            (v) => type(v.replace(/\D/g, '').slice(0, 6)),
            'text',
            code.length === 6 && code !== '305812' ? 'Check the sample code' : undefined,
          )}
          {act('Continue to Trip notes', () => set(2), code !== '305812')}
        </>
      ) : (
        status('Trip notes reopened for Lee.')
      )}
    </>
  )
}

export function Case002() {
  const [stage, set] = useState(0)
  return (
    <>
      {note('Recovery for sam@example.test')}
      {stage === 0 ? (
        <>
          {status('This reset link has expired.')}
          {act('Request another link', () => set(1))}
        </>
      ) : stage === 1 ? (
        <>
          {status('Replacement sent to sam@example.test')}
          {act('Open sample link', () => set(2))}
        </>
      ) : (
        status('Link verified. You can now update your password.')
      )}
    </>
  )
}

export function Case003() {
  const [draft, edit] = useState('Blue hour at the pier')
  const [locked, lock] = useState(false)
  return locked ? (
    <>
      {status('Session expired. Your draft is safe.')}
      {act('Sign back in', () => lock(false))}
    </>
  ) : (
    <>
      {note('Private journal · Entry 7')}
      {area('Draft', draft, edit)}
      {alt('Expire session', () => lock(true))}
    </>
  )
}

export function Case004() {
  const [method, set] = useState(false)
  const [email, edit] = useState('pat@example.test')
  const [done, finish] = useState(false)
  return done ? (
    status(method ? 'Sign-in link prepared for ' + email : 'Signed in as ' + email)
  ) : (
    <>
      {field('Email address', email, edit, 'email', !isEmailAddress(email) ? 'Enter a valid email address.' : undefined)}
      {note(method ? 'No password needed.' : 'Sample password · ••••••••')}
      {alt(method ? 'Use a password' : 'Use an email link', () => set(!method))}
      {act(method ? 'Prepare sign-in link' : 'Use demo password', () => finish(true), !isEmailAddress(email))}
    </>
  )
}

export function Case005() {
  const [joined, join] = useState(false)
  const [team, select] = useState('Studio North')
  return (
    <>
      {!joined && choose('Invitation', ['Studio North', 'Archive Lab'], team, select)}
      {facts({ Workspace: team, Invited: 'lea@example.test', Role: team === 'Studio North' ? 'Editor' : 'Viewer' })}
      {joined ? status('Joined ' + team) : act('Accept invitation', () => join(true))}
    </>
  )
}

export function Case006() {
  const [name, edit] = useState('Andrea')
  const [email, set] = useState('andrea@example.test')
  const [sent, done] = useState(false)
  const exists = email.trim().toLowerCase() === 'andrea@example.test'
  return sent ? (
    <>
      {status(exists ? 'Account recovery started' : 'Account draft created')}
      {facts({ Name: name, Email: email })}
    </>
  ) : (
    <>
      {field('Name', name, edit)}
      {field(
        'Email',
        email,
        set,
        'email',
        !isEmailAddress(email) ? 'Enter a valid email address.' : exists ? 'An account already uses this address.' : undefined,
      )}
      {act(exists ? 'Recover existing account' : 'Create account', () => done(true), !name.trim() || !isEmailAddress(email))}
    </>
  )
}

export function Case007() {
  const [country, set] = useState('Italy')
  const [number, edit] = useState('3205550100')
  const [region, update] = useState('')
  const [done, finish] = useState(false)
  const us = country === 'United States'
  const prefix = us ? '+1' : country === 'Italy' ? '+39' : '+44'
  return done ? (
    status([country, us ? region : '', prefix, number].join(' '))
  ) : (
    <>
      {choose('Country', ['Italy', 'United Kingdom', 'United States'], country, set)}
      {field('Phone · ' + prefix, number, edit, 'tel')}
      {us && field('State (required)', region, update)}
      {act('Save details', () => finish(true), !number.trim() || (us && !region.trim()))}
    </>
  )
}

export function Case008() {
  const [current, set] = useState('hebrides')
  const [draft, edit] = useState(false)
  const [zoom, resize] = useState(120)
  const [scale, save] = useState(100)
  function preview(image: string, value: number) {
    return (
      <div className="size-24 overflow-hidden rounded-full">
        <img
          src={'photos/' + image + '.jpg'}
          alt={image}
          className="size-full object-cover"
          style={{ transform: 'scale(' + value / 100 + ')' }}
        />
      </div>
    )
  }
  return (
    <>
      <Cluster gap="lg">
        <Column gap="xs">
          {note('Current')}
          {preview(current, scale)}
        </Column>
        {draft && (
          <Column gap="xs">
            {note('Proposed')}
            {preview(current === 'hebrides' ? 'faroe' : 'hebrides', zoom)}
          </Column>
        )}
      </Cluster>
      {draft ? (
        <>
          {range('Crop zoom', zoom, resize, 100, 200, '%')}
          {alt('Cancel crop', () => edit(false))}
          {act('Use new picture', () => {
            set(current === 'hebrides' ? 'faroe' : 'hebrides')
            save(zoom)
            edit(false)
          })}
        </>
      ) : (
        act('Choose another photo', () => {
          edit(true)
          resize(120)
        })
      )}
    </>
  )
}

export function Case009() {
  const [visitor, set] = useState(false)
  const [city, show] = useState(true)
  return (
    <>
      {toggle('View as visitor', visitor, set)}
      {!visitor && check('Share my city', city, show)}
      {facts({ Profile: 'Alba', ...(!visitor || city ? { City: 'Turin' } : {}), ...(!visitor ? { Email: 'alba@example.test' } : {}) })}
      {status(visitor ? 'Public preview' : 'Private profile')}
    </>
  )
}

export function Case010() {
  const [deleted, set] = useState(false)
  return deleted ? (
    status('Demo account removed. Receipts retained for accounting only.')
  ) : (
    <>
      {facts({ Removed: 'Profile and drafts', Retained: 'Billing receipts' })}
      {note('This affects only the sample account.')}
      {destructive('Confirm deletion', () => set(true))}
    </>
  )
}
