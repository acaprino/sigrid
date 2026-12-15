// Isolated bench for `Checkbox` (controlled/uncontrolled, indeterminate parent/children group, standalone label-less
// control, keyboard Space, disabled, invalid, custom color accents, interaction sound cues, and narrow-container wrapping).
import * as React from 'react'
import { Button, Checkbox, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'

export default function CheckboxBench() {
  const [controlled, setControlled] = React.useState(false)
  const [changeCount, setChangeCount] = React.useState(0)
  const [uncontrolledSeen, setUncontrolledSeen] = React.useState(true)
  const [disabledChanges, setDisabledChanges] = React.useState(0)
  const [invalid, setInvalid] = React.useState(true)
  const [invalidChecked, setInvalidChecked] = React.useState(false)
  const [standalone, setStandalone] = React.useState(false)

  const [includeDrafts, setIncludeDrafts] = React.useState(true)
  const [includeArchived, setIncludeArchived] = React.useState(false)

  const checkedChildren = (includeDrafts ? 1 : 0) + (includeArchived ? 1 : 0)
  const selectAllState: boolean | 'indeterminate' =
    checkedChildren === 2 ? true : checkedChildren === 1 ? 'indeterminate' : false

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Checkbox bench</Heading>
        <Text variant="muted" data-testid="checkbox-telemetry">
          controlled:{String(controlled)} uncontrolled:{String(uncontrolledSeen)} changes:{changeCount} disabled:{disabledChanges} standalone:{String(standalone)} group:{String(selectAllState)} children:{checkedChildren}/2
        </Text>
      </Column>

      {/* Core states: controlled, uncontrolled, disabled and invalid (zero solid buttons to satisfy R3). */}
      <Column gap="md">
        <Heading level={2}>Core states</Heading>
        <Column gap="md" align="start">
          <Checkbox
            checked={controlled}
            onCheckedChange={(next) => {
              setControlled(next === true)
              setChangeCount((n) => n + 1)
            }}
            label="Automatic backups"
          />
          <Checkbox
            defaultChecked
            onCheckedChange={(next) => setUncontrolledSeen(next === true)}
            label="Email notifications"
          />
          <Checkbox
            disabled
            onCheckedChange={() => setDisabledChanges((n) => n + 1)}
            label="Maintenance lock"
          />
          <Checkbox
            aria-invalid={invalid || undefined}
            checked={invalidChecked}
            onCheckedChange={(next) => setInvalidChecked(next === true)}
            label="Accept terms"
          />
        </Column>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" onClick={() => setControlled((v) => !v)}>
            Flip controlled
          </Button>
          <Button variant="outline" size="sm" aria-pressed={invalid} onClick={() => setInvalid((v) => !v)}>
            Toggle invalid
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Indeterminate "Select all" parent synced with two child checkboxes */}
      <Column gap="md">
        <Heading level={2}>Indeterminate selection</Heading>
        <Column gap="sm" align="start">
          <Checkbox
            checked={selectAllState}
            onCheckedChange={(next) => {
              const all = next === true
              setIncludeDrafts(all)
              setIncludeArchived(all)
            }}
            label="Select all"
          />
          <Column gap="md" pad="sm" align="start">
            <Checkbox
              checked={includeDrafts}
              onCheckedChange={(next) => setIncludeDrafts(next === true)}
              label="Include drafts"
            />
            <Checkbox
              checked={includeArchived}
              onCheckedChange={(next) => setIncludeArchived(next === true)}
              label="Include archived"
            />
          </Column>
        </Column>
      </Column>

      <Separator decorative />

      {/* Standalone label-less checkbox (`<label data-slot="checkbox">`) named via aria-label */}
      <Column gap="lg">
        <Heading level={2}>Standalone control</Heading>
        <Column gap="xl" align="start">
          <Checkbox
            aria-label="Pin to sidebar"
            checked={standalone}
            onCheckedChange={(next) => setStandalone(next === true)}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* Custom accent colours (named hue and custom hex vs default accent) */}
      <Column gap="md">
        <Heading level={2}>Custom accents</Heading>
        <Column gap="md" align="start">
          <Checkbox defaultChecked label="Default accent" />
          <Checkbox defaultChecked color="red" label="Red accent" />
          <Checkbox defaultChecked color="#0f766e" label="Teal hex accent" />
        </Column>
      </Column>

      <Separator decorative />

      {/* Long wrapping label for narrow container adaptivity */}
      <Column gap="md">
        <Heading level={2}>Long wrapping label</Heading>
        <Checkbox
          defaultChecked
          label="Automatically synchronize offline field recordings and encrypted workspace attachments whenever unmetered Wi-Fi becomes available"
        />
      </Column>
    </Column>
  )
}
