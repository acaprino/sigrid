// Isolated bench for `WidgetGrid` (headingLevel, clamped negative rowHeight, keyboard/pointer resize & reorder,
// Escape non-bubbling cancel, mid-drag external item removal & editable teardown, interactive tile descendants,
// RTL horizontal mirroring, Italian WordsProvider localization, and narrow 2-column responsive adaptation).
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src/index'
import { Button, Cluster, Column, Heading, Text } from '../../src/primitives'
import { WidgetGrid, type WidgetGridItem } from '../../src/widget-grid'

const BASE_ITEMS: readonly WidgetGridItem[] = [
  { id: 'revenue', title: 'Revenue', icon: 'trendUp', span: 2 },
  { id: 'users', title: 'Users', icon: 'contacts', span: 4 },
  { id: 'notes', title: 'Notes', icon: 'check', size: 'medium' },
]

export default function WidgetGridBench() {
  const [items, setItems] = React.useState<WidgetGridItem[]>(() => [...BASE_ITEMS])
  const [editable, setEditable] = React.useState(true)
  const [negativeRowHeight, setNegativeRowHeight] = React.useState(false)
  const [italian, setItalian] = React.useState(false)
  const [outerEscapeCount, setOuterEscapeCount] = React.useState(0)
  const [taskMarks, setTaskMarks] = React.useState(0)

  // Keep keyboard grip focused when clicking external teardown triggers mid-drag so `onGripBlur` does not drop first.
  const keepFocusOnPointer = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
  }

  const handleReset = () => {
    setItems([...BASE_ITEMS])
    setEditable(true)
    setNegativeRowHeight(false)
    setItalian(false)
    setOuterEscapeCount(0)
    setTaskMarks(0)
  }

  const grid = (
    <WidgetGrid
      aria-label="Dashboard"
      items={items}
      rowHeight={negativeRowHeight ? -12 : undefined}
      headingLevel={2}
      onLayoutChange={editable ? setItems : undefined}
      renderItem={(item, size) => (
        <Column gap="xs" align="start">
          <Text variant="note" truncate>{`${item.id}:${size}`}</Text>
          {item.id === 'notes' ? (
            <Button variant="outline" size="sm" onClick={() => setTaskMarks((n) => n + 1)}>
              Mark task
            </Button>
          ) : null}
        </Column>
      )}
    />
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Widget grid bench</Heading>
        <Text variant="muted" data-testid="widget-grid-telemetry">
          {`order:${items.map((item) => item.id).join(',')} editable:${String(editable)} negRow:${String(negativeRowHeight)} it:${String(italian)} outerEsc:${outerEscapeCount} tasks:${taskMarks}`}
        </Text>
      </Column>

      {/* Bench triggers use outline buttons only (zero solid buttons, R3) and never wrap tiles in nested cards (R4). */}
      <Cluster gap="md" wrap>
        <Button
          variant="outline"
          size="sm"
          onMouseDown={keepFocusOnPointer}
          onClick={() => setItems((current) => current.filter((item) => item.id !== 'revenue'))}
        >
          Remove Revenue
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={!editable}
          onMouseDown={keepFocusOnPointer}
          onClick={() => setEditable((value) => !value)}
        >
          Toggle editable
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={negativeRowHeight}
          onClick={() => setNegativeRowHeight((value) => !value)}
        >
          Clamp negative rowHeight
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={italian}
          onClick={() => setItalian((value) => !value)}
        >
          Italian words
        </Button>
        <Button variant="outline" size="sm" onClick={handleReset}>
          Reset grid
        </Button>
      </Cluster>

      <Column
        gap="md"
        data-testid="widget-grid-host"
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOuterEscapeCount((n) => n + 1)
        }}
      >
        {italian ? (
          <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
            {grid}
          </WordsProvider>
        ) : (
          grid
        )}
      </Column>
    </Column>
  )
}
