// Local interactions for trips scenarios 091–100.
import { useState } from 'react'
import { Text, Split, Sparkline } from '../../src/primitives'
import { act, alt, choose, field, toggle, range, note, status, facts, reorder, dayTime, money, SceneMap } from './controls'

export function Case091() {
  const [route, set] = useState(['Station', 'Park', 'Museum'])
  const [prev, save] = useState<string[]>([])
  const stops = ['Origin', 'Station', 'Park', 'Museum']
  const times = [
    [0, 8, 15, 12],
    [8, 0, 9, 13],
    [15, 9, 0, 6],
    [12, 13, 6, 0],
  ]
  const mins = route.reduce((n, r, i) => n + times[stops.indexOf(route[i - 1] ?? 'Origin')]![stops.indexOf(r)]!, 0)
  return (
    <>
      {note('Leave at 09:00')}
      {reorder(route, (v) => {
        save(route)
        set(v)
      })}
      {status('Arrival · ' + dayTime(540 + mins))}
      {alt(
        'Undo last move',
        () => {
          set(prev)
          save([])
        },
        !prev.length,
      )}
    </>
  )
}

export function Case092() {
  const [start, set] = useState('2027-06-11')
  const [end, pick] = useState('2027-06-14')
  const [done, save] = useState(false)
  const nights = (Date.parse(end) - Date.parse(start)) / 86400000
  const bad = start <= '2027-06-12' && end > '2027-06-12'
  return (
    <>
      {!done && (
        <>
          {field('Check in', start, set, 'date')}
          {field('Check out', end, pick, 'date')}
        </>
      )}
      {facts({ Original: '€240', Proposed: nights > 0 ? money(nights * 12000) : 'Select valid dates' })}
      {status(
        done
          ? 'Stay updated · ' + start + ' to ' + end
          : bad
            ? '12 June unavailable'
            : nights > 0
              ? 'Nights available'
              : 'Check the date order',
      )}
      {!done && act('Change dates', () => save(true), bad || !(nights > 0))}
    </>
  )
}

export function Case093() {
  const [delay, set] = useState(0)
  const [late, rebook] = useState(false)
  const wait = (late ? 90 : 25) - delay
  return (
    <>
      {range('Inbound delay', delay, set, 0, 60, ' min', 5)}
      {facts({ Arrival: dayTime(600 + delay), Connection: late ? '11:30' : '10:25' })}
      {status(
        wait >= 15 ? wait + ' minutes to connect' : wait < 0 ? 'Missed by ' + -wait + ' min' : 'Only ' + wait + ' min · 15 needed',
      )}
      {wait < 15 && act('Switch to 11:30', () => rebook(true))}
    </>
  )
}

export function Case094() {
  const [zone, set] = useState('Harbour')
  const [name, pick] = useState('Pier')
  const [list, show] = useState(false)
  const options = zone === 'Harbour' ? ['Pier', 'Beach'] : ['Museum', 'Square']
  return (
    <>
      {choose('District', ['Harbour', 'Centre'], zone, (v) => {
        set(v)
        pick(v === 'Harbour' ? 'Pier' : 'Museum')
      })}
      {toggle('List view', list, show)}
      {list ? choose('Place', options, name, pick) : <SceneMap points={options} selected={name} onPick={pick} />}
      {status(zone + ' · ' + name)}
    </>
  )
}

export function Case095() {
  const [selected, pick] = useState('West gate')
  const [done, save] = useState(false)
  return (
    <>
      {note('Device location off · Station plaza')}
      {!done && <SceneMap points={['West gate', 'Taxi rank', 'East gate']} selected={selected} onPick={pick} />}
      {status((done ? 'Pickup saved · ' : 'Meet at ') + selected)}
      {!done && act('Confirm entrance', () => save(true))}
    </>
  )
}

export function Case096() {
  const [bag, add] = useState(false)
  const [limit, set] = useState(9)
  const [price, cap] = useState(300)
  const flights = [
    { name: 'Via Oslo', hours: 6, cost: 210, fee: 55 },
    { name: 'Via Rome', hours: 8, cost: 170, fee: 35 },
  ].filter((f) => f.hours <= limit && f.cost + (bag ? f.fee : 0) <= price)
  return (
    <>
      {note('12–19 July · Return trip')}
      {toggle('Include checked bag', bag, add)}
      {range('Maximum duration', limit, set, 5, 10, ' h')}
      {range('Price limit', price, cap, 150, 300, ' €', 5)}
      {status(
        flights.map((f) => f.name + ' · ' + f.hours + 'h · €' + (f.cost + (bag ? f.fee : 0))).join(' / ') || 'No matching flights',
      )}
    </>
  )
}

export function Case097() {
  const [second, pick] = useState('10:20 · expired')
  const [booked, set] = useState(false)
  return (
    <>
      {facts({ 'Tokyo → Kyoto': '08:10 · Seat 8A', 'Kyoto → Osaka': second })}
      {!booked && choose('Replacement train', ['10:20 · expired', '10:45 · Seat 4B', '11:00 · Seat 6C'], second, pick)}
      {booked
        ? status('Both legs booked · Seat 8A preserved')
        : act('Confirm both trains', () => set(true), second.includes('expired'))}
    </>
  )
}

export function Case098() {
  const [local, set] = useState(false)
  const events = [
    ['Paris', 780, 60],
    ['London', 750, 0],
    ['New York', 600, -300],
  ] as const
  const sorted = [...events].sort((a, b) => a[1] - b[1] - (local ? 0 : a[2] - b[2]))
  return (
    <>
      {toggle('Sort by local clock only', local, set)}
      {sorted.map(([city, t, offset]) => (
        <Split key={city}>
          <Text>{city}</Text>
          <Text numeric>
            {dayTime(t)} local · {dayTime(t - offset)} UTC
          </Text>
        </Split>
      ))}
      {status(local ? 'Wall-clock order · Check time zones' : 'Chronological order · UTC')}
    </>
  )
}

export function Case099() {
  const [day, set] = useState('Friday')
  const [dist, change] = useState(4)
  const [saved, save] = useState('')
  return (
    <>
      {choose('Day', ['Friday', 'Saturday'], day, set)}
      {range('Distance', dist, change, 1, 6, ' km')}
      {[1, 3, 5]
        .filter((n) => n <= dist)
        .map((n) => {
          const time = dayTime(960 + n * 45 + (day === 'Saturday' ? 20 : 0))
          return <div key={n}>{alt('Save ' + time + ' · ' + n + ' km', () => save(day + ' · ' + time))}</div>
        })}
      {status(saved ? 'Saved showing · ' + saved : 'No showing saved')}
    </>
  )
}

export function Case100() {
  const [offline, set] = useState(true)
  const [hour, pick] = useState(12)
  const temps = offline ? [15, 16, 19, 21, 19, 17] : [16, 18, 20, 23, 21, 18]
  return (
    <>
      {toggle('Offline', offline, set)}
      {status(offline ? 'Cached · Last updated 08:00' : 'Live · Last updated 11:45')}
      <Sparkline label="Hourly temperatures" values={temps} height={70} />
      {range('Hour', hour, pick, 10, 15)}
      {facts({ Time: dayTime(hour * 60), Forecast: temps[hour - 10] + '°C' })}
    </>
  )
}
