// The SVG, graph editor and exports share one live model. Next changes the notation without a page reload.
import * as React from 'react'
import '../../src/styles/graph.css'
import { MarkdownBlocks } from '../../src/components'
import { Diagram, createDiagramPlugin, DIAGRAM_TYPES, type DiagramData, type DiagramHandle } from '../../src/graph'
import { Column, Cluster, Button, Text } from '../../src/primitives'
import { samples } from '../diagram-examples'

export default function DiagramBench() {
  const [index, setIndex] = React.useState(0)
  const [markdown, setMarkdown] = React.useState(false)
  const [result, setResult] = React.useState('')
  const [mdExport, setMdExport] = React.useState('')
  const [edit, setEdit] = React.useState<DiagramData>()
  const ref = React.useRef<DiagramHandle>(null)
  const mdPlugins = React.useMemo(
    () => [
      createDiagramPlugin({
        onExport: (blob, format, model) => {
          setMdExport(`${model.type}:${format}:${blob.type}:${blob.size > 0}`)
        },
      }),
    ],
    [],
  )
  const type = DIAGRAM_TYPES[index]!
  const sample = samples[type]
  const { nodes, edges } = edit ?? sample
  async function save(format: 'svg' | 'png') {
    const blob = await ref.current!.exportImage(format)
    const image = new Image()
    image.src = URL.createObjectURL(blob)
    try {
      await image.decode()
      setResult(`${blob.type} ${image.naturalWidth}×${image.naturalHeight}`)
    } finally { URL.revokeObjectURL(image.src) }
  }
  return <Column gap="md">
    <Cluster wrap gap="sm">
      <Button variant="outline" onClick={() => { setIndex((index + 1) % DIAGRAM_TYPES.length); setEdit(undefined) }}>Next</Button>
      <Button variant="outline" onClick={() => void save('svg')}>SVG</Button>
      <Button variant="outline" onClick={() => void save('png')}>PNG</Button>
      {type === 'sequence' && <Button variant="outline" onClick={() => {
        const message = { from: 'ui', to: 'api', label: 'status' }
        setEdit({ nodes: sample.nodes.slice(0, 2), edges: [message, message, { from: 'api', to: 'api', label: 'log' }] })
      }}>Repeated calls</Button>}
      <Button variant="outline" onClick={() => setMarkdown(!markdown)}>Markdown</Button>
    </Cluster>
    <output>{result}</output>
    <Diagram key={type} ref={ref} type={type} aria-label={sample.title} nodes={nodes} edges={edges}
      interactive editable onChange={next => setEdit(next)} />
    {markdown && <div data-testid="diagram-markdown">
      <MarkdownBlocks plugins={mdPlugins} text={[
        '```sigrid-diagram', JSON.stringify({ type, nodes, edges }), '```', '',
        '```sigrid-diagram', '{"type":"unknown"}', '```',
      ].join('\n')} />
      <Text as="div" variant="note" data-testid="diagram-markdown-export">{mdExport}</Text>
    </div>}
  </Column>
}
