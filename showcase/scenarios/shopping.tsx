// Local interactions for shopping scenarios 061–070.
import { useState } from 'react'
import { Progress } from '../../src/primitives'
import { act, alt, choose, field, check, range, note, status, facts, photo, money } from './controls'

export function Case061() {
  const [dest, pick] = useState('Tomorrow · 9–12')
  const [saved, set] = useState(false)
  return (
    <>
      {note('Parcel 48 · 08:15 Dispatched → 12:10 Missed delivery')}
      {saved ? (
        status('Rescheduled · ' + dest)
      ) : (
        <>
          {choose('Delivery option', ['Tomorrow · 9–12', 'Friday · 14–17', 'Collect at North station'], dest, pick)}
          {act('Reschedule delivery', () => set(true))}
        </>
      )}
    </>
  )
}

export function Case062() {
  const [qty, set] = useState(4)
  return (
    <>
      {note('Oak shelf · €25 each')}
      {facts({ Requested: qty, Available: 2, Total: money(qty * 2500) })}
      {qty > 2 ? (
        <>
          {status('Only two shelves left')}
          {act('Accept 2 shelves', () => set(2))}
        </>
      ) : (
        status('Cart updated · €50.00')
      )}
    </>
  )
}

export function Case063() {
  const [place, set] = useState('Home')
  const [saved, save] = useState('Home')
  return (
    <>
      {note('Lunch · 2 bowls · €24')}
      {choose('Address', ['Home', 'Studio'], place, set)}
      {facts({
        Delivery: place === 'Home' ? '12:15' : '12:40',
        Fee: place === 'Home' ? '€2' : '€5',
        Total: place === 'Home' ? '€26' : '€29',
      })}
      {status('Current order · ' + saved)}
      {act('Update address', () => save(place), saved === place)}
    </>
  )
}

export function Case064() {
  const [city, set] = useState('Milan')
  const [street, edit] = useState('Via Nuova')
  const [no, number] = useState('')
  const [manual, enter] = useState(false)
  const [saved, save] = useState(false)
  return saved ? (
    status([street, no, city].join(' · '))
  ) : (
    <>
      {field('City', city, set)}
      {field('Street', street, edit)}
      {manual ? (
        <>
          {field('House number', no, number)}
          {act('Use address', () => save(true), ![street, no, city].every((s) => s.trim()))}
        </>
      ) : (
        <>
          {status('No exact match')}
          {alt('Enter manually', () => enter(true))}
        </>
      )}
    </>
  )
}

export function Case065() {
  const [oat, set] = useState(false)
  const [confirmed, save] = useState(false)
  const total = money(oat ? 480 : 400)
  return (
    <>
      {note('Cappuccino · €4.00')}
      {check('Oat milk · +€0.80', oat, (v) => {
        set(v)
        save(false)
      })}
      {status((confirmed ? 'Confirmed · ' : 'New total · ') + total)}
      {act('Confirm price ' + total, () => save(true), confirmed)}
    </>
  )
}

export function Case066() {
  const [light, set] = useState(true)
  const [wet, rain] = useState(true)
  const items = ['Light runner', 'Rain boot'].filter((_, i) => (!light || i === 0) && (!wet || i === 1))
  return (
    <>
      {check('Under 220 g', light, set)}
      {check('Waterproof', wet, rain)}
      {status(items.join(' · ') || 'No waterproof model weighs less than 220 g.')}
      {!items.length && alt('Remove weight limit', () => set(false))}
    </>
  )
}

export function Case067() {
  const [size, pick] = useState('M')
  const [colour, set] = useState('Navy')
  const available = size !== 'M' || colour !== 'Navy'
  return (
    <>
      {photo(colour === 'Navy' ? 'cover' : 'hebrides')}
      {choose('Size', ['S', 'M', 'L'], size, pick)}
      {status(colour + ' · ' + size + (available ? ' in stock' : ' sold out'))}
      {alt(colour === 'Navy' ? 'Try sand in the same size' : 'Switch to navy', () => set(colour === 'Navy' ? 'Sand' : 'Navy'))}
    </>
  )
}

export function Case068() {
  const [qty, add] = useState(2)
  const [applied, set] = useState(false)
  const total = qty * 1800
  return (
    <>
      {note('SAVE5 · €5 off orders from €50')}
      {facts({ Items: qty, Subtotal: money(total), Total: money(total - (applied ? 500 : 0)) })}
      {total < 5000 ? (
        <>
          {status('Add ' + money(5000 - total) + ' to qualify')}
          {act('Add item · €18', () => add(qty + 1))}
        </>
      ) : applied ? (
        status('Coupon applied')
      ) : (
        act('Apply SAVE5', () => set(true))
      )}
    </>
  )
}

export function Case069() {
  const [date, pick] = useState('2027-01-08')
  const [open, set] = useState(false)
  const first = date === '2027-01-08'
  return (
    <>
      {field(
        'Purchase date',
        date,
        (v) => {
          pick(v)
          set(false)
        },
        'date',
      )}
      {first || date === '2027-01-12' ? (
        <>
          {note(first ? 'Central Station' : 'Market Café')}
          {open
            ? facts({ 'Original receipt': first ? 'R-081' : 'R-122', Date: date, Amount: first ? '€34.50' : '€12.00' })
            : act('Open original receipt', () => set(true))}
        </>
      ) : (
        status('No purchases. Try 8 or 12 January 2027.')
      )}
    </>
  )
}

export function Case070() {
  const [amount, set] = useState(300)
  const [used, redeem] = useState(false)
  return (
    <>
      {note('1,200 points · 300 expire on 31 March')}
      {!used && range('Redeem points', amount, set, 100, 1200, '', 100)}
      <Progress value={(1200 - amount) / 12} aria-label="Remaining balance" />
      {facts({ Discount: money(amount), Remaining: 1200 - amount, 'Expiring soon': Math.max(300 - amount, 0) })}
      {used ? status('Points redeemed') : act('Convert points', () => redeem(true))}
    </>
  )
}
