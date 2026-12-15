// Isolated bench for `SearchableSelect` (14 options including disabled and long labels, click/Enter/ArrowDown open,
// search auto-focus and filtering, empty status, keyboard commit and Escape focus return, sm/quiet/soft variants,
// disabled/invalid states, portal escape from overflow:hidden, and viewport-edge placement).
import * as React from 'react'
import { Button, Cluster, Column, Heading, Separator, Text, type ComboboxOption } from '../../src/primitives'
import { SearchableSelect } from '../../src/components'

const OFFICES: readonly ComboboxOption[] = [
  { value: 'milan', label: 'Milan', detail: 'Europe/Rome · UTC+1' },
  { value: 'zurich', label: 'Zurich', detail: 'Europe/Zurich · UTC+1' },
  { value: 'london', label: 'London', detail: 'Europe/London · UTC+0' },
  {
    value: 'reykjavik',
    label: 'Reykjavik — Maintenance Window Closed',
    detail: 'Atlantic/Reykjavik · UTC+0',
    disabled: true,
  },
  { value: 'lisbon', label: 'Lisbon', detail: 'Europe/Lisbon · UTC+0' },
  { value: 'berlin', label: 'Berlin', detail: 'Europe/Berlin · UTC+1' },
  { value: 'stockholm', label: 'Stockholm', detail: 'Europe/Stockholm · UTC+1' },
  { value: 'tokyo', label: 'Tokyo', detail: 'Asia/Tokyo · UTC+9' },
  { value: 'kyoto', label: 'Kyoto', detail: 'Asia/Tokyo · UTC+9' },
  { value: 'seoul', label: 'Seoul', detail: 'Asia/Seoul · UTC+9' },
  { value: 'singapore', label: 'Singapore', detail: 'Asia/Singapore · UTC+8' },
  { value: 'sydney', label: 'Sydney', detail: 'Australia/Sydney · UTC+10' },
  { value: 'toronto', label: 'Toronto', detail: 'America/Toronto · UTC-5' },
  {
    value: 'san-francisco',
    label: 'San Francisco — Pacific Operations & Distributed Architecture Hub',
    detail: 'America/Los_Angeles · UTC-8',
  },
]

export default function SearchableSelectBench() {
  const [office, setOffice] = React.useState<string | null>('milan')
  const [disabled, setDisabled] = React.useState(false)
  const [invalid, setInvalid] = React.useState(false)

  const [softOffice, setSoftOffice] = React.useState<string | null>('zurich')
  const [quietOffice, setQuietOffice] = React.useState<string | null>('berlin')
  const [clippedOffice, setClippedOffice] = React.useState<string | null>(null)
  const [edgeOffice, setEdgeOffice] = React.useState<string | null>(null)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>SearchableSelect bench</Heading>
        <Text variant="muted" data-testid="searchable-select-telemetry">
          office:{office ?? 'null'} soft:{softOffice ?? 'null'} quiet:{quietOffice ?? 'null'} clipped:{clippedOffice ?? 'null'}
        </Text>
      </Column>

      {/* Primary controlled SearchableSelect with state switches */}
      <Column gap="sm">
        <Heading level={2}>Primary searchable select</Heading>
        <SearchableSelect
          aria-label="Office"
          options={OFFICES}
          value={office}
          onValueChange={setOffice}
          placeholder="Choose an office…"
          searchLabel="Search offices"
          emptyText="No offices match"
          disabled={disabled}
          invalid={invalid}
        />
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" aria-pressed={disabled} onClick={() => setDisabled((v) => !v)}>
            Toggle disabled
          </Button>
          <Button variant="outline" size="sm" aria-pressed={invalid} onClick={() => setInvalid((v) => !v)}>
            Toggle invalid
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setOffice(null)}>
            Clear office
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Variants, compact sm sizing, and overflow:hidden clipping host */}
      <Column gap="sm">
        <Heading level={2}>Variants and portal escape</Heading>
        <SearchableSelect
          aria-label="Soft office"
          variant="soft"
          options={OFFICES}
          value={softOffice}
          onValueChange={setSoftOffice}
          searchLabel="Search soft offices"
        />
        <Cluster gap="sm" align="center">
          <SearchableSelect
            aria-label="Quiet compact office"
            size="sm"
            variant="quiet"
            options={OFFICES}
            value={quietOffice}
            onValueChange={setQuietOffice}
            searchLabel="Search compact offices"
          />
        </Cluster>
        <div data-testid="overflow-box" className="overflow-hidden rounded-md border border-line bg-raised p-3">
          <SearchableSelect
            aria-label="Clipped host office"
            options={OFFICES}
            value={clippedOffice}
            onValueChange={setClippedOffice}
            placeholder="Opens outside clipped box"
            searchLabel="Search clipped offices"
          />
        </div>
      </Column>

      <Separator decorative />

      {/* Bottom picker for viewport edge placement check */}
      <Column gap="sm">
        <Heading level={2}>Viewport edge searchable select</Heading>
        <SearchableSelect
          aria-label="Edge office"
          options={OFFICES}
          value={edgeOffice}
          onValueChange={setEdgeOffice}
          placeholder="Edge placement test"
          searchLabel="Search edge offices"
        />
      </Column>
    </Column>
  )
}
