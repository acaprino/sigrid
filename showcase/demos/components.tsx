// Live demos for @acaprino/sigrid/components and the chart entry.
import * as React from 'react'
import { DatePicker } from '@ark-ui/react/date-picker'
import { parseDate } from '@internationalized/date'
import {
  applyTheme, applyThemePreset, BACKDROP, BASE_THEME, cn, COLOR_HARMONIES, COLORS, EmojiProvider, harmonyColors, isColorHarmony, TAG_COLOR, TAG_HUES, type ThemeScheme,
  TAG_PILL, type ColorHarmony, type EmojiPack, type EmojiPackId, useLocale, useWords,
} from '../../src/index'
import {
  Badge, Button, Card as SampleCard, Cluster, Column, DialogClose, DialogContent, DialogRoot, DialogTitle,
  DialogTrigger, Dot, Heading, Icon, Input, Select, Swatches, Switch, Text, Textarea,
  ToggleGroup, ToggleGroupItem, Tooltip, type DialogWidth,
} from '../../src/primitives'
import {
  AttachmentMarks, AvatarGroup, BarList, Calendar, calendarWords, CardCarousel, CategoryBar, ChainOfThought, ChipsInput, ColorFan, ColorPicker, ConfirmDialog,
  Conversation, CopyButton, DateField, DateRangeField, DateTimeField, dayPicks, DescriptionList, Dialog, Disclosure,
  DurationField, EmojiPicker, EmojiPickerCategories, EmojiPickerColor, EmojiPickerContent, EmojiPickerFooter,
  EmojiPickerHeader, EmojiPickerList, EmojiPickerPreview, EmojiPickerSearch, EmojiPickerSets, EmojiPickerSkinTone,
  EmojiPickerTrigger, EmojiPickerValue, Empty, FieldDefaults, FieldGroup, FieldRow, FileDrop, FilterBar, FilterPopover, formatInquiryAnswer, FormField,
  HTML_FILE_MAX_BYTES, HtmlFileViewer, InlineMarkdown, InputGroup, InputGroupButton, InputGroupPills, InputGroupText, Inquiry, ItemGroup, ItemList, ItemRow, Lightbox,
  MarkdownBlocks, Message, Note, OverflowList, PermissionRequest, PromptInput, rangePicks, Reasoning,
  SearchableSelect, SearchField, SettingRow, SpeedDial, Steps, Suggestions, SwipeRow, Toasts, ToolCall, Tracker, Tree,
  applySkinTone, createEmojiSet, createIconSet, searchPickerItems, useEmojiPicker,
  type BarListItem, type DateRange, type EmojiPickerItem, type FileDropRefusal, type FilterField, type FilterRule, type InquiryDecision, type PromptInputMark, type StepItem,
  type ThoughtStep, type ToastItem, type TrackerSlot, type TreeNode,
} from '../../src/components'
import { FOCUS_RING } from '../../src/lib/focus'
import { Cell, Row, Section, See } from '../parts'
import { isOpenDemo } from '../look-state'
import { PAINT_CARDS } from './color-fan-data'
import { FIELD_NOTE } from './html-sample'
import { ARTICLE, Forced, MARKDOWN, PICTURES, SwipeRowsDemo, TOASTS, useSampleTaskRows } from './shared'
import { GeneratedAvatar } from '../../src/avatar-picker'
import { BarChart, ComboChart, FileMap, Heatmap, LineChart, PieChart, RadialGauge, Treemap, type HeatmapDay } from '../../src/chart'

const SIGNUP = [
  { label: 'Account', description: 'Email and password' },
  { label: 'Profile', description: 'Your name and a photo' },
  { label: 'Plan', description: 'Free, or paid by the month' },
  { label: 'Done' },
]
const IMPORT = [{ label: 'Upload' }, { label: 'Read' }, { label: 'Convert' }, { label: 'Publish' }]
// A pipeline: each step says what became of it, whatever its place, and the one on the screen is a done one.
const PIPELINE: StepItem[] = [
  { label: 'Read the sources', status: 'done', meta: '2 min' },
  { label: 'Map the modules and what each one depends on', description: 'A long name wraps under itself', status: 'done', meta: '40 s' },
  { label: 'Tests', status: 'skipped' },
  { label: 'Security', status: 'error', meta: '3 of 6' },
  { label: 'Architecture', status: 'running' },
  { label: 'Report', status: 'todo', disabled: true, reason: 'After the analysis ends' },
]
const SCAN: StepItem[] = ['List the files', 'Read the code', 'Recognize the stack', 'Find the modules', 'Find the entry points', 'Link the calls', 'Run and observe', 'Assemble the graph', 'Report'].map((label, index) => ({
  label,
  status: index < 2 ? 'done' : index === 2 ? 'skipped' : index === 3 ? 'error' : index === 4 ? 'running' : 'todo',
  progress: index === 4 ? 65 : undefined,
  description: index === 4 ? 'Routes, commands and scheduled jobs' : undefined,
}))
const TUTORIAL = [{ label: 'Welcome' }, { label: 'Add a task' }, { label: 'Set a day' }, { label: 'Finish' }]

export function StepsSection() {
  const [current, setCurrent] = React.useState(1)
  const [lesson, setLesson] = React.useState(1)
  const [looked, setLooked] = React.useState(1)
  const back = (value: number, set: (n: number) => void) => (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" disabled={value === 0} onClick={() => set(value - 1)}>
        Back
      </Button>
      <Button size="sm" disabled={value === SIGNUP.length} onClick={() => set(value + 1)}>
        {value === SIGNUP.length - 1 ? 'Finish' : 'Continue'}
      </Button>
    </div>
  )
  return (
    <Section id="steps" title="Steps" note="A check means complete, a clock means in progress, a dash means skipped and a circled X marks a failure. The current step keeps its icon when you go back to it. On a narrow screen, future steps become empty circles and the current step keeps its name below the row. When progress is known, a bar appears below the clock in a row or below the step name in a column. Screen readers announce each state and the measured progress.">
      <Row label="a wizard">
        <div className="flex flex-col gap-4">
          <Steps aria-label="Signup" steps={SIGNUP} current={current} onStepSelect={setCurrent} />
          {back(current, setCurrent)}
        </div>
      </Row>
      <Row label="a tutorial, in a row">
        <div className="flex w-full max-w-2xl flex-col gap-4">
          <Steps aria-label="Tutorial" orientation="horizontal" steps={TUTORIAL} current={lesson} onStepSelect={setLesson} />
          {back(lesson, setLesson)}
        </div>
      </Row>
      <Row label="a processing">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <Cell label="working: the app moves the step on as each part ends">
            <Steps aria-label="Import, working" orientation="horizontal" steps={IMPORT} current={2} className="w-full" />
          </Cell>
          <Cell label="a step failed: it stays where it stopped, in red">
            <Steps aria-label="Import, failed" orientation="horizontal" steps={[IMPORT[0]!, IMPORT[1]!, { ...IMPORT[2]!, status: 'error' }, IMPORT[3]!]} current={2} className="w-full" />
          </Cell>
        </div>
      </Row>
      <Row label="a pipeline: each step has its own state">
        <div className="w-full max-w-md">
          <Cell label="done, skipped, failed and running at once; the step on the screen is the one solid dot and keeps its mark; the whole row is the target">
            <Steps aria-label="Analysis" steps={PIPELINE} current={looked} onStepSelect={setLooked} />
          </Cell>
        </div>
      </Row>
      <Row label="in a narrow place">
        <div className="w-72">
          <Steps aria-label="Signup, narrow" orientation="horizontal" steps={SIGNUP} current={1} />
        </div>
        <Cell label="Nine steps in 342px. The scan is 65% through the current step.">
          <div className="w-[342px]">
            <Steps aria-label="Scan, narrow" orientation="horizontal" steps={SCAN} current={4} />
          </div>
        </Cell>
      </Row>
      <Row label="a step that knows how far it is, and what it was told">
        <div className="w-full max-w-md">
          <Steps
            aria-label="Scan"
            current={1}
            steps={[
              { label: 'List the files', status: 'done', meta: '4 s' },
              { label: 'Read the code', status: 'running', meta: '212 of 640', progress: 33, content: <Text variant="caption">Asked: leave the generated folders out.</Text> },
              { label: 'Link the calls', status: 'todo' },
            ]}
          />
        </div>
      </Row>
      <Row label="the ends">
        <Cell label="first step">
          <Steps aria-label="First step" steps={SIGNUP.slice(0, 3)} current={0} />
        </Cell>
        <Cell label="all done">
          <Steps aria-label="All done" steps={SIGNUP.slice(0, 3)} current={3} />
        </Cell>
      </Row>
    </Section>
  )
}

export function FormFields() {
  const [density, setDensity] = React.useState('normal')
  const [place, setPlace] = React.useState('inbox')
  const [due, setDue] = React.useState<string | null>('2026-12-08')
  const [reminder, setReminder] = React.useState<string | null>(null)
  const [repeat, setRepeat] = React.useState('none')
  const [priority, setPriority] = React.useState('medium')
  const [labels, setLabels] = React.useState<string[]>(['Design', 'Mobile'])
  const [notes, setNotes] = React.useState('Check phone sheet spacing and 44px picker alignment.')
  // The address is checked when the person leaves the field, and the error goes as soon as the address is right. It
  // starts as a field already left with a wrong address, so the error is seen.
  const [address, setAddress] = React.useState('ada.example.com')
  const [addressError, setAddressError] = React.useState(true)
  const addressRight = (value: string) => /^[^@\s]+@[^@\s]+$/.test(value.trim())
  return (
    <Section id="form-field" title="FormField and FieldGroup" note="Standalone forms stack FormField controls (label, control, helper or announced error). Dense metadata and mobile sheets group quiet borderless controls inside a single raised FieldGroup with 1px row hairlines.">
      <Row label="standalone states">
        <FormField label="Name" help="As it appears on your messages." className="w-64 max-md:w-full">
          <Input defaultValue="Ada Lovelace" />
        </FormField>
        <FormField label="Address" help="Your work address." error={addressError ? 'Write an address with an @.' : undefined} required className="w-64 max-md:w-full">
          <Input
            value={address}
            onChange={(event) => {
              setAddress(event.target.value)
              if (addressError && addressRight(event.target.value)) setAddressError(false)
            }}
            onBlur={() => setAddressError(!addressRight(address))}
          />
        </FormField>
        <FormField label="Density" required help="Choose how closely the rows sit together." className="w-48 max-md:w-full">
          <Select name="density" options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }]} value={density} onValueChange={setDensity} />
        </FormField>
      </Row>
      <Row label="field variants (outline / soft / quiet)">
        <FormField label="Outline" help="Default 3:1 border for standalone forms." className="w-56 max-md:w-full">
          <Input defaultValue="Ada Lovelace" />
        </FormField>
        <FieldDefaults variant="soft">
          <FormField label="Soft" help="Inherited via FieldDefaults without repeating props." className="w-56 max-md:w-full">
            <Input defaultValue="Ada Lovelace" />
          </FormField>
          <FormField label="Soft picker" help="Same inherited fill on Select & DateField." className="w-56 max-md:w-full">
            <Select options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }]} value={density} onValueChange={setDensity} />
          </FormField>
        </FieldDefaults>
        <FormField label="Quiet" variant="quiet" help="Set directly on FormField; borderless until hover or focus." className="w-56 max-md:w-full">
          <Input defaultValue="Ada Lovelace" />
        </FormField>
      </Row>
      <Row label="rows that fill (the lines of a message)">
        <div data-sample="field-rows-fill" className="w-full max-w-xl rounded-lg bg-raised px-4 shadow-xs">
          <FieldGroup variant="quiet" aria-label="Message header">
            <FieldRow layout="fill" label="From">
              <Select options={[{ value: 'work', label: 'Work <ada@example.com>' }, { value: 'home', label: 'Home <ada@example.org>' }]} value="work" onValueChange={() => {}} />
            </FieldRow>
            <FieldRow layout="fill" label="To" end={<Button variant="ghost">Cc</Button>}>
              <ChipsInput value={['maria@example.com']} onChange={() => {}} dot={false} />
            </FieldRow>
            <FieldRow layout="fill" label="Subject">
              <Input defaultValue="Quote for the kitchen" />
            </FieldRow>
          </FieldGroup>
        </div>
      </Row>
      <Row label="grouped rows (raised card vs quiet flush)">
        <div className="grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
          <div data-sample="field-group" className="flex min-w-0 flex-col gap-4">
            <FieldGroup label="Schedule (raised)">
              <FieldRow label="Place" icon={<Icon name="inbox" />}>
                <Select
                  options={[
                    { value: 'inbox', label: 'Inbox' },
                    { value: 'work', label: 'Work' },
                    { value: 'personal', label: 'Personal' },
                  ]}
                  value={place}
                  onValueChange={setPlace}
                />
              </FieldRow>
              <FieldRow
                label="Due date"
                icon={<Icon name="date" />}
                end={
                  <Button variant="ghost" size="icon-xs" aria-label="Clear due date" disabled={!due} onClick={() => setDue(null)}>
                    <Icon name="close" />
                  </Button>
                }
              >
                <DateField value={due} onChange={setDue} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Reminder" icon={<Icon name="notifications" />}>
                <DateTimeField value={reminder} onChange={setReminder} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Repeat" icon={<Icon name="refresh" />}>
                <Select
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'daily', label: 'Daily' },
                    { value: 'weekly', label: 'Weekly' },
                  ]}
                  value={repeat}
                  onValueChange={setRepeat}
                />
              </FieldRow>
              <FieldRow label="Priority" icon={<Icon name="flag" />}>
                <ToggleGroup value={priority} onValueChange={(next) => { if (next) setPriority(next) }} aria-label="Priority">
                  <ToggleGroupItem value="low">Low</ToggleGroupItem>
                  <ToggleGroupItem value="medium">Med</ToggleGroupItem>
                  <ToggleGroupItem value="high">High</ToggleGroupItem>
                </ToggleGroup>
              </FieldRow>
            </FieldGroup>
            <FieldGroup label="Details" collapsible collapseBelow={520} defaultOpen summary={[...labels, notes.trim()].filter(Boolean).join(' · ') || 'No labels or notes'}>
              <FieldRow label="Labels" icon={<Icon name="tag" />} layout="stack">
                <ChipsInput value={labels} onChange={setLabels} placeholder="Add a label" suggestions={['Design', 'Mobile', 'Accessibility', 'Release']} />
              </FieldRow>
              <FieldRow label="Notes" icon={<Icon name="file" />} layout="stack">
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add details" />
              </FieldRow>
            </FieldGroup>
          </div>
          <div data-sample="field-group-quiet" className="flex min-w-0 flex-col gap-4">
            <FieldGroup variant="quiet" label="Schedule (quiet flush)">
              <FieldRow label="Place" icon={<Icon name="inbox" />}>
                <Select
                  options={[
                    { value: 'inbox', label: 'Inbox' },
                    { value: 'work', label: 'Work' },
                    { value: 'personal', label: 'Personal' },
                  ]}
                  value={place}
                  onValueChange={setPlace}
                />
              </FieldRow>
              <FieldRow
                label="Due date"
                icon={<Icon name="date" />}
                end={
                  <Button variant="ghost" size="icon-xs" edge="end" aria-label="Clear due date" disabled={!due} onClick={() => setDue(null)}>
                    <Icon name="close" />
                  </Button>
                }
              >
                <DateField value={due} onChange={setDue} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Reminder" icon={<Icon name="notifications" />}>
                <DateTimeField value={reminder} onChange={setReminder} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Repeat" icon={<Icon name="refresh" />}>
                <Select
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'daily', label: 'Daily' },
                    { value: 'weekly', label: 'Weekly' },
                  ]}
                  value={repeat}
                  onValueChange={setRepeat}
                />
              </FieldRow>
              <FieldRow label="Priority" icon={<Icon name="flag" />}>
                <ToggleGroup value={priority} onValueChange={(next) => { if (next) setPriority(next) }} aria-label="Priority quiet">
                  <ToggleGroupItem value="low">Low</ToggleGroupItem>
                  <ToggleGroupItem value="medium">Med</ToggleGroupItem>
                  <ToggleGroupItem value="high">High</ToggleGroupItem>
                </ToggleGroup>
              </FieldRow>
              {/* The less-used fields: a row of the group that opens a run of the group's rows. */}
              <Disclosure label="More details" summary="location" summaryWhen="closed">
                <FieldGroup variant="quiet">
                  <FieldRow label="Location" icon={<Icon name="location" />}>
                    <Input placeholder="No location" />
                  </FieldRow>
                </FieldGroup>
              </Disclosure>
            </FieldGroup>
            <FieldGroup variant="quiet" label="Details (quiet flush)">
              <FieldRow label="Labels" icon={<Icon name="tag" />} layout="stack">
                <ChipsInput value={labels} onChange={setLabels} placeholder="Add a label" suggestions={['Design', 'Mobile', 'Accessibility', 'Release']} />
              </FieldRow>
              <FieldRow label="Notes" icon={<Icon name="file" />} layout="stack">
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add details" />
              </FieldRow>
            </FieldGroup>
          </div>
        </div>
      </Row>
    </Section>
  )
}

/** The labels of a task, after its day and its repeat. */
const TASK_LABELS = ['Kitchen', 'Calls', 'Errands', 'Waiting', 'Someday']

export function OverflowLists() {
  const details = (
    <OverflowList className="h-5 gap-x-2 text-xs text-ink-mute">
      <span className="min-w-0 truncate text-accent">Today 09:00</span>
      <span>Every Monday</span>
      {TASK_LABELS.map((label) => (
        <Badge key={label} variant="secondary">
          {label}
        </Badge>
      ))}
    </OverflowList>
  )
  const frame = (width: string, sample: string) => (
    <div data-sample={sample} className={cn('max-w-full rounded-md border border-line p-2', width)}>
      {details}
    </div>
  )
  return (
    <Section
      id="overflow-list"
      title="OverflowList"
      note="One line of details that never grows: what does not fit is cut from the end, whole, and counted after the line. The first item always stays. A cut item takes no focus and is not read; the count is read («4 more»). The same items in three frames: drag the corner of the last one and the count follows the width."
    >
      <Row label="narrow">{frame('w-48', 'overflow-narrow')}</Row>
      <Row label="wide">{frame('w-96', 'overflow-wide')}</Row>
      <Row label="any width">
        <div data-sample="overflow-resize" className="w-72 max-w-full min-w-24 resize-x overflow-hidden rounded-md border border-line p-2">
          {details}
        </div>
      </Row>
    </Section>
  )
}

const DETAIL_THEMES = {
  base: 'The copy button and the delivery summary stay visible.',
  ashfall: 'Hover over the report or tab to its copy button. On touchscreens it stays visible.',
  meridian: 'Close Delivery to see the recipient. Reopen it to edit the address.',
}

export function AdaptiveDetails({ scheme }: { scheme: ThemeScheme }) {
  const [theme, setTheme] = React.useState<keyof typeof DETAIL_THEMES>('base')
  const [visible, setVisible] = React.useState(false)
  const [recipient, setRecipient] = React.useState('studio@example.com')
  const sample = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const el = sample.current
    if (!el) return
    if (theme === 'base') {
      applyThemePreset(el, null)
      applyTheme(el, { theme: BASE_THEME, scheme })
    } else applyThemePreset(el, theme, { scheme })
  }, [scheme, theme])

  return (
    <Section id="adaptive-details" title="Row actions and summaries" unframed
      note="Edit the recipient and switch themes. Your draft stays in place. Keep both the copy button and the summary visible to override the theme.">
      <div className="flex min-w-0 flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-4">
          <ToggleGroup aria-label="Preview theme" value={theme} onValueChange={setTheme} fill>
            <ToggleGroupItem value="base">Base</ToggleGroupItem>
            <ToggleGroupItem value="ashfall">Ashfall</ToggleGroupItem>
            <ToggleGroupItem value="meridian">Meridian</ToggleGroupItem>
          </ToggleGroup>
          <Switch checked={visible} onCheckedChange={setVisible}>Keep both visible</Switch>
          <Text variant="note" aria-live="polite">{visible
            ? 'The row uses contextualActions={false} and Delivery uses summaryWhen="always".'
            : DETAIL_THEMES[theme]}</Text>
        </div>
        <div ref={sample} data-sample="adaptive-details" className="min-w-0 grow basis-80 rounded-lg border border-line bg-paper p-4 text-ink">
          <Column gap="md">
            <ItemList aria-label="Scheduled reports">
              <ItemRow title="Weekly report" description="Mondays at 09:00" leading={<Icon name="file" />} plain
                actions={<CopyButton value="Weekly report" label="Copy report title" />}
                contextualActions={visible ? false : undefined} />
            </ItemList>
            <Disclosure label="Delivery" defaultOpen summary={recipient.trim() || 'No recipient'} summaryWhen={visible ? 'always' : undefined}>
              <FormField label="Recipient">
                <Input type="email" value={recipient} onChange={event => setRecipient(event.target.value)} />
              </FormField>
            </Disclosure>
          </Column>
        </div>
      </div>
      <See view="components" id="pickers">Try responsive details</See>
    </Section>
  )
}

export function Pickers() {
  const [wide, setWide] = React.useState(false)
  const [instructions, setInstructions] = React.useState('Leave at reception')
  const [query, setQuery] = React.useState('invoice')
  const [site, setSite] = React.useState('example.com')
  const [shown, setShown] = React.useState(false)
  const [searchIn, setSearchIn] = React.useState<'name' | 'content'>('name')
  const [scope, setScope] = React.useState('all')
  const [filtered, setFiltered] = React.useState(false)
  const [closed, setClosed] = React.useState(false)
  const [flagged, setFlagged] = React.useState(true)
  const [labels, setLabels] = React.useState(['Home'])
  return (
    <Section id="pickers" title="Pickers and search" note="Search, choose from suggestions, copy a value, or reveal optional fields. InputGroup puts supporting text, actions and a choice among pills inside a field, before or after the text.">
      <Row label="search">
        <SearchField aria-label="Sample search" placeholder="Search" value={query} onValueChange={setQuery} className="w-64" />
        <SearchField aria-label="Sample empty search" placeholder="Search" value="" onValueChange={() => {}} className="w-64" />
      </Row>
      <Row label="search, quiet (in a bar)">
        <div data-sample="search-quiet" className="flex items-center gap-2 rounded-md bg-paper-2 p-2">
          <SearchField variant="quiet" aria-label="Sample quiet search" placeholder="Search" value={query} onValueChange={setQuery} className="w-64" />
        </div>
        <SearchField variant="quiet" aria-label="Sample empty quiet search" placeholder="Search" value="" onValueChange={() => {}} className="w-64" />
      </Row>
      <Row label="field with parts">
        <FormField label="Site" className="w-64">
          <InputGroup start={<InputGroupText>https://</InputGroupText>} end={<CopyButton value={`https://${site}`} label="Copy the address" />} value={site} onChange={(event) => setSite(event.target.value)} />
        </FormField>
        <FormField label="Password" className="w-64">
          <InputGroup type={shown ? 'text' : 'password'} defaultValue="correct horse" end={<InputGroupButton label="Show password" pressed={shown} onClick={() => setShown(!shown)} />} />
        </FormField>
        <FormField label="Weight" error="Write a number." className="w-64">
          <InputGroup defaultValue="heavy" end={<InputGroupText>kg</InputGroupText>} />
        </FormField>
        <FormField label="Coupon" className="w-64">
          <InputGroup disabled defaultValue="SPRING" end={<InputGroupButton label="Apply" />} />
        </FormField>
      </Row>
      <Row label="field with pills and icon buttons">
        <FormField label="Find a file" className="w-80">
          <InputGroup
            placeholder="Name or text"
            start={<InputGroupButton label="Filters" icon={<Icon name="filter" />} pressed={filtered} onClick={() => setFiltered(!filtered)} />}
            end={<InputGroupPills aria-label="Search in" value={searchIn} onValueChange={setSearchIn} options={[{ value: 'name', label: 'Name' }, { value: 'content', label: 'Content' }]} />}
          />
        </FormField>
        <FormField label="Find a task" help="Both sides are lists of parts." className="w-96">
          <InputGroup
            placeholder="Search"
            start={[{ label: 'Owner', pills: [{ value: 'all', label: 'All' }, { value: 'mine', label: 'Mine' }], value: scope, onValueChange: setScope }]}
            end={[
              { label: 'Pinned only', icon: <Icon name="pin" />, pressed: flagged, onPress: () => setFlagged(!flagged) },
              { label: 'Closed', pressed: closed, onPress: () => setClosed(!closed) },
            ]}
          />
        </FormField>
        <FormField label="Archive" className="w-80">
          <InputGroup disabled defaultValue="2025" end={[{ label: 'Search in', pills: [{ value: 'name', label: 'Name' }, { value: 'content', label: 'Content' }], value: 'name', onValueChange: () => {} }]} />
        </FormField>
      </Row>
      <Row label="copy">
        <CopyButton value="SIGRID-2026" label="Copy the code" />
        <CopyButton value="SIGRID-2026" label="Copy the code" showLabel variant="outline" />
        <CopyButton value="POUR-7Q4K" label="Copy code" copiedLabel="Copied" showLabel confirmFill variant="default" shape="pill" data-sample="copy-confirm-fill" />
        <CopyButton value="SIGRID-2026" label="Copy the code" showLabel disabled />
      </Row>
      <Row label="disclosure">
        <div className="flex w-64 flex-col gap-3">
          <FormField label="Name">
            <Input defaultValue="Quarterly report" />
          </FormField>
          <Disclosure label="Add a note">
            <FormField label="Note">
              <Input placeholder="For whoever opens it" />
            </FormField>
          </Disclosure>
        </div>
        <div className="flex w-64 flex-col gap-3">
          <Disclosure label="Advanced" summary="2 set" defaultOpen>
            <FormField label="Retention" help="Days before a file is removed.">
              <InputGroup defaultValue="30" end={<InputGroupText>days</InputGroupText>} />
            </FormField>
          </Disclosure>
        </div>
        <Disclosure label="Not available" disabled>
          <span />
        </Disclosure>
      </Row>
      <Row label="details by pane width">
        <div className="flex w-full min-w-0 flex-col gap-3">
          <SettingRow label="Wide pane" description="Change the width while keeping your draft."
            control={<Switch aria-label="Wide pane" checked={wide} onCheckedChange={setWide} />} />
          <div className={wide ? 'w-full max-w-xl' : 'w-full max-w-xs'}>
            <Disclosure label="Delivery" summary={instructions.trim() || 'No instructions'} summaryWhen="closed" collapseBelow={400}>
              <FormField label="Instructions">
                <Input value={instructions} onChange={event => setInstructions(event.target.value)} />
              </FormField>
            </Disclosure>
          </div>
        </div>
      </Row>
      <Row label="labels with suggestions">
        <div className="flex w-80 flex-col gap-2">
          <label htmlFor="suggested-labels" className="text-sm font-medium">
            Labels
          </label>
          <ChipsInput id="suggested-labels" value={labels} onChange={setLabels} suggestions={['Draft', 'Review', 'Approved', 'Urgent', 'Archived']} placeholder="Add a label" />
        </div>
      </Row>
    </Section>
  )
}

export function DescriptionRows({ animated }: { animated: boolean }) {
  const [when, setWhen] = React.useState('today')
  const [reminders, setReminders] = React.useState(true)
  return (
    <Section id="description-rows" title="DescriptionList and SettingRow" note="Present the facts of an item or pair a setting with its control.">
      <Row label="facts">
          <DescriptionList
            aria-label="Item"
            items={[
              { name: 'Level', value: 'Recommended' },
              { name: 'Mode', value: 'Permanently' },
              { name: 'Path', value: '%LOCALAPPDATA%\\npm-cache', code: true },
            ]}
          />
      </Row>
      <Row label="settings">
        {/* The gallery gives each sample its place, as in the other rows: a settings page's width, a sidebar's. */}
        <div className="w-full max-w-md">
          <Column>
            <SettingRow label="Scheme" control={<ToggleGroup aria-label="Scheme" value={when} onValueChange={setWhen} animated={animated}><ToggleGroupItem value="today">Light</ToggleGroupItem><ToggleGroupItem value="dark">Dark</ToggleGroupItem></ToggleGroup>} />
            <SettingRow label="Reminders" description="A notice at 9:00 for what is due"
              details={{ label: 'Delivery', summary: reminders ? 'On this device' : 'Off', children: <Text variant="note">Reminders use this device’s local time zone.</Text> }} control={<Switch aria-label="Reminders" checked={reminders} onCheckedChange={setReminders} animated={animated} />} />
            <SettingRow label="Advanced" onClick={() => {}} />
          </Column>
        </div>
      </Row>
    </Section>
  )
}

export function ItemRows({ animated }: { animated: boolean }) {
  const { rows } = useSampleTaskRows(animated, true)
  const [swipeNote, setSwipeNote] = React.useState('Swipe a row left or right, or use the action button.')
  return (
    <Section id="item-rows" title="ItemRow, ItemList and SwipeRow" note="A chevron marks rows that open. A checkbox beside a row has its own tab stop. Facts wrap on narrow screens. Use SwipeRow to add the same swipe gestures to a custom row.">
      <Row label="rows with checkboxes">
        <div data-sample="item-row-control" className="w-full max-w-md">{rows}</div>
      </Row>
      <Row label="summary when closed">
        <div className="w-full max-w-md">
          <ItemGroup title="Recently opened" collapsible defaultOpen={false} summary="2 files" animated={animated}>
            <ItemList aria-label="Recently opened">
              <ItemRow title="Meeting notes" description="Today" plain />
              <ItemRow title="Budget" description="Yesterday" plain />
            </ItemList>
          </ItemGroup>
        </div>
      </Row>
      <Row label="Restore a row while it leaves">
        <SwipeRowsDemo animated={animated} />
      </Row>
      <Row label="SwipeRow around a custom row">
        <div className="flex w-full max-w-md flex-col gap-2">
          <div className="overflow-hidden rounded-lg border border-line bg-raised">
            <SwipeRow
              start={{ label: 'Done', icon: 'check', tone: 'accent', onAction: () => setSwipeNote('Marked done via start swipe.') }}
              end={{ label: 'Archive', icon: 'archive', tone: 'destructive', onAction: () => setSwipeNote('Archived via end swipe.') }}
            >
              <div className="flex items-center justify-between gap-3 bg-raised px-4 py-3">
                <Column gap="xs">
                  <Text variant="strong">Send signed NDA to partner</Text>
                  <Text variant="caption">Swipe right for Done, left to Archive</Text>
                </Column>
                <Button size="xs" variant="outline" onClick={() => setSwipeNote('Marked done via button.')}>
                  Done
                </Button>
              </div>
            </SwipeRow>
          </div>
          <Text variant="note" role="status">{swipeNote}</Text>
        </div>
      </Row>
      <See view="layouts" id="composition-panes">See the list in a split layout</See>
    </Section>
  )
}

export function Empties() {
  return (
    <Section id="empty" title="Empty" note="A title alone; a title, a sentence and an action; with the optional icon.">
      <Row label="variants">
        <Cell label="title">
          <Empty title="Nothing for today" className="w-72 rounded-lg border border-line p-6" />
        </Cell>
        <Cell label="sentence and action">
          <Empty title="Nothing here yet" description="Items you move to this folder appear here." action={<Button variant="outline">New item</Button>} className="w-72 rounded-lg border border-line p-6" />
        </Cell>
        <Cell label="icon">
          <Empty icon={<Icon name="inbox" />} title="No new messages" description="You have read everything."
            details={{ label: 'Sync details', children: 'Checked the inbox and shared folders.' }} className="w-72 rounded-lg border border-line p-6" data-sample="empty-icon" />
        </Cell>
      </Row>
    </Section>
  )
}

export function Confirms({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [send, setSend] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [done, setDone] = React.useState('Nothing done yet.')
  return (
    <Section id="confirm" title="ConfirmDialog" note="The question before an action that cannot be taken back, the same in every app: what will happen as the title, what is lost under it, Cancel (which has the focus, so Enter out of habit loses nothing) and the one button that does it, named by its verb. Red when it destroys something, the solid button otherwise; while the app does it the button waits and the window stays. Only for what cannot be undone: what can is done at once and offers Undo in a notice.">
      <Row label="it destroys">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Delete the project…
        </Button>
        <ConfirmDialog open={open} onOpenChange={setOpen} animated={animated} title="Delete «Budget 2026»?" description="Its 14 tasks are deleted too. This cannot be undone." confirmLabel="Delete the project" onConfirm={() => { setOpen(false); setDone('The project was deleted.') }} />
      </Row>
      <Row label="it cannot be recalled">
        <Button variant="outline" onClick={() => setSend(true)}>
          Send to everyone…
        </Button>
        <ConfirmDialog
          open={send}
          onOpenChange={setSend}
          animated={animated}
          destructive={false}
          busy={busy}
          title="Send to 240 people?"
          description="Once sent, the message cannot be taken back."
          confirmLabel="Send"
          onConfirm={() => {
            setBusy(true)
            setTimeout(() => { setBusy(false); setSend(false); setDone('The message was sent.') }, 1200)
          }}
        />
        <Text variant="note">{done}</Text>
      </Row>
    </Section>
  )
}

export const SETUP_STEPS = [
  { id: 'who', label: 'You', title: 'What should we call you?', description: 'The name your team sees.' },
  { id: 'what', label: 'Goal', title: 'What brings you here?' },
  { id: 'check', label: 'Check', title: 'Check and start' },
]

const PERMISSION_SCOPES = [
  { id: 'once', label: 'This analysis' },
  { id: 'always', label: 'Always for the project' },
]

export function Permissions() {
  const [busy, setBusy] = React.useState<'allow' | 'deny' | null>(null)
  const [decision, setDecision] = React.useState<{ allowed: boolean; text: string } | null>(null)
  const answer = (allowed: boolean) => (scope: string | undefined) => {
    setBusy(allowed ? 'allow' : 'deny')
    setTimeout(() => {
      setBusy(null)
      setDecision({ allowed, text: `${allowed ? 'Allowed' : 'Denied'} ${scope === 'always' ? 'always for the project' : 'for this analysis'}` })
    }, 700)
  }
  return (
    <Section id="permission-request" title="PermissionRequest" note="A request for one right, waiting for the person's answer: who asks and what, on what, why, exactly what would happen, how long the answer holds, and the two answers. Use fields for corrections before approval. Try the editable guest list in DecisionInbox. One card for one request, so several can wait one under the other. Allow is outline and Deny is ghost, never solid: a request is not the screen's primary action (R3). How long the answer holds is one choice that goes with either answer: allow always, or deny always. A request that needs care says why in a warning note. Once answered the card is one line, with Change when the app can take the answer back. It has no keys of its own.">
      <Row label="a tool asks to reach hosts outside">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <PermissionRequest
            title="npm wants to reach 2 hosts"
            target="Project Daodan"
            reason="The install step downloads two packages from outside the registries."
            caution={{ title: 'One host is in your local network.', text: 'Allowing it opens your network to the container.' }}
            items={[
              { id: 'a', label: 'downloads.example.com:443', code: true, facts: [{ name: 'Address', value: '203.0.113.20' }, { name: 'Declared in', value: 'package.json', code: true }] },
              { id: 'b', label: 'nas.local:8080', code: true, facts: [{ name: 'Address', value: '192.168.1.14' }, { name: 'Declared in', value: 'no file of the project' }] },
            ]}
            note="The connection waits for your answer, which holds for every host above."
            scopes={PERMISSION_SCOPES}
            busy={busy}
            decision={decision}
            onAllow={answer(true)}
            onDeny={answer(false)}
            onChange={() => setDecision(null)}
          />
        </div>
      </Row>
      <Row label="the shortest request, and the two answers once given">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <PermissionRequest title="The assistant wants to run the tests" icon="terminal" onAllow={() => {}} onDeny={() => {}} />
          <PermissionRequest
            title="Delete the 2024 archive?"
            icon="delete"
            caution={{ title: 'It cannot be undone', text: '1,204 files leave the server.' }}
            holdToAllow
            allowLabel="Delete the archive"
            onAllow={() => {}}
            onDeny={() => {}}
          />
          <PermissionRequest
            title="Send the newsletter"
            reason="The spring issue is ready."
            decision={{ allowed: true, status: 'partial', text: '212 of 240 sent', detail: '28 addresses did not answer.', followUp: { id: 'retry', label: 'Send the other 28' } }}
            onFollowUp={() => {}}
          />
          <PermissionRequest title="pip wants to reach 1 host" decision={{ allowed: true, text: 'Allowed for this analysis' }} onAllow={() => {}} onDeny={() => {}} onChange={() => {}} />
          <PermissionRequest title="cargo wants to reach 3 hosts" decision={{ allowed: false, text: 'Denied always for the project' }} onAllow={() => {}} onDeny={() => {}} />
        </div>
      </Row>
    </Section>
  )
}

export function Notes() {
  const [shown, setShown] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  return (
    <Section id="note" title="Note" note="A message that stays in the page until the app removes it: information, work in progress, a success, a warning or an error. One look for a failure: an error note (the circle with an X, as in a toast, a progress and a step), never an empty state. Work that goes on after the action is the progress tone (the clock of a running step), never information: waiting, done and stuck must not look alike. Each tone has its icon and its colour, and screen readers hear its word before the title; an error and a warning are announced when they appear (unless announce is false: a fact of the item shown), information, work in progress and a success are not, and a tone that changes is announced as a new note. A title, its text, a list and the buttons that answer it, outline or ghost (R3); no close button; a long word breaks to fit. A fill, flat in the page: neither a border nor a shadow (R4).">
      <Row label="tones">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <Note tone="info" title="Drawn from a sample">
            The map shows the first 500 files. Open a folder to see the rest.
          </Note>
          <Note tone="progress" title="Reading the files">
            You can leave this page: the map fills in as they are read.
          </Note>
          <Note tone="success" title="The map is up to date" />
          <Note tone="warning" title="Three links lead outside the project">
            They are drawn as dashed lines and are not followed.
          </Note>
          <Note tone="error" title="Could not reach the server"
            details={{ label: 'Connection details', summary: 'Timeout', children: 'The server did not respond within 30 seconds.' }}
            actions={<Button variant="outline">Retry</Button>}>
            The map was drawn before these files were read.
          </Note>
        </div>
      </Row>
      <Row label="work in progress, with its stages">
        <div className="w-full max-w-xl">
          <Note tone="progress" title="Guests saved, filings in progress">
            <Steps
              aria-label="Filings"
              size="sm"
              current={-1}
              steps={[
                { label: 'Guests saved', status: 'done' },
                { label: 'Police report', status: 'running', description: 'Sent, waiting for the receipt' },
                { label: 'Statistics', status: 'running' },
              ]}
            />
          </Note>
        </div>
      </Row>
      <Row label="list and actions">
        <div className="w-full max-w-xl">
          <Note
            tone="error"
            title="Two files were not read"
            items={['src/app.ts: the file is too large', 'src/old/main.ts: the file was removed']}
            actions={
              <>
                <Button variant="outline">Read them again</Button>
                <Button variant="ghost">Open the log</Button>
              </>
            }
          >
            The rest of the map is complete.
          </Note>
        </div>
      </Row>
      <Row label="long words">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <Note tone="error" title="Could not read C:/Users/someone/AppData/Local/projects/a-very-long-folder-name-without-any-space/settings.json" actions={<Button variant="outline">Retry</Button>}>
            <Text pre mono>{'error: expected a value at line 3, column 14\n  "paths": ["src/**/*.ts", ,]\n                            ^'}</Text>
          </Note>
          <Note tone="warning" announce={false} title="Read only">
            It belongs to another project: a fact of the item shown, not announced at each selection.
          </Note>
        </div>
      </Row>
      <Row label="live">
        <div className="flex w-full max-w-xl flex-col items-start gap-3">
          <Button variant="outline" data-sample="note-toggle" onClick={() => setShown(!shown)}>
            {shown ? 'Remove the warning' : 'Show a warning'}
          </Button>
          {shown ? (
            <Note tone="warning" title="The map is out of date">
              Files changed since it was drawn: a screen reader hears this as it appears.
            </Note>
          ) : null}
          <Button variant="outline" data-sample="note-tone" onClick={() => setFailed(!failed)}>
            {failed ? 'Read the files again' : 'Fail the reading'}
          </Button>
          <Note
            tone={failed ? 'error' : 'progress'}
            title={failed ? 'Could not read the files' : 'Reading the files'}
            actions={failed ? <Button variant="outline" onClick={() => setFailed(false)}>Retry</Button> : undefined}
          >
            {failed ? 'The same note, now an error: drawn anew, so a screen reader hears it.' : 'The map fills in as they are read.'}
          </Note>
        </div>
      </Row>
    </Section>
  )
}

export function Dates({ animated }: { animated: boolean }) {
  const [day, setDay] = React.useState<string | null>('2026-11-20')
  const [reminder, setReminder] = React.useState<string | null>('2026-11-21T09:30')
  const [none, setNone] = React.useState<string | null>(null)
  const [quick, setQuick] = React.useState<string | null>(null)
  const [booking, setBooking] = React.useState<DateRange | null>({ start: '2026-11-12', end: '2026-11-14' })
  const [stay, setStay] = React.useState<DateRange | null>({ start: '2026-11-20', end: '2026-11-24' })
  // The quick choices are counted from the device's own day, once.
  const [days] = React.useState(() => dayPicks())
  const [ranges] = React.useState(() => rangePicks())
  // The inline calendar speaks the showcase's language, as the fields do: its arrows and its title in the same words.
  const words = useWords()
  const locale = useLocale() ?? 'en-US'
  return (
    <Section id="date" collapsible title="Calendar, DateField, DateTimeField and DateRangeField" note="The calendar inline (today and a chosen day), the fields closed. Quick choices set a day, or a range, with one press. A range takes two presses: the days between the two ends have the selection tint. `?open=date`, `?open=datetime` and `?open=range` open their cards.">
      {/* The first view holds a field to open as well as the calendar inline: the rest folds under «More examples». */}
      <Row label="calendar, and a field">
        <DatePicker.Root inline locale={locale} startOfWeek={1} fixedWeeks defaultValue={[parseDate('2026-11-24')]} defaultFocusedValue={parseDate('2026-11-24')} translations={calendarWords(words)} className="w-fit rounded-lg bg-raised shadow-lg">
          <Calendar />
        </DatePicker.Root>
        <Cell label="DateField">
          <div className="w-64" data-open-target="date">
            <DateField value={day} onChange={setDay} animated={animated} />
          </div>
        </Cell>
      </Row>
      <Row label="fields">
        <Cell label="DateField, empty">
          <div className="w-64">
            <DateField value={none} onChange={setNone} />
          </div>
        </Cell>
        <Cell label="DateTimeField">
          <div className="w-64" data-open-target="datetime">
            <DateTimeField value={reminder} onChange={setReminder} animated={animated} />
          </div>
        </Cell>
      </Row>
      <Row label="quick choices, range">
        <Cell label="DateField, quick choices">
          <div className="w-64" data-open-target="date-picks">
            <DateField value={quick} onChange={setQuick} animated={animated} picks={days} />
          </div>
        </Cell>
        <Cell label="DateRangeField, quick choices">
          <div className="w-64" data-open-target="range">
            <DateRangeField value={stay} onChange={setStay} animated={animated} picks={ranges} />
          </div>
        </Cell>
      </Row>
      {/* A range across the end of a month is chosen in one view: two months side by side on a wide screen, one on a
          phone (the field falls back by itself). */}
      <Row label="Stay with an unavailable night">
        <Cell label="November 14 is booked. Checkout that day is possible.">
          <DateRangeField aria-label="Hotel stay" value={booking} onChange={setBooking} rangeUnit="nights"
            isUnavailable={day => day === '2026-11-14'} animated={animated} />
        </Cell>
      </Row>
      <Row label="two months">
        <Cell label="DateRangeField, months={2}">
          <div className="w-64" data-open-target="range-months">
            <DateRangeField value={stay} onChange={setStay} animated={animated} months={2} />
          </div>
        </Cell>
      </Row>
    </Section>
  )
}

/** People for the recipients sample: the address is the value, the name is what a chip shows. */
const ADDRESS_BOOK: Record<string, string> = {
  'ada@example.com': 'Ada Lovelace',
  'alan@example.com': 'Alan Turing',
  'grace@example.com': 'Grace Hopper',
  'margaret@example.com': 'Margaret Hamilton',
}
const nameOf = (address: string) => ADDRESS_BOOK[address] ?? address
const notAnAddress = (value: string) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
const ADDRESS_SEPARATORS = [',', ';', ' '] as const

export function OtherFields() {
  const [labels, setLabels] = React.useState(['home', 'marco', 'office'])
  const [to, setTo] = React.useState(['ada@example.com', 'alan@example.com', 'luca@example'])
  const [duration, setDuration] = React.useState<{ hours: number; minutes: number } | null>({ hours: 0, minutes: 30 })
  return (
    <Section id="fields" title="ChipsInput and DurationField" note="Labels as chips, at rest and focused. As recipients: a chip shows a person's name in place of the address, one that is not an address has the destructive chip, a comma, a semicolon or a space closes one, the chips have no dot, and a suggestion shows the name with the address after it. Hours and minutes with four shortcuts.">
      <Row label="ChipsInput">
        <Cell label="default">
          <div className="w-80">
            <label htmlFor="chips-a" className="sr-only">Sample labels</label>
            <ChipsInput id="chips-a" value={labels} onChange={setLabels} placeholder="Add a label" />
          </div>
        </Cell>
        <Cell label="focus">
          <Forced state="focus" selector='[data-part="control"]'>
            <div className="w-80">
              <label htmlFor="chips-b" className="sr-only">Sample labels, focused</label>
            <ChipsInput id="chips-b" value={labels} onChange={setLabels} placeholder="Add a label" />
            </div>
          </Forced>
        </Cell>
      </Row>
      <Row label="ChipsInput, recipients">
        <Cell label="names in place of addresses, a wrong address marked, a comma or a space closes a chip, no dots">
          <div className="w-96 max-w-full" data-sample="recipients">
            <FormField label="Recipients" required help="Add a name or an email address.">
              <ChipsInput value={to} onChange={setTo} placeholder="Add a person" display={nameOf} invalid={notAnAddress} separators={ADDRESS_SEPARATORS} dot={false} suggestions={Object.keys(ADDRESS_BOOK)} />
            </FormField>
          </div>
        </Cell>
      </Row>
      <Row label="DurationField">
        <DurationField value={duration} onChange={setDuration} />
      </Row>
    </Section>
  )
}

export function Content() {
  return (
    <Section id="markdown" title="Markdown and label colours" note="Notes as Markdown, with syntax-highlighted fenced blocks (mono, language, copy button, lazy Lezer colours and sync diff), lists under items and callouts drawn as notes; a title with inline Markdown; a page of reading, where a line that opens with a quotation mark hangs it into the margin; the labels' colour pairs.">
      <Row label="blocks">
        <div className="w-96">
          <MarkdownBlocks text={MARKDOWN} />
        </div>
      </Row>
      <Row label="inline">
        <p className="text-sm">
          <InlineMarkdown text="Ask **the supplier** about the `invoice`" />
        </p>
      </Row>
      <Row label="a page of reading">
        {/* Optical margin alignment: the title and the paragraph that open with a quotation mark hang it by half its width, so their edge reads straight with the lines under them. */}
        <div className="w-96 rounded-md bg-raised p-6 shadow-xs">
          <MarkdownBlocks variant="article" text={ARTICLE} />
        </div>
      </Row>
      <Row label="label colours">
        {Array.from({ length: TAG_HUES }, (_, i) => (
          <span key={i} data-tag-hue={i + 1} data-sample={`tag-${i + 1}`} className={`inline-flex h-7 items-center text-xs ${TAG_PILL} ${TAG_COLOR}`}>
            label {i + 1}
          </span>
        ))}
      </Row>
    </Section>
  )
}

const LIVE_TEXTS = ['Moved to Today', 'Task completed', 'Added to the stack', 'Label removed']

const TOAST_STACK_VARIANTS = [
  { value: 'stack-up', label: 'Up' },
  { value: 'stack-down', label: 'Down' },
  { value: 'stack-flat', label: 'Flat' },
] as const

const STACK_NOTICES: ToastItem[] = [
  { id: 'stack-archive', text: 'Project archived', undo: { label: 'Undo archive', onClick: () => {} } },
  { id: 'stack-report', text: 'Report downloaded' },
  { id: 'stack-current', text: 'Changes saved' },
]

function NoticeStackPreview({ animated }: { animated: boolean }) {
  const [variant, setVariant] = React.useState<(typeof TOAST_STACK_VARIANTS)[number]['value']>('stack-up')
  return (
    <Row label="Collapsible stack">
      <div className="w-[26rem]">
        <ToggleGroup aria-label="Stack layout" value={variant} onValueChange={(value) => {
          const option = TOAST_STACK_VARIANTS.find((item) => item.value === value)
          if (option) setVariant(option.value)
        }} animated={animated}>
          {TOAST_STACK_VARIANTS.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Toasts items={STACK_NOTICES} variant={variant} inline animated={animated} />
      </div>
    </Row>
  )
}

export function Notices({ animated }: { animated: boolean }) {
  const [live, setLive] = React.useState<{ id: string; text: string; kind?: 'error' }[]>([])
  const count = React.useRef(0)
  const remove = React.useCallback((id: string) => setLive((now) => now.filter((item) => item.id !== id)), [])
  return (
    <Section id="toasts" collapsible title="Toasts" note="The column shows all notices. Choose Up, Down or Flat to preview older notices overlapped behind the newest. Rest the pointer on the stack, or press the count above it, to see all notices. In the live example, a fourth notice pushes the oldest out. Ordinary notices leave with Undo, with the close button or after six seconds, shown as a bar and, in the last five, as a number. They wait while the pointer or focus is on the column. A notice with a limit of its own (`deadline`) ends at that moment even then. Errors stay until closed and are pushed out last.">
      {/* The first view holds the column and the live notices with their buttons; the stack and the timer fold. */}
      <Row label="column, and live">
        <div className="w-[26rem]">
          <Toasts items={TOASTS} inline animated={animated} />
        </div>
        <div className="flex w-[26rem] max-w-full flex-wrap items-start gap-2">
          <Button variant="outline" data-sample="toast-add" onClick={() => {
              const n = (count.current += 1)
              setLive((now) => [...now, { id: `live-${n}`, text: LIVE_TEXTS[n % LIVE_TEXTS.length] as string }])
            }}>
            Show a notice
          </Button>
          <Button variant="outline" data-sample="toast-error-add" onClick={() => {
              const n = (count.current += 1)
              setLive((now) => [...now, { id: `live-${n}`, text: 'Could not save the change', kind: 'error' }])
            }}>
            Show an error
          </Button>
          {/* A limit kept outside the page (a send the server holds for five seconds): the notice ends then, held or not. */}
          <Button variant="outline" data-sample="toast-deadline-add" onClick={() => {
              const n = (count.current += 1)
              setLive((now) => [...now, { id: `live-${n}`, text: 'Message sent', deadline: Date.now() + 5000 }])
            }}>
            Show a deadline
          </Button>
          {/* One notice for several things: it lists them while the mouse rests on it, or from its arrow. */}
          <Button variant="outline" data-sample="toast-details-add" onClick={() => {
              const n = (count.current += 1)
              setLive((now) => [...now, { id: `live-${n}`, text: 'Archived: 7 messages', details: ['Quarterly report', 'Lunch on Friday', 'Invoice 2041', 'Re: Travel plan', 'Welcome aboard', 'Minutes of the board', 'Your receipt'].map((text) => ({ id: text, text, undo: { onClick: () => {} } })) }])
            }}>
            Show details
          </Button>
          <div className="min-h-44 w-full">
            <Toasts
              items={live.map((item) => (item.kind === 'error' ? item : { ...item, undo: { onClick: () => remove(item.id) } }))}
              inline
              max={3}
              durationMs={6000}
              onDismiss={remove}
              animated={animated}
            />
          </div>
        </div>
      </Row>
      <NoticeStackPreview animated={animated} />
      <Row label="timed">
        <div className="w-[26rem]">
          <Toasts items={[{ id: 'tt', text: 'Moved to Archive', undo: { hint: 'Z', onClick: () => {} } }]} inline durationMs={3_600_000} onDismiss={() => {}} />
        </div>
      </Row>
    </Section>
  )
}

function NonModalDialogExample() {
  const [ready, setReady] = React.useState(false)
  return (
    <Row label="Keep the page available">
      <DialogRoot modal={false}>
        <DialogTrigger asChild><Button variant="outline">Open a non-modal dialog</Button></DialogTrigger>
        <DialogContent>
          <DialogTitle>Folder information</DialogTitle>
          <Text variant="muted">Keep this open while you mark the folder ready.</Text>
          <DialogClose asChild><Button variant="outline">Done</Button></DialogClose>
        </DialogContent>
      </DialogRoot>
      <Button variant="ghost" aria-pressed={ready} onClick={() => setReady(!ready)}>Mark folder ready</Button>
    </Row>
  )
}

const ASSIGNMENT_PROJECTS = [
  { value: 'archive', label: 'Archive' },
  { value: 'contracts', label: 'Contracts' },
]

function ThemedDialogExample() {
  const scope = React.useRef<HTMLDivElement>(null)
  const [project, setProject] = React.useState<string | null>(null)
  React.useLayoutEffect(() => {
    if (scope.current) applyTheme(scope.current, { theme: { ...BASE_THEME, shape: 'round' }, scheme: 'dark' })
  }, [])
  return (
    <Row label="Search inside a dialog with its own theme">
      <div ref={scope} className="rounded-lg bg-paper p-2 text-ink">
        <DialogRoot>
          <DialogTrigger asChild><Button variant="outline">Assign to project</Button></DialogTrigger>
          <DialogContent>
            <DialogTitle>Project assignment</DialogTitle>
            <SearchableSelect aria-label="Project" options={ASSIGNMENT_PROJECTS} value={project} onValueChange={setProject} />
          </DialogContent>
        </DialogRoot>
      </div>
    </Row>
  )
}

const EXPAND_CARDS = [
  { id: 'kyoto', title: 'Kyoto autumn rail pass', meta: 'Nozomi 24 · 3 stops', summary: 'Reserved car 7, seat 16A. Platform and boarding pass update live before departure.' },
  { id: 'budget', title: 'Q4 studio equipment', meta: '€2,480 · 4 quotes', summary: 'Audio interface, two desk arms, and acoustic panels approved for Friday order.' },
] as const

export function Dialogs() {
  const [dialog, setDialog] = React.useState(isOpenDemo('dialog'))
  const [drawer, setDrawer] = React.useState(isOpenDemo('drawer'))
  const [wide, setWide] = React.useState<DialogWidth | null>(null)
  const [long, setLong] = React.useState(false)
  const [expanded, setExpanded] = React.useState<{ item: (typeof EXPAND_CARDS)[number]; origin: HTMLElement } | null>(null)
  return (
    <Section id="overlays" collapsible title="Dialog" note="Open a focused form in a centered dialog or a drawer. Pass origin to expand smoothly from the tapped card or button. Dimming overlays share the same backdrop token.">
      <Row label="open">
        <Button variant="outline" onClick={() => setDialog(true)}>
          Dialog
        </Button>
        <Button variant="outline" onClick={() => setDrawer(true)}>
          Dialog as a drawer
        </Button>
        <Button variant="outline" onClick={() => setWide('lg')}>
          Dialog lg
        </Button>
        <Button variant="outline" onClick={() => setWide('xl')}>
          Dialog xl
        </Button>
        <Button variant="outline" onClick={() => setLong(true)}>
          Dialog with a long message
        </Button>
      </Row>
      <Row label="grows from origin (opt-in)">
        <Cluster gap="sm" wrap>
          {EXPAND_CARDS.map((card) => (
            <div key={card.id} className="w-60">
              <SampleCard
                pad="sm"
                gap="xs"
                title={card.title}
                description={card.meta}
                data-sample={`dialog-origin-${card.id}`}
                onClick={(event) => {
                  const host = event.currentTarget.closest<HTMLElement>('[data-slot="card"]') ?? event.currentTarget
                  setExpanded({ item: card, origin: host })
                }}
              />
            </div>
          ))}
        </Cluster>
      </Row>
      <Row label="backdrop">
        <Cell label="the one backdrop, inline">
          <div data-sample="backdrop" className="relative h-40 w-80 overflow-hidden rounded-lg bg-paper p-4">
            <p className="text-sm text-ink">The page behind</p>
            <p className="mt-1 text-xs text-ink-mute">Rows, titles and controls</p>
            <div aria-hidden="true" className={`absolute inset-0 ${BACKDROP}`} />
            <div className="absolute inset-x-8 top-10 rounded-lg bg-raised p-4 text-sm text-ink shadow-lg">A dialog on the backdrop</div>
          </div>
        </Cell>
      </Row>
      <Dialog
        open={long}
        onOpenChange={setLong}
        title="Replace the synced folder?"
        description="The folder on this computer and the one on the server have changed since they were last compared."
        footer={
          <>
            <Button variant="ghost" onClick={() => setLong(false)}>
              Keep both
            </Button>
            <Button onClick={() => setLong(false)}>Replace</Button>
          </>
        }
      >
        {Array.from({ length: 14 }, (_, i) => (
          <p key={i} className="text-sm text-ink">
            Change {i + 1}: a file was renamed on the server while it was edited here. Replacing keeps the server's name and
            this computer's content, and the earlier version stays in the history of the folder for thirty days.
          </p>
        ))}
      </Dialog>
      <Dialog
        open={dialog}
        onOpenChange={setDialog}
        title="Rename the folder"
        description="The new name shows everywhere the folder appears."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => setDialog(false)}>Rename</Button>
          </>
        }
      >
        <Input defaultValue="Contracts" aria-label="Name" />
      </Dialog>
      <Dialog
        open={wide !== null}
        onOpenChange={(open) => setWide(open ? wide : null)}
        width={wide ?? 'md'}
        title="Choose a folder"
        description="A wider window for a form of several fields or a list to choose from."
        footer={<Button onClick={() => setWide(null)}>Done</Button>}
      >
        <Input placeholder="Search folders" aria-label="Search folders" />
      </Dialog>
      <Dialog
        open={drawer}
        onOpenChange={setDrawer}
        drawer
        title="New folder"
        description="A folder groups the items of one subject."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDrawer(false)}>
              Cancel
            </Button>
            <Button onClick={() => setDrawer(false)}>Create</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Input placeholder="Name" aria-label="Name" />
          <Swatches value={COLORS[10]} onChange={() => {}} />
        </div>
      </Dialog>
      <Dialog
        open={expanded !== null}
        onOpenChange={(open) => { if (!open) setExpanded(null) }}
        origin={expanded?.origin}
        title={expanded?.item.title ?? ''}
        description={expanded?.item.meta}
        footer={<Button onClick={() => setExpanded(null)}>Done</Button>}
      >
        <Text>{expanded?.item.summary}</Text>
      </Dialog>
      <NonModalDialogExample />
      <ThemedDialogExample />
      <Cluster>
        <See view="primitives" id="sheet">See Sheet</See>
        <See view="assemblies" id="attachment-viewer">See AttachmentViewer</See>
      </Cluster>
    </Section>
  )
}

const FILTER_FIELDS: readonly FilterField[] = [
  { id: 'owner', label: 'Owner', kind: 'text' },
  {
    id: 'status',
    label: 'Status',
    kind: 'select',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'review', label: 'In review' },
      { value: 'done', label: 'Done' },
    ],
  },
  { id: 'amount', label: 'Amount (€)', kind: 'number' },
]

const FILTER_SAMPLE_ROWS = [
  { id: 'f1', title: 'Studio lighting invoice', owner: 'Marta Rossi', status: 'open', amount: 420 },
  { id: 'f2', title: 'Typeface desktop license', owner: 'Luca Conti', status: 'review', amount: 190 },
  { id: 'f3', title: 'Server backup renewal', owner: 'Ada Moretti', status: 'done', amount: 85 },
  { id: 'f4', title: 'Prototype hardware kit', owner: 'Marta Rossi', status: 'open', amount: 640 },
] as const

export function FilterBars({ animated }: { animated: boolean }) {
  const [query, setQuery] = React.useState('')
  const [status, setStatus] = React.useState('all')
  const [rules, setRules] = React.useState<readonly FilterRule[]>([
    { id: 'r1', field: 'amount', operator: 'gt', value: '100' },
  ])
  const filtered = FILTER_SAMPLE_ROWS.filter((row) => {
    if (query && !`${row.title} ${row.owner}`.toLowerCase().includes(query.toLowerCase())) return false
    if (status !== 'all' && row.status !== status) return false
    for (const rule of rules) {
      if (rule.field === 'owner' && rule.value) {
        const match = row.owner.toLowerCase().includes(rule.value.toLowerCase())
        if (rule.operator === 'isNot' ? match : !match) return false
      }
      if (rule.field === 'status' && rule.value) {
        const match = row.status === rule.value
        if (rule.operator === 'isNot' ? match : !match) return false
      }
      if (rule.field === 'amount' && rule.value) {
        const target = Number(rule.value)
        if (!Number.isNaN(target)) {
          if (rule.operator === 'gt' && row.amount <= target) return false
          if (rule.operator === 'lt' && row.amount >= target) return false
          if (rule.operator === 'is' && row.amount !== target) return false
          if (rule.operator === 'between') {
            const end = Number(rule.valueEnd)
            if (row.amount < target || (!Number.isNaN(end) && row.amount > end)) return false
          }
        }
      }
    }
    return true
  })
  const appliedCount = rules.length + (status !== 'all' ? 1 : 0)
  return (
    <Section
      id="filter-bar"
      title="FilterBar and FilterPopover"
      note="Combine a search field, quick controls, structured compound FilterPopover rules, and a single Clear filters reset."
    >
      <Row label="live filter bar">
        <div className="flex w-full max-w-3xl flex-col gap-3">
          <FilterBar
            quickSummary={status === 'all' ? 'All statuses' : `Status · ${status}`}
            search={{ value: query, onChange: setQuery, placeholder: 'Filter invoices…', label: 'Filter invoices' }}
            quick={
              <Select
                aria-label="Status"
                size="sm"
                value={status}
                onValueChange={setStatus}
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'open', label: 'Open' },
                  { value: 'review', label: 'In review' },
                  { value: 'done', label: 'Done' },
                ]}
              />
            }
            filters={
              <FilterPopover
                fields={FILTER_FIELDS}
                rules={rules}
                onApply={setRules}
                animated={animated}
              />
            }
            appliedCount={appliedCount}
            onClearAll={() => {
              setQuery('')
              setStatus('all')
              setRules([])
            }}
            actions={<Badge variant="secondary">{`${filtered.length} shown`}</Badge>}
          />
          {filtered.length > 0 ? (
            <ItemList aria-label="Filtered invoices" divided>
              {filtered.map((row) => (
                <ItemRow
                  key={row.id}
                  plain
                  title={row.title}
                  description={row.owner}
                  meta={`€${row.amount}`}
                  end={<Badge variant="outline">{row.status}</Badge>}
                />
              ))}
            </ItemList>
          ) : (
            <Empty
              title="No matching invoices"
              description="Adjust or clear the active filter rules."
              action={<Button variant="outline" size="sm" onClick={() => { setQuery(''); setStatus('all'); setRules([]) }}>Clear filters</Button>}
            />
          )}
        </div>
      </Row>
    </Section>
  )
}

export function HtmlFiles({ animated }: { animated: boolean }) {
  const [file, setFile] = React.useState<File | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  return (
    <Section
      id="html-file-viewer"
      title="HtmlFileViewer"
      note="Open a local file or try the sample. Preview blocks scripts and external resources. Source and Copy HTML keep the original markup."
      unframed
    >
      <Column gap="md">
        <HtmlFileViewer file={file} html={FIELD_NOTE} fileName={file?.name ?? 'field-note.html'} animated={animated} />
        <FileDrop
          label="Drop an HTML file here or choose one"
          hint=".html or .htm, up to 5 MB. The file stays in your browser."
          accept={{ 'text/html': ['.html', '.htm'] }}
          maxFileBytes={HTML_FILE_MAX_BYTES}
          error={error}
          onFiles={([next]) => { if (next) { setFile(next); setError(null) } }}
          onRefuse={([item]) => setError(item?.reason === 'size' ? 'Choose a file up to 5 MB.' : 'Choose one .html or .htm file.')}
        />
        {file && <Cluster><Button variant="outline" onClick={() => { setFile(null); setError(null) }}>Show sample</Button></Cluster>}
        <See view="assemblies" id="artcraft-document">Preview and edit Office files and PDFs with ArtCraft</See>
      </Column>
    </Section>
  )
}

export function FileDrops() {
  const [files, setFiles] = React.useState<readonly string[]>(['q4-statement.csv'])
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const handleRefuse = (refused: FileDropRefusal[]) => {
    const first = refused[0]
    if (!first) return
    const name = first.file?.name ?? 'File'
    setError(first.reason === 'size' ? `${name} exceeds the 5 MB limit.` : `${name} is not a CSV or PDF file.`)
  }
  return (
    <Section
      id="file-drop"
      title="FileDrop"
      note="Drop or browse for files with client-side MIME, extension, and size validation plus announced error and busy states."
    >
      <Row label="interactive drop zone">
        <div className="flex w-full max-w-md flex-col gap-3">
          <FileDrop
            label="Drop statements here, or choose files"
            dropLabel="Drop files to import"
            hint="CSV or PDF, up to 5 MB"
            accept={{ 'text/csv': ['.csv'], 'application/pdf': ['.pdf'] }}
            maxFileBytes={5 * 1024 * 1024}
            multiple
            busy={busy ? 'Importing statements…' : null}
            error={error}
            onFiles={(accepted) => {
              setError(null)
              setFiles((prev) => [...prev, ...accepted.map((file) => file.name)])
            }}
            onRefuse={handleRefuse}
          />
          <Cluster gap="xs" wrap>
            <Switch checked={busy} onCheckedChange={setBusy}>Simulate busy state</Switch>
            <Button size="xs" variant="ghost" onClick={() => setError(error ? null : 'invoice.zip is not a CSV or PDF file.')}>
              {error ? 'Clear error' : 'Preview error'}
            </Button>
          </Cluster>
          {files.length > 0 ? (
            <Text variant="caption">{`Ready (${files.length}): ${files.join(', ')}`}</Text>
          ) : null}
        </div>
      </Row>
    </Section>
  )
}

export function SpeedDials({ animated }: { animated: boolean }) {
  const [entries, setEntries] = React.useState<readonly { id: string; kind: string; text: string }[]>([
    { id: 'j1', kind: 'Write', text: 'Morning coffee on the balcony before stand-up.' },
    { id: 'j2', kind: 'Voice note', text: '0:42 · Ideas for the autumn trip itinerary.' },
  ])
  const [lastDown, setLastDown] = React.useState('Pick an action from the menu.')
  const addEntry = (kind: string, text: string) => {
    setEntries((prev) => [{ id: `j-${Date.now()}`, kind, text }, ...prev.slice(0, 3)])
  }
  return (
    <Section
      id="speed-dial"
      title="SpeedDial"
      note="Expandable round plus trigger that morphs into a close icon and fans 2 to 5 labelled quick actions out with staggered spring motion and full menu keyboard navigation."
    >
      <Row label="journal quick-add (opens up)">
        <div className="relative flex min-h-72 w-full max-w-md flex-col justify-between rounded-lg border border-line bg-paper p-4">
          <Column gap="sm">
            <Cluster justify="between" align="center">
              <Heading size="card">Today’s journal</Heading>
              <Badge variant="secondary">{`${entries.length} entries`}</Badge>
            </Cluster>
            <ItemList aria-label="Journal entries" divided animated={animated}>
              {entries.map((entry) => (
                <ItemRow key={entry.id} plain title={entry.text} description={entry.kind} />
              ))}
            </ItemList>
          </Column>
          <div className="flex justify-end pt-4">
            <SpeedDial
              label="New journal entry"
              animated={animated}
              data-sample="speed-dial-journal"
              items={[
                { id: 'write', label: 'Write', icon: 'penTool', onSelect: () => addEntry('Write', 'Quick note captured from SpeedDial.') },
                { id: 'voice', label: 'Voice note', icon: 'mic', onSelect: () => addEntry('Voice note', '0:18 · Recorded a fresh voice memo.') },
                { id: 'photo', label: 'Photo', icon: 'camera', onSelect: () => addEntry('Photo', 'Attached a photo from today’s walk.') },
              ]}
            />
          </div>
        </div>
      </Row>
      <Row label="radial · opens down (outline trigger)">
        <div className="flex min-h-48 w-full max-w-sm flex-col items-end gap-3 rounded-lg border border-line bg-paper p-4">
          <SpeedDial
            label="Quick actions"
            radial
            direction="down"
            variant="outline"
            animated={animated}
            items={[
              { id: 'task', label: 'New task', icon: 'tasks', onSelect: () => setLastDown('Created a new task.') },
              { id: 'note', label: 'Quick note', icon: 'stickyNote', onSelect: () => setLastDown('Opened a blank note.') },
            ]}
          />
          <Text variant="caption" role="status">{lastDown}</Text>
        </div>
      </Row>
    </Section>
  )
}

export function AvatarGroups() {
  const members = [{ name: 'Ada Lovelace' }, { name: 'Grace Hopper' }, { name: 'Alan Turing' }, { name: 'Katherine Johnson' }]
  return (
    <Section id="avatar-group" title="AvatarGroup and GeneratedAvatar" note="Group team members or render a portrait from a saved seed.">
      <Row label="Project members">
        <AvatarGroup label="All members" items={members} size="md" />
        <AvatarGroup label="Compact team" items={members} max={2} />
        <Cell label="Generated portrait">
          <span className="block size-10"><GeneratedAvatar seed="ada" label="Ada Lovelace" /></span>
        </Cell>
      </Row>
    </Section>
  )
}

export function ColorFans({ animated }: { animated: boolean }) {
  const [color, setColor] = React.useState<string>(PAINT_CARDS[0].shades[2])
  return (
    <Section
      id="color-fan"
      title="ColorFan"
      note="Tap the pin to fold the fan. Drag sideways to spread the cards, then choose a shade or use the arrows to bring another card forward. Escape cancels a preview."
      example={
        <>
          <ColorFan aria-label="Paint samples" cards={PAINT_CARDS} value={color} onValueChange={setColor} animated={animated} />
          <CopyButton label="Copy hex" value={color} showLabel size="sm" />
        </>
      }
    />
  )
}

export function ColorPickers({ animated }: { animated: boolean }) {
  const [color, setColor] = React.useState<string>(COLORS[9])
  const [harmony, setHarmony] = React.useState<ColorHarmony>('complementary')
  return (
    <Section
      id="color-picker"
      title="ColorPicker"
      note="Pick any colour with a 2D saturation-brightness area, hue slider, hex input, native EyeDropper and preset swatches. Works as a popover field or inline inside settings panels."
    >
      <Row label="popover field" align="end">
        <Cell label="default">
          <div className="w-48">
            <ColorPicker aria-label="Brand colour" value={color} harmony={harmony} onValueChange={setColor} animated={animated} />
          </div>
        </Cell>
        <Cell label="compact sm">
          <ColorPicker aria-label="Compact colour" size="sm" value={color} harmony={harmony} onValueChange={setColor} animated={animated} />
        </Cell>
        <Cell label="soft">
          <div className="w-44">
            <ColorPicker aria-label="Soft colour" variant="soft" value={color} onValueChange={setColor} animated={animated} />
          </div>
        </Cell>
        <Cell label="disabled">
          <div className="w-44">
            <ColorPicker aria-label="Disabled colour" value={color} onValueChange={setColor} disabled />
          </div>
        </Cell>
      </Row>
      <Row label="inline with harmony preview">
        <div className="flex w-full flex-col gap-3">
          {/* Each harmony by its name, with the colours it gives the chosen colour (one for monochromatic). */}
          <ToggleGroup
            aria-label="ColorPicker harmony"
            value={harmony}
            onValueChange={(v) => isColorHarmony(v) && setHarmony(v)}
            animated={animated}
          >
            {COLOR_HARMONIES.map((mode) => (
              <ToggleGroupItem key={mode} value={mode}>
                {harmonyColors(color, mode).map((hex) => <Dot key={hex} color={hex} />)}
                {HARMONY_WORDS[mode]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="w-full max-w-xs">
            <ColorPicker aria-label="Inline palette colour" inline value={color} harmony={harmony} onValueChange={setColor} />
          </div>
        </div>
      </Row>
      <See view="components" id="color-fan">Browse shade cards with ColorFan</See>
    </Section>
  )
}

const HARMONY_WORDS: Record<ColorHarmony, string> = { monochromatic: 'Monochromatic', complementary: 'Complementary', analogous: 'Analogous', tetradic: 'Tetradic' }

const QUICK_REACTION_ITEMS: readonly EmojiPickerItem[] = [
  { id: '1F44D', kind: 'emoji', value: '\u{1F44D}', label: 'Thumbs up', category: 'people', shortcode: 'thumbs_up', skins: true },
  { id: '2764-FE0F', kind: 'emoji', value: '\u{2764}\u{FE0F}', label: 'Red heart', category: 'smileys', shortcode: 'heart' },
  { id: '1F602', kind: 'emoji', value: '\u{1F602}', label: 'Face with tears of joy', category: 'smileys', shortcode: 'joy' },
  { id: '1F389', kind: 'emoji', value: '\u{1F389}', label: 'Party popper', category: 'activities', shortcode: 'tada' },
  { id: '1F64F', kind: 'emoji', value: '\u{1F64F}', label: 'Folded hands', category: 'people', shortcode: 'pray', skins: true },
  { id: '1F440', kind: 'emoji', value: '\u{1F440}', label: 'Eyes', category: 'people', shortcode: 'eyes' },
]

const TEAM_CUSTOM_ITEMS: readonly EmojiPickerItem[] = [
  {
    id: 'team:shipit',
    kind: 'custom',
    value: ':shipit:',
    label: 'Ship it',
    category: 'team',
    shortcode: 'shipit',
    keywords: ['release', 'deploy', 'lgtm'],
    render: () => <Badge variant="secondary">SHIP</Badge>,
  },
  {
    id: 'team:lgtm',
    kind: 'custom',
    value: ':lgtm:',
    label: 'Looks good to me',
    category: 'team',
    shortcode: 'lgtm',
    keywords: ['approve', 'review', 'ok'],
    render: () => <Badge variant="secondary">LGTM</Badge>,
  },
  {
    id: 'team:wip',
    kind: 'custom',
    value: ':wip:',
    label: 'Work in progress',
    category: 'team',
    shortcode: 'wip',
    keywords: ['draft', 'progress'],
    render: () => <Badge variant="outline">WIP</Badge>,
  },
  {
    id: 'team:hotfix',
    kind: 'custom',
    value: ':hotfix:',
    label: 'Hotfix',
    category: 'team',
    shortcode: 'hotfix',
    keywords: ['urgent', 'patch', 'bug'],
    render: () => <Badge variant="destructive">FIX</Badge>,
  },
]

function QuickReactionsRow() {
  const { skinTone, select } = useEmojiPicker()
  return (
    <div className="grid grid-cols-6 gap-1 border-b border-(--line-subtle) px-2 py-1">
      {QUICK_REACTION_ITEMS.map((item) => {
        const glyph = item.skins ? applySkinTone(item.value, skinTone) : item.value
        return (
          <Button
            key={item.id}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={item.label}
            title={item.label}
            onClick={() => select(item)}
          >
            <span data-slot="emoji-picker-value-emoji" className="text-base">{glyph}</span>
          </Button>
        )
      })}
    </div>
  )
}

function PageMarkActions() {
  const { pickRandom, clear, setOpen, value } = useEmojiPicker()
  return (
    <div className="flex items-center justify-between gap-2 border-b border-(--line-subtle) px-2 py-1">
      <Text variant="caption">Page mark</Text>
      <Cluster gap="xs">
        <Button type="button" variant="ghost" size="sm" onClick={() => pickRandom()}>
          Random
        </Button>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              clear()
              setOpen(false)
            }}
          >
            Remove
          </Button>
        ) : null}
      </Cluster>
    </div>
  )
}

const EMOJI_PACK_OPTIONS: readonly { readonly id: EmojiPackId; readonly label: string }[] = [
  { id: 'fluent-flat', label: 'Fluent Flat (MIT)' },
  { id: 'fluent-color', label: 'Fluent Color (MIT)' },
  { id: 'fluent-hc', label: 'Fluent High Contrast (MIT)' },
  { id: 'fluent-3d', label: 'Fluent 3D WebP (MIT)' },
  { id: 'noto', label: 'Noto Emoji (Apache 2.0)' },
  { id: 'blobmoji', label: 'Blobmoji (Apache 2.0)' },
  { id: 'native', label: 'System native' },
]

async function loadDemoEmojiPack(id: EmojiPackId): Promise<EmojiPack | undefined> {
  switch (id) {
    case 'fluent-flat': return (await import('../../src/emojis-fluent-flat')).FLUENT_FLAT_EMOJIS
    case 'fluent-color': return (await import('../../src/emojis-fluent-color')).FLUENT_COLOR_EMOJIS
    case 'fluent-hc': return (await import('../../src/emojis-fluent-hc')).FLUENT_HC_EMOJIS
    case 'fluent-3d': return (await import('../../src/emojis-fluent-3d')).FLUENT_3D_EMOJIS
    case 'noto': return (await import('../../src/emojis-noto')).NOTO_EMOJIS
    case 'blobmoji': return (await import('../../src/emojis-blobmoji')).BLOBMOJI_EMOJIS
    case 'native': return undefined
  }
}

export function EmojiPickers({ animated }: { animated: boolean }) {
  const [packId, setPackId] = React.useState<EmojiPackId>('fluent-flat')
  const [loadedPack, setLoadedPack] = React.useState<EmojiPack | undefined>(undefined)
  const [inlineEmoji, setInlineEmoji] = React.useState<string | null>('\u{1F680}')
  const [emojiTint, setEmojiTint] = React.useState<string | null>(COLORS[10])
  const [pageMark, setPageMark] = React.useState<string | null>('\u{1F3AF}')
  const [pageIconColor, setPageIconColor] = React.useState<string | null>(COLORS[10])
  const [iconChoice, setIconChoice] = React.useState<string | null>('rocket')
  const [iconTint, setIconTint] = React.useState<string | null>(COLORS[8])

  React.useEffect(() => {
    let active = true
    void loadDemoEmojiPack(packId).then((pack) => {
      if (active) setLoadedPack(pack)
    })
    return () => {
      active = false
    }
  }, [packId])
  const [reactions, setReactions] = React.useState<readonly { value: string; label: string; count: number; mine: boolean }[]>([
    { value: '\u{1F389}', label: 'Party popper', count: 3, mine: true },
    { value: '\u{1F680}', label: 'Rocket', count: 2, mine: false },
    { value: '\u{1F440}', label: 'Eyes', count: 1, mine: false },
  ])
  const [composerText, setComposerText] = React.useState('Shipping Q4 release :fire')
  const composerRef = React.useRef<HTMLInputElement | null>(null)
  const [teamPick, setTeamPick] = React.useState<string | null>(':shipit:')

  const allShortcodeItems = React.useMemo(() => [...createEmojiSet().items, ...createIconSet().items], [])
  const colonMatch = composerText.match(/:([a-z0-9_]{2,})$/i)
  const shortcodeSuggestions = React.useMemo(
    () => (colonMatch ? searchPickerItems(allShortcodeItems, colonMatch[1]!, { limit: 5 }) : []),
    [allShortcodeItems, colonMatch],
  )

  const toggleReaction = (val: string, label: string) => {
    setReactions((prev) => {
      const found = prev.find((r) => r.value === val)
      if (!found) return [...prev, { value: val, label, count: 1, mine: true }]
      if (found.mine) {
        return found.count <= 1
          ? prev.filter((r) => r.value !== val)
          : prev.map((r) => (r.value === val ? { ...r, count: r.count - 1, mine: false } : r))
      }
      return prev.map((r) => (r.value === val ? { ...r, count: r.count + 1, mine: true } : r))
    })
  }

  const insertAtCaret = (text: string) => {
    const input = composerRef.current
    if (!input) {
      setComposerText((prev) => `${prev}${text}`)
      return
    }
    const start = input.selectionStart ?? composerText.length
    const end = input.selectionEnd ?? composerText.length
    setComposerText(`${composerText.slice(0, start)}${text}${composerText.slice(end)}`)
  }

  const customSets = React.useMemo(
    () => [
      createEmojiSet({
        id: 'team-emoji',
        label: 'Team & Emojis',
        customCategories: [{ id: 'team', label: 'Workspace', icon: 'favorite' }],
        customItems: TEAM_CUSTOM_ITEMS,
        emojiVersion: 14,
      }),
      createIconSet({
        id: 'project-icons',
        label: 'Project icons',
        names: ['rocket', 'folder', 'code', 'bug', 'tasks', 'calendarDays', 'flag', 'lightbulb', 'stats', 'wallet', 'lock', 'globe'],
      }),
    ],
    [],
  )

  return (
    <EmojiProvider pack={loadedPack}>
    <Section
      id="emoji-picker"
      title="EmojiPicker"
      note="Flexible emoji, Sigrid icon-set, and custom symbol picker inspired by ReUI's emoji-picker. Supports six optional offline emoji artwork packs (Fluent Flat, Color, High Contrast, 3D WebP, Noto SVG, Blobmoji) via EmojiProvider plus native system emojis, Sigrid's active IconProvider semantic set, multi-set switching, custom workspace sets, Fitzpatrick skin tones, tintable High Contrast / icon colour swatches, recents persistence, keyboard grid navigation, and inline or popover composition."
    >
      <Row label="offline emoji pack (EmojiProvider)">
        <Cluster gap="xs" wrap>
          {EMOJI_PACK_OPTIONS.map((opt) => (
            <Button
              key={opt.id}
              type="button"
              size="sm"
              variant={packId === opt.id ? 'default' : 'outline'}
              onClick={() => setPackId(opt.id)}
            >
              {opt.label}
            </Button>
          ))}
        </Cluster>
      </Row>
      <Row label="inline picker & icon-set picker">
        <Cell label="inline emoji picker (active EmojiProvider pack)">
          <Column gap="sm">
            <EmojiPicker
              inline
              value={inlineEmoji}
              onValueChange={(next) => setInlineEmoji(next)}
              iconColors={COLORS.slice(0, 12)}
              iconColor={emojiTint}
              onIconColorChange={setEmojiTint}
              aria-label="Inline emoji picker"
            />
            <Cluster gap="xs" align="center">
              <Text variant="note">Selected:</Text>
              <EmojiPickerValue value={inlineEmoji} color={emojiTint} />
              <Text variant="caption" mono>{inlineEmoji ?? 'none'}</Text>
            </Cluster>
          </Column>
        </Cell>
        <Cell label="Sigrid icon set with colour swatches">
          <Column gap="sm">
            <EmojiPicker
              inline
              mode="icon"
              value={iconChoice}
              onValueChange={(next) => setIconChoice(next)}
              iconColors={COLORS.slice(0, 12)}
              iconColor={iconTint}
              onIconColorChange={setIconTint}
              aria-label="Sigrid icon set picker"
            />
            <Cluster gap="xs" align="center">
              <Text variant="note">Selected icon:</Text>
              <EmojiPickerValue value={iconChoice} color={iconTint} />
              <Text variant="caption" mono>{iconChoice ?? 'none'}</Text>
            </Cluster>
          </Column>
        </Cell>
      </Row>

      <Row label="Notion-style flexible mark (Emoji + Icons, Random & Remove)">
        <div className="w-full max-w-md">
          <SampleCard>
            <Column gap="sm">
              <Cluster gap="sm" align="center">
                <EmojiPicker
                  mode="both"
                  searchAllSets
                  value={pageMark}
                  onValueChange={(next) => setPageMark(next)}
                  iconColors={COLORS.slice(0, 10)}
                  iconColor={pageIconColor}
                  onIconColorChange={setPageIconColor}
                  animated={animated}
                >
                  <EmojiPickerTrigger asChild>
                    <Button
                      type="button"
                      variant={pageMark ? 'outline' : 'ghost'}
                      size={pageMark ? 'icon' : 'sm'}
                      aria-label="Change page mark"
                    >
                      {pageMark ? (
                        <EmojiPickerValue value={pageMark} color={pageIconColor} className="text-xl" />
                      ) : (
                        <>
                          <Icon name="smile" />
                          <span>Add icon</span>
                        </>
                      )}
                    </Button>
                  </EmojiPickerTrigger>
                  <EmojiPickerContent animated={animated} aria-label="Choose page mark">
                    <PageMarkActions />
                    <EmojiPickerHeader>
                      <EmojiPickerSets />
                      <EmojiPickerSearch />
                    </EmojiPickerHeader>
                    <EmojiPickerCategories />
                    <EmojiPickerList />
                    <EmojiPickerFooter>
                      <EmojiPickerPreview />
                      <EmojiPickerSkinTone />
                      <EmojiPickerColor />
                    </EmojiPickerFooter>
                  </EmojiPickerContent>
                </EmojiPicker>
                <Column gap="xs">
                  <Heading size="small">Q4 Roadmap</Heading>
                  <Text variant="note">Switch freely between Unicode emojis and your active Sigrid icon pack.</Text>
                </Column>
              </Cluster>
            </Column>
          </SampleCard>
        </div>
      </Row>

      <Row label="message reactions with quick-reactions strip">
        <div className="w-full max-w-md">
          <SampleCard>
            <Column gap="sm">
              <Text>Release 0.0.42 is live across desktop and mobile shells.</Text>
              <Cluster gap="xs" wrap>
                {reactions.map((reaction) => (
                  <Button
                    key={reaction.value}
                    type="button"
                    size="sm"
                    variant={reaction.mine ? 'default' : 'secondary'}
                    onClick={() => toggleReaction(reaction.value, reaction.label)}
                  >
                    <EmojiPickerValue value={reaction.value} />
                    <span>{reaction.count}</span>
                  </Button>
                ))}
                <EmojiPicker
                  value={null}
                  onItemSelect={(item) => toggleReaction(item.value, item.label)}
                  animated={animated}
                >
                  <EmojiPickerTrigger asChild>
                    <Button type="button" variant="outline" size="icon-sm" aria-label="Add reaction">
                      <Icon name="smile" />
                    </Button>
                  </EmojiPickerTrigger>
                  <EmojiPickerContent animated={animated} aria-label="Add reaction">
                    <QuickReactionsRow />
                    <EmojiPickerHeader>
                      <EmojiPickerSearch />
                    </EmojiPickerHeader>
                    <EmojiPickerCategories />
                    <EmojiPickerList />
                    <EmojiPickerFooter>
                      <EmojiPickerPreview />
                      <EmojiPickerSkinTone />
                    </EmojiPickerFooter>
                  </EmojiPickerContent>
                </EmojiPicker>
              </Cluster>
            </Column>
          </SampleCard>
        </div>
      </Row>

      <Row label="chat composer with :shortcode autocomplete & custom team set">
        <Cell label="caret insert + :shortcode suggestions">
          <div className="w-full max-w-md">
            <Column gap="xs">
              <Cluster gap="xs" wrap={false}>
                <Input
                  ref={composerRef}
                  aria-label="Message composer"
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                />
                <EmojiPicker
                  value={null}
                  onItemSelect={(item) => insertAtCaret(item.value)}
                  animated={animated}
                >
                  <EmojiPickerTrigger asChild>
                    <Button type="button" variant="outline" size="icon" aria-label="Insert emoji">
                      <Icon name="smile" />
                    </Button>
                  </EmojiPickerTrigger>
                  <EmojiPickerContent side="top" align="end" returnFocus={composerRef} animated={animated} aria-label="Insert emoji" />
                </EmojiPicker>
              </Cluster>
              {shortcodeSuggestions.length > 0 ? (
                <Cluster gap="xs" wrap>
                  {shortcodeSuggestions.map((item) => (
                    <Button
                      key={item.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (!colonMatch) return
                        setComposerText((prev) => `${prev.slice(0, prev.length - colonMatch[0].length)}${item.value} `)
                        composerRef.current?.focus()
                      }}
                    >
                      <EmojiPickerValue item={item} />
                      <span>:{item.shortcode}:</span>
                    </Button>
                  ))}
                </Cluster>
              ) : null}
            </Column>
          </div>
        </Cell>
        <Cell label="custom workspace set + curated project icons">
          <div className="w-60">
            <EmojiPicker
              aria-label="Workspace symbol"
              sets={customSets}
              value={teamPick}
              onValueChange={(next) => setTeamPick(next)}
              animated={animated}
            />
          </div>
        </Cell>
      </Row>
    </Section>
    </EmojiProvider>
  )
}

/** A project's files: two folders given whole, one whose rows load when it opens (and fail the first time). */
const TREE_FILES: readonly TreeNode[] = [
  {
    id: 'src',
    name: 'src',
    icon: 'folder',
    openIcon: 'folderOpen',
    children: [
      { id: 'src/components', name: 'components', icon: 'folder', openIcon: 'folderOpen', children: [
        { id: 'src/components/button.tsx', name: 'button.tsx', icon: 'file', meta: '6 KB' },
        { id: 'src/components/tree.tsx', name: 'tree.tsx', icon: 'file', meta: '14 KB' },
      ] },
      { id: 'src/index.ts', name: 'index.ts', icon: 'file', meta: '9 KB' },
    ],
  },
  { id: 'docs', name: 'docs', icon: 'folder', openIcon: 'folderOpen', children: [{ id: 'docs/patterns.md', name: 'patterns.md', icon: 'file', meta: '21 KB' }] },
  { id: 'remote', name: 'remote', icon: 'folder', openIcon: 'folderOpen', hasChildren: true },
  { id: 'package.json', name: 'package.json', icon: 'file', meta: '3 KB' },
  { id: 'README.md', name: 'README.md', icon: 'file', meta: '30 KB' },
]

/** The same files with one that cannot be touched, for the tree that follows the focus. */
const TREE_FILES_DISABLED: readonly TreeNode[] = [
  { id: 'notes.md', name: 'notes.md', icon: 'file', meta: '2 KB' },
  { id: 'plan.md', name: 'plan.md', icon: 'file', meta: '5 KB' },
  { id: 'secret.env', name: 'secret.env', icon: 'file', meta: '1 KB', disabled: true },
  { id: 'report.md', name: 'report.md', icon: 'file', meta: '12 KB' },
]

/** Five thousand files in fifty folders of a hundred, for the tree that draws only the rows in sight. */
const TREE_MANY: readonly TreeNode[] = Array.from({ length: 50 }, (_, folder): TreeNode => ({
  id: `folder-${folder}`,
  name: `folder ${folder + 1}`,
  icon: 'folder',
  openIcon: 'folderOpen',
  children: Array.from({ length: 100 }, (_, file): TreeNode => ({ id: `folder-${folder}/file-${file}`, name: `file ${folder + 1}.${file + 1}`, icon: 'file' })),
}))

/** An outline: no icons, and a count of what each part holds (R5). */
export const TREE_OUTLINE: readonly TreeNode[] = [
  { id: 'intro', name: 'Introduction', children: [{ id: 'intro/why', name: 'Why a toolkit' }, { id: 'intro/how', name: 'How to read it' }] },
  { id: 'rules', name: 'The rules', count: 15 },
  { id: 'parts', name: 'The parts', count: 62 },
]

/** The rows of `remote`, after a second: the first try fails, so the row says so and the next opening tries again. */
function remoteRows(): (node: TreeNode) => Promise<readonly TreeNode[]> {
  let tries = 0
  return () =>
    new Promise((done, fail) => {
      tries += 1
      const first = tries === 1
      setTimeout(() => (first ? fail(new Error('offline')) : done([
        { id: 'remote/main', name: 'main', icon: 'folder', openIcon: 'folderOpen', children: [{ id: 'remote/main/build.log', name: 'build.log', icon: 'file', meta: '120 KB' }] },
        { id: 'remote/release.yml', name: 'release.yml', icon: 'file', meta: '2 KB' },
      ])), 1000)
    })
}

/** The app's own filter: the whole path holds the text. The same function counts the finds. */
const byPath = (node: TreeNode, text: string) => node.id.toLowerCase().includes(text.trim().toLowerCase())
const treeNodes = (list: readonly TreeNode[]): TreeNode[] => list.flatMap((node) => [node, ...treeNodes(node.children ?? [])])

export function Trees({ animated }: { animated: boolean }) {
  const [chosen, setChosen] = React.useState<string | null>('src/components/tree.tsx')
  const [path, setPath] = React.useState('src/comp')
  const [opened, setOpened] = React.useState<string | null>(null)
  const load = React.useMemo(remoteRows, [])
  const finds = path.trim() === '' ? null : treeNodes(TREE_FILES).filter((node) => byPath(node, path)).length
  return (
    <Section
      id="tree"
      title="Tree"
      note="Nested rows on Ark UI's TreeView, for files and folders or any hierarchy: a name, one of Sigrid's icons (a folder that opens shows open), a short fact in tabular figures, a count. The rows of every list of things: the chosen one has the tint and the accent bar. One Tab stop; the arrows move, open and close, Home and End reach the ends, the first letters typed reach a name, Enter or a press chooses. A branch whose rows the app loads says «Loading», and if the load fails it says so and stays closed: opening it again tries again (here the first try fails). The field filters by name, opens what leads to a find, and gives back what the person had opened when it is cleared; an app can drive the filter and find by its own rule (here the path)."
    >
      <Row label="with a filter">
        <div data-sample="tree" className="flex h-96 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Sample files" nodes={TREE_FILES} search selected={chosen} onSelect={setChosen} defaultExpanded={['src', 'src/components']} loadChildren={load} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="the app's filter, by path">
        <div className="flex h-96 w-72 max-w-full flex-col gap-2 rounded-lg bg-raised p-2 shadow-sm">
          <SearchField value={path} onValueChange={setPath} aria-label="Find a file by path" placeholder="Find a file by path" className="shrink-0" />
          <p role="status" className="px-(--row-pad) text-xs text-ink-mute tabular-nums">{finds === null ? 'Every file' : `${finds} found`}</p>
          <Tree aria-label="Sample files by path" nodes={TREE_FILES} query={path} match={byPath} loadChildren={load} animated={animated} className="min-h-0 flex-1" />
        </div>
      </Row>
      <Row label="a list and its details: the choice follows the focus, Enter opens, a row is disabled">
        <div data-sample="tree-follow" className="flex h-64 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Sample files that follow the focus" nodes={TREE_FILES_DISABLED} followFocus onOpen={(id) => setOpened(id)} animated={animated} className="h-full" />
        </div>
        <Text as="p" variant="note">{opened === null ? 'Press Enter on a file to open it' : `Opened ${opened}`}</Text>
      </Row>
      <Row label="five thousand rows (virtual)">
        <div data-sample="tree-virtual" className="flex h-64 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Five thousand rows" nodes={TREE_MANY} virtual defaultExpanded={TREE_MANY.map((node) => node.id)} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="no icons">
        <div className="w-60">
          <Tree aria-label="Sample outline" nodes={TREE_OUTLINE} defaultExpanded={['intro']} animated={animated} />
        </div>
      </Row>
    </Section>
  )
}

const CHAT_SUGGESTIONS = [
  { id: 'sum', label: 'Summarise the open tasks' },
  { id: 'late', label: 'What is late this week?' },
  { id: 'plan', label: 'Plan tomorrow in three steps', icon: 'tasks' as const },
]

type Turn = { id: number; from: 'user' | 'assistant'; text: string }

/** What the sample capture box recognizes while it is written: a day (the accent), a time and a person. The app's own reading does this. */
const CAPTURE_PIECES: { pattern: RegExp; color?: string }[] = [
  { pattern: /\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi },
  { pattern: /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/gi, color: 'amber' },
  { pattern: /@\w+/g, color: 'teal' },
]

function captureMarks(text: string): PromptInputMark[] {
  return CAPTURE_PIECES.flatMap(({ pattern, color }) =>
    [...text.matchAll(pattern)].map((found) => {
      const start = found.index ?? 0
      return { start, end: start + found[0].length, color }
    }),
  )
}

/** `PromptInput` written as lines, one thing a line: Enter makes a new line, Ctrl+Enter adds them, and what is recognized is coloured under the words. */
function CapturePrompt() {
  const [draft, setDraft] = React.useState('Call @maya tomorrow at 10am\nBook the room for Friday')
  const [added, setAdded] = React.useState<string[]>([])
  const keys = React.useId()
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <PromptInput
        value={draft}
        onValueChange={setDraft}
        onSubmit={(text) => setAdded(text.split('\n').filter((line) => line.trim() !== ''))}
        enter="newline"
        marks={captureMarks(draft)}
        label="Capture"
        describedBy={keys}
        sendLabel="Add"
        placeholder="One thing a line"
      />
      <Text id={keys} variant="caption">
        Enter starts a new line; Ctrl+Enter (Cmd+Enter on a Mac) adds the lines.{added.length > 0 ? ` Added: ${added.join('; ')}.` : ''}
      </Text>
    </div>
  )
}

export function ConversationParts({ animated }: { animated?: boolean | undefined }) {
  const [turns, setTurns] = React.useState<Turn[]>([
    { id: 1, from: 'user', text: 'What is late this week?' },
    { id: 2, from: 'assistant', text: 'Two tasks are past their date:\n\n- **Send the invoice** to Acme, due Monday\n- **Book the room** for the review, due yesterday\n\nThe rest of the week is on time.' },
  ])
  const [draft, setDraft] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [vote, setVote] = React.useState<'up' | 'down' | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const send = (text: string) => {
    setTurns((all) => [...all, { id: Date.now(), from: 'user', text }])
    setBusy(true)
    timer.current = setTimeout(() => {
      setTurns((all) => [...all, { id: Date.now(), from: 'assistant', text: `You asked: «${text}». This answer is a sample: the app writes the real one.` }])
      setBusy(false)
    }, 1500)
  }
  const stop = () => {
    clearTimeout(timer.current)
    setBusy(false)
  }
  return (
    <Section id="conversation" collapsible title="Conversation and PromptInput" note="The thread follows new messages until you scroll up. Enter sends a message and Shift+Enter starts a line. Try the second example to capture several lines with one submission.">
      <Row label="a conversation">
        <div className="flex w-full max-w-2xl flex-col gap-3">
          <div className="flex h-112 w-full flex-col">
            <Conversation label="Chat with the assistant" busy={busy} animated={animated}>
              {turns.map((turn, index) =>
                turn.from === 'user' ? (
                  <Message key={turn.id} from="user" animated={animated}>
                    {turn.text}
                  </Message>
                ) : (
                  <Message key={turn.id} from="assistant" time="10:42" copyText={turn.text} onRetry={() => {}} vote={index === 1 ? vote : undefined} onVote={index === 1 ? setVote : undefined} animated={animated}>
                    {index === 1 ? (
                      <>
                        <Reasoning seconds={4} animated={animated}>The user asks for what is late. I compare each due date with today and keep the ones before it.</Reasoning>
                        <ToolCall name="Search tasks" summary="2 results" summaryWhen="closed" input={'{ "due": "before:today", "done": false }'} output={'[{ "title": "Send the invoice" }, { "title": "Book the room" }]'} animated={animated} />
                        <MarkdownBlocks text={turn.text} />
                      </>
                    ) : (
                      turn.text
                    )}
                  </Message>
                ),
              )}
              {busy ? <Reasoning busy animated={animated}>Reading the request…</Reasoning> : null}
            </Conversation>
            <Column width="page" pad="lg" gap="md">
              <Suggestions items={CHAT_SUGGESTIONS} onSelect={(item) => setDraft(item.label)} animated={animated} />
              <PromptInput
                value={draft}
                onValueChange={setDraft}
                onSubmit={send}
                busy={busy}
                onStop={stop}
                animated={animated}
                placeholder="Ask about your tasks"
                maxLength={2000}
                tools={
                  <Tooltip label="Attach a file" animated={animated}>
                    <Button variant="ghost" size="icon-sm" aria-label="Attach a file" animated={animated}>
                      <Icon name="attach" />
                    </Button>
                  </Tooltip>
                }
              />
            </Column>
          </div>
          <Cluster gap="sm" wrap>
            <See view="assemblies" id="chat">See full human-in-the-loop AI agent Chat</See>
            <See view="components" id="inquiry">See Inquiry (human-in-the-loop inputs)</See>
          </Cluster>
        </div>
      </Row>
      <Row label="PromptInput written as lines, with marks">
        <CapturePrompt />
      </Row>
    </Section>
  )
}

const CHOICE_SCOPES = [
  { value: 'canary', label: 'Canary 5 %', description: 'Internal workspaces first' },
  { value: 'flags', label: 'Feature flag', description: 'Instant rollback switch' },
  { value: 'audit', label: 'Audit log', description: 'Record every tool decision' },
] as const

const SIX_REGIONS = [
  { value: 'eu-west', label: 'EU West (Dublin)' },
  { value: 'eu-central', label: 'EU Central (Frankfurt)' },
  { value: 'eu-south', label: 'EU South (Milan)' },
  { value: 'us-east', label: 'US East (Virginia)' },
  { value: 'us-west', label: 'US West (Oregon)' },
  { value: 'ap-northeast', label: 'AP Northeast (Tokyo)' },
] as const

export function InquiryParts({ animated }: { animated: boolean }) {
  const [textDecision, setTextDecision] = React.useState<InquiryDecision | null>(null)
  const [multiDecision, setMultiDecision] = React.useState<InquiryDecision | null>(null)
  const [delivery, setDelivery] = React.useState<InquiryDecision | null>(null)
  const [regionDecision, setRegionDecision] = React.useState<InquiryDecision | null>(null)

  return (
    <Section
      id="inquiry"
      title="Inquiry"
      note="An inline human-in-the-loop question when an agent pauses mid-turn for missing context. Use `fields` for editable facts. Omit both `fields` and `options` for an open-ended text prompt (with optional quick-fill `suggestions` or `multiline`), or pass `options` for single choice (`RadioGroup`, compacting above five choices into `Select`), `multiple` (`Checkbox`), and `allowCustom` («Other…»). Once answered or skipped, the card settles into one quiet status line with optional «Change»."
    >
      <Row label="Correct the delivery details">
        <Inquiry question="Where should the report go?" fields={[
          { type: 'text', id: 'team', label: 'Team', value: 'Design' },
          { type: 'switch', id: 'draft', label: 'Include the draft', value: false },
        ]} decision={delivery} animated={animated} onChange={() => setDelivery(null)}
          onSubmit={async (_answer, values) => {
            const team = typeof values?.team === 'string' ? values.team.trim() : ''
            if (!team) return { problem: 'Check the delivery.', fields: { team: 'Name a team.' } }
            setDelivery({ answered: true, text: team + (values?.draft ? ' with the draft' : ' without the draft') })
          }} />
      </Row>
      <Row label="open-ended free-text inquiry (with suggestions, Skip and Change)">
        <div className="w-full max-w-xl">
          <Inquiry
            question="Who is this brief for, and what decision should it support?"
            context="The agent paused before drafting so the tone and figures match your audience."
            placeholder="e.g. Executive leadership deciding Q3 headcount"
            suggestions={['Product leadership', 'Finance review', 'Customer advisory board']}
            decision={textDecision}
            animated={animated}
            onSubmit={(answer) => setTextDecision({ answered: true, text: formatInquiryAnswer(answer) })}
            onSkip={() => setTextDecision({ answered: false, text: 'Skipped — using general executive tone' })}
            onChange={() => setTextDecision(null)}
          />
        </div>
      </Row>
      <Row label="multiple-choice inquiry with custom «Other…» input">
        <div className="w-full max-w-xl">
          <Inquiry
            question="Which rollout safeguards should the agent wire?"
            context="Select one or more safeguards, or write a custom check."
            options={CHOICE_SCOPES}
            multiple
            allowCustom
            defaultSelected={['flags']}
            decision={multiDecision}
            animated={animated}
            onSubmit={(answer) => setMultiDecision({ answered: true, text: formatInquiryAnswer(answer) })}
            onChange={() => setMultiDecision(null)}
          />
        </div>
      </Row>
      <Row label="single choice above five options compacts automatically into Select">
        <div className="w-full max-w-xl">
          <Inquiry
            question="Which primary region should host the workspace?"
            options={SIX_REGIONS}
            decision={regionDecision}
            animated={animated}
            onSubmit={(answer) => setRegionDecision({ answered: true, text: formatInquiryAnswer(answer) })}
            onChange={() => setRegionDecision(null)}
          />
        </div>
      </Row>
      <See view="assemblies" id="chat">See Inquiry inside a full AI agent Chat</See>
    </Section>
  )
}

const COT_SAMPLE: readonly ThoughtStep[] = [
  {
    id: 'cot-1',
    label: 'Query open invoices',
    meta: '1.1 s',
    detail: 'Filtered `invoices` for unpaid entries past their net-30 window.',
    sources: ['paid: false', 'overdue > 7d'],
  },
  {
    id: 'cot-2',
    label: 'Cross-check payment ledger',
    meta: '1.4 s',
    detail: 'Matched bank feed settlements through Friday 17:00 CET; **#104** and **#107** remain unsettled.',
    sources: ['ledger-2026-q4.csv'],
  },
  {
    id: 'cot-3',
    label: 'Prepare action options',
    meta: '0.8 s',
    detail: 'Drafted reminder summary and checked external email permission scope.',
  },
]

export function ChainOfThoughtParts({ animated }: { animated: boolean }) {
  const [phase, setPhase] = React.useState<number>(1)
  const liveSteps = React.useMemo<readonly ThoughtStep[]>(
    () =>
      COT_SAMPLE.map((step, idx) => ({
        ...step,
        status: idx < phase ? 'done' : idx === phase ? 'running' : 'todo',
        meta: idx < phase ? step.meta : undefined,
        detail: idx <= phase ? step.detail : undefined,
        sources: idx <= phase ? step.sources : undefined,
      })),
    [phase],
  )
  const busy = phase < COT_SAMPLE.length

  return (
    <Section
      id="chain-of-thought"
      title="ChainOfThought and Reasoning"
      note="Two disclosures for what an assistant thought before answering, aligned with `ToolCall`. `Reasoning` holds prose thinking; `ChainOfThought` composes `Disclosure` and `Steps` for step-by-step reasoning traces with consulted query/source badges. Both stay open while `busy` and fold automatically once the answer begins unless the reader toggled them."
    >
      <Row label="live ChainOfThought trace (auto-folds when all steps finish)">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <ChainOfThought
            steps={liveSteps}
            busy={busy}
            seconds={busy ? undefined : 3}
            animated={animated}
          />
          <Cluster gap="sm" wrap>
            <Button variant="outline" size="sm" disabled={!busy} onClick={() => setPhase((p) => Math.min(COT_SAMPLE.length, p + 1))}>
              Advance thought step
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setPhase(0)}>
              Restart thinking
            </Button>
          </Cluster>
        </div>
      </Row>
      <Row label="prose Reasoning beside settled ChainOfThought">
        <div className="flex w-full max-w-xl flex-col gap-2">
          <Reasoning seconds={2} animated={animated}>
            Comparing overdue invoices against today’s bank settlement export before suggesting reminders.
          </Reasoning>
          <ChainOfThought steps={COT_SAMPLE} seconds={3} animated={animated} />
        </div>
      </Row>
      <See view="assemblies" id="chat">See ChainOfThought and Reasoning inside Chat</See>
    </Section>
  )
}

const INVITES = [
  { id: 'inv-1', badge: 'Hosting', title: 'Design review dinner', when: 'Thu, 19:30', where: 'Studio courtyard', people: 'Ada, Grace, Alan' },
  { id: 'inv-2', badge: 'Invited', title: 'Release retrospective', when: 'Fri, 15:00', where: 'Room 4B · Hybrid', people: 'Linus, Margaret' },
  { id: 'inv-3', badge: 'Going', title: 'Saturday coffee walk', when: 'Sat, 10:00', where: 'Central park gate', people: 'Barbara, Edsger' },
  { id: 'inv-4', badge: 'Optional', title: 'Architecture office hours', when: 'Mon, 11:00', where: 'Main hall', people: 'Donald, Ken' },
]

export function CardCarousels({ animated }: { animated: boolean }) {
  const [fanIndex, setFanIndex] = React.useState(0)
  return (
    <Section
      id="card-carousel"
      title="CardCarousel"
      note="A horizontal deck browsed one card at a time without removing cards: fan (default) shows previous and next cards peeking tilted on either side; stack layers up to two upcoming cards behind the front card. Drag, click a peeking card, use Left/Right/Home/End keys, or use the fixed buttons below. No autoplay loop, no blur, no gradients."
    >
      <Row label="fan layout (default): neighbour cards peek tilted at either side">
        <div className="w-full max-w-xl">
          <CardCarousel
            aria-label="Upcoming invites"
            items={INVITES}
            index={fanIndex}
            onIndexChange={setFanIndex}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => item.title}
          >
            {(item) => (
              <>
                <Cluster justify="between" gap="sm">
                  <Badge variant="secondary">{item.badge}</Badge>
                  <Text variant="note">{item.when}</Text>
                </Cluster>
                <Heading level={3}>{item.title}</Heading>
                <Text as="p">{item.where}</Text>
                <Text variant="note">{item.people}</Text>
              </>
            )}
          </CardCarousel>
        </div>
      </Row>
      <Row label="stack layout: layered deck with non-looping edges">
        <div className="w-full max-w-md">
          <CardCarousel
            aria-label="Site snapshots"
            items={PICTURES}
            layout="stack"
            loop={false}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => item.alt}
          >
            {(item) => (
              <>
                <img src={item.src} alt={item.alt} draggable={false} className="aspect-video w-full rounded-md object-cover" />
                <Heading level={3}>{item.alt}</Heading>
                {item.caption ? <Text variant="note">{item.caption}</Text> : null}
              </>
            )}
          </CardCarousel>
        </div>
      </Row>
    </Section>
  )
}

const REVENUE = [
  { month: 'Jan', recorded: 8200, planned: 9800 },
  { month: 'Feb', recorded: 10840, planned: 11000 },
  { month: 'Mar', recorded: 10150, planned: 11800 },
  { month: 'Apr', recorded: 13420, planned: 12500 },
  { month: 'May', recorded: 13870, planned: 13200 },
  { month: 'Jun', recorded: 16000, planned: 14600 },
]
const BOOKINGS = [
  { month: 'Jan', revenue: 8200, costs: 5100, occupancy: 41 },
  { month: 'Feb', revenue: 10840, costs: 5600, occupancy: 52 },
  { month: 'Mar', revenue: 10150, costs: 5900, occupancy: 49 },
  { month: 'Apr', revenue: 13420, costs: 6400, occupancy: 66 },
  { month: 'May', revenue: 13870, costs: 6800, occupancy: 71 },
  { month: 'Jun', revenue: 16000, costs: 7300, occupancy: 84 },
]
const PERCENT = (value: number) => `${value}%`
const CHANNELS = [
  { name: 'Direct sales', value: 8400 },
  { name: 'Subscriptions', value: 5200 },
  { name: 'Partners', value: 2400 },
]
const COMPLETION = [{ name: 'Sales', value: 80 }, { name: 'Support', value: 58 }]
const EURO = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format
const EURO_PRECISE = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' }).format

export function StatisticalCharts() {
  const [isolatedSeries, setIsolatedSeries] = React.useState<string | null>(null)
  const [isolatedSlice, setIsolatedSlice] = React.useState<string | null>(null)
  return (
    <Section id="statistical-charts" title="Statistical charts" note="Compare series, mark a target, normalize stacked shares to 100%, and isolate a series from the legend or plot.">
      <div className="grid w-full min-w-0 gap-4 min-[920px]:grid-cols-2">
        <div className="min-w-0 p-4 min-[920px]:col-span-2">
          <Column gap="md">
            <Heading size="section">Monthly revenue</Heading>
            <LineChart aria-label="Monthly revenue" data={REVENUE} xKey="month" height={264} formatAxis={EURO} formatValue={EURO_PRECISE}
              selected={isolatedSeries} onSelect={setIsolatedSeries}
              series={[{ key: 'recorded', label: 'Actual revenue' }, { key: 'planned', label: 'Forecast', dashed: true }]}
              referencePoints={[{ category: 'Mar', value: 10150, label: 'Review' }]}
              referenceLines={[{ value: 16000, label: 'Half-year target' }]} />
          </Column>
        </div>
        <div className="min-w-0 p-4 min-[920px]:col-span-2">
          <Column gap="md">
            <Heading size="section">Revenue, costs and occupancy</Heading>
            <ComboChart aria-label="Revenue, costs and occupancy" data={BOOKINGS} xKey="month" height={264} formatAxis={EURO} formatEndAxis={PERCENT}
              formatValue={(value, key) => key === 'occupancy' ? PERCENT(value) : EURO_PRECISE(value)}
              series={[{ key: 'revenue', label: 'Revenue' }, { key: 'costs', label: 'Costs' }, { key: 'occupancy', label: 'Occupancy', as: 'line', axis: 'end' }]}
              referenceBands={[{ from: 'May', to: 'Jun', label: 'High season', along: 'category' }]}
              referenceLines={[{ value: 60, label: 'Occupancy threshold', axis: 'end' }]} />
          </Column>
        </div>
        <div className="min-w-0 p-4">
          <Column gap="md">
            <Heading size="section">Revenue by channel</Heading>
            <BarChart aria-label="Revenue by channel" data={CHANNELS} xKey="name" horizontal formatAxis={EURO} formatValue={EURO_PRECISE}
              series={[{ key: 'value', label: 'Revenue' }]} height={212} />
          </Column>
        </div>
        <div className="min-w-0 p-4">
          <Column gap="md">
            <Heading size="section">June by channel</Heading>
            <PieChart aria-label="June by channel" data={CHANNELS} centerValue={EURO(16000)} centerLabel="Total revenue" formatValue={EURO_PRECISE}
              selected={isolatedSlice} onSelect={setIsolatedSlice} height={212} />
          </Column>
        </div>
        <div className="min-w-0 p-4">
          <Column gap="md">
            <Heading size="section">Progress</Heading>
            <RadialGauge arc needle aria-label="First target" data={COMPLETION.slice(0, 1)} centerValue="80%" centerLabel="Sales" height={212} />
            <RadialGauge aria-label="Progress" data={COMPLETION} centerValue="80%" centerLabel="Sales" formatValue={(value) => `${value}%`} height={212} />
          </Column>
        </div>
      </div>
    </Section>
  )
}

const TOP_ROUTES: readonly BarListItem[] = [
  { id: 'overview', label: '/docs/getting-started', value: 4820, icon: 'file' },
  { id: 'components', label: '/docs/components/data-table', value: 3610, icon: 'layout' },
  { id: 'themes', label: '/docs/themes-and-palettes', value: 2490, icon: 'palette' },
  { id: 'motion', label: '/docs/motion-primitives', value: 1840, icon: 'ai' },
  { id: 'tauri', label: '/docs/tauri-native-host', value: 1190, icon: 'terminal' },
]

export function BarLists() {
  const [chosenRoute, setChosenRoute] = React.useState<string | null>('overview')
  return (
    <Section
      id="bar-list"
      title="BarList"
      note="Ranked horizontal proportional bars with full-width inline labels over quiet hue washes and right-aligned tabular figures, with zero Recharts cost. Press a row when onSelect is provided to isolate or cross-filter."
    >
      <Row label="top documentation routes: selectable rows with percentage share">
        <div className="w-full max-w-xl">
          <BarList
            aria-label="Top documentation routes"
            items={TOP_ROUTES}
            showShare
            formatValue={(v) => `${v.toLocaleString('en-US')} views`}
            selected={chosenRoute}
            onSelect={setChosenRoute}
          />
        </div>
      </Row>
      <Row label="named hue (teal), ascending order">
        <div className="w-full max-w-md">
          <BarList
            aria-label="Fastest endpoints by p95 latency"
            hue="teal"
            sortOrder="ascending"
            formatValue={(v) => `${v} ms`}
            items={[
              { id: 'health', label: 'GET /healthz', value: 14 },
              { id: 'session', label: 'GET /api/session', value: 38 },
              { id: 'search', label: 'POST /api/search', value: 112 },
            ]}
          />
        </div>
      </Row>
    </Section>
  )
}

export function CategoryBars() {
  return (
    <Section
      id="category-bar"
      title="CategoryBar"
      note="Multi-segment proportional distribution or threshold bars built on Sigrid's harmony palette and non-colour pattern engine, with optional non-colliding scale ticks and a reading marker pin."
    >
      <Row label="latency zones with live p95 reading marker">
        <div className="w-full max-w-xl">
          <CategoryBar
            aria-label="Latency threshold zones"
            showLabels
            formatValue={(v) => `${v} ms`}
            marker={{ value: 184, label: 'Current p95' }}
            segments={[
              { id: 'fast', label: 'Fast', value: 150, hue: 'emerald' },
              { id: 'fair', label: 'Degraded', value: 200, hue: 'amber' },
              { id: 'slow', label: 'Critical', value: 150, hue: 'coral' },
            ]}
          />
        </div>
      </Row>
      <Row label="partial workspace storage quota (total={500})">
        <div className="w-full max-w-xl">
          <CategoryBar
            aria-label="Workspace storage usage"
            total={500}
            showLabels
            formatValue={(v) => `${v} GB`}
            segments={[
              { id: 'artifacts', label: 'Build artifacts', value: 160 },
              { id: 'datasets', label: 'Datasets', value: 110 },
              { id: 'logs', label: 'Snapshots', value: 55 },
            ]}
          />
        </div>
      </Row>
    </Section>
  )
}

const SAMPLE_UPTIME: readonly TrackerSlot[] = Array.from({ length: 30 }, (_, i) => {
  const day = i + 1
  const id = `2026-11-${String(day).padStart(2, '0')}`
  const label = `Nov ${day}`
  if (day === 12) return { id, label, status: 'down', detail: '4m primary failover' }
  if (day === 7 || day === 23) return { id, label, status: 'degraded', detail: 'p95 > 420 ms' }
  if (day === 30) return { id, label, status: 'empty', detail: 'Window open' }
  return { id, label, status: 'ok', detail: '100% available' }
})

export function Trackers() {
  const [selectedDay, setSelectedDay] = React.useState<string | null>('2026-11-12')
  return (
    <Section
      id="tracker"
      title="Tracker"
      note="Single-row temporal status and uptime strips using one shared floating tooltip, roving keyboard focus, touch scrubbing, and distinct column silhouettes so outages and degraded intervals never rely on colour alone."
    >
      <Row label="30-day service availability with keyboard inspection">
        <div className="w-full max-w-2xl">
          <Tracker
            aria-label="API Gateway availability, November"
            title="API Gateway"
            summary="99.82% uptime"
            startLabel="30 days ago"
            endLabel="Today"
            data={SAMPLE_UPTIME}
          />
        </div>
      </Row>
      <Row label="selectable incident slots with inline detail readout">
        <div className="w-full max-w-2xl">
          <Tracker
            aria-label="Worker queue checks"
            title="Inference workers"
            summary="1 incident"
            data={SAMPLE_UPTIME.slice(0, 18)}
            selected={selectedDay}
            onSelect={setSelectedDay}
          />
        </div>
      </Row>
    </Section>
  )
}

/** The largest folders of a 512 GB drive: the map's shares are of the drive, not of these folders alone. */
const DRIVE_FOLDERS = [
  { id: 'users', label: 'Users', value: 148 },
  { id: 'windows', label: 'Windows', value: 41 },
  { id: 'program-files', label: 'Program Files', value: 36 },
  { id: 'program-data', label: 'ProgramData', value: 12 },
  { id: 'pagefile', label: 'pagefile.sys', value: 16 },
]
const gigabytes = (value: number) => `${value} GB`

const LANGUAGES = [
  { id: 'ts', label: 'TypeScript', value: 412 },
  { id: 'py', label: 'Python', value: 268 },
  { id: 'rs', label: 'Rust', value: 143 },
  { id: 'md', label: 'Markdown', value: 96 },
  { id: 'json', label: 'JSON', value: 71 },
  { id: 'css', label: 'CSS', value: 38 },
  { id: 'yaml', label: 'YAML', value: 22 },
  { id: 'sh', label: 'Shell', value: 9 },
  { id: 'toml', label: 'TOML', value: 6 },
  { id: 'sql', label: 'SQL', value: 4 },
]

const REPO_FILES = [
  ['viewer/app/model.ts', 604, 'TypeScript'], ['viewer/app/premap-screen.tsx', 260, 'TypeScript'], ['viewer/app/premap.ts', 233, 'TypeScript'], ['viewer/app/plan.ts', 230, 'TypeScript'],
  ['viewer/app/main.tsx', 187, 'TypeScript'], ['viewer/app/commands.ts', 185, 'TypeScript'], ['viewer/app/graph-screen.tsx', 183, 'TypeScript'], ['viewer/app/project-screen.tsx', 177, 'TypeScript'],
  ['viewer/pipeline/data.ts', 183, 'TypeScript'], ['viewer/pipeline/tree.ts', 104, 'TypeScript'], ['viewer/pipeline/main.tsx', 81, 'TypeScript'], ['viewer/index.html', 24, 'HTML'],
  ['daodan/scan/files.py', 412, 'Python'], ['daodan/scan/read.py', 388, 'Python'], ['daodan/scan/stack.py', 301, 'Python'], ['daodan/graph/assemble.py', 520, 'Python'],
  ['daodan/graph/calls.py', 344, 'Python'], ['daodan/graph/entries.py', 190, 'Python'], ['daodan/server.py', 260, 'Python'], ['daodan/cli.py', 140, 'Python'],
  ['apps/desktop/src-tauri/src/main.rs', 310, 'Rust'], ['apps/desktop/src-tauri/src/window.rs', 150, 'Rust'], ['apps/desktop/src-tauri/tauri.conf.json', 60, 'JSON'],
  ['tests/test_scan.py', 280, 'Python'], ['tests/test_graph.py', 240, 'Python'], ['docs/pipeline.md', 180, 'Markdown'], ['docs/setup.md', 90, 'Markdown'],
  ['README.md', 120, 'Markdown'], ['pyproject.toml', 48, 'TOML'], ['LICENSE', 21, 'Text'],
].map(([path, size, kind]) => ({ path: path as string, size: size as number, kind: kind as string }))

/** How a scan read each file of `REPO_FILES`: the state that is the rule has no colour, the exceptions take one. */
const READ_STATE: Record<string, { kind: string; hue: 'neutral' | 'amber' | 'red' }> = {
  'daodan/graph/calls.py': { kind: 'Nothing found', hue: 'amber' },
  'viewer/pipeline/tree.ts': { kind: 'Nothing found', hue: 'amber' },
  'apps/desktop/src-tauri/src/main.rs': { kind: 'Not read', hue: 'red' },
  'apps/desktop/src-tauri/src/window.rs': { kind: 'Not read', hue: 'red' },
}
const READ_FILES = REPO_FILES.map((file) => ({ ...file, ...(READ_STATE[file.path] ?? { kind: 'Read', hue: 'neutral' as const }) }))

/** A small web app three coding agents work on, and where each is at every step: the file, what it does there and what it changed. */
const AGENT_FILES = [
  ['src/app/layout.tsx', 140], ['src/app/page.tsx', 220], ['src/app/login/page.tsx', 260], ['src/app/settings/page.tsx', 180],
  ['src/lib/auth.ts', 320], ['src/lib/session.ts', 240], ['src/lib/api.ts', 200], ['src/lib/db.ts', 160], ['src/lib/utils.ts', 110],
  ['src/components/LoginForm.tsx', 210], ['src/components/Sidebar.tsx', 190], ['src/components/Dialog.tsx', 170], ['src/components/Header.tsx', 150], ['src/components/Toast.tsx', 90],
  ['tests/auth.test.ts', 230], ['tests/session.test.ts', 180], ['docs/auth.md', 130], ['docs/setup.md', 90], ['package.json', 70], ['README.md', 110],
].map(([path, size]) => ({ path: path as string, size: size as number }))
const AGENTS = [
  { id: 'auth', name: 'Auth agent', task: 'Adding token refresh' },
  { id: 'ui', name: 'UI agent', task: 'Wiring the login form' },
  { id: 'tests', name: 'Test agent', task: 'Covering the new session code' },
]
type AgentStop = readonly [path: string, action: 'edit' | 'read', added: number, removed: number]
const AGENT_STEPS: readonly Record<string, AgentStop>[] = [
  { auth: ['src/lib/auth.ts', 'edit', 64, 12], ui: ['src/components/LoginForm.tsx', 'read', 0, 0], tests: ['tests/auth.test.ts', 'read', 0, 0] },
  { auth: ['src/lib/session.ts', 'edit', 49, 12], ui: ['src/components/LoginForm.tsx', 'edit', 36, 14], tests: ['tests/auth.test.ts', 'edit', 58, 3] },
  { auth: ['src/lib/session.ts', 'edit', 8, 2], ui: ['src/lib/session.ts', 'edit', 11, 4], tests: ['tests/session.test.ts', 'edit', 44, 0] },
  { auth: ['src/lib/api.ts', 'edit', 28, 6], ui: ['src/components/Header.tsx', 'edit', 19, 7], tests: ['src/lib/session.ts', 'read', 0, 0] },
]

export function Treemaps() {
  const [chosen, setChosen] = React.useState<string | null>('py')
  const [file, setFile] = React.useState<string | null>('viewer/app/model.ts')
  const [step, setStep] = React.useState(0)
  // What the agents changed in the steps before this one, and where each is now.
  const agentFiles = React.useMemo(
    () =>
      AGENT_FILES.map((item) => ({
        ...item,
        changes: AGENT_STEPS.slice(0, step).flatMap((stops) =>
          Object.entries(stops).flatMap(([by, [path, action, added, removed]]) => (path === item.path && action === 'edit' ? [{ by, added, removed }] : [])),
        ),
      })),
    [step],
  )
  const agents = React.useMemo(() => AGENTS.map((agent) => ({ ...agent, at: AGENT_STEPS[step]![agent.id]![0], action: AGENT_STEPS[step]![agent.id]![1] })), [step])
  const [scanned, setScanned] = React.useState(0)
  const languages = React.useMemo(() => LANGUAGES.map((item, at) => ({ ...item, value: item.value + scanned * (at % 3 === 1 ? 140 : at % 3 === 2 ? 60 : 10) })), [scanned])
  const files = (value: number) => `${value} files`
  return (
    <Section id="treemap" title="Treemap" note="A whole and the weight of its parts: each part is a tile whose area is its share. For many parts of very different weight, where a pie has too many slices. The colours are Sigrid's: each part takes one of the eighteen tints, on the quiet steps of its scale in the page's scheme and tone, so no tile is a saturated block and all weigh the same to the eye. A tile too small for its name shows none: every part is in the legend and in a tooltip. The parts beyond maxItems are one neutral tile, Other. With onSelect a tile is a button. Nothing moves at the first paint; when the parts change the tiles go to their new places. A tint can say a state instead of a kind, with neutral for the state that is the rule. With actors it is the map of a work in progress: each agent a disc on the file it is at, the files in the tint of who changed them, a conflict a still warning tile. An agent's disc goes to its next file; with motion off it is there at once.">
      <Row label="the files of a repository by language: a tile is a button">
        <div className="w-full max-w-2xl">
          <Treemap aria-label="Files by language" items={languages} formatValue={files} selected={chosen} onSelect={setChosen} />
          <div className="pt-3">
            <Button variant="outline" size="sm" onClick={() => setScanned((n) => (n + 1) % 4)}>
              Scan on (the parts change, the tiles move)
            </Button>
          </div>
        </div>
      </Row>
      <Row label="in a narrow place, the smallest parts together">
        <div className="w-72">
          <Treemap aria-label="Files by language, narrow" items={LANGUAGES} formatValue={files} maxItems={5} height={200} />
        </div>
      </Row>
      <Row label="the folders of a drive, each share of the whole drive (total), as the list beside it says">
        <div className="w-full max-w-2xl">
          <Treemap aria-label="Drive C: by size" items={DRIVE_FOLDERS} formatValue={gigabytes} total={512} />
        </div>
      </Row>
      <Row label="FileMap: the files of a repository, in the frames of their folders and the tints of their kinds">
        <div className="w-full max-w-3xl">
          <FileMap aria-label="Repository" files={REPO_FILES} formatValue={(lines) => `${lines} lines`} selected={file} onSelect={setFile} />
        </div>
      </Row>
      <Row label="a state in place of a kind: the files a scan read are neutral, only the exceptions take a tint">
        <div className="w-full max-w-3xl">
          <FileMap aria-label="How the scan read each file" files={READ_FILES} formatValue={(lines) => `${lines} lines`} />
        </div>
      </Row>
      <Row label="actors: three coding agents on one repository. A disc on the file each is at (full where it edits, a ring where it reads), the files in the tint of who changed them, two editors on one file a conflict. An agent in the legend is a toggle">
        <div className="w-full max-w-3xl">
          <FileMap aria-label="Agents at work on acme/web" files={agentFiles} actors={agents} formatValue={(lines) => `${lines} lines`} />
          <div className="pt-3">
            <Button variant="outline" size="sm" onClick={() => setStep((n) => (n + 1) % AGENT_STEPS.length)}>
              Next step (the agents move, step {step + 1} of {AGENT_STEPS.length})
            </Button>
          </div>
        </div>
      </Row>
      <Row label="no data">
        <div className="w-72">
          <Treemap aria-label="Nothing" items={[]} height={120} />
        </div>
      </Row>
    </Section>
  )
}

/** Deterministic daily activity for the showcase heatmap so screenshots and tests stay repeatable. */
function sampleHeatmapYear(year: number): HeatmapDay[] {
  const days: HeatmapDay[] = []
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year, 11, 31)
  const total = Math.round((end - start) / 86_400_000) + 1
  for (let i = 0; i < total; i++) {
    const d = new Date(start + i * 86_400_000)
    const dow = d.getUTCDay()
    const seed = (i * 37 + year * 13 + (dow === 0 || dow === 6 ? 11 : 0)) % 29
    const value = seed < 11 ? 0 : seed < 18 ? 1 + (seed % 3) : seed < 24 ? 4 + (seed % 5) : 9 + (seed % 7)
    if (value === 0) continue
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
    days.push({ date: iso, value })
  }
  return days
}

const HEATMAP_2026 = sampleHeatmapYear(2026)
const HEATMAP_2025 = sampleHeatmapYear(2025)

export function Heatmaps() {
  const [year, setYear] = React.useState<'2026' | '2025'>('2026')
  const [chosen, setChosen] = React.useState<string | null>('2026-03-18')
  const data = year === '2026' ? HEATMAP_2026 : HEATMAP_2025
  const commits = (value: number) => (value === 0 ? 'No commits' : value === 1 ? '1 commit' : `${value} commits`)

  return (
    <Section
      id="heatmap"
      title="Heatmap"
      note="A calendar heatmap: daily activity laid out in columns of weeks across a year or a custom range. By default the five intensity steps follow the active theme's accent over any surface; with hue they take four perceptually even steps of Sigrid's twelve-step hueScale in light and dark. Keyboard focus enters once (roving tabIndex) and moves with the arrow keys, Home, End, PageUp and PageDown; Escape dismisses the raised tooltip."
    >
      <Row label="full year, active theme accent, selectable days">
        <div className="w-full max-w-4xl">
          <div className="pb-3">
            <ToggleGroup
              aria-label="Year"
              value={year}
              onValueChange={(next) => {
                if (next === '2026' || next === '2025') {
                  setYear(next)
                  setChosen(`${next}-03-18`)
                }
              }}
            >
              <ToggleGroupItem value="2026">2026</ToggleGroupItem>
              <ToggleGroupItem value="2025">2025</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <Heatmap
            aria-label={`Commits in ${year}`}
            data={data}
            year={Number(year)}
            locale="en-US"
            formatValue={commits}
            selected={chosen}
            onSelect={(date) => setChosen((prev) => (prev === date ? null : date))}
          />
        </div>
      </Row>
      <Row label="custom range, Monday start, named hue (emerald)">
        <div className="w-full max-w-2xl">
          <Heatmap
            aria-label="Focus minutes, first half of 2026"
            data={HEATMAP_2026}
            from="2026-01-01"
            to="2026-06-30"
            weekStart={1}
            hue="emerald"
            locale="en-US"
            formatValue={(v) => (v === 0 ? 'No focus time' : `${v * 15} min`)}
          />
        </div>
      </Row>
      <Row label="inline footer readout without floating tooltip (showTooltip={false})">
        <div className="w-full max-w-xl">
          <Heatmap
            aria-label="Deploys, Q1 2026"
            data={HEATMAP_2026}
            from="2026-01-01"
            to="2026-03-31"
            hue="blue"
            locale="en-US"
            showTooltip={false}
            formatValue={(v) => (v === 0 ? 'No deploys' : v === 1 ? '1 deploy' : `${v} deploys`)}
          />
        </div>
      </Row>
    </Section>
  )
}

export function Lightboxes({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [at, setAt] = React.useState(0)
  const [origin, setOrigin] = React.useState<{ imageId: string; element: HTMLImageElement }>()
  const thumbnails = React.useRef(new Map<string, HTMLImageElement>())
  return (
    <Section id="lightbox" title="Lightbox" note="Open a thumbnail to follow the same picture into its larger view. The arrow keys change the picture and Escape closes the viewer.">
      <Row label="three pictures">
        <div className="flex flex-wrap gap-2">
          {PICTURES.map((picture, index) => (
            <button key={picture.id} type="button" aria-label={`Open: ${picture.alt}`} onClick={() => {
              const element = thumbnails.current.get(picture.id)
              setOrigin(element ? { imageId: picture.id, element } : undefined)
              setAt(index)
              setOpen(true)
            }} className={cn('h-20 w-32 overflow-hidden rounded-md shadow-xs', FOCUS_RING)}>
              <img ref={(element) => { if (element) thumbnails.current.set(picture.id, element); else thumbnails.current.delete(picture.id) }} src={picture.src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
        <Lightbox open={open} onOpenChange={setOpen} animated={animated} title="Photos of the site" images={PICTURES} index={at} onIndexChange={setAt} origin={origin} />
      </Row>
    </Section>
  )
}

export function AttachmentIndicators() {
  return (
    <Section id="attachment-marks" title="AttachmentMarks" note="One kind of attachment shows its own icon. Mixed files and links share a paperclip and a total.">
      <Row label="marks">
        <Cell label="one kind">
          <AttachmentMarks kinds={['file']} count={1} />
        </Cell>
        <Cell label="several kinds">
          <AttachmentMarks kinds={['file', 'link', 'email']} count={3} />
        </Cell>
      </Row>
    </Section>
  )
}
