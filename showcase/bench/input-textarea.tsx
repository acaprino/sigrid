// Isolated bench for `Input`, `Textarea`, `DurationField` and `InputGroup`
// (outline/soft/quiet variants, typing/clearing/selection, readOnly/disabled/aria-invalid, long unbroken text,
// multiline Enter + narrow 240px wrapping, DurationField parts/stepping/presets/None, and InputGroup icon switch,
// single-choice pills, soft variant, text prefix focus, and disabled propagation with empty `start={[]}`).
import * as React from 'react'
import { Button, Cluster, Column, Heading, Icon, Input, Separator, Text, Textarea } from '../../src/primitives'
import {
  DurationField, FormField, InputGroup, InputGroupText,
  type DurationParts, type InputGroupPart,
} from '../../src/components'

const LONG_UNBROKEN_TOKEN =
  'https://deployments.internal.example.com/workspaces/2026-q4-architecture-review-and-continuous-delivery-pipeline-snapshot-0001'

const WRAPPING_NOTES =
  'Field notes automatically wrap onto multiple visual lines whenever the surrounding container narrows to a compact sidebar or phone screen.'

const SEARCH_IN_PILLS = [
  { value: 'name', label: 'Name' },
  { value: 'content', label: 'Content' },
] as const

const LOCKED_SCOPE_PILLS = [
  { value: 'archive', label: 'Archive' },
  { value: 'vault', label: 'Vault' },
] as const

export default function InputTextareaBench() {
  const [projectName, setProjectName] = React.useState('')
  const [softInput, setSoftInput] = React.useState('')
  const [quietInput, setQuietInput] = React.useState('')
  const [longToken, setLongToken] = React.useState(LONG_UNBROKEN_TOKEN)
  const [inputInvalid, setInputInvalid] = React.useState(false)

  const [notes, setNotes] = React.useState(WRAPPING_NOTES)
  const [softNotes, setSoftNotes] = React.useState('')
  const [quietNotes, setQuietNotes] = React.useState('')
  const [textareaInvalid, setTextareaInvalid] = React.useState(true)

  const [duration, setDuration] = React.useState<DurationParts | null>({ hours: 1, minutes: 30 })

  const [fileQuery, setFileQuery] = React.useState('')
  const [filtersOn, setFiltersOn] = React.useState(true)
  const [filterClicks, setFilterClicks] = React.useState(0)
  const [searchIn, setSearchIn] = React.useState('name')
  const [fileSearchDisabled, setFileSearchDisabled] = React.useState(false)

  const [softGroupValue, setSoftGroupValue] = React.useState('')
  const [lockedGroupClicks, setLockedGroupClicks] = React.useState(0)

  const searchStartParts: readonly InputGroupPart[] = React.useMemo(
    () =>
      fileSearchDisabled
        ? []
        : [
            {
              label: 'Filters',
              icon: <Icon name="filter" />,
              pressed: filtersOn,
              onPress: () => {
                setFiltersOn((v) => !v)
                setFilterClicks((n) => n + 1)
              },
            },
          ],
    [fileSearchDisabled, filtersOn],
  )

  const searchEndParts: readonly InputGroupPart[] = React.useMemo(
    () => [
      {
        label: 'Search in',
        pills: SEARCH_IN_PILLS,
        value: searchIn,
        onValueChange: setSearchIn,
      },
    ],
    [searchIn],
  )

  const lockedEndParts: readonly InputGroupPart[] = React.useMemo(
    () => [
      {
        label: 'Locked scope',
        pills: LOCKED_SCOPE_PILLS,
        value: 'archive',
        onValueChange: () => setLockedGroupClicks((n) => n + 1),
      },
    ],
    [],
  )

  const durationSummary = duration ? `${duration.hours}h${duration.minutes}m` : 'none'
  const notesLines = notes === '' ? 0 : notes.split('\n').length

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Input and textarea bench</Heading>
        <Text variant="muted" data-testid="input-textarea-telemetry">
          input:{projectName || 'empty'} soft:{softInput || 'empty'} quiet:{quietInput || 'empty'} notesLines:{notesLines} duration:{durationSummary} query:{fileQuery || 'empty'} filters:{String(filtersOn)} filterClicks:{filterClicks} searchIn:{searchIn} lockedClicks:{lockedGroupClicks}
        </Text>
      </Column>

      {/* Input variants, states, placeholder, readOnly, disabled, and long unbroken text (zero solid buttons per R3). */}
      <Column gap="md" data-testid="input-section">
        <Heading level={2}>Input</Heading>
        <FormField label="Project name">
          <Input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Enter project name"
            aria-invalid={inputInvalid || undefined}
          />
        </FormField>
        <FormField label="Soft input">
          <Input
            variant="soft"
            value={softInput}
            onChange={(e) => setSoftInput(e.target.value)}
            placeholder="Soft fill input"
          />
        </FormField>
        <FormField label="Quiet input">
          <Input
            variant="quiet"
            value={quietInput}
            onChange={(e) => setQuietInput(e.target.value)}
            placeholder="Quiet borderless input"
          />
        </FormField>
        <FormField label="Read-only input">
          <Input readOnly defaultValue="Locked reference ID" />
        </FormField>
        <FormField label="Disabled input">
          <Input disabled defaultValue="Unavailable value" />
        </FormField>
        <FormField label="Long token input">
          <Input
            mono
            value={longToken}
            onChange={(e) => setLongToken(e.target.value)}
          />
        </FormField>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" aria-pressed={inputInvalid} onClick={() => setInputInvalid((v) => !v)}>
            Toggle input invalid
          </Button>
          <Button variant="outline" size="sm" onClick={() => setProjectName('')}>
            Clear project name
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Textarea variants, multiline typing, readOnly, disabled, FormField aria-invalid, and narrow wrapping. */}
      <Column gap="md" data-testid="textarea-section">
        <Heading level={2}>Textarea</Heading>
        <FormField
          label="Release notes"
          error={textareaInvalid ? 'Release notes are required.' : undefined}
        >
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write multiline release notes"
          />
        </FormField>
        <FormField label="Soft notes">
          <Textarea
            variant="soft"
            value={softNotes}
            onChange={(e) => setSoftNotes(e.target.value)}
            placeholder="Soft fill notes"
          />
        </FormField>
        <FormField label="Quiet notes">
          <Textarea
            variant="quiet"
            value={quietNotes}
            onChange={(e) => setQuietNotes(e.target.value)}
            placeholder="Quiet borderless notes"
          />
        </FormField>
        <FormField label="Read-only notes">
          <Textarea readOnly defaultValue="Published changelog entry that stays readable." />
        </FormField>
        <FormField label="Disabled notes">
          <Textarea disabled defaultValue="Archived note cannot be edited." />
        </FormField>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" aria-pressed={textareaInvalid} onClick={() => setTextareaInvalid((v) => !v)}>
            Toggle notes invalid
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* DurationField: real props are strictly `{ value, onChange }` (no disabled/invalid props on component). */}
      <Column gap="md" data-testid="duration-section">
        <Heading level={2}>Duration field</Heading>
        <DurationField value={duration} onChange={setDuration} />
      </Column>

      <Separator decorative />

      {/* InputGroup: start icon toggle, end single-choice pills, soft variant, text prefix focus, disabled + empty start={[]}. */}
      <Column gap="md" data-testid="input-group-section">
        <Heading level={2}>Input group</Heading>
        <FormField label="Find a file">
          <InputGroup
            value={fileQuery}
            onChange={(e) => setFileQuery(e.target.value)}
            placeholder="Search files…"
            disabled={fileSearchDisabled}
            start={searchStartParts}
            end={searchEndParts}
          />
        </FormField>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={fileSearchDisabled}
            onClick={() => setFileSearchDisabled((v) => !v)}
          >
            Toggle search disabled
          </Button>
        </Cluster>
        <FormField label="Soft group">
          <InputGroup
            variant="soft"
            value={softGroupValue}
            onChange={(e) => setSoftGroupValue(e.target.value)}
            placeholder="workspace.example"
            start={<InputGroupText>https://</InputGroupText>}
          />
        </FormField>
        <FormField label="Locked search">
          <InputGroup
            disabled
            defaultValue="Read-only filter"
            start={[]}
            end={lockedEndParts}
          />
        </FormField>
      </Column>
    </Column>
  )
}
