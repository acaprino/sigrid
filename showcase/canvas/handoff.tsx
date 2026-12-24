// The agent handoff: download the selection, keep a file in sync with it, and read an agent's answers from a file.
import * as React from 'react'
import { Button, Checkbox, Cluster, Column, Icon, Text } from '../../src/primitives'
import { CopyButton } from '../../src/components'
import { FilePick } from './file-pick'
import { selectionText, type Selection } from './layout'
import { REVIEW_PROMPT } from './prompt'
import { SYNC_ERRORS } from './selection-sync'
import type { FileSync } from './use-file-sync'

/** What to say of the file, or nothing while none is kept. */
export function syncStatus({ state, stopped }: FileSync) {
  if (stopped) {
    return stopped.handle ? `The reload stopped the sync with ${stopped.name}. Resume it to read the agent’s answers.`
      : `The reload stopped the sync with ${stopped.name}. Read the agent’s answers from the file, then choose it again.`
  }
  if (!state) return ''
  return state.error ? SYNC_ERRORS[state.error] : `Keeping ${state.name} in sync${state.writtenAt ? ` · written ${new Date(state.writtenAt).toLocaleTimeString()}` : ''}.`
}

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'sigrid-canvas.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Handoff({ make, every, setEvery, sync, readBack, said, solid }: {
  make: () => Selection
  /** The comments of every frame leave the tab, not only the selected one's. */
  every: boolean
  setEvery: (every: boolean) => void
  sync: FileSync
  /** Takes the answers of a selection file the person picked. Null: the file is too large to read. */
  readBack: (text: string | null) => void
  /** What came of the last answers read. */
  said: string
  /** Download is the one solid button of the panel. */
  solid: boolean
}) {
  const [refused, setRefused] = React.useState('')
  const status = syncStatus(sync)
  return <Column gap="sm" align="stretch">
    <Text variant="caption">The file holds frame sizes, positions, themes and open comments. A comment pinned to an element also carries
      its markup, with values typed in its fields. Check for private details before sharing.
      An agent that made the change a comment asks for can mark it resolved in the file, and Canvas reads it back.</Text>
    <Checkbox checked={every} onCheckedChange={checked => setEvery(checked === true)} label="Include comments on every frame" />
    <Button size="sm" variant={solid ? 'default' : 'outline'} icon={<Icon name="download" />} actionDisplay="both" onClick={() => {
      try {
        download(selectionText(make()))
        setRefused('')
      } catch {
        setRefused(SYNC_ERRORS.size)
      }
    }}>Download selection</Button>
    {refused && <Text variant="note" role="alert">{refused}</Text>}
    {/* The footer announces it; this copy keeps it beside the buttons when the inspector covers the footer. */}
    {status && <Text variant="note">{status}</Text>}
    <Cluster gap="sm">
      {sync.stopped?.handle && <Button size="sm" variant="outline" onClick={() => void sync.resume()}>Resume the sync</Button>}
      {sync.possible && (sync.state || sync.stopped?.handle
        ? <Button size="sm" variant="outline" onClick={sync.stop}>Stop keeping the file in sync</Button>
        : <Button size="sm" variant="outline" onClick={() => void sync.choose()}>Keep a file in sync</Button>)}
      <CopyButton size="sm" variant="outline" label="Copy review prompt" value={REVIEW_PROMPT} showLabel />
    </Cluster>
    {!sync.state && said && <Text variant="note">{said}</Text>}
    <Column gap="xs" align="start">
      {!sync.state && <FilePick label="Read answers from a file" name="Selection file with the agent’s answers" variant="ghost" read={readBack} />}
      <Button asChild size="sm" variant="ghost" edge="start"><a href="./?view=agents#agents-canvas" target="_blank" rel="noreferrer">How to work with an agent</a></Button>
    </Column>
  </Column>
}
