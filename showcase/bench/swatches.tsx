// Isolated bench for `Swatches` (default 18-colour palette inside a scrollable `ScrollArea`, compact subset with a
// custom non-palette hex fallback, pointer click, keyboard navigation, focus outline clearance, wrapping & touch).
import * as React from 'react'
import { COLORS } from '../../src/index'
import { Button, Cluster, Column, Heading, ScrollArea, Separator, Swatches, Text } from '../../src/primitives'

const INITIAL_PALETTE = COLORS[10] // Blue (#297abc)
const COMPACT_COLORS = [COLORS[0], COLORS[4], COLORS[7], COLORS[10], '#0f766e'] as const

export default function SwatchesBench() {
  const [palette, setPalette] = React.useState<string>(INITIAL_PALETTE)
  const [compact, setCompact] = React.useState<string>(COMPACT_COLORS[0])
  const [changes, setChanges] = React.useState(0)

  const handlePaletteChange = React.useCallback((next: string) => {
    setPalette(next)
    setChanges((n) => n + 1)
  }, [])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Swatches bench</Heading>
        <Text variant="muted" data-testid="swatches-telemetry">
          palette:{palette} compact:{compact} changes:{changes}
        </Text>
      </Column>

      {/* Default 18-colour palette inside a scrollable, padded ScrollArea (focus ring clearance at Home & End). */}
      <Column gap="md">
        <Heading level={2}>Full palette</Heading>
        <ScrollArea aria-label="Palette preview" bounded pad="md" data-testid="swatches-scroll">
          <Swatches value={palette} onChange={handlePaletteChange} />
        </ScrollArea>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setPalette(INITIAL_PALETTE)}>
            Reset palette
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Compact subset including one non-palette custom hex to verify numbered fallback label (never raw hex). */}
      <Column gap="sm">
        <Heading level={2}>Compact subset</Heading>
        <Swatches
          label="Project colour"
          colors={COMPACT_COLORS}
          value={compact}
          onChange={setCompact}
        />
      </Column>
    </Column>
  )
}
