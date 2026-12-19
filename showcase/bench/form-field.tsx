// Isolated bench for `FormField`, `FieldGroup`, `FieldRow`, `FieldDefaults`, field variant parity (`outline`,
// `soft`, `quiet`), `Select` quiet `edge="start"`, `InputGroup` start/end parts, pickers inside `FieldRow`
// (desktop outline search + phone bottom sheet), and `FormField` `errorKey` recoil.
import * as React from 'react'
import {
  Button,
  Card,
  Cluster,
  Column,
  Combobox,
  Heading,
  Icon,
  Input,
  Select,
  Separator,
  Text,
  Textarea,
} from '../../src/primitives'
import {
  ChipsInput,
  DateField,
  FieldDefaults,
  FieldGroup,
  FieldRow,
  FormField,
  InputGroup,
  SearchableSelect,
} from '../../src/components'

const OPTIONS = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'work', label: 'Work' },
] as const

export default function FormFieldBench() {
  const [title, setTitle] = React.useState('')
  const [titleError, setTitleError] = React.useState<string | undefined>('Title is required')
  const [place, setPlace] = React.useState('inbox')
  const [dueDate, setDueDate] = React.useState<string | null>('2026-12-08')
  const [startDate, setStartDate] = React.useState<string | null>('2026-12-01')

  const [msgFrom, setMsgFrom] = React.useState('inbox')
  const [msgTo, setMsgTo] = React.useState<string[]>([])
  const [ccOpen, setCcOpen] = React.useState(false)
  const [rowTags, setRowTags] = React.useState<string[]>([])

  const [quietPlace, setQuietPlace] = React.useState('inbox')
  const [cascadeSoft, setCascadeSoft] = React.useState('inbox')

  const [recoilKey, setRecoilKey] = React.useState(0)

  const [project, setProject] = React.useState<string | null>('inbox')
  const [repeat, setRepeat] = React.useState('inbox')

  const [softSelect, setSoftSelect] = React.useState('inbox')
  const [softSearch, setSoftSearch] = React.useState<string | null>('inbox')
  const [softDate, setSoftDate] = React.useState<string | null>('2026-12-08')
  const [softCombo, setSoftCombo] = React.useState<string | null>('inbox')
  const [softChips, setSoftChips] = React.useState<string[]>(['Design'])

  const [edgeQuiet, setEdgeQuiet] = React.useState('inbox')
  const [edgeOutline, setEdgeOutline] = React.useState('inbox')

  const [filtersOn, setFiltersOn] = React.useState(true)
  const [searchIn, setSearchIn] = React.useState('name')
  const [findDisabled, setFindDisabled] = React.useState(false)
  const [exportError, setExportError] = React.useState(false)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>FormField and FieldGroup bench</Heading>
        <Text variant="muted" data-testid="form-field-telemetry">
          place:{place} due:{dueDate ?? 'null'} start:{startDate ?? 'null'} project:{project ?? 'null'} repeat:{repeat} searchIn:{searchIn} filters:{String(filtersOn)} cc:{String(ccOpen)} recoilKey:{recoilKey}
        </Text>
      </Column>

      {/* Raised FieldGroup: required + error wiring, quiet defaults, icon deduplication, explicit outline, stack help */}
      <Column gap="sm" data-testid="schedule-section">
        <Heading level={2}>Schedule group</Heading>
        <FieldGroup label="Schedule">
          <FieldRow label="Title" required error={titleError}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </FieldRow>
          <FieldRow label="Place" icon={<Icon name="inbox" />}>
            <Select options={OPTIONS} value={place} onValueChange={setPlace} />
          </FieldRow>
          <FieldRow label="Due date" icon={<Icon name="date" />}>
            <DateField value={dueDate} onChange={setDueDate} />
          </FieldRow>
          <FieldRow
            label="Start date"
            icon={<Icon name="date" />}
            end={
              <Button variant="ghost" size="sm" onClick={() => setStartDate(null)}>
                Clear
              </Button>
            }
          >
            <DateField value={startDate} onChange={setStartDate} />
          </FieldRow>
          <FieldRow label="Explicit outline">
            <Input variant="outline" defaultValue="Kept" />
          </FieldRow>
          <FieldRow label="Notes" layout="stack" help="Markdown is supported.">
            <Textarea defaultValue="Hello" />
          </FieldRow>
        </FieldGroup>
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={Boolean(titleError)}
            onClick={() => setTitleError((prev) => (prev ? undefined : 'Title is required'))}
          >
            Toggle title error
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Quiet FieldGroup: fill rows vs default inline rows */}
      <Column gap="sm" data-testid="message-section">
        <Heading level={2}>Message header rows</Heading>
        <FieldGroup variant="quiet" aria-label="Message header">
          <FieldRow layout="fill" label="From">
            <Select options={OPTIONS} value={msgFrom} onValueChange={setMsgFrom} />
          </FieldRow>
          <FieldRow
            layout="fill"
            label="To"
            end={
              <Button variant="ghost" size="sm" aria-pressed={ccOpen} onClick={() => setCcOpen((v) => !v)}>
                Cc
              </Button>
            }
          >
            <ChipsInput value={msgTo} onChange={setMsgTo} />
          </FieldRow>
          <FieldRow layout="fill" label="Subject">
            <Input defaultValue="Quote" />
          </FieldRow>
          <FieldRow label="Inline">
            <Input defaultValue="End" />
          </FieldRow>
          <FieldRow label="Tags">
            <ChipsInput value={rowTags} onChange={setRowTags} placeholder="No labels" />
          </FieldRow>
        </FieldGroup>
      </Column>

      <Separator decorative />

      {/* Quiet FieldGroup inside raised Card (R4 clean) + FieldDefaults cascade with local overrides */}
      <Column gap="md" data-testid="card-cascade-section">
        <Heading level={2}>Quiet card and FieldDefaults cascade</Heading>
        <Card>
          <FieldGroup variant="quiet" label="Quiet metadata">
            <FieldRow label="Metadata place">
              <Select options={OPTIONS} value={quietPlace} onValueChange={setQuietPlace} />
            </FieldRow>
            <FieldRow label="Metadata notes" layout="stack">
              <Textarea defaultValue="Flush note" />
            </FieldRow>
          </FieldGroup>
        </Card>
        <FieldDefaults variant="quiet">
          <Column gap="md">
            <FormField label="Inherited quiet">
              <Input defaultValue="A" />
            </FormField>
            <FormField label="FormField soft" variant="soft">
              <Select options={OPTIONS} value={cascadeSoft} onValueChange={setCascadeSoft} />
            </FormField>
            <FormField label="Override outline">
              <Input variant="outline" defaultValue="B" />
            </FormField>
          </Column>
        </FieldDefaults>
      </Column>

      <Separator decorative />

      {/* FormField errorKey recoil on repeated failed submission */}
      <Column gap="sm" data-testid="recoil-section">
        <Heading level={2}>Error recoil</Heading>
        <FormField label="Email" error="Invalid email" errorKey={recoilKey} animated>
          <Input defaultValue="bad" />
        </FormField>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setRecoilKey((n) => n + 1)}>
            Re-validate
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* SearchableSelect & Select inside FieldRow (outlined popup search & phone bottom sheet) */}
      <Column gap="sm" data-testid="pickers-section">
        <Heading level={2}>Row pickers</Heading>
        <FieldGroup label="Pickers">
          <FieldRow label="Project">
            <SearchableSelect options={OPTIONS} value={project} onValueChange={setProject} />
          </FieldRow>
          <FieldRow label="Repeat">
            <Select options={OPTIONS} value={repeat} onValueChange={setRepeat} />
          </FieldRow>
        </FieldGroup>
      </Column>

      <Separator decorative />

      {/* Soft & quiet variant parity across all fields, 44px touch height, quiet Select edge, and InputGroup parts */}
      <Column gap="md" data-testid="variants-section">
        <Heading level={2}>Soft, quiet and edge variants</Heading>
        <Column gap="sm" data-testid="soft-variants">
          <Input aria-label="Soft input" variant="soft" defaultValue="Draft" />
          <Textarea aria-label="Soft notes" variant="soft" defaultValue="Soft note" />
          <Select aria-label="Soft select" variant="soft" options={OPTIONS} value={softSelect} onValueChange={setSoftSelect} />
          <SearchableSelect aria-label="Soft search" variant="soft" options={OPTIONS} value={softSearch} onValueChange={setSoftSearch} />
          <DateField aria-label="Soft date" variant="soft" value={softDate} onChange={setSoftDate} />
          <Combobox aria-label="Soft combo" variant="soft" options={OPTIONS} value={softCombo} onValueChange={setSoftCombo} />
          <ChipsInput aria-label="Soft labels" variant="soft" value={softChips} onChange={setSoftChips} />
          <InputGroup aria-label="Soft group" variant="soft" defaultValue="Query" />
        </Column>

        <Column gap="sm" data-testid="quiet-variants">
          <Input aria-label="Quiet input" variant="quiet" defaultValue="Quiet draft" />
          <Select aria-label="Status edge" variant="quiet" edge="start" options={OPTIONS} value={edgeQuiet} onValueChange={setEdgeQuiet} />
          <Select aria-label="Outlined edge" edge="start" options={OPTIONS} value={edgeOutline} onValueChange={setEdgeOutline} />
        </Column>

        <Column gap="sm" data-testid="input-group-parts">
          <InputGroup
            aria-label="Find a file"
            disabled={findDisabled}
            start={
              findDisabled
                ? []
                : [{ label: 'Filters', icon: <Icon name="filter" />, pressed: filtersOn, onPress: () => setFiltersOn((v) => !v) }]
            }
            end={[
              {
                label: 'Search in',
                pills: [
                  { value: 'name', label: 'Name' },
                  { value: 'content', label: 'Content' },
                ],
                value: searchIn,
                onValueChange: setSearchIn,
              },
            ]}
          />
          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={findDisabled}
              onClick={() => setFindDisabled((v) => !v)}
            >
              Toggle find disabled
            </Button>
          </Cluster>
        </Column>
      </Column>
      <Column gap="sm">
        <FieldGroup collapsible variant="quiet" label="Export details" summary="PDF">
          <FieldRow label="File name" error={exportError ? 'Check the file name' : undefined}>
            <Input defaultValue="Report" />
          </FieldRow>
        </FieldGroup>
        <Button variant="outline" onClick={() => setExportError(!exportError)}>Toggle export error</Button>
      </Column>
    </Column>
  )
}
