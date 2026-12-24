// Pull-to-refresh outcomes on an isolated, scrollable list. A retry resolves on the next pull.
import * as React from 'react'
import { Disclosure } from '../../src/components'
import { Icon } from '../../src/icons'
import { Button, Cluster, Column, Heading, ScrollArea, Slider, Text } from '../../src/primitives'

export default function ScrollAreaBench() {
  const [calls, setCalls] = React.useState(0)
  const [zoom, setZoom] = React.useState(50)
  function refresh() {
    setCalls(n => n + 1)
    if (calls === 0) throw new Error('Offline')
    if (calls === 1) return Promise.reject(new Error('Timeout'))
    return Promise.resolve()
  }
  return (
    <Column gap="md">
      <Heading level={1}>Refresh files</Heading>
      <Text>Requests {calls}</Text>
      <ScrollArea aria-label="Files" bounded onRefresh={refresh}>
        <Column gap="md">
          <Slider aria-label="Zoom" min={0} max={100} value={zoom} onValueChange={setZoom} valueBubble />
          {Array.from({ length: 32 }, (_, i) => <Text key={i}>Report {i + 1}</Text>)}
          <Button variant="outline">Open the archive</Button>
          <Text>End of the list</Text>
        </Column>
      </ScrollArea>
      {/* A small pad: quiet controls that reach out of the line of the text meet the edge that clips them. */}
      <ScrollArea aria-label="Tight list" pad="md">
        <Column gap="sm">
          <Text>Three files</Text>
          <Cluster><Button variant="ghost" edge="start">Show all</Button></Cluster>
          <Cluster><Button variant="ghost" size="sm" edge="start" actionDisplay="both" icon={<Icon name="undo" />}>Undo the move</Button></Cluster>
          <Disclosure label="Details"><Text>Moved today</Text></Disclosure>
        </Column>
      </ScrollArea>
    </Column>
  )
}
