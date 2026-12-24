// An Antidraw canvas.json read as a layout for this board: what each of its components would move, the screen the
// person picks for one, and Apply. The reading itself is intakeLayout in layout.ts.
import * as React from 'react'
import { Button, Column, Select, Text } from '../../src/primitives'
import { MAX_SIZE, MIN_WIDTH, NO_SCREEN, describeEntry, intakeLayout, type BoardFrame, type Screen } from './layout'
import { FilePick } from './file-pick'

/** The file being looked at. It is kept above the panel, so closing the panel does not lose it. */
export function useLayoutImport(screens: Screen[], frames: BoardFrame[], apply: (frames: BoardFrame[]) => void) {
  const [file, setFile] = React.useState<{ data: unknown } | { error: string }>()
  const [picks, setPicks] = React.useState<Record<string, string>>({})
  const parsed = React.useMemo(() => file && 'data' in file ? intakeLayout(file.data, frames, screens, picks) : null, [file, frames, screens, picks])
  return {
    parsed, picks,
    /** A layout is ready to apply: Apply is then the one solid button of the panel. */
    pending: !!parsed && parsed.matched > 0,
    status: !file ? '' : 'error' in file ? file.error : !parsed ? 'The file is not an Antidraw canvas.json version 1.'
      : `${parsed.matched} matched, ${parsed.skipped} skipped` + (parsed.invalid ? `, ${parsed.invalid} unreadable` : '') + '.',
    read: (text: string | null) => {
      setPicks({})
      if (text === null) return setFile({ error: 'The file is larger than 4 MiB.' })
      try {
        setFile({ data: JSON.parse(text) })
      } catch {
        setFile({ error: 'The file is not valid JSON.' })
      }
    },
    pick: (component: string, screen: string) => setPicks(previous => ({ ...previous, [component]: screen })),
    apply: () => {
      if (!parsed) return
      setFile(undefined)
      apply(parsed.frames)
    },
  }
}

export function LayoutImport({ screens, intake }: { screens: Screen[]; intake: ReturnType<typeof useLayoutImport> }) {
  const { parsed, picks, status, pending } = intake
  const choices = [{ value: NO_SCREEN, label: 'No screen' }, ...screens.map(s => ({ value: s.id, label: s.name }))]
  return <Column gap="sm" align="stretch">
    <Text variant="caption">Antidraw names a component after its file. Match each one to a screen of this board. The first frame of each screen moves and resizes. Sizes stay within {MIN_WIDTH}–{MAX_SIZE} px.</Text>
    <FilePick label="Choose canvas.json" name="Antidraw canvas.json" variant="outline" read={intake.read} />
    <Text variant="note" as="div" role="status">{status}</Text>
    {parsed?.entries.map((entry, i) => <Column key={entry.component + i} gap="xs" align="stretch">
      <Text variant={entry.frame ? 'note' : 'muted'}>{describeEntry(entry)}</Text>
      {entry.pickable && <Select size="sm" aria-label={`Screen for ${entry.component}`} value={picks[entry.component] ?? entry.screen ?? NO_SCREEN} options={choices}
        onValueChange={value => intake.pick(entry.component, value)} />}
    </Column>)}
    {pending && <Button size="sm" onClick={intake.apply}>Apply layout</Button>}
  </Column>
}
