// Isolated bench for `Select` (controlled selection, disabled option, long label, placeholder, grouped options,
// colour marks, tags, `renderPreview` card layout, compact `size="sm"`, `soft` & `quiet` variants, `disabled`,
// `invalid`, portal escape out of `overflow-hidden`).
import * as React from 'react'
import { COLORS } from '../../src/index'
import {
  Button, Cluster, Column, Dot, Heading, Icon, Select, Separator, Text,
  type SelectGroup, type SelectOption,
} from '../../src/primitives'

type ViewOption = SelectOption & { disabled?: boolean }
type FolderOption = SelectOption & { color?: string }
type DirectionOption = SelectOption & { kind: 'focus' | 'kinetic' | 'brera' | 'velina' }

const VIEW_OPTIONS: readonly ViewOption[] = [
  { value: 'drafts', label: 'Drafts' },
  { value: 'shared', label: 'Shared' },
  { value: 'locked', label: 'Archived vault (read-only)', disabled: true },
  { value: 'quarterly', label: 'Quarterly workspace architecture review & sign-off folder' },
]

const FOLDER_ROOT_OPTIONS: readonly FolderOption[] = [
  { value: 'inbox', label: 'Inbox', description: 'Unfiled incoming items', color: COLORS[10] },
]

const FOLDER_GROUPS: readonly SelectGroup<FolderOption>[] = [
  {
    label: 'Personal',
    options: [
      { value: 'travel', label: 'Travel', color: COLORS[7] },
      { value: 'contracts', label: 'Contracts', color: COLORS[4], tags: ['Pinned'] },
    ],
  },
  {
    label: 'Team',
    options: [
      {
        value: 'reports',
        label: 'Reports',
        description: 'Quarterly snapshots',
        color: COLORS[0],
        tags: ['Read only', 'Shared'],
      },
    ],
  },
]

const DIRECTION_OPTIONS: readonly DirectionOption[] = [
  {
    value: 'focus',
    label: 'Focus',
    description: 'ADHD calm workspace with one clear focal action and quiet hairlines.',
    tags: ['Default'],
    kind: 'focus',
  },
  {
    value: 'kinetic',
    label: 'Kinetic',
    description: 'Sport & nutrition telemetry cards tuned for mobile readability and quick glance checks.',
    kind: 'kinetic',
  },
  {
    value: 'brera',
    label: 'Brera',
    description: 'Boardroom report console on ivory paper with serif figures.',
    kind: 'brera',
  },
  {
    value: 'velina',
    label: 'Velina',
    description: 'Warm paper sheets paired with clean tabular numbers.',
    kind: 'velina',
  },
]

export default function SelectBench() {
  const [view, setView] = React.useState('drafts')
  const [disabled, setDisabled] = React.useState(false)
  const [invalid, setInvalid] = React.useState(false)

  const [folder, setFolder] = React.useState('travel')
  const [direction, setDirection] = React.useState('focus')

  const [softVal, setSoftVal] = React.useState('shared')
  const [quietVal, setQuietVal] = React.useState('drafts')
  const [clippedVal, setClippedVal] = React.useState('')

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Select bench</Heading>
        <Text variant="muted" data-testid="select-telemetry">
          view:{view || 'empty'} folder:{folder} direction:{direction} clipped:{clippedVal || 'empty'}
        </Text>
      </Column>

      {/* Primary controlled select with disabled option, long label, placeholder and state toggles */}
      <Column gap="sm">
        <Heading level={2}>Primary select</Heading>
        <Select
          aria-label="View"
          options={VIEW_OPTIONS}
          value={view}
          onValueChange={setView}
          placeholder="Choose a view"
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
          <Button variant="ghost" size="sm" onClick={() => setView('')}>
            Clear view
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Grouped options, colour marks and tags */}
      <Column gap="sm">
        <Heading level={2}>Groups, marks and tags</Heading>
        <Select
          aria-label="Destination folder"
          options={FOLDER_ROOT_OPTIONS}
          groups={FOLDER_GROUPS}
          value={folder}
          onValueChange={setFolder}
          renderMark={(o) => (o.color ? <Dot color={o.color} /> : null)}
        />
      </Column>

      <Separator decorative />

      {/* Visual preview card grid (`renderPreview`) */}
      <Column gap="sm">
        <Heading level={2}>Preview cards</Heading>
        <Select
          aria-label="Direction"
          options={DIRECTION_OPTIONS}
          value={direction}
          onValueChange={setDirection}
          renderMark={(o) => (
            <Icon
              name={
                o.kind === 'kinetic'
                  ? 'layout'
                  : o.kind === 'brera'
                    ? 'structure'
                    : o.kind === 'velina'
                      ? 'file'
                      : 'inbox'
              }
            />
          )}
          renderPreview={(o) => (
            <div
              data-preview-id={o.value}
              className="flex h-12 w-full gap-1 rounded-sm bg-paper p-2 outline-1 -outline-offset-1 outline-(--image-outline)"
            >
              {o.kind === 'kinetic' ? (
                <div className="grid flex-1 grid-cols-2 gap-1">
                  <span className="rounded-sm bg-selected" />
                  <span className="rounded-sm bg-ink/10" />
                  <span className="rounded-sm bg-ink/10" />
                  <span className="rounded-sm bg-accent-soft" />
                </div>
              ) : o.kind === 'brera' ? (
                <>
                  <span className="flex-1 rounded-sm border border-line bg-raised" />
                  <span className="flex-1 rounded-sm border border-accent-mark bg-selected" />
                  <span className="flex-1 rounded-sm border border-line bg-raised" />
                </>
              ) : o.kind === 'velina' ? (
                <div className="mx-auto flex w-20 flex-col gap-1 rounded-sm border border-line bg-raised p-1">
                  <span className="h-1.5 w-3/4 rounded-sm bg-ink/30" />
                  <span className="h-1 w-full rounded-sm bg-ink/15" />
                </div>
              ) : (
                <>
                  <div className="flex w-10 flex-col gap-1">
                    <span className="h-2 rounded-sm bg-selected" />
                    <span className="h-2 rounded-sm bg-ink/10" />
                  </div>
                  <span className="flex-1 rounded-sm border border-line bg-raised" />
                </>
              )}
            </div>
          )}
        />
      </Column>

      <Separator decorative />

      {/* Variants (`soft`, compact `sm` `quiet`) and overflow:hidden portal escape */}
      <Column gap="sm">
        <Heading level={2}>Variants and portal escape</Heading>
        <Select
          aria-label="Soft view"
          variant="soft"
          options={VIEW_OPTIONS}
          value={softVal}
          onValueChange={setSoftVal}
        />
        <Select
          aria-label="Quiet compact view"
          size="sm"
          variant="quiet"
          options={VIEW_OPTIONS}
          value={quietVal}
          onValueChange={setQuietVal}
        />
        <div data-testid="overflow-box" className="overflow-hidden rounded-md border border-line bg-raised p-3">
          <Select
            aria-label="Clipped host view"
            options={VIEW_OPTIONS}
            value={clippedVal}
            onValueChange={setClippedVal}
            placeholder="Opens outside clipped box"
          />
        </div>
      </Column>
    </Column>
  )
}
