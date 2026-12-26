// Standalone host data for the comparison, also used as the body of a reading.
import * as React from 'react'
import { ComparisonList, SnapshotCard } from '../../src/components'
import { Button, Column, Text } from '../../src/primitives'
import { Row, Section } from '../parts'

export function RateComparison() {
  return <ComparisonList label="One night for two" sides={['Guest pays', 'Hotel receives']} rows={[
    { id: 'direct', label: 'Direct', detail: 'Breakfast included', values: ['€140', '€140'] },
    { id: 'channel', label: 'Travel agency', values: ['€150', '€127.50'], difference: { text: 'Hotel receives €12.50 less', tone: 'warning' } },
    { id: 'member', label: 'Member rate', values: ['€132', null], difference: { text: 'Guest saves €8', tone: 'good' } },
  ]} />
}

export function Offers({ snapshot }: { snapshot?: boolean }) {
  const [reading, setReading] = React.useState(() => ({ at: Date.now(), rooms: 3 }))
  const [offline, setOffline] = React.useState(false)
  const [incomplete, setIncomplete] = React.useState(false)
  if (!snapshot) return (
    <Section id="comparison-list" title="ComparisonList" note="Each offer keeps its amounts and the difference in words. Narrow the panel to see the column names beside the values.">
      <Row label="Room rates"><div className="w-full min-w-0"><RateComparison /></div></Row>
    </Section>
  )
  return (
    <Section id="snapshot-card" title="SnapshotCard" note="Refresh the reading. Simulate a failed request to keep the previous count and its time.">
      <Row label="Hotel inventory">
        <Column gap="sm">
          <SnapshotCard title="Available tonight" readAt={reading.at}
            missing={incomplete ? 'The annex has not reported its inventory.' : undefined}
            onRefresh={async () => {
              await new Promise(resolve => setTimeout(resolve, 750))
              if (offline) throw Error()
              setReading({ at: Date.now(), rooms: reading.rooms === 3 ? 2 : 3 })
            }}>
            <Text>{reading.rooms} double rooms</Text>
          </SnapshotCard>
          <Button variant="outline" aria-pressed={offline} onClick={() => setOffline(!offline)}>Simulate offline</Button>
          <Button variant="outline" aria-pressed={incomplete} onClick={() => setIncomplete(!incomplete)}>Incomplete inventory</Button>
        </Column>
      </Row>
    </Section>
  )
}
