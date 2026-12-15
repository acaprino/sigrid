// Isolated ColorFan bench with a controlled deck, custom Italian cards and empty and disabled states.
import * as React from 'react'
import { COLORS, ITALIAN_WORDS, WordsProvider } from '../../src/index'
import { ColorFan } from '../../src/components'
import { Button, Column, Heading, Text } from '../../src/primitives'

const custom = [
  { label: 'Alba', shades: ['#ffcc99', '#EE6449', 'invalid', '#ee6449'] },
  { label: 'Mare', shades: ['#beeef0', '#1fa3b4', '#004466'] },
]

export default function ColorFanBench() {
  const [hex, setHex] = React.useState<string>(COLORS[0])
  const [changes, setChanges] = React.useState(0)
  const [disabled, setDisabled] = React.useState(false)
  return (
    <WordsProvider locale="en-US">
      <Column gap="lg">
        <Heading level={1}>Colour fan bench</Heading>
        <Text variant="muted" data-testid="color-fan-telemetry">value:{hex} changes:{changes}</Text>
        <ColorFan
          aria-label="Paint"
          value={hex}
          disabled={disabled}
          onValueChange={next => { setHex(next); setChanges(n => n + 1) }}
        />
        <Button variant="outline" aria-pressed={disabled} onClick={() => setDisabled(d => !d)}>Disable deck</Button>
        <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
          <ColorFan aria-label="Vernici" cards={custom} defaultValue="#ee6449" defaultOpen={false} animated={false} />
          <ColorFan cards={[]} />
        </WordsProvider>
      </Column>
    </WordsProvider>
  )
}
