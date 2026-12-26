// Exercising the same room availability in the field and the timeline, plus controllable reading states.
import * as React from 'react'
import { Button, Column, Text } from '../../src/primitives'
import { DateField, DateRangeField, SnapshotCard, type DateRange } from '../../src/components'
import { Schedule, type ScheduleRange } from '../../src/assemblies'
import { RateComparison } from '../demos/offers'

const occupied = (day: string) => day === '2026-11-14'

export default function OffersBench() {
  const [readAt, setReadAt] = React.useState(() => Date.now())
  const [count, setCount] = React.useState(0)
  const [first, setFirst] = React.useState(false)
  const [day, setDay] = React.useState<string | null>('2026-11-11')
  const [dates, setDates] = React.useState<DateRange | null>({ start: '2026-11-11', end: '2026-11-13' })
  const [selected, setSelected] = React.useState<ScheduleRange | null>(null)
  const finish = React.useRef<(ok: boolean) => void>(() => {})
  return <Column gap="lg" data-primary-region="">
    <SnapshotCard title="Rooms" readAt={first ? undefined : readAt} loading={first}
      missing={first ? undefined : 'Annex unavailable'}
      onRefresh={() => new Promise<void>((resolve, reject) => {
        setCount(c => c + 1)
        finish.current = ok => {
          if (!ok) return reject(new Error('private'))
          setReadAt(t => t + 60_000)
          resolve()
        }
      })}>
      <Text>Three rooms</Text>
    </SnapshotCard>
    <Text>Reads {count}</Text>
    <Button variant="outline" onClick={() => finish.current(false)}>Fail read</Button>
    <Button variant="outline" onClick={() => finish.current(true)}>Finish read</Button>
    <Button variant="outline" onClick={() => setFirst(!first)}>First load</Button>
    <RateComparison />
    <DateField aria-label="Day" value={day} onChange={setDay} isUnavailable={occupied}
      picks={[{ value: '2026-11-14', label: 'Unavailable day' }]} />
    <DateRangeField aria-label="Stay" value={dates} onChange={setDates} rangeUnit="nights" isUnavailable={occupied}
      picks={[{ start: '2026-11-12', end: '2026-11-15', label: 'Blocked stay' },
        { start: '2026-11-13', end: '2026-11-14', label: 'One night' }]} />
    <DateRangeField aria-label="Work days" value={dates} onChange={setDates} isUnavailable={occupied} />
    <Text>{dates?.start} / {dates?.end}</Text>
    <div className="h-96 min-w-0">
      <Schedule aria-label="Rooms by night" views={['timeline']} defaultView="timeline" defaultDate="2026-11-11"
        timelineDays={7} today="2026-11-11" rows={[{ id: 'a', label: 'Arno' }, { id: 'b', label: 'Boboli' }]}
        events={[{ id: 'book', title: 'Booking', start: '2026-11-14', row: 'a' }]}
        isUnavailable={(day, row) => row === 'a' && occupied(day)} rangeUnit="nights"
        range={selected} onRangeSelect={setSelected} onRangeCancel={() => setSelected(null)} />
    </div>
    <Text>{selected ? [selected.row, selected.start, selected.end].join('/') : 'No selection'}</Text>
  </Column>
}
