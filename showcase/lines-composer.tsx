// LinesComposer: an app's main capture box, where many things are written, one a line, and then kept together. The
// sample recognizes a day, a time and a person while it is written (the app's own reading does this), keeps the lines
// with Ctrl+Enter or sorts them with Ctrl+Shift+Enter, and empties the text itself once a command has done its work.
// A second field shows a command that fails: the text stays as it was.
import * as React from 'react'
import { LinesComposer } from '../src/assemblies'
import { Text } from '../src/primitives'
import { type TextMark } from '../src/components'
import { Row, Section } from './parts'

/** What the sample reads in the text: a day (the accent), a time and a person. */
const PIECES: { pattern: RegExp; color?: string }[] = [
  { pattern: /\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi },
  { pattern: /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/gi, color: 'amber' },
  { pattern: /@\w+/g, color: 'teal' },
]

function marksOf(text: string): TextMark[] {
  return PIECES.flatMap(({ pattern, color }) =>
    [...text.matchAll(pattern)].map((found) => {
      const start = found.index ?? 0
      return { start, end: start + found[0].length, color }
    }),
  )
}

const lines = (text: string) => text.split('\n').filter((line) => line.trim() !== '')

function Capture({ animated }: { animated: boolean }) {
  const [draft, setDraft] = React.useState('Call @maya tomorrow at 10am\nBook the room for Friday\nPay the electricity bill')
  const [said, setSaid] = React.useState('')
  const keys = React.useId()
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <LinesComposer
        value={draft}
        onValueChange={setDraft}
        marks={marksOf(draft)}
        primary={{
          label: 'Keep as is',
          run: (text) => {
            setSaid(`Kept as written: ${lines(text).join('; ')}.`)
            setDraft('')
          },
        }}
        secondary={{
          label: 'Sort',
          // The app's sorting takes a moment: the button waits in its place, then the text is emptied.
          run: (text) =>
            new Promise<void>((done) => {
              setTimeout(() => {
                setSaid(`Sorted: ${lines(text).sort((a, b) => a.localeCompare(b)).join('; ')}.`)
                setDraft('')
                done()
              }, 800)
            }),
        }}
        placeholder="Put everything here, one thing a line"
        describedBy={keys}
        animated={animated}
      />
      <Text id={keys} variant="caption">
        Enter starts a new line; Ctrl+Enter (Cmd+Enter on a Mac) keeps the lines as they are, Ctrl+Shift+Enter sorts them.{said ? ` ${said}` : ''}
      </Text>
    </div>
  )
}

function Failing({ animated }: { animated: boolean }) {
  const [draft, setDraft] = React.useState('Renew the passport\nAsk @luca about the boat')
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <LinesComposer
        value={draft}
        onValueChange={setDraft}
        marks={marksOf(draft)}
        minRows={2}
        primary={{ label: 'Keep as is', run: () => Promise.reject(new Error('The server did not answer')) }}
        label="Lines that could not be kept"
        animated={animated}
      />
    </div>
  )
}

export function LinesComposers({ animated }: { animated: boolean }) {
  return (
    <Section
      id="lines-composer"
      title="LinesComposer"
      note="An app's main capture box: a large field where many things are written, one a line, and then kept together. It is not a chat field: Enter always makes a new line, with a finger too, and the lines are kept with a command, Ctrl+Enter (Cmd+Enter on a Mac) for the primary and Ctrl+Shift+Enter for the secondary. The commands are buttons with their names and keys in a row under the text that never moves (R14): the secondary at the start, the app's tools after it, the primary at the end, the one solid button (R3). While the text is empty or only shown they are off, in their place. The field never empties itself: the app empties its text once a command has done its work, or keeps it when the command failed. What the app recognizes while the lines are written is coloured under the words, as in PromptInput."
    >
      <Row label="marks, a primary and a secondary command">
        <Capture animated={animated} />
      </Row>
      <Row label="a command that fails: the text stays">
        <Failing animated={animated} />
      </Row>
      <Row label="read-only">
        <div className="flex w-full max-w-2xl flex-col gap-2">
          <LinesComposer value={'Water the plants\nCall the bank'} onValueChange={() => {}} readOnly primary={{ label: 'Keep as is', run: () => {} }} label="Lines kept earlier" />
        </div>
      </Row>
    </Section>
  )
}
