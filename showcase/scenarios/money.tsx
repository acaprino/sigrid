// Local interactions for money scenarios 071–080.
import { useState } from 'react'
import { isEmailAddress } from '../../src/internal/email'
import { Progress, Sparkline } from '../../src/primitives'
import { act, alt, choose, field, area, check, range, note, status, facts, money } from './controls'

export function Case071() {
  const [state, set] = useState('Unknown')
  const [result, pick] = useState('Failed')
  return (
    <>
      {facts({ Order: 'A-42 · €36', Status: state, Charges: state === 'Paid' ? 1 : 0 })}
      {state === 'Unknown' || state === 'Pending' ? (
        <>
          {choose('Simulated bank response', ['Failed', 'Pending', 'Paid'], result, pick)}
          {act('Check charge status', () => set(result))}
        </>
      ) : state === 'Failed' ? (
        act('Retry once', () => set('Paid'))
      ) : (
        status('Payment received · no retry needed')
      )}
    </>
  )
}

export function Case072() {
  const [method, set] = useState('Card ending 0120')
  const [renew, change] = useState(false)
  const [saved, save] = useState(false)
  return saved ? (
    facts({ Payment: method, Renewals: renew ? method : 'Unchanged' })
  ) : (
    <>
      {note('Previous card expired')}
      {choose('Pay with', ['Card ending 0120', 'Card ending 0192'], method, set)}
      {check('Also update renewals', renew, change)}
      {act('Replace payment method', () => save(true))}
    </>
  )
}

export function Case073() {
  const [fare, set] = useState('10.00')
  const [meal, edit] = useState('15.00')
  const [done, save] = useState(false)
  const cents = (s: string) => (/^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : NaN)
  const rest = 2501 - cents(fare) - cents(meal)
  return done ? (
    status('Allocated €25.01 · ' + fare + ' + ' + meal)
  ) : (
    <>
      {note('Receipt · €25.01')}
      {field('Travel', fare, set, 'number')}
      {field('Meals', meal, edit, 'number')}
      {status(Number.isFinite(rest) ? 'Remaining · ' + money(rest) : 'Enter non-negative amounts with up to two decimals')}
      {alt('Balance meals', () => edit(((2501 - cents(fare)) / 100).toFixed(2)), !(cents(fare) <= 2501))}
      {act('Save split', () => save(true), rest !== 0)}
    </>
  )
}

export function Case074() {
  const [delta, set] = useState(0)
  const [saved, save] = useState(false)
  return (
    <>
      {!saved && range('Transfer to food', delta, set, 0, 350, ' €', 10)}
      <Progress value={(350 - delta) / 8} aria-label="Transport share" />
      {facts({ Transport: money((350 - delta) * 100), Food: money((450 + delta) * 100), Total: '€800.00' })}
      {saved ? status('Budget saved') : act('Apply transfer', () => save(true), !delta)}
    </>
  )
}

export function Case075() {
  const [week, pick] = useState('Week 1')
  const [detail, show] = useState(false)
  const peak = week === 'Week 1' ? 87 : 112
  return (
    <>
      {detail ? (
        <>
          {status(week + ' · ' + peak + ' trades')}
          {facts({ Retail: peak - 51, Institutional: 51 })}
          {alt('Return to chart', () => show(false))}
        </>
      ) : (
        <>
          {choose('Period', ['Week 1', 'Week 2'], week, pick)}
          <Sparkline values={[12, 18, 14, peak, 19, 10, 16]} label="Daily trades" height={72} />
          {act('Inspect peak · ' + peak, () => show(true))}
        </>
      )}
    </>
  )
}

export function Case076() {
  const [hold, set] = useState(true)
  const [posted, post] = useState(false)
  const total = posted ? 42500 : 50000
  return (
    <>
      {facts({ Balance: money(total), Pending: money(hold ? 7500 : 0), Available: money(total - (hold ? 7500 : 0)) })}
      {hold ? (
        <>
          {act('Settle €75 hold', () => {
            set(false)
            post(true)
          })}
          {alt('Release hold', () => set(false))}
        </>
      ) : (
        status(posted ? 'Payment settled' : 'Reservation released')
      )}
    </>
  )
}

export function Case077() {
  const [pack, pick] = useState('100')
  const [paid, buy] = useState(false)
  const cost = pack === '100' ? 900 : 3500
  return (
    <>
      {!paid && choose('Credits', ['100', '500'], pack, pick)}
      {facts({ 'Unit price': money(cost / Number(pack)), Total: money(cost), Balance: 20 + (paid ? Number(pack) : 0) })}
      {paid ? status('Credits added') : act('Buy sample bundle', () => buy(true))}
    </>
  )
}

export function Case078() {
  const [text, edit] = useState('Draw a lighthouse')
  const [stage, set] = useState(0)
  return (
    <>
      {stage === 0 ? (
        <>
          {status('0 credits · Resets tomorrow at 09:00')}
          {area('Pending job', text, edit)}
          {act('Save unfinished job', () => set(1), !text.trim())}
        </>
      ) : (
        <>
          {note(text)}
          {stage === 1
            ? act('Simulate daily reset', () => set(2))
            : stage === 2
              ? act('Resume saved job', () => set(3))
              : status('Job resumed · 9 credits left')}
        </>
      )}
    </>
  )
}

export function Case079() {
  const [email, edit] = useState('jo@example.test')
  const [date, pick] = useState('2027-03-05')
  const [step, set] = useState(0)
  return !step ? (
    <>
      {field('Recipient', email, edit, 'email', !isEmailAddress(email) ? 'Enter a valid email address.' : undefined)}
      {field('Delivery date', date, pick, 'date')}
      {act('Review gift', () => set(1), !isEmailAddress(email) || !date)}
    </>
  ) : (
    <>
      {facts({ To: email, Delivery: date })}
      {step === 1 ? (
        <>
          {alt('Edit gift', () => set(0))}
          {act('Confirm gift', () => set(2))}
        </>
      ) : (
        status('Gift scheduled locally')
      )}
    </>
  )
}

export function Case080() {
  const [invited, set] = useState(true)
  const [assigned, add] = useState(false)
  return (
    <>
      {facts({
        Seats: 4,
        Occupied: 3 + Number(assigned),
        Pending: Number(invited),
        Available: 1 - Number(invited) - Number(assigned),
      })}
      {invited
        ? alt('Revoke pending invitation', () => set(false))
        : assigned
          ? status('Alex joined the family plan')
          : act('Assign seat to Alex', () => add(true))}
    </>
  )
}
