// Interactive screen body renderer for all 16 specimen archetypes plus guided and imported UX flow layouts.
import * as React from 'react'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  Heading,
  Icon,
  Input,
  Picture,
  Progress,
  ProgressRing,
  Separator,
  Slider,
  Split,
  Text,
  Textarea,
  Sparkline,
} from '../src/primitives'
import {
  ArticleHeader,
  ChipStrip,
  CopyButton,
  DayStrip,
  DescriptionList,
  FormField,
  ItemGroup,
  ItemList,
  ItemRow,
  Metric,
  Note,
  PermissionRequest,
  Prose,
  SaveStatus,
  Steps,
} from '../src/components'
import { ChoiceCard, ChoiceCards } from '../src/assemblies'
import { STUDY_PHOTO_ALT, photoFor, studyPhotos } from './flow-look'
import type { Kind, Specimen, StepLawNote, StepSliderSpec, StudyInput } from './flow-responses'
import type { FlowStudy, StudyScreen } from './flow-studies'

const DEFAULT_LAW_BY_KIND: Readonly<Record<Kind, StepLawNote>> = {
  list: { law: 'Recognition over Recall', detail: 'Every row uses one scannable height and carries its selected identity directly into the next step.' },
  collection: { law: 'Similarity & Proximity', detail: 'Equal-weight tiles let people compare options at a glance without hunting for the tap target.' },
  pass: { law: 'Peak-End & Protagonist', detail: 'Leads with one clear display figure, paired facts below, and a reversible commit with Undo (Z).' },
  route: { law: 'Goal-Gradient Effect', detail: 'Ordered milestones make progress and upcoming transitions concrete before the user commits.' },
  bars: { law: 'Data-Ink Clarity', detail: 'Tabular figures pair directly with compact comparison bars so outliers read in under five seconds.' },
  choice: { law: 'Hick’s & Tesler’s Law', detail: 'Caps visible choices to a calm set so the next decision takes one tap with zero recall.' },
  check: { law: 'Zeigarnik Progress', detail: 'Live completion progress rewards every check and makes readiness visible before acting.' },
  photo: { law: 'Visual Anchor Continuity', detail: 'Keeps the same visual subject in focus while exposing only the active adjustment control.' },
  editor: { law: 'Zero-Loss Continuity', detail: 'Drafts auto-save immediately and survive Back/Forward without blocking discard dialogs.' },
  reader: { law: 'Focused Measure', detail: 'Distraction-free prose keeps reading cadence steady while anchoring one clear follow-up action.' },
  code: { law: 'Auditable Handoff', detail: 'Monospaced exact values with one-click copy remove transcription errors during handoff.' },
  agenda: { law: 'Concrete Time Anchors', detail: 'A fixed day strip paired with aligned time slots reduces time blindness during scheduling.' },
  cover: { law: 'One Clear Next Action', detail: 'Opens with one focused value proposition and one unmistakable primary button (R3).' },
  ledger: { law: 'Auditable Reference', detail: 'Key-value rows align labels and tabular values so totals can be verified in one sweep.' },
  permission: { law: 'Permission Warm-Up', detail: 'States clear user benefit before the OS prompt and offers an honest “Not now” escape hatch.' },
  paywall: { law: 'Anti-Backlash Floor', detail: 'Shows recurring price, renewal timing, free-tier path, and Restore Purchases without dark patterns.' },
}

export function stepLawFor(screen: StudyScreen): StepLawNote {
  if (screen.specimen?.uxLaw) return screen.specimen.uxLaw
  if (screen.specimen) return DEFAULT_LAW_BY_KIND[screen.specimen.kind]
  switch (screen.layout) {
    case 'tasks': return { law: 'Capture-First & Instant Undo', detail: 'Tasks check off immediately with Undo in a toast — no modal interruptions.' }
    case 'capture': return { law: 'Zero-Friction Task Initiation', detail: 'One focused field with Enter-to-save lets people capture a thought before working memory drops.' }
    case 'episodes':
    case 'player': return { law: 'Reference Across Views', detail: 'The same episode identity and remaining time stay synced between queue and player.' }
    case 'plans': return { law: 'Honest Paywall Exit', detail: 'Free library access stays visible and one tap away alongside transparent plan options.' }
    default: return { law: 'Calm Progressive Flow', detail: 'One clear focus per screen with predictable forward and back navigation.' }
  }
}

const WEEK_DAYS = [
  { value: 'mon', label: 'Mon', note: '15' },
  { value: 'tue', label: 'Tue', note: '16' },
  { value: 'wed', label: 'Wed', note: '17', today: true },
  { value: 'thu', label: 'Thu', note: '18' },
  { value: 'fri', label: 'Fri', note: '19' },
] as const

export type StageScreenProps = {
  flow: FlowStudy
  index: number
  plate?: Specimen | undefined
  headingId?: string | undefined
  headingLevel: 2 | 3
  task: string
  setTask: (value: string) => void
  position: number
  setPosition: (value: number) => void
  onInput: (input: StudyInput) => void
  onAdvance: () => void
  onCommit: (label: string, revert: () => void) => void
  onNotify: (text: string) => void
  committed: boolean
  animated: boolean
}

function StepSliderControl({
  slider,
  value,
  onChange,
}: {
  slider: StepSliderSpec
  value: number
  onChange: (value: number) => void
}) {
  return (
    <Column gap="xs">
      <Split>
        <Text variant="strong">{slider.label}</Text>
        <Text variant="caption" numeric>{value} {slider.unit}</Text>
      </Split>
      <Slider
        aria-label={slider.label}
        min={slider.min}
        max={slider.max}
        value={value}
        onValueChange={onChange}
      />
    </Column>
  )
}

function SpecimenBody({
  flow,
  index,
  spec,
  choiceGroupId,
  selectedDay,
  setSelectedDay,
  bookmarked,
  onToggleBookmark,
  saveState,
  onDraftChange,
  onInput,
  onNotify,
  committed,
  animated,
}: {
  flow: FlowStudy
  index: number
  spec: Specimen
  choiceGroupId: string
  selectedDay: string
  setSelectedDay: (value: string) => void
  bookmarked: boolean
  onToggleBookmark: () => void
  saveState: 'saved' | 'saving'
  onDraftChange: (value: string) => void
  onInput: (input: StudyInput) => void
  onNotify: (text: string) => void
  committed: boolean
  animated: boolean
}) {
  const { kind, rows, input } = spec
  const picked = input.picked ?? 0
  const checked = input.checked ?? []
  const draft = input.draft ?? rows[0]?.[0] ?? ''
  const sliderVal = spec.slider ? (input.level ?? spec.slider.initial) : 0

  switch (kind) {
    case 'photo': {
      const pic = photoFor(rows[0]?.[0])
      return (
        <Column gap="md">
          <Card
            media={<Picture src={pic.src} alt={pic.alt} ratio="wide" />}
            title={rows[1]?.[0] ?? spec.title}
            description={rows[1]?.[1] ?? flow.reference}
          >
            {spec.slider ? (
              <StepSliderControl
                slider={spec.slider}
                value={sliderVal}
                onChange={(val) => onInput({ level: val })}
              />
            ) : null}
          </Card>
        </Column>
      )
    }

    case 'bars': {
      const nums = rows.map(([, v]) => Number(v) || 0)
      const max = Math.max(...nums, 1)
      const activeRow = rows[picked] ?? rows[0]
      return (
        <Column gap="md">
          <Card>
            <Column gap="md">
              <Split>
                <Metric
                  label={activeRow?.[0] ?? spec.title}
                  value={activeRow?.[1] ?? '0'}
                  rolling={animated}
                  animated={animated}
                  variant="plain"
                />
                <Sparkline values={nums} label={spec.title} area highlightLast height={44} />
              </Split>
              <Separator decorative />
              <ItemList aria-label={spec.title} divided>
                {rows.map(([label, amount], i) => {
                  const pct = Math.round(((Number(amount) || 0) / max) * 100)
                  return (
                    <ItemRow
                      key={`${label}-${i}`}
                      title={label}
                      current={i === picked}
                      meta={<Text variant="strong" numeric>{amount}</Text>}
                      below={
                        <Progress
                          value={pct}
                          countdown
                          valueText={`${label}: ${amount}`}
                          aria-label={`${label}: ${amount}`}
                          size="sm"
                        />
                      }
                      onClick={() => onInput({ picked: i })}
                    />
                  )
                })}
              </ItemList>
              {spec.slider ? (
                <>
                  <Separator decorative />
                  <StepSliderControl
                    slider={spec.slider}
                    value={sliderVal}
                    onChange={(val) => onInput({ level: val })}
                  />
                </>
              ) : null}
            </Column>
          </Card>
        </Column>
      )
    }

    case 'route':
      return (
        <Card>
          <Steps
            aria-label={spec.title}
            orientation="vertical"
            current={picked}
            onStepSelect={(stepIdx) => onInput({ picked: stepIdx })}
            steps={rows.map(([label, description]) => ({ label, description }))}
          />
        </Card>
      )

    case 'agenda':
      return (
        <Column gap="md">
          <DayStrip
            aria-label="Choose day"
            value={selectedDay}
            onValueChange={setSelectedDay}
            items={WEEK_DAYS}
            days={flow.look.theme === 'kinetic' ? 'disc' : 'pill'}
          />
          <ItemGroup title="Schedule" variant="raised" count={rows.length}>
            <ItemList aria-label={spec.title} divided animated={animated}>
              {rows.map(([time, event], i) => (
                <ItemRow
                  key={`${time}-${i}`}
                  title={event ?? time}
                  current={i === picked}
                  leading={<Badge tone={i === picked ? 'spot' : undefined}>{time}</Badge>}
                  onClick={() => onInput({ picked: i })}
                />
              ))}
            </ItemList>
          </ItemGroup>
        </Column>
      )

    case 'collection':
      return (
        <Column gap="sm">
          <Text id={choiceGroupId} variant="caption">Select an item</Text>
          <ChoiceCards labelledBy={choiceGroupId} columns={2}>
            {rows.map(([label, meta], i) => (
              <ChoiceCard
                key={`${label}-${i}`}
                choice={picked === i}
                name={label}
                note={meta ?? ''}
                onChoose={() => onInput({ picked: i })}
              />
            ))}
          </ChoiceCards>
        </Column>
      )

    case 'cover': {
      const hero = rows[0]?.[0] ?? spec.title
      const meta = rows[1]?.filter(Boolean).join(' · ')
      const coverPic =
        flow.category === 'Travel & places'
          ? studyPhotos.cover
          : flow.category === 'Watch & listen'
            ? studyPhotos.lofoten
            : studyPhotos.azores
      return (
        <Card
          media={<Picture src={coverPic} alt="" ratio="wide" fit={flow.flowType === 'Onboarding & permissions' ? 'contain' : 'cover'} />}
          title={hero}
          description={meta}
          end={<Badge tone="spot">{flow.flowType}</Badge>}
        >
          <Text variant="soft">{spec.subtitle ?? flow.note}</Text>
        </Card>
      )
    }

    case 'pass': {
      const hero = rows[0] ?? ['', '']
      const stepPct = committed ? 100 : Math.round(((index + 1) / Math.max(1, flow.screens.length)) * 100)
      return (
        <Column gap="md">
          <Card>
            <Column gap="md">
              <Split gap="md">
                <Metric
                  label={hero[1] ?? spec.title}
                  value={hero[0]}
                  rolling={animated}
                  animated={animated}
                  variant="plain"
                  size="lg"
                />
                {flow.category === 'Health & focus' || flow.category === 'Money' ? (
                  <ProgressRing value={stepPct} size="md" aria-label={`${spec.title} completion`} tip="dot" />
                ) : (
                  <Badge tone={committed ? 'success' : 'spot'}>{committed ? 'Confirmed' : 'Ready'}</Badge>
                )}
              </Split>
              <Separator decorative />
              <DescriptionList
                values="end"
                items={rows.slice(1).map(([label, value]) => ({ name: label, value: value ?? '' }))}
              />
            </Column>
          </Card>
          {committed ? (
            <Note tone="success" title={`${spec.title} confirmed`}>
              Saved immediately. Press Z or Undo in the notice below to revert this action.
            </Note>
          ) : null}
        </Column>
      )
    }

    case 'ledger': {
      const first = rows[0]
      return (
        <Column gap="md">
          <Card>
            <Column gap="md">
              {first ? (
                <Metric
                  label={first[0]}
                  value={first[1] ?? ''}
                  rolling={animated}
                  animated={animated}
                  variant="plain"
                  size="lg"
                />
              ) : null}
              <Separator decorative />
              <DescriptionList
                values="end"
                items={rows.map(([label, value]) => ({ name: label, value: value ?? '' }))}
              />
            </Column>
          </Card>
          {committed ? (
            <Note tone="success" title="Record saved">
              All figures matched and recorded. Undo remains available in the notice.
            </Note>
          ) : null}
        </Column>
      )
    }

    case 'reader':
      return (
        <Column gap="md">
          <Card>
            <Column gap="md">
              <ArticleHeader
                headingLevel={2}
                kicker={flow.reference}
                title={rows[0]?.[0] ?? spec.title}
                meta={<Text variant="caption">2 min read</Text>}
              />
              <Prose>
                {rows.slice(1).map(([line], i) => (
                  <p key={i}>{line}</p>
                ))}
              </Prose>
              <Cluster gap="sm">
                <Button size="sm" variant="outline" onAction={onToggleBookmark}>
                  <Icon name="favorite" />
                  {bookmarked ? 'Bookmarked' : 'Bookmark passage'}
                </Button>
              </Cluster>
            </Column>
          </Card>
        </Column>
      )

    case 'editor': {
      const words = draft.trim() ? draft.trim().split(/\s+/).length : 0
      return (
        <Column gap="md">
          <FormField label={spec.title} help={spec.subtitle ?? 'Changes auto-save automatically.'}>
            <Textarea
              aria-label={spec.title}
              rows={4}
              value={draft}
              onChange={(event) => onDraftChange(event.target.value)}
            />
          </FormField>
          <Split>
            <SaveStatus state={saveState} />
            <Text variant="caption" numeric>{words} {words === 1 ? 'word' : 'words'}</Text>
          </Split>
        </Column>
      )
    }

    case 'code': {
      const snippet = rows.map(([line]) => line).join('\n')
      return (
        <Column gap="sm">
          <Split>
            <Cluster gap="xs" align="center">
              <Icon name="code" className="size-4 text-accent" />
              <Text variant="strong">{spec.subtitle ?? 'Snippet'}</Text>
            </Cluster>
            <CopyButton size="xs" variant="outline" value={snippet} label="Copy snippet" showLabel />
          </Split>
          <pre
            dir="ltr"
            tabIndex={0}
            aria-label={spec.subtitle ?? spec.title}
            className="m-0 overflow-x-auto rounded-md border border-line bg-paper-2 p-3 font-mono text-xs leading-6 text-ink"
          >
            {snippet}
          </pre>
        </Column>
      )
    }

    case 'permission': {
      const decision =
        input.allowed === true
          ? { allowed: true, text: 'Access enabled. You can revoke this anytime in Settings.' }
          : input.allowed === false
            ? { allowed: false, text: 'Skipped for now. Core features remain available.' }
            : null
      return (
        <PermissionRequest
          title={spec.title}
          icon="security"
          reason={spec.subtitle}
          items={rows.map(([label, value], i) => ({
            id: `perm-${i}`,
            label,
            ...(value ? { facts: [{ name: 'Scope', value }] } : {}),
          }))}
          allowLabel={spec.cta ?? 'Allow'}
          denyLabel={spec.secondaryCta ?? 'Not now'}
          decision={decision}
          onAllow={() => {
            onInput({ allowed: true })
            onNotify(`${spec.title} enabled`)
          }}
          onDeny={() => {
            onInput({ allowed: false })
            onNotify('Continued without granting permission')
          }}
          onChange={() => onInput({ allowed: undefined })}
        />
      )
    }

    case 'paywall':
      return (
        <Column gap="md">
          <Text id={choiceGroupId} variant="caption">Choose a plan — no hidden charges</Text>
          <ChoiceCards labelledBy={choiceGroupId} columns={2}>
            {rows.map(([label, detail], i) => (
              <ChoiceCard
                key={`${label}-${i}`}
                choice={picked === i}
                name={label}
                note={detail ?? ''}
                onChoose={() => onInput({ picked: i })}
              />
            ))}
          </ChoiceCards>
          <Text as="p" variant="soft" role="status">{spec.subtitle ?? rows[picked]?.[1]}</Text>
          {spec.timeline && <Steps aria-label="Plan timeline" current={0} steps={spec.timeline.map(label => ({ label }))} />}
          <Cluster gap="sm" wrap>
            <Button size="xs" variant="ghost" edge="start" onAction={() => onNotify('Checked existing purchases — none found on this demo account.')}>
              Restore purchases
            </Button>
          </Cluster>
        </Column>
      )

    case 'choice':
      // Discrete rating scales use the same picked row as choice cards and the decision trail.
      if (spec.slider) return (
        <StepSliderControl
          slider={spec.slider}
          value={picked + spec.slider.min}
          onChange={value => onInput({ picked: value - spec.slider!.min })}
        />
      )
      return (
        <Column gap="sm">
          <Text id={choiceGroupId} variant="caption">Select one option</Text>
          <ChoiceCards labelledBy={choiceGroupId} columns={rows.length === 2 ? 2 : 3}>
            {rows.map(([label, detail], i) => (
              <ChoiceCard
                key={`${label}-${i}`}
                choice={picked === i}
                name={label}
                note={detail ?? ''}
                onChoose={() => onInput({ picked: i })}
              />
            ))}
          </ChoiceCards>
        </Column>
      )

    case 'check': {
      const pct = Math.round((checked.length / Math.max(1, rows.length)) * 100)
      return (
        <Column gap="md">
          <Column gap="xs">
            <Split>
              <Text variant="strong">{checked.length} of {rows.length} ready</Text>
              <Button
                size="xs"
                variant="ghost"
                onAction={() => onInput({ checked: checked.length === rows.length ? [] : rows.map((_, i) => i) })}
              >
                {checked.length === rows.length ? 'Clear all' : 'Check all'}
              </Button>
            </Split>
            <Progress value={pct} aria-label={`${spec.title} completion`} />
          </Column>
          <Card>
            <Column gap="sm">
              {rows.map(([label], i) => (
                <Checkbox
                  key={`${label}-${i}`}
                  label={label}
                  checked={checked.includes(i)}
                  onCheckedChange={(isChecked) => {
                    const next = isChecked ? [...new Set([...checked, i])] : checked.filter(n => n !== i)
                    onInput({ checked: next })
                  }}
                />
              ))}
            </Column>
          </Card>
        </Column>
      )
    }

    case 'list':
    default: {
      const groupTitle = flow.category ?? 'Items'
      return (
        <ItemGroup title={groupTitle} variant="raised" count={rows.length}>
          <ItemList aria-label={spec.title} divided animated={animated}>
            {rows.map(([label, detail], i) => (
              <ItemRow
                key={`${label}-${i}`}
                title={label}
                current={i === picked}
                meta={detail ? <Text variant="caption" numeric>{detail}</Text> : undefined}
                onClick={() => onInput({ picked: i })}
              />
            ))}
          </ItemList>
        </ItemGroup>
      )
    }
  }
}

function GuidedBody({
  screen,
  isFinal,
  choiceGroupId,
  task,
  setTask,
  position,
  setPosition,
  doneTasks,
  setDoneTasks,
  plan,
  setPlan,
  playing,
  setPlaying,
  quickTag,
  setQuickTag,
  onAdvance,
  onCommit,
  onNotify,
  animated,
}: {
  screen: StudyScreen
  isFinal: boolean
  choiceGroupId: string
  task: string
  setTask: (value: string) => void
  position: number
  setPosition: (value: number) => void
  doneTasks: number[]
  setDoneTasks: React.Dispatch<React.SetStateAction<number[]>>
  plan: string
  setPlan: (value: string) => void
  playing: boolean
  setPlaying: React.Dispatch<React.SetStateAction<boolean>>
  quickTag: string
  setQuickTag: (value: string) => void
  onAdvance: () => void
  onCommit: (label: string, revert: () => void) => void
  onNotify: (text: string) => void
  animated: boolean
}) {
  const items = screen.items ?? []
  const tasks = isFinal ? [task.trim() || 'Sketch tomorrow’s route', ...items] : items
  const episodePhotos = [studyPhotos.hebrides, studyPhotos.faroe]

  switch (screen.layout) {
    case 'note':
      return screen.detail ? (
        <Card>
          <Text as="p" variant="soft" pre>{screen.detail}</Text>
        </Card>
      ) : null

    case 'tasks':
      return (
        <Card>
          <Column gap="sm">
            {tasks.map((item, i) => {
              const taskIdx = isFinal ? i - 1 : i
              const isChecked = doneTasks.includes(taskIdx)
              return (
                <Checkbox
                  key={`${item}-${i}`}
                  label={item}
                  checked={isChecked}
                  onCheckedChange={(checked) => {
                    setDoneTasks(curr => (checked ? [...new Set([...curr, taskIdx])] : curr.filter(v => v !== taskIdx)))
                    if (checked) {
                      onCommit(
                        `Completed “${item}”`,
                        () => setDoneTasks(curr => curr.filter(v => v !== taskIdx)),
                      )
                    }
                  }}
                />
              )
            })}
          </Column>
        </Card>
      )

    case 'capture':
      return (
        <Column gap="md">
          <FormField label="Task name" help="Capture first, add details later. Press Enter to save.">
            <Input
              value={task}
              onChange={(event) => setTask(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && task.trim()) onAdvance()
              }}
            />
          </FormField>
          <ChipStrip
            aria-label="Quick schedule"
            items={[
              { value: 'today', label: 'Today', pressed: quickTag === 'today' },
              { value: 'tomorrow', label: 'Tomorrow', pressed: quickTag === 'tomorrow' },
              { value: 'someday', label: 'Someday', pressed: quickTag === 'someday' },
            ]}
            onToggle={(v) => {
              setQuickTag(v)
              onNotify(`Tagged for ${v}`)
            }}
          />
        </Column>
      )

    case 'episodes':
      return (
        <ItemGroup title="Queue" variant="raised" count={items.length}>
          <ItemList aria-label="Episodes" divided animated={animated}>
            {items.map((item, i) => (
              <ItemRow
                key={`${item}-${i}`}
                title={item}
                description={i === 0 ? `${24 - position} min remaining` : '24 min'}
                leading={
                  <img
                    src={episodePhotos[i] ?? studyPhotos.hebrides}
                    alt=""
                    className="size-10 shrink-0 rounded-sm object-cover"
                  />
                }
                onClick={onAdvance}
              />
            ))}
          </ItemList>
        </ItemGroup>
      )

    case 'player':
      return (
        <Card
          media={<Picture src={studyPhotos.hebrides} alt={STUDY_PHOTO_ALT.hebrides} ratio="wide" />}
          title={screen.title}
          description={screen.detail}
        >
          <Column gap="md">
            <Slider
              aria-label="Listening position in minutes"
              min={0}
              max={24}
              value={position}
              onValueChange={setPosition}
            />
            <Split>
              <Text variant="note" numeric>{position}:00 / 24:00</Text>
              <Button size="sm" variant="outline" onAction={() => setPlaying(p => !p)}>
                <Icon name={playing ? 'pause' : 'play'} />
                {playing ? 'Pause' : 'Play'}
              </Button>
            </Split>
          </Column>
        </Card>
      )

    case 'plans':
      return (
        <Column gap="md">
          <Text id={choiceGroupId} variant="caption">Plan interval</Text>
          <ChoiceCards labelledBy={choiceGroupId} columns={2}>
            {items.map((item, i) => (
              <ChoiceCard
                key={`${item}-${i}`}
                choice={plan === item}
                name={item === 'Yearly' ? 'Yearly · €29.99/yr' : 'Monthly · €9.99/mo'}
                note={item === 'Yearly' ? '€2.50/mo · Cancel anytime' : 'Billed monthly · Cancel anytime'}
                onChoose={() => setPlan(item)}
              />
            ))}
          </ChoiceCards>
          <Note tone="info" title="Free tier stays available">
            Your reading log and timer work without a subscription. Cancel paid plans anytime.
          </Note>
        </Column>
      )

    case 'reader':
      return (
        <Card
          title={items[0] ?? 'Free library'}
          description={items[1] ?? 'Books and reading sessions stay unlocked'}
          end={<Badge tone="success">Free plan</Badge>}
        >
          <Cluster gap="sm" align="center">
            <Icon name="library" className="size-5 shrink-0 text-accent" />
            <Text variant="soft">{screen.detail}</Text>
          </Cluster>
        </Card>
      )

    default:
      return null
  }
}

export function InteractiveScreenBody({
  flow,
  index,
  plate,
  headingId,
  headingLevel,
  task,
  setTask,
  position,
  setPosition,
  onInput,
  onAdvance,
  onCommit,
  onNotify,
  committed,
  animated,
}: StageScreenProps) {
  const screen = flow.screens[index] ?? flow.screens[0]
  const spec = plate ?? screen?.specimen
  const [selectedDay, setSelectedDay] = React.useState('wed')
  const [doneTasks, setDoneTasks] = React.useState<number[]>([])
  const [plan, setPlan] = React.useState('Yearly')
  const [playing, setPlaying] = React.useState(false)
  const [bookmarkedByStep, setBookmarkedByStep] = React.useState<Record<number, boolean>>({})
  const [quickTag, setQuickTag] = React.useState('today')
  const [saveState, setSaveState] = React.useState<'saved' | 'saving'>('saved')
  const saveTimer = React.useRef<number | null>(null)
  const choiceGroupId = React.useId()

  React.useEffect(() => {
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current)
      saveTimer.current = null
    }
    setSaveState('saved')
  }, [index])

  React.useEffect(() => () => {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current)
  }, [])

  if (!screen) return null
  const isFinal = index === flow.screens.length - 1

  const triggerDraftSave = (nextText: string) => {
    onInput({ draft: nextText })
    setSaveState('saving')
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null
      setSaveState('saved')
    }, 280)
  }

  if (spec) {
    const bookmarked = Boolean(bookmarkedByStep[index])
    return (
      <Column gap="md">
        {spec.kind === 'permission' ? (
          <div className="sr-only">
            <Heading id={headingId} tabIndex={headingId ? -1 : undefined} size="section" level={headingLevel}>
              {spec.title}
            </Heading>
          </div>
        ) : (
          <Column gap="xs">
            {spec.kind !== 'paywall' && spec.subtitle ? <Text variant="note">{spec.subtitle}</Text> : null}
            <Heading id={headingId} tabIndex={headingId ? -1 : undefined} size="section" level={headingLevel}>
              {spec.title}
            </Heading>
          </Column>
        )}
        <SpecimenBody
          flow={flow}
          index={index}
          spec={spec}
          choiceGroupId={choiceGroupId}
          selectedDay={selectedDay}
          setSelectedDay={setSelectedDay}
          bookmarked={bookmarked}
          onToggleBookmark={() => {
            const next = !bookmarked
            setBookmarkedByStep(curr => ({ ...curr, [index]: next }))
            onNotify(next ? `Bookmarked “${spec.rows[0]?.[0] ?? spec.title}”` : 'Removed bookmark')
          }}
          saveState={saveState}
          onDraftChange={triggerDraftSave}
          onInput={onInput}
          onNotify={onNotify}
          committed={committed}
          animated={animated}
        />
      </Column>
    )
  }

  return (
    <Column gap="md">
      <Column gap="xs">
        {screen.layout !== 'note' && screen.detail ? <Text variant="note">{screen.detail}</Text> : null}
        <Heading
          id={headingId}
          tabIndex={headingId ? -1 : undefined}
          size="section"
          level={headingLevel}
          icon={screen.layout === 'tasks' ? <Icon name="sun" /> : undefined}
        >
          {screen.title}
        </Heading>
      </Column>
      <GuidedBody
        screen={screen}
        isFinal={isFinal}
        choiceGroupId={choiceGroupId}
        task={task}
        setTask={setTask}
        position={position}
        setPosition={setPosition}
        doneTasks={doneTasks}
        setDoneTasks={setDoneTasks}
        plan={plan}
        setPlan={setPlan}
        playing={playing}
        setPlaying={setPlaying}
        quickTag={quickTag}
        setQuickTag={setQuickTag}
        onAdvance={onAdvance}
        onCommit={onCommit}
        onNotify={onNotify}
        animated={animated}
      />
    </Column>
  )
}
