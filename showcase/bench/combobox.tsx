// Isolated bench for `Combobox` (filtering, keyboard nav, blur revert, loading/error/empty/disabled/invalid,
// variants/sizes, portal escape from overflow:hidden, nested Escape in Dialog and Popover, bottom-edge positioning).
import * as React from 'react'
import { FormField } from '../../src/components'
import {
  Button, Cluster, Column, Combobox, DialogContent, DialogRoot, DialogTitle, Heading, Popover, PopoverContent,
  PopoverTrigger, Separator, Text, type ComboboxOption,
} from '../../src/primitives'

const PEOPLE: readonly ComboboxOption[] = [
  { value: 'ada', label: 'Ada Lovelace', detail: 'ada@analytical.engine' },
  { value: 'alan', label: 'Alan Turing', detail: 'alan@bletchley.uk' },
  { value: 'grace', label: 'Grace Hopper', detail: 'grace@compiler.navy' },
  { value: 'margaret', label: 'Margaret Hamilton', detail: 'margaret@apollo.mit', disabled: true },
  { value: 'katherine', label: 'Katherine Johnson — Orbital Mechanics Lead', detail: 'katherine@langley.nasa' },
]

export default function ComboboxBench() {
  const [assignee, setAssignee] = React.useState<string | null>('ada')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | undefined>(undefined)
  const [disabled, setDisabled] = React.useState(false)
  const [invalid, setInvalid] = React.useState(false)

  const [softVal, setSoftVal] = React.useState<string | null>('alan')
  const [quietVal, setQuietVal] = React.useState<string | null>('grace')
  const [clippedVal, setClippedVal] = React.useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [dialogOwner, setDialogOwner] = React.useState<string | null>(null)
  const [dialogCloseCount, setDialogCloseCount] = React.useState(0)

  const [popoverOpen, setPopoverOpen] = React.useState(false)
  const [popoverOwner, setPopoverOwner] = React.useState<string | null>(null)
  const [popoverCloseCount, setPopoverCloseCount] = React.useState(0)

  const [bottomVal, setBottomVal] = React.useState<string | null>(null)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Combobox bench</Heading>
        <Text variant="muted" data-testid="combobox-telemetry">
          assignee:{assignee ?? 'null'} dialogClosed:{dialogCloseCount} popoverClosed:{popoverCloseCount}
        </Text>
      </Column>

      {/* Main controlled combobox with state switches */}
      <Column gap="sm">
        <Heading level={2}>Primary combobox</Heading>
        <Combobox
          aria-label="Assignee"
          options={PEOPLE}
          value={assignee}
          onValueChange={setAssignee}
          placeholder="Search people…"
          emptyText="No people match"
          loading={loading}
          loadingText="Searching directory…"
          error={error}
          disabled={disabled}
          invalid={invalid}
        />
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" aria-pressed={loading} onClick={() => setLoading((v) => !v)}>
            Toggle loading
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={Boolean(error)}
            onClick={() => setError((prev) => (prev ? undefined : 'Directory unavailable'))}
          >
            Toggle error
          </Button>
          <Button variant="outline" size="sm" aria-pressed={disabled} onClick={() => setDisabled((v) => !v)}>
            Toggle disabled
          </Button>
          <Button variant="outline" size="sm" aria-pressed={invalid} onClick={() => setInvalid((v) => !v)}>
            Toggle invalid
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setAssignee(null)}>
            Clear assignee
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Variants, compact sizing, and overflow:hidden clipping host */}
      <Column gap="sm">
        <Heading level={2}>Variants and portal escape</Heading>
        <Combobox
          aria-label="Soft assignee"
          variant="soft"
          options={PEOPLE}
          value={softVal}
          onValueChange={setSoftVal}
        />
        <Combobox
          aria-label="Quiet compact assignee"
          size="sm"
          variant="quiet"
          options={PEOPLE}
          value={quietVal}
          onValueChange={setQuietVal}
        />
        <div data-testid="overflow-box" className="overflow-hidden rounded-md border border-line bg-raised p-3">
          <Combobox
            aria-label="Clipped host assignee"
            options={PEOPLE}
            value={clippedVal}
            onValueChange={setClippedVal}
            placeholder="Opens outside clipped box"
          />
        </div>
      </Column>

      <Separator decorative />

      {/* Nested Escape layering inside Dialog and Popover */}
      <Column gap="sm">
        <Heading level={2}>Nested overlay Escape layering</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
            Open combobox in dialog
          </Button>
          <DialogRoot
            open={dialogOpen}
            onOpenChange={(next) => {
              if (!next) setDialogCloseCount((n) => n + 1)
              setDialogOpen(next)
            }}
          >
            <DialogContent>
              <DialogTitle>Edit event</DialogTitle>
              <Combobox
                aria-label="Dialog owner"
                options={PEOPLE}
                value={dialogOwner}
                onValueChange={setDialogOwner}
              />
            </DialogContent>
          </DialogRoot>

          <Popover
            open={popoverOpen}
            onOpenChange={(next) => {
              if (!next) setPopoverCloseCount((n) => n + 1)
              setPopoverOpen(next)
            }}
          >
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">Open combobox in popover</Button>
            </PopoverTrigger>
            <PopoverContent aria-label="Filter popover">
              <Column gap="sm">
                <Combobox
                  aria-label="Popover owner"
                  options={PEOPLE}
                  value={popoverOwner}
                  onValueChange={setPopoverOwner}
                />
                <Button variant="outline" size="sm" onClick={() => setPopoverOpen(false)}>
                  Apply filter
                </Button>
              </Column>
            </PopoverContent>
          </Popover>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Bottom combobox for viewport edge placement check */}
      <Column gap="sm">
        <Heading level={2}>Viewport edge combobox</Heading>
        <FormField label="Edge assignee">
          <Combobox options={PEOPLE} value={bottomVal} onValueChange={setBottomVal} placeholder="Edge placement test" />
        </FormField>
      </Column>
    </Column>
  )
}
