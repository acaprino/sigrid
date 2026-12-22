// Isolated bench for `NumberField` (steps, limits, typing, decimals in Italian, a form, a row and the disabled state).
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src/index'
import { Button, Cluster, Column, Heading, NumberField, Separator, Text } from '../../src/primitives'
import { FieldGroup, FieldRow, FormField } from '../../src/components'

export default function NumberFieldBench() {
  const [guests, setGuests] = React.useState(2)
  const [changes, setChanges] = React.useState(0)
  const [error, setError] = React.useState(false)
  const [water, setWater] = React.useState(3)
  const [litres, setLitres] = React.useState(1.5)
  const [copies, setCopies] = React.useState(998)
  return (
    <WordsProvider locale="en-US">
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1}>NumberField bench</Heading>
          <Text variant="muted" data-testid="number-telemetry">
            guests:{guests} changes:{changes} water:{water} litres:{litres} copies:{copies}
          </Text>
        </Column>
        <FormField label="Guests" help="From 2 to 12." error={error ? 'The table is taken.' : undefined}>
          <NumberField min={2} max={12} value={guests} onValueChange={(next) => { setGuests(next); setChanges((n) => n + 1) }} />
        </FormField>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setGuests(5)}>Set five</Button>
          <Button variant="outline" size="sm" onClick={() => setError((on) => !on)}>Toggle error</Button>
        </Cluster>
        <Separator decorative />
        <FieldGroup>
          <FieldRow label="Glasses of water"><NumberField max={20} value={water} onValueChange={setWater} /></FieldRow>
        </FieldGroup>
        <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
          <NumberField aria-label="Litri" variant="soft" min={0} max={3} step={0.1} value={litres} onValueChange={setLitres} />
        </WordsProvider>
        <NumberField aria-label="Copies" max={2000} value={copies} onValueChange={setCopies} />
        <NumberField aria-label="Locked" max={9} value={4} onValueChange={setCopies} disabled />
      </Column>
    </WordsProvider>
  )
}
