// Local file selection, controlled and uncontrolled tabs, and a delayed file read for the viewer contract.
import { useRef, useState } from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src'
import { FileDrop, HTML_FILE_MAX_BYTES, HtmlFileViewer, type HtmlFileViewerMode } from '../../src/components'
import { Button, Cluster, Column, Heading, Text } from '../../src/primitives'

const NOTE = '<style>h1 { font-style: italic }</style>\n<h1>Field notes</h1>'

export default function HtmlFileViewerBench() {
  const [file, setFile] = useState<File | null>(null)
  const [html, setHtml] = useState(NOTE)
  const [view, setView] = useState<HtmlFileViewerMode>('source')
  const finish = useRef<() => void>(undefined)

  function waitForFile() {
    const pending = new File([], 'note.html')
    pending.text = () => new Promise(resolve => { finish.current = () => resolve('<h1>Old note</h1>') })
    setFile(pending)
  }

  function failRead() {
    const unavailable = new File([], 'missing.html')
    unavailable.text = () => Promise.reject(new Error('File moved'))
    setFile(unavailable)
  }

  return (
    <Column gap="lg">
      <Heading level={1}>HTML file viewer</Heading>
      <HtmlFileViewer file={file} html={html} />
      <Cluster wrap>
        <Button variant="outline" onClick={waitForFile}>Slow file</Button>
        <Button variant="outline" onClick={() => finish.current?.()}>Finish read</Button>
        <Button variant="outline" onClick={failRead}>Missing file</Button>
        <Button variant="outline" onClick={() => { setFile(null); setHtml('€'.repeat(Math.ceil(HTML_FILE_MAX_BYTES / 3))) }}>Large string</Button>
        <Button variant="outline" onClick={() => { setFile(null); setHtml(NOTE) }}>Reset</Button>
      </Cluster>
      <FileDrop label="Choose HTML" accept={{ 'text/html': ['.html', '.htm'] }} onFiles={([next]) => setFile(next ?? null)} />
      <Heading level={2}>Controlled view</Heading>
      <Text variant="muted" data-testid="html-file-viewer-telemetry">view:{view}</Text>
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <div className="h-64">
          <HtmlFileViewer fileName="appunti.html" html="<h1>Appunti</h1>" mode={view} onModeChange={setView} animated={false} fill />
        </div>
      </WordsProvider>
    </Column>
  )
}
