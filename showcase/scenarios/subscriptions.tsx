// Local interactions for subscriptions scenarios 081–090.
import { useState } from 'react'
import { act, alt, choose, field, toggle, note, status, facts, dateAfter, money } from './controls'

export function Case081() {
  const [account, set] = useState('Original account')
  const [result, show] = useState('')
  return (
    <>
      {choose('Store account', ['Original account', 'Different account', 'Empty account'], account, (v) => {
        set(v)
        show('')
      })}
      {act('Restore purchases', () =>
        show(
          account === 'Original account'
            ? 'Reading Plus restored'
            : account === 'Different account'
              ? 'Sign in to the original store account'
              : 'No purchases on this account',
        ),
      )}
      {status(result)}
    </>
  )
}

export function Case082() {
  const [stage, set] = useState(0)
  return (
    <>
      {facts({ Plan: 'Reader Plus', 'Last day of access': '31 March 2027' })}
      {stage === 0 ? (
        alt('Cancel subscription', () => set(1))
      ) : stage === 1 ? (
        <>
          {note('No further charges. Your saved reading list remains.')}
          {alt('Keep plan', () => set(0))}
          {act('Confirm cancellation', () => set(2))}
        </>
      ) : (
        status('Cancelled · Read through 31 March 2027')
      )}
    </>
  )
}

export function Case083() {
  const [start, set] = useState('2027-01-28')
  const [active, begin] = useState(false)
  return (
    <>
      {!active && field('Trial starts', start, set, 'date')}
      {start && facts({ Start: start + ' · Free', Reminder: dateAfter(start, 5), 'First charge': dateAfter(start, 7) + ' · €9.99' })}
      {active ? status('Trial active · Cancel before the first charge') : act('Start sample trial', () => begin(true), !start)}
    </>
  )
}

export function Case084() {
  const [plan, set] = useState('Basic')
  const [confirm, save] = useState(false)
  const limit = plan === 'Basic' ? 5 : 10
  return (
    <>
      {note('Current storage · 12 GB')}
      {!confirm && choose('Smaller plan', ['Basic', 'Standard'], plan, set)}
      {facts({ Limit: limit + ' GB', 'Over limit': 12 - limit + ' GB', 'Existing files': 'Readable', 'New uploads': 'Paused' })}
      {confirm ? status(plan + ' selected · No files deleted') : act('Confirm downgrade', () => save(true))}
    </>
  )
}

export function Case085() {
  const [free, set] = useState(false)
  const [title, open] = useState('')
  return (
    <>
      {status(free ? 'Free library' : 'Trial library')}
      {!free &&
        act('End trial', () => {
          set(true)
          open('')
        })}
      {alt('Read · Island guide', () => open('Island guide · The ferry leaves at dawn.'))}
      {alt('Read · Coastal atlas', () => open('Coastal atlas · Pro reference'), free)}
      {free && note('Coastal atlas needs a paid plan.')}
      {note(title)}
    </>
  )
}

export function Case086() {
  const [date, set] = useState('2027-05-01')
  const [paused, pause] = useState(false)
  return (
    <>
      {note('Current renewal · 1 April 2027')}
      {!paused && field('Resume on', date, set, 'date')}
      {status(date > '2027-04-01' ? 'Next charge · €8 on ' + date : 'Choose a later date')}
      {paused ? note('Renewals paused until ' + date) : act('Pause renewal', () => pause(true), date <= '2027-04-01')}
    </>
  )
}

export function Case087() {
  const [annual, set] = useState(false)
  const [tier, pick] = useState('Solo')
  const cost = tier === 'Solo' ? 900 : 1500
  return (
    <>
      {choose('Plan', ['Solo', 'Team'], tier, pick)}
      {toggle('Compare per month', annual, set)}
      {facts({
        'Monthly plan': money(annual ? cost : cost * 12),
        'Annual plan': money(annual ? Math.round((cost * 10) / 12) : cost * 10),
      })}
      {status((annual ? 'Monthly equivalent' : 'Yearly cost') + ' · Save ' + money(cost * 2) + ' per year')}
    </>
  )
}

export function Case088() {
  const [open, set] = useState(false)
  const [auto, change] = useState(true)
  return (
    <>
      {status(auto ? 'Pro renews · €24 on 10 May' : 'Renewal off · Access until 10 May')}
      {open ? (
        <>
          {facts({ Plan: 'Pro', Price: '€24', Due: '10 May' })}
          {toggle('Automatic renewal', auto, change)}
          {alt('Return to alerts', () => set(false))}
        </>
      ) : (
        act('Manage this renewal', () => set(true))
      )}
    </>
  )
}

export function Case089() {
  const [tier, set] = useState('Monthly')
  const [active, restore] = useState(false)
  return (
    <>
      {note('Previous monthly rate · €7')}
      {!active && choose('New billing', ['Monthly', 'Annual'], tier, set)}
      {facts({ Rate: tier === 'Monthly' ? '€9 per month' : '€90 per year', Retained: '12 lists and 48 notes' })}
      {active ? status('Plan reactivated · All lists restored') : act('Accept rate and restart', () => restore(true))}
    </>
  )
}

export function Case090() {
  const [stage, set] = useState(0)
  return (
    <>
      {note('Travel report · 4 pages')}
      {stage === 0 ? (
        act('Export high-resolution PDF', () => set(1))
      ) : stage === 1 ? (
        <>
          {status('Full resolution requires Pro. Standard export is included.')}
          {act('Export standard PDF for free', () => set(2))}
          {alt('Back to report', () => set(0))}
        </>
      ) : (
        status('Standard PDF prepared · 4 pages · €0')
      )}
    </>
  )
}
