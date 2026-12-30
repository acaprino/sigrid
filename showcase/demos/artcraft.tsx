// Run real ArtCraft tools on the open document, with a person authorising each action and no network model.
import { useState } from 'react'
import { ARTCRAFT_ACCEPT, ARTCRAFT_MAX_BYTES, ArtCraftDocument, type ArtCraftAgent } from '../../src/assemblies'
import { FileDrop, FormField, Note } from '../../src/components'
import { Button, Cluster, Column, Input, ScrollArea, Text } from '../../src/primitives'
import { Section } from '../parts'
import { sampleBrief } from './artcraft-sample'

function AgentControls({ agent }: { agent: ArtCraftAgent }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [failure, setFailure] = useState('')
  const [address, setAddress] = useState('A1')
  const [find, setFind] = useState('15:00')
  const [text, setText] = useState('16:00')
  const [slide, setSlide] = useState('1')
  const has = (name: string) => agent.tools.some(tool => tool.name === name)
  async function run(name: string, args: Record<string, unknown> = {}) {
    setBusy(true)
    setFailure('')
    setResult('')
    try {
      const answer = await agent.call(name, args)
      setResult(typeof answer === 'string' ? answer : JSON.stringify(answer) ?? 'Done')
    } catch (error) {
      setFailure(String(error))
    } finally { setBusy(false) }
  }
  return <Column gap="sm">
    <Text variant="strong">Live tools</Text>
    <Text variant="muted">Each button approves one local tool call. Edits appear in the open document. No model receives the file.</Text>
    <Cluster wrap>
      {has('replace_text') && <FormField label="Find"><Input value={find} onChange={event => setFind(event.target.value)} /></FormField>}
      {has('set_cell') && <FormField label="Cell"><Input value={address} onChange={event => setAddress(event.target.value.toUpperCase())} /></FormField>}
      {has('set_notes') && <FormField label="Slide"><Input type="number" min={1} value={slide} onChange={event => setSlide(event.target.value)} /></FormField>}
      {!has('insert_blank_page') && <FormField label="New text"><Input value={text} onChange={event => setText(event.target.value)} /></FormField>}
    </Cluster>
    <Cluster wrap gap="sm">
      {has('read_document') && <Button variant="outline" disabled={busy} onClick={() => run('read_document')}>Read document</Button>}
      {has('replace_text') && <Button variant="outline" disabled={busy || !find} onClick={() => run('replace_text', { find, replacement: text })}>Replace all</Button>}
      {has('insert_text') && <Button variant="outline" disabled={busy || !text} onClick={() => run('insert_text', { text })}>Insert at cursor</Button>}
      {has('read_cell') && <Button variant="outline" disabled={busy} onClick={() => run('read_cell', { cell: address })}>Read cell</Button>}
      {has('set_cell') && <Button variant="outline" disabled={busy} onClick={() => run('set_cell', { cell: address, text })}>Set cell</Button>}
      {has('set_notes') && <Button variant="outline" disabled={busy} onClick={() => run('set_notes', { slide: Number(slide), text })}>Set slide notes</Button>}
      {has('insert_blank_page') && <Button variant="outline" disabled={busy} onClick={() => run('insert_blank_page')}>Insert blank page</Button>}
    </Cluster>
    {busy && <Text role="status">Running tool…</Text>}
    {failure && <Note tone="error" title="Tool call failed">{failure}</Note>}
    {result && <ScrollArea aria-label="Tool result" bounded><Text pre role="status">{result}</Text></ScrollArea>}
  </Column>
}

export function ArtCraftDemo({ animated }: { animated?: boolean }) {
  const [file, setFile] = useState(sampleBrief)
  const [agent, setAgent] = useState<ArtCraftAgent | null>(null)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  function choose(next: File) {
    if (dirty && !window.confirm('Discard the changes to this document?')) return
    setError('')
    setFile(next)
  }
  return <Section id="artcraft-document" title="ArtCraftDocument" unframed
    note="Preview a file, edit it by hand or use an agent on the same document. Try replacing 15:00 with 16:00 in the sample, then save a copy.">
    <Column gap="md">
      <ArtCraftDocument file={file} editable animated={animated} className="h-[65dvh]"
        onAgentChange={setAgent} onDirtyChange={setDirty} />
      {agent && <AgentControls agent={agent} />}
      <FileDrop accept={ARTCRAFT_ACCEPT} maxFileBytes={ARTCRAFT_MAX_BYTES} label="Open a local document"
        hint="PDF, DOCX, XLSX or PPTX up to 100 MiB. XLSM and PPTM open in preview only." error={error || undefined}
        onFiles={([file]) => { if (file) choose(file) }}
        onRefuse={() => setError('Choose a supported document up to 100 MiB.')} />
      <Cluster><Button variant="outline" onClick={() => choose(sampleBrief())}>Reset sample</Button></Cluster>
    </Column>
  </Section>
}
