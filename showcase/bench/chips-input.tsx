// Isolated bench for `ChipsInput` (suggestions with/without `openOnClick`, filtering, custom Enter/comma chips,
// deduplication, Backspace & remove trigger deletion, recipients `display`/`invalid`/`separators`/`dot={false}` inside
// `FormField`) and `ChipStrip` (wrapping multi-select with coloured dots & disabled chip, plus horizontally scrolling strip).
import * as React from 'react'
import { COLORS } from '../../src/index'
import { Button, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'
import {
  ChipStrip,
  ChipsInput,
  FieldGroup,
  FieldRow,
  FormField,
  type ChipStripItem,
} from '../../src/components'

const LABELS = ['home', 'work', 'errands'] as const

const ADDRESS_BOOK: Record<string, string> = {
  'ada@example.com': 'Ada Lovelace',
  'alan@example.com': 'Alan Turing',
  'grace@example.com': 'Grace Hopper',
}
const ADDRESS_SEPARATORS = [',', ';', ' '] as const
const isInvalidEmail = (value: string) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const displayPerson = (value: string) => ADDRESS_BOOK[value] ?? value

const BASE_VIEWS = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
] as const

const EXTRA_VIEWS = [
  { value: 'waiting', label: 'Waiting' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'someday', label: 'Someday' },
  { value: 'review', label: 'Review' },
  { value: 'closed', label: 'Closed' },
] as const

export default function ChipsInputBench() {
  const [openClickTags, setOpenClickTags] = React.useState<string[]>(['work'])
  const [typedTags, setTypedTags] = React.useState<string[]>(['work'])
  const [plainTags, setPlainTags] = React.useState<string[]>(['design', 'mobile'])
  const [recipients, setRecipients] = React.useState<string[]>(['ada@example.com'])

  const [selectedFilters, setSelectedFilters] = React.useState<string[]>(['work'])
  const [activeView, setActiveView] = React.useState<string>('all')
  const [expandedStrip, setExpandedStrip] = React.useState(false)

  const toggleFilter = (value: string) => {
    setSelectedFilters((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]))
  }

  const filterItems: readonly ChipStripItem[] = [
    { value: 'inbox', label: 'Inbox', color: COLORS[10], pressed: selectedFilters.includes('inbox') },
    { value: 'work', label: 'Work', color: COLORS[0], pressed: selectedFilters.includes('work') },
    { value: 'home', label: 'Home', color: COLORS[4], pressed: selectedFilters.includes('home') },
    { value: 'errands', label: 'Errands', color: COLORS[7], pressed: selectedFilters.includes('errands') },
    { value: 'archived', label: 'Archived', pressed: false, disabled: true },
    { value: 'urgent', label: 'Urgent', pressed: selectedFilters.includes('urgent') },
  ]

  const viewChoices = expandedStrip ? [...BASE_VIEWS, ...EXTRA_VIEWS] : BASE_VIEWS
  const viewItems: readonly ChipStripItem[] = viewChoices.map((choice) => ({
    value: choice.value,
    label: choice.label,
    pressed: activeView === choice.value,
  }))

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>ChipsInput and ChipStrip bench</Heading>
        <Text variant="muted" data-testid="chips-telemetry">
          openClick:{openClickTags.join(' ')} | typed:{typedTags.join(' ')} | plain:{plainTags.join(' ')} | recipients:{recipients.length} | filters:{selectedFilters.join(' ')} | view:{activeView}
        </Text>
      </Column>

      {/* Suggestions inside FieldGroup/FieldRow: openOnClick vs waiting for typed query */}
      <Column gap="sm" data-testid="suggestions-section">
        <Heading level={2}>Suggestions in FieldRow</Heading>
        <FieldGroup label="Label pickers">
          <FieldRow label="Open on click">
            <ChipsInput
              value={openClickTags}
              onChange={setOpenClickTags}
              suggestions={LABELS}
              openOnClick
              placeholder="No labels"
            />
          </FieldRow>
          <FieldRow label="Typed labels">
            <ChipsInput
              value={typedTags}
              onChange={setTypedTags}
              suggestions={LABELS}
              placeholder="No labels"
            />
          </FieldRow>
        </FieldGroup>
      </Column>

      <Separator decorative />

      {/* Plain ChipsInput (Enter, comma, dedup, blur, Backspace, remove button) & recipients pattern */}
      <Column gap="md" data-testid="plain-chips-section">
        <Heading level={2}>Custom chips and recipients</Heading>
        <FormField label="Project tags" help="Press Enter or comma to add a label.">
          <ChipsInput value={plainTags} onChange={setPlainTags} placeholder="Add a label" />
        </FormField>
        <FormField label="Recipients" help="Separate addresses with comma, semicolon or space.">
          <ChipsInput
            value={recipients}
            onChange={setRecipients}
            placeholder="Add a person"
            display={displayPerson}
            invalid={isInvalidEmail}
            separators={ADDRESS_SEPARATORS}
            dot={false}
            suggestions={Object.keys(ADDRESS_BOOK)}
          />
        </FormField>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setPlainTags(['design', 'mobile'])}>
            Reset tags
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* ChipStrip: wrapping multi-select with dots & disabled chip + horizontally scrolling single-select strip */}
      <Column gap="md" data-testid="chip-strip-section">
        <Heading level={2}>ChipStrip</Heading>
        <ChipStrip
          aria-label="Category filters"
          surface="card"
          wrap
          items={filterItems}
          onToggle={toggleFilter}
        />
        <ChipStrip
          aria-label="Quick views"
          surface="sheet"
          items={viewItems}
          onToggle={setActiveView}
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={expandedStrip}
            onClick={() => setExpandedStrip((v) => !v)}
          >
            More strip chips
          </Button>
        </Cluster>
      </Column>
    </Column>
  )
}
