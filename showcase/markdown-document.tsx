// The section of the gallery for `MarkdownDocument` (`./markdown`): a Markdown document read with its index, searched
// and edited as source. The document is made up here: a short handbook page with every kind of block.
import * as React from 'react'
import { MarkdownDocument } from '../src/markdown'
import { Code, Row, Section } from './parts'

const HANDBOOK = `# Release handbook

How a version of the toolkit goes out, from the last merge to the note for the people who use it. Read it once whole; after that the **checklist** is enough.

## Before the release

Every release starts from \`develop\`. Check that the branch is green and that nobody is still merging.

- [x] The checks pass on \`develop\`
- [x] The notes of the release are written
- [ ] The showcase was looked at on a phone

> A release that is late is better than a release that is taken back.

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
3. Tell the apps that the release is out.

\`\`\`bash
git switch main
git merge --no-ff develop
git push origin main
\`\`\`

### If the release fails

Do not move the tag and do not publish the same version twice. Fix the cause on \`develop\` and release again: the next release takes the next number.

## After the release

Write to the people who asked for what is in it. A release nobody hears about is a release nobody uses.
`

const NOTES = `# Reading notes

A document that is only read has no views to choose: the bar holds the search alone.

## Search

The search finds the text **as it is read**: a match may run through a *bold word* or a [link](https://example.com).

## Tables

| Key | Does |
| --- | --- |
| Ctrl F | Goes to the search |
| Enter | The next match |
| Shift+Enter | The match before |
`

export function MarkdownDocuments() {
  const [text, setText] = React.useState(HANDBOOK)
  const [followed, setFollowed] = React.useState<string | null>(null)
  return (
    <Section
      id="markdown-document"
      title="MarkdownDocument"
      note={
        <>
          A Markdown document that is read, searched and edited in one place, from the entry <Code>@acaprino/sigrid/markdown</Code>. The drawn text is <Code>MarkdownBlocks variant="article"</Code> on a <Code>ReadingLayout</Code> with its index; the source is a <Code>CodeView</Code> with a bar of marks (bold, italic, code, link, lists, quote) that write Markdown around the selection and take it away when it is there. One search serves both: in <Code>read</Code> it finds the text as it is read, in <Code>edit</Code> and <Code>split</Code> the source; what it finds is counted, painted and stepped through with Enter and Shift+Enter. Ctrl F inside the document goes to the field. With no <Code>onChange</Code> the document is only read. <Code>onLink</Code> hands a link's address to the app; a link to a heading of the document goes there by itself. <Code>fill</Code> makes it as tall as its region.
        </>
      }
    >
      <Row label="read, edit, side by side">
        <div data-sample="markdown-document" className="flex w-full max-w-5xl flex-col gap-2">
          <div className="h-[32rem] overflow-hidden rounded-md border border-line">
            <MarkdownDocument fill aria-label="Release handbook" docId="handbook.md" value={text} onChange={setText} onLink={setFollowed} />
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
