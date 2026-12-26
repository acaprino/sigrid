// The same checkout at different levels of detail. Download the notation even while exploring the graph.
import * as React from 'react'
import { NARROW, useMedia } from '../src/index'
import { CopyButton, Disclosure } from '../src/components'
import { Button, Cluster, Column, Heading, Icon, Select, Tabs, TabsContent, TabsList, TabsTrigger, Text } from '../src/primitives'
import { DIAGRAM_TYPES, Diagram, type DiagramHandle, type DiagramType } from '../src/graph'
import { Code, Section } from './parts'
import { samples } from './diagram-examples'
import { exampleSource, readings, walkthrough } from './diagram-guide'

const options = DIAGRAM_TYPES.map(value => ({ value, label: samples[value].title, description: readings[value][0] }))
const groups = [
  { label: 'UML · Structure', options: options.slice(0, 7) },
  { label: 'UML · Behaviour', options: options.slice(7, 14) },
  { label: 'C4', options: options.slice(14, 18) },
  { label: 'Graphs', options: options.slice(18) },
]
const formats = [
  { value: 'markdown', label: 'Markdown', hint: 'Pass diagramPlugin from @acaprino/sigrid/graph to MarkdownBlocks or MarkdownDocument.' },
  { value: 'react', label: 'React', hint: 'Paste this component into a Sigrid app. The graph stylesheet enables the interactive canvas.' },
  { value: 'prompt', label: 'Codex', hint: 'Replace checkout with your own feature. Check the cited files before sharing the diagram.' },
] as const

export function Diagrams() {
  const [type, setType] = React.useState<DiagramType>('c4-context')
  const [format, setFormat] = React.useState<(typeof formats)[number]['value']>('markdown')
  const [failed, setFailed] = React.useState(false)
  const ref = React.useRef<DiagramHandle>(null)
  const narrow = useMedia(NARROW)
  const { nodes, edges, title } = samples[type]
  const [question, answer] = readings[type]
  const source = React.useMemo(() => exampleSource(type), [type])
  const index = walkthrough.indexOf(type)
  const next = walkthrough[(index + 1) % walkthrough.length]!
  const previous = walkthrough[(index + walkthrough.length - 1) % walkthrough.length]!
  function choose(value: DiagramType) {
    setType(value)
    setFailed(false)
  }
  async function save(kind: 'svg' | 'png') {
    const handle = ref.current
    if (!handle) return
    try {
      const file = await handle.exportImage(kind)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = `checkout-${type}.${kind}`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      if (ref.current === handle) setFailed(false)
    } catch { if (ref.current === handle) setFailed(true) }
  }
  return <Section id="diagram" title="Diagram" unframed note={<>
    Use <Code>Diagram</Code> for a model your app owns. <Code>diagramPlugin</Code> draws a static view from a closed JSON fence.
    Explore graph opens the connections in GraphCanvas. Timing has its own time axis. Exports keep the complete notation.
  </>}>
    <Column gap="lg" data-sample="diagram">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Select aria-label="Diagram type" className="max-w-full sm:w-64" value={type} onValueChange={value => choose(value as DiagramType)}
          options={[]} groups={groups} />
        <Cluster gap="sm" wrap>
          <Button size="sm" variant="outline" aria-label="Previous diagram" onClick={() => choose(previous)}><Icon name="moveLeft" />{!narrow && 'Previous'}</Button>
          <Text variant="muted">{index + 1} / {walkthrough.length}</Text>
          <Button size="sm" variant="outline" onClick={() => choose(next)}>Next <Icon name="moveRight" /></Button>
        </Cluster>
      </div>
      <div aria-live="polite" aria-atomic="true" className="space-y-1">
        <Heading level={3} size="card">{question}</Heading>
        <Text as="p" variant="soft">{answer}</Text>
      </div>
      <div className="min-w-0 rounded-lg border border-line px-2 py-3 sm:p-4">
        <Diagram key={type} ref={ref} aria-label={title} type={type} nodes={nodes} edges={edges}
          direction={narrow ? 'down' : undefined} interactive />
      </div>
      <Cluster gap="sm" wrap>
        <CopyButton size="sm" value={source.markdown} label="Copy Markdown" showLabel variant="outline" />
        {(['svg', 'png'] as const).map(kind => <Button key={kind} size="sm" variant="outline"
          aria-label={`Save ${kind.toUpperCase()}`} onClick={() => void save(kind)}>
          <Icon name="download" />{narrow ? kind.toUpperCase() : `Save ${kind.toUpperCase()}`}
        </Button>)}
      </Cluster>
      {failed && <p role="status">Could not save this diagram. Copy the Markdown to keep the model.</p>}
      <Disclosure label="Use this example" summary="Markdown, React, Codex" summaryWhen="closed" className="[--edge-reach:0px]">
        <Tabs value={format} onValueChange={setFormat} className="min-w-0">
          <TabsList aria-label="Example format" scroll>
            {formats.map(item => <TabsTrigger key={item.value} value={item.value}>{item.label}</TabsTrigger>)}
          </TabsList>
          {formats.map(({ value, label, hint }) => <TabsContent key={value} value={value}>
            <Column gap="sm">
              <Text as="p" variant="soft">{hint}</Text>
              <pre tabIndex={0} data-selectable="" className="max-h-80 min-w-0 overflow-auto rounded-md bg-paper-2 p-3 font-mono text-xs whitespace-pre-wrap wrap-anywhere focus-visible:outline-2 focus-visible:outline-ring">{source[value]}</pre>
              <Cluster><CopyButton size="sm" variant="outline" showLabel value={source[value]}
                label={value === 'prompt' ? 'Copy prompt' : `Copy ${label} source`} /></Cluster>
            </Column>
          </TabsContent>)}
        </Tabs>
      </Disclosure>
    </Column>
  </Section>
}
