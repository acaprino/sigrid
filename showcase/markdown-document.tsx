// The section of the gallery for `MarkdownDocument` (`./markdown`): a Markdown document read with its index, searched
// and edited as source, and for `MermaidDiagram` with the plugins of a Markdown text (`./mermaid`). The document is
// made up here: a short handbook page with every kind of block, a diagram among them.
import * as React from 'react'
import { MarkdownBlocks, Metric, type MarkdownPlugin } from '../src/components'
import { MarkdownDocument } from '../src/markdown'
import { MermaidDiagram, mermaidPlugin } from '../src/mermaid'
import { Code, Row, Section } from './parts'

const HANDBOOK = `# Release handbook

How a version of the toolkit goes out, from the last merge to the note for the people who use it. Read it once whole; after that the **checklist** is enough.

## Before the release

Every release starts from \`develop\`. Check that the branch is green and that nobody is still merging.

- [x] The checks pass on \`develop\`
- [x] The notes of the release are written
- [ ] The showcase was looked at on a phone

> A release that is late is better than a release that is taken back.

> [!WARNING]
> Never move a tag that is out: the apps that took it would not see the fix.

## Versions

The step of the version follows what changed. See the [release guide](./releases.md) for the labels, and [the checklist](#before-the-release) above before every one.

| Change | Step | Label |
| :-- | :-: | --: |
| A fix, a new part | patch | none |
| A part that changes its props | minor | \`release:minor\` |
| A part that is taken away | major | \`release:major\` |

## Publishing

1. Merge \`develop\` into \`main\`.
2. Wait for the release workflow: it writes the version and the tag.
   - It updates \`package.json\` and the manifests of the plugins.
   - It merges \`main\` back into \`develop\`.
3. Tell the apps that the release is out.

\`\`\`bash
git switch main
git merge --no-ff develop
git push origin main
\`\`\`

\`\`\`mermaid
flowchart LR
  develop[develop] -->|merge| main[main]
  main --> workflow{Release workflow}
  workflow -->|writes| tag[Version and tag]
  workflow -->|merges back| develop
\`\`\`

### If the release fails

Do not move the tag and do not publish the same version twice. Fix the cause on \`develop\` and release again: the next release takes the next number.

## After the release

Write to the people who asked for what is in it. A release nobody hears about is a release nobody uses.

![Sea cliffs under mist](attachments/cover.jpg "The cover of the note, an image the app keeps")

> [!TIP]
> Paste an image in the editor, drop one on it or choose one with the Image tool: the app keeps the file and the text takes its address.
`

const NOTES = `# Reading notes

A document that is only read has no views to choose: the bar holds the search alone.

## Search

The search finds the text **as it is read**: a match may run through a *bold word* or a [link](https://example.com).

> [!NOTE]
> A callout is a quote that opens with its kind: \`[!NOTE]\`, \`[!TIP]\`, \`[!IMPORTANT]\`, \`[!WARNING]\` or \`[!CAUTION]\`.

## Tables

| Key | Does |
| --- | --- |
| Ctrl F | Goes to the search |
| Enter | The next match |
| Shift+Enter | The match before |
`

/** The plugins of the gallery's documents: a constant, the same list at every render. */
const PLUGINS: readonly MarkdownPlugin[] = [mermaidPlugin]

const SEQUENCE = `sequenceDiagram
  participant App
  participant Sigrid
  participant Mermaid
  App->>Sigrid: MarkdownBlocks plugins
  Sigrid->>Mermaid: the text of the fence
  Mermaid-->>Sigrid: the drawing
  Sigrid-->>App: the diagram, in the page's colours`

const WRONG = `flowchart LR
  a -->`

/** An app's own plugin: a «\`\`\`metric» fence of «label: value» lines drawn with the toolkit's `Metric`. */
const METRIC_PLUGIN: MarkdownPlugin = {
  languages: ['metric'],
  render: ({ code }) => (
    <div className="flex flex-wrap gap-6">
      {code.split('\n').filter((line) => line.includes(':')).map((line) => {
        // At the first colon only: a value may hold one of its own («Build time: 12:30»).
        const at = line.indexOf(':')
        return <Metric key={line} label={line.slice(0, at).trim()} value={line.slice(at + 1).trim()} />
      })}
    </div>
  ),
}
const OWN_PLUGINS: readonly MarkdownPlugin[] = [METRIC_PLUGIN, mermaidPlugin]

const REPORT = `The week in numbers, written in the note itself:

\`\`\`metric
Releases: 3
Open issues: 12
\`\`\`

\`\`\`mermaid
flowchart LR
  note[A note] --> fence[A fence] --> plugin[Its plugin]
\`\`\`
`

export function MermaidDiagrams() {
  return (
    <Section
      id="mermaid-diagram"
      title="MermaidDiagram and Markdown plugins"
      note={
        <>
          A plugin draws a fenced block of its language in place of the code box: <Code>MarkdownBlocks plugins</Code> and <Code>MarkdownDocument plugins</Code> take a list of <Code>MarkdownPlugin</Code> (<Code>languages</Code> and <Code>render</Code>). <Code>mermaidPlugin</Code>, from the entry <Code>@acaprino/sigrid/mermaid</Code>, draws a <Code>```mermaid</Code> fence with <Code>MermaidDiagram</Code>: Mermaid's base theme in the page's tokens, drawn again when the look changes, in Mermaid's strict security level. Mermaid is the app's to install (an optional peer dependency) and is loaded when the first diagram is drawn. A text that is no diagram shows its source under a line that says so. An app writes its own plugin the same way, out of the toolkit's parts.
        </>
      }
    >
      <Row label="a diagram by itself">
        <div data-sample="mermaid-diagram" className="w-full max-w-3xl rounded-md border border-line p-4">
          <MermaidDiagram code={SEQUENCE} aria-label="How a fence becomes a diagram" />
        </div>
      </Row>
      <Row label="a text that is no diagram">
        <div data-sample="mermaid-diagram-wrong" className="w-full max-w-3xl">
          <MarkdownBlocks text={'```mermaid\n' + WRONG + '\n```'} plugins={PLUGINS} />
        </div>
      </Row>
      <Row label="in a note, with an app's own plugin">
        <div data-sample="markdown-plugins" className="w-full max-w-3xl">
          <MarkdownBlocks text={REPORT} plugins={OWN_PLUGINS} />
        </div>
      </Row>
    </Section>
  )
}

/** The images the gallery's document keeps, by the address the text writes: one to start with, then those put in it. */
const KEPT_IMAGES: Readonly<Record<string, string>> = { 'attachments/cover.jpg': '/photos/faroe.jpg' }

export function MarkdownDocuments() {
  const [text, setText] = React.useState(HANDBOOK)
  const [followed, setFollowed] = React.useState<string | null>(null)
  // The app keeps an image put in the text (here as an object URL of the file) and gives the address the text writes.
  const [images, setImages] = React.useState(KEPT_IMAGES)
  const uploadImage = (file: File) => {
    const address = `attachments/${file.name.replace(/\s+/g, '-')}`
    setImages((kept) => ({ ...kept, [address]: URL.createObjectURL(file) }))
    return address
  }
  return (
    <Section
      id="markdown-document"
      title="MarkdownDocument"
      note={
        <>
          A Markdown document that is read, searched and edited in one place, from the entry <Code>@acaprino/sigrid/markdown</Code>. The drawn text is <Code>MarkdownBlocks variant="article"</Code> on a <Code>ReadingLayout</Code> with its index; the source is a <Code>CodeView</Code> with a bar of marks (bold, italic, code, link, lists, quote) that write Markdown around the selection and take it away when it is there. One search serves both: in <Code>read</Code> it finds the text as it is read, in <Code>edit</Code> and <Code>split</Code> the source; what it finds is counted, painted and stepped through with Enter and Shift+Enter. Ctrl F inside the document goes to the field. With no <Code>onChange</Code> the document is only read. <Code>onLink</Code> hands a link's address to the app; a link to a heading of the document goes there by itself. <Code>fill</Code> makes it as tall as its region. <Code>plugins</Code> draw fenced blocks of their language: here <Code>mermaidPlugin</Code> draws the diagram under «Publishing». A quote that opens with <Code>[!NOTE]</Code>, <Code>[!TIP]</Code>, <Code>[!IMPORTANT]</Code>, <Code>[!WARNING]</Code> or <Code>[!CAUTION]</Code> is a callout, drawn as a <Code>Note</Code>; a list indented under an item is its own. An image is drawn from its address, or from where <Code>resolveImage</Code> says for an image the app keeps; with <Code>onUploadImage</Code> an image pasted, dropped or chosen with the Image tool goes to the app, and the text takes the address it gives.
        </>
      }
    >
      <Row label="read, edit, side by side">
        <div data-sample="markdown-document" className="flex w-full max-w-5xl flex-col gap-2">
          <div className="h-[32rem] overflow-hidden rounded-md border border-line">
            <MarkdownDocument fill aria-label="Release handbook" docId="handbook.md" font="serif" sourceFont="mono" value={text} onChange={setText} onLink={setFollowed} plugins={PLUGINS} resolveImage={(src) => images[src] ?? src} onUploadImage={uploadImage} />
          </div>
          <p data-sample="markdown-document-state" className="text-xs text-ink-mute">
            {text.length} characters · {followed ? `the app was asked to open ${followed}` : 'a link hands its address to the app'}
          </p>
        </div>
      </Row>
      <Row label="read only, as tall as its text">
        <div data-sample="markdown-document-read" className="w-full max-w-5xl rounded-md border border-line">
          <MarkdownDocument aria-label="Reading notes" value={NOTES} />
        </div>
      </Row>
    </Section>
  )
}
