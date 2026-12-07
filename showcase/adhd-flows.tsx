// Interactive in-page mockups illustrating five ADHD-first UI/UX flow and sensory principles in practice:
// 1. Zero-loss continuity & instant resume (working memory)
// 2. Zero-friction start & capture-first (task initiation & decision paralysis)
// 3. Unified sensory profile & clean completion (color + motion + audio + haptics)
// 4. Concrete time & non-trapping waits (time blindness)
// 5. Shame-free flows & focus shield (RSD & distraction protection)
import * as React from 'react'
import {
  DEFAULT_MOTION_SETTINGS,
  InteractionProvider,
  InteractionSound,
  MotionProvider,
  colorTheme,
  createInteractionBridge,
  playInteractionSound,
  presetTone,
  themeVariables,
  useInteraction,
  type ColorHarmony,
  type InteractionSoundMap,
  type InteractionSoundSamples,
  type MotionSettings,
  type ThemeScheme,
} from '../src/index'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Input,
  Kbd,
  Progress,
  ProgressRing,
  Select,
  Separator,
  Split,
  Switch,
  Text,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
} from '../src/primitives'
import {
  Disclosure,
  Empty,
  FormField,
  ItemList,
  ItemRow,
  Note,
  SaveStatus,
  Steps,
  Toasts,
  type StepItem,
  type ToastItem,
} from '../src/components'
import { NavItem, NavList } from '../src/layout'
import { CommandsProvider, useInteractionUndo } from '../src/assemblies'
import { ADHD_FLOWS, type AdhdFlowId } from './catalog'
import { Page, Section, See, useShowcaseLinks } from './parts'

export type AdhdFlowsViewProps = {
  activeId: string
  color: string
  harmony: ColorHarmony
  scheme: ThemeScheme
  animated: boolean
  soundSamples?: InteractionSoundSamples
}

/* ———— Shared mockup frame & takeaway strip ———— */

function MockupWindow({
  icon,
  title,
  status,
  headerEnd,
  children,
}: {
  icon: IconName
  title: string
  status?: React.ReactNode
  headerEnd?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      data-primary-region=""
      className="@container overflow-hidden rounded-lg border border-line bg-paper"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper-2 px-4 py-2.5">
        <Cluster gap="xs" wrap={false}>
          <Icon name={icon} className="shrink-0 text-accent" />
          <Text variant="strong">{title}</Text>
          {status}
        </Cluster>
        {headerEnd ? <Cluster gap="xs" wrap>{headerEnd}</Cluster> : null}
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

function TakeawayStrip({
  items,
}: {
  items: readonly { icon: IconName; label: string; text: string }[]
}) {
  return (
    <Grid min="sm" gap="md">
      {items.map((item) => (
        <Card key={item.label} pad="md" gap="xs">
          <Cluster gap="xs" wrap={false}>
            <Icon name={item.icon} className="shrink-0 text-accent" />
            <Heading level={3} size="small">{item.label}</Heading>
          </Cluster>
          <Text as="p" variant="soft">{item.text}</Text>
        </Card>
      ))}
    </Grid>
  )
}

/* ———— 1. Zero-loss continuity & instant resume ———— */

type NoteItem = { id: string; title: string; updated: string; body: string }

const INITIAL_NOTES: readonly NoteItem[] = [
  { id: 'n1', title: 'Q4 vendor brief', updated: 'Edited 12 min ago', body: 'Confirm revised delivery window with Studio Nord before Friday.' },
  { id: 'n2', title: 'Reply to Marta on invoice #412', updated: 'Edited yesterday', body: 'PO number matches; attach signed receipt PDF.' },
  { id: 'n3', title: 'Onboarding checklist', updated: 'Edited Mon', body: 'Keep first-run setup to three concrete steps.' },
  { id: 'n4', title: 'Book dentist follow-up', updated: 'Edited last week', body: 'Ask for Tuesday morning slot.' },
]

const REVIEW_TOPICS = ['Q4 budget', 'Hiring plan', 'Design critique'] as const
const REVIEW_LENGTHS = ['15 min', '30 min', '45 min'] as const

function ContinuityNotesMockup({ animated }: { animated: boolean }) {
  const [notes, setNotes] = React.useState<readonly NoteItem[]>(INITIAL_NOTES)
  const [screen, setScreen] = React.useState<'notes' | 'away'>('notes')
  const [editingId, setEditingId] = React.useState<string | null>('n1')
  const [lastTouchedId, setLastTouchedId] = React.useState<string>('n1')
  const [justReturned, setJustReturned] = React.useState(false)
  const [draft, setDraft] = React.useState<{ noteId: string; title: string; text: string } | null>({
    noteId: 'n1',
    title: 'Q4 vendor brief',
    text: 'Confirm revised delivery window with Studio Nord and check travel allowance.',
  })
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  const activeNote = notes.find((n) => n.id === editingId) ?? null

  const updateDraft = (text: string) => {
    if (!activeNote) return
    setDraft({ noteId: activeNote.id, title: activeNote.title, text })
    setLastTouchedId(activeNote.id)
  }

  const saveDraft = () => {
    if (!draft) return
    setNotes((prev) =>
      prev.map((n) => (n.id === draft.noteId ? { ...n, body: draft.text, updated: 'Saved just now' } : n)),
    )
    setLastTouchedId(draft.noteId)
    setDraft(null)
    setEditingId(null)
    setNotices([{ id: `saved-${Date.now()}`, text: `Saved “${draft.title}”` }])
  }

  const discardDraft = () => {
    if (!draft) return
    const kept = draft
    setDraft(null)
    if (editingId === kept.noteId) setEditingId(null)
    setNotices([
      {
        id: `discard-${Date.now()}`,
        text: `Discarded draft for “${kept.title}”`,
        undo: {
          label: 'Restore draft',
          onClick: () => {
            setDraft(kept)
            setEditingId(kept.noteId)
            setNotices([])
          },
        },
      },
    ])
  }

  const toggleInterruption = () => {
    if (screen === 'notes') {
      // Leaving mid-edit never blocks with a "Discard changes?" modal: the draft stays kept automatically.
      setEditingId(null)
      setScreen('away')
      setJustReturned(false)
    } else {
      setScreen('notes')
      setJustReturned(true)
    }
  }

  return (
    <MockupWindow
      icon="file"
      title="Fieldwork · Notes"
      status={draft ? <SaveStatus state="saved" label="Draft kept locally" /> : undefined}
      headerEnd={
        <Button size="xs" variant="outline" onClick={toggleInterruption}>
          <Icon name={screen === 'notes' ? 'swap' : 'back'} />
          {screen === 'notes' ? 'Simulate interruption' : 'Return to notes'}
        </Button>
      }
    >
      {screen === 'away' ? (
        <Column gap="md">
          <Note
            tone="info"
            title="You switched to another tab mid-sentence"
            actions={
              <Button size="sm" onClick={toggleInterruption}>
                <Icon name="back" />
                Return to Notes
              </Button>
            }
          >
            Notice no “Discard unsaved changes?” dialog blocked you. When you come back, your draft and last touched row are waiting right where you left them.
          </Note>
        </Column>
      ) : (
        <Column gap="md">
          {draft && !editingId ? (
            <Note
              tone="info"
              title={`Unfinished draft kept: ${draft.title}`}
              actions={
                <>
                  <Button size="sm" onClick={() => { setEditingId(draft.noteId); setJustReturned(false) }}>
                    Resume draft
                  </Button>
                  <Button size="sm" variant="ghost" onClick={discardDraft}>
                    Discard
                  </Button>
                </>
              }
            >
              “{draft.text.slice(0, 78)}{draft.text.length > 78 ? '…' : ''}”
            </Note>
          ) : null}

          <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Column gap="xs">
              <Split>
                <Text variant="strong">Recent notes</Text>
                {justReturned ? <Badge tone="spot">Returned to last item</Badge> : null}
              </Split>
              <ItemList aria-label="Project notes" animated={animated}>
                {notes.map((item) => {
                  const isAnchor = item.id === lastTouchedId
                  const hasDraft = draft?.noteId === item.id
                  return (
                    <ItemRow
                      key={item.id}
                      title={item.title}
                      description={item.updated}
                      current={editingId === item.id || (justReturned && isAnchor)}
                      end={
                        justReturned && isAnchor ? (
                          <Badge tone="spot">Where you left off</Badge>
                        ) : hasDraft ? (
                          <Badge variant="secondary">Draft</Badge>
                        ) : undefined
                      }
                      onClick={() => {
                        setEditingId(item.id)
                        setLastTouchedId(item.id)
                        setJustReturned(false)
                      }}
                    />
                  )
                })}
              </ItemList>
            </Column>

            <Column gap="sm">
              {activeNote ? (
                <>
                  <Split>
                    <Heading level={3} size="small">{activeNote.title}</Heading>
                    <Button size="xs" variant="ghost" onClick={() => setEditingId(null)}>
                      Close panel
                    </Button>
                  </Split>
                  <FormField
                    label="Notes"
                    help="Closing the panel or switching away keeps this draft automatically."
                  >
                    <Textarea
                      value={draft?.noteId === activeNote.id ? draft.text : activeNote.body}
                      onChange={(e) => updateDraft(e.target.value)}
                      rows={3}
                    />
                  </FormField>
                  <Cluster gap="xs" wrap>
                    <Button
                      size="sm"
                      disabled={!draft || draft.noteId !== activeNote.id}
                      onClick={saveDraft}
                    >
                      Save note
                    </Button>
                    {draft?.noteId === activeNote.id ? (
                      <Button size="sm" variant="outline" onClick={discardDraft}>
                        Discard draft
                      </Button>
                    ) : null}
                  </Cluster>
                </>
              ) : (
                <Empty
                  icon={<Icon name="file" />}
                  title="Select any note to edit"
                  description="Try editing a sentence, then click Simulate interruption above — your draft stays intact."
                />
              )}
            </Column>
          </div>

          {notices.length > 0 ? (
            <Toasts
              items={notices}
              inline
              animated={animated}
              onDismiss={(toastId) => setNotices((prev) => prev.filter((t) => t.id !== toastId))}
            />
          ) : null}
        </Column>
      )}
    </MockupWindow>
  )
}

function MultiStepTrailMockup({ animated }: { animated: boolean }) {
  const [step, setStep] = React.useState(1)
  const [topic, setTopic] = React.useState<string>(REVIEW_TOPICS[0])
  const [length, setLength] = React.useState<string>(REVIEW_LENGTHS[1])
  const [booked, setBooked] = React.useState(false)

  const stepItems: readonly StepItem[] = [
    { label: 'Topic', description: topic },
    { label: 'Length', description: length },
    { label: 'Confirm' },
  ]

  return (
    <MockupWindow
      icon="date"
      title="Schedule team review"
      status={<Badge variant="secondary">Memory outside the head</Badge>}
    >
      <Column gap="md">
        <Steps aria-label="Review booking steps" steps={stepItems} current={booked ? 3 : step} onStepSelect={(idx) => { setBooked(false); setStep(idx) }} />

        {/* Persistent decision trail keeps earlier answers visible without holding them in working memory. */}
        {!booked && step > 0 ? (
          <Cluster gap="xs" wrap align="center">
            <Text variant="note">Chosen so far:</Text>
            <Button size="xs" variant="secondary" onClick={() => setStep(0)}>
              Topic: {topic}
            </Button>
            {step > 1 ? (
              <Button size="xs" variant="secondary" onClick={() => setStep(1)}>
                Length: {length}
              </Button>
            ) : null}
          </Cluster>
        ) : null}

        <Separator decorative />

        {booked ? (
          <Empty
            icon={<Icon name="check" />}
            title={`${topic} booked (${length})`}
            description="Calendar invite queued for tomorrow at 10:00 with the summary already attached."
            action={
              <Button variant="outline" size="sm" onClick={() => { setBooked(false); setStep(0) }}>
                Schedule another
              </Button>
            }
          />
        ) : step === 0 ? (
          <Column gap="sm">
            <Text variant="strong">1. Which topic needs a decision?</Text>
            <ToggleGroup aria-label="Review topic" value={topic} onValueChange={(v) => v && setTopic(v)} animated={animated} className="flex-wrap">
              {REVIEW_TOPICS.map((item) => (
                <ToggleGroupItem key={item} value={item}>{item}</ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Cluster gap="xs">
              <Button size="sm" onClick={() => setStep(1)}>Continue</Button>
            </Cluster>
          </Column>
        ) : step === 1 ? (
          <Column gap="sm">
            <Text variant="strong">2. How long do you want to hold?</Text>
            <ToggleGroup aria-label="Meeting length" value={length} onValueChange={(v) => v && setLength(v)} animated={animated}>
              {REVIEW_LENGTHS.map((item) => (
                <ToggleGroupItem key={item} value={item}>{item}</ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Cluster gap="xs">
              <Button size="sm" variant="outline" onClick={() => setStep(0)}>Back</Button>
              <Button size="sm" onClick={() => setStep(2)}>Review</Button>
            </Cluster>
          </Column>
        ) : (
          <Column gap="sm">
            <Text variant="strong">3. Ready to send invite</Text>
            <Text variant="soft">
              Topic <strong>{topic}</strong> · <strong>{length}</strong> · Tomorrow 10:00. Click any chip above to change a choice without restarting.
            </Text>
            <Cluster gap="xs">
              <Button size="sm" variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button size="sm" onClick={() => setBooked(true)}>Send invite</Button>
            </Cluster>
          </Column>
        )}
      </Column>
    </MockupWindow>
  )
}

/* ———— 2. Zero-friction start & capture-first ———— */

type CaptureTask = { id: string; title: string; area?: string; when?: string }

const INITIAL_NOW: readonly CaptureTask[] = [
  { id: 'c1', title: 'Send revised contract to Studio Nord', when: 'Today', area: 'Finance' },
  { id: 'c2', title: 'Call electrician about studio dimmer', when: 'Today' },
  { id: 'c3', title: 'Confirm train ticket for Thursday', when: 'Today', area: 'Travel' },
]

const INITIAL_LATER: readonly CaptureTask[] = [
  { id: 'l1', title: 'Sort receipt folder for Q4', area: 'Finance' },
  { id: 'l2', title: 'Update portfolio case study captions', area: 'Website' },
  { id: 'l3', title: 'Compare backup drive prices', area: 'Ops' },
  { id: 'l4', title: 'Clean old staging branches', area: 'Engineering' },
  { id: 'l5', title: 'Archive workshop whiteboard photos', area: 'Design' },
  { id: 'l6', title: 'Check domain renewal settings', area: 'Ops' },
]

const NOW_CAP = 5

function CaptureFirstMockup({ animated }: { animated: boolean }) {
  const [mode, setMode] = React.useState<'adhd' | 'gated'>('adhd')
  const [nowTasks, setNowTasks] = React.useState<readonly CaptureTask[]>(INITIAL_NOW)
  const [laterTasks, setLaterTasks] = React.useState<readonly CaptureTask[]>(INITIAL_LATER)
  const [doneCount, setDoneCount] = React.useState(0)
  const [quickTitle, setQuickTitle] = React.useState('')
  const [optionalArea, setOptionalArea] = React.useState('')
  const [gatedTitle, setGatedTitle] = React.useState('')
  const [gatedCategory, setGatedCategory] = React.useState<string>('')
  const [gatedPriority, setGatedPriority] = React.useState<string>('')
  const [gatedDate, setGatedDate] = React.useState('')
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  const quickInputRef = React.useRef<HTMLInputElement>(null)

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = quickTitle.trim()
    if (!clean) return
    const next: CaptureTask = {
      id: `cap-${Date.now()}`,
      title: clean,
      ...(optionalArea.trim() ? { area: optionalArea.trim() } : {}),
      when: 'Today',
    }
    if (nowTasks.length < NOW_CAP) {
      setNowTasks((prev) => [next, ...prev])
      setNotices([{ id: `add-${next.id}`, text: `Added “${clean}” to Now` }])
    } else {
      setLaterTasks((prev) => [next, ...prev])
      setNotices([{ id: `add-${next.id}`, text: `Now is at 5 items — saved “${clean}” to Later` }])
    }
    setQuickTitle('')
    setOptionalArea('')
  }

  const completeNow = (task: CaptureTask) => {
    setNowTasks((prev) => prev.filter((t) => t.id !== task.id))
    setDoneCount((c) => c + 1)
    setNotices([
      {
        id: `done-${task.id}`,
        text: `Completed “${task.title}”`,
        undo: {
          label: 'Undo',
          onClick: () => {
            setNowTasks((prev) => (prev.some((t) => t.id === task.id) ? prev : [task, ...prev]))
            setDoneCount((c) => Math.max(0, c - 1))
            setNotices([])
          },
        },
      },
    ])
  }

  const pullNextBatch = () => {
    const slots = Math.max(1, Math.min(3, NOW_CAP - nowTasks.length))
    const pulled = laterTasks.slice(0, slots)
    setNowTasks((prev) => [...prev, ...pulled])
    setLaterTasks((prev) => prev.slice(slots))
  }

  const moveOneToNow = (task: CaptureTask) => {
    if (nowTasks.length >= NOW_CAP) return
    setLaterTasks((prev) => prev.filter((t) => t.id !== task.id))
    setNowTasks((prev) => [...prev, { ...task, when: 'Today' }])
  }

  const gatedReady = Boolean(gatedTitle.trim() && gatedCategory && gatedPriority && gatedDate.trim())

  const handleGatedAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!gatedReady) return
    setNowTasks((prev) => [{ id: `gate-${Date.now()}`, title: gatedTitle.trim(), area: gatedCategory, when: gatedDate.trim() }, ...prev])
    setGatedTitle('')
    setGatedCategory('')
    setGatedPriority('')
    setGatedDate('')
  }

  return (
    <MockupWindow
      icon="inbox"
      title="Daily Triage"
      headerEnd={
        <ToggleGroup
          aria-label="Capture flow comparison"
          value={mode}
          onValueChange={(v) => { if (v === 'adhd' || v === 'gated') setMode(v) }}
          animated={animated}
        >
          <ToggleGroupItem value="adhd">ADHD-first</ToggleGroupItem>
          <ToggleGroupItem value="gated">Compare: gated form</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      {mode === 'adhd' ? (
        <Column gap="md">
          <form onSubmit={handleQuickAdd}>
            <Column gap="xs">
              <label htmlFor="adhd-quick-capture" className="text-sm font-medium text-ink">
                Capture in one step
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Input
                    id="adhd-quick-capture"
                    ref={quickInputRef}
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="Write one task and press Enter…"
                  />
                </div>
                <Button type="submit" disabled={!quickTitle.trim()}>
                  <Icon name="plus" />
                  Add
                </Button>
              </div>
              <Text variant="note">Press Enter to save immediately. Refine details later.</Text>
              <Disclosure label="Add details now (optional)" animated={animated}>
                <FormField label="Area (optional)" help="Leave empty to keep capturing fast.">
                  <Input
                    value={optionalArea}
                    onChange={(e) => setOptionalArea(e.target.value)}
                    placeholder="e.g. Finance, Home, Studio"
                  />
                </FormField>
              </Disclosure>
            </Column>
          </form>

          <Separator decorative />

          <Column gap="sm">
            <Split>
              <Cluster gap="xs" align="center">
                <Text variant="strong">Now</Text>
                <Badge variant="secondary">{nowTasks.length} of {NOW_CAP} cap</Badge>
              </Cluster>
              <Text variant="note">{doneCount} done today</Text>
            </Split>

            {nowTasks.length > 0 ? (
              <ItemList aria-label="Now tasks" animated={animated}>
                {nowTasks.map((task) => (
                  <ItemRow
                    key={task.id}
                    title={task.title}
                    facts={[
                      ...(task.when ? [{ text: task.when, tone: 'accent' as const }] : []),
                      ...(task.area ? [{ text: task.area }] : []),
                    ]}
                    control={
                      <Checkbox
                        aria-label={`Complete ${task.title}`}
                        checked={false}
                        onCheckedChange={() => completeNow(task)}
                        animated={animated}
                      />
                    }
                  />
                ))}
              </ItemList>
            ) : (
              <Empty
                icon={<Icon name="check" />}
                title="Now list clear"
                description={
                  laterTasks.length > 0
                    ? `You finished ${doneCount} ${doneCount === 1 ? 'task' : 'tasks'}. Pull the next small batch when ready.`
                    : 'Everything captured is done. Add one new item above when something comes to mind.'
                }
                action={
                  laterTasks.length > 0 ? (
                    <Button variant="outline" size="sm" onClick={pullNextBatch}>
                      Pull next {Math.min(3, laterTasks.length)} from Later
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => quickInputRef.current?.focus()}>
                      Capture a new task
                    </Button>
                  )
                }
              />
            )}
          </Column>

          {laterTasks.length > 0 ? (
            <Disclosure label={`Later · ${laterTasks.length} waiting out of sight`} animated={animated}>
              <ItemList aria-label="Later tasks" animated={animated}>
                {laterTasks.map((task) => (
                  <ItemRow
                    key={task.id}
                    plain
                    title={task.title}
                    description={task.area}
                    actions={
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={nowTasks.length >= NOW_CAP}
                        disabledReason="Now already has 5 items"
                        onClick={() => moveOneToNow(task)}
                      >
                        Move to Now
                      </Button>
                    }
                  />
                ))}
              </ItemList>
            </Disclosure>
          ) : null}

          {notices.length > 0 ? (
            <Toasts
              items={notices}
              inline
              animated={animated}
              onDismiss={(toastId) => setNotices((prev) => prev.filter((t) => t.id !== toastId))}
            />
          ) : null}
        </Column>
      ) : (
        <Column gap="md">
          <Note tone="warning" announce={false} title="Why gated forms stall task initiation">
            Requiring 4 fields before saving turns a 2-second thought into a form chore, and dumping all 9 tasks flat creates instant decision fatigue.
          </Note>
          <form onSubmit={handleGatedAdd}>
            <Column gap="sm">
              <Grid min="sm" gap="sm">
                <FormField label="Task title" required>
                  <Input value={gatedTitle} onChange={(e) => setGatedTitle(e.target.value)} placeholder="Required" />
                </FormField>
                <FormField label="Category" required>
                  <Select
                    aria-label="Category"
                    value={gatedCategory}
                    onValueChange={setGatedCategory}
                    placeholder="Must pick…"
                    options={[
                      { value: 'Finance', label: 'Finance' },
                      { value: 'Ops', label: 'Ops' },
                      { value: 'Design', label: 'Design' },
                      { value: 'Travel', label: 'Travel' },
                    ]}
                  />
                </FormField>
                <FormField label="Priority" required>
                  <Select
                    aria-label="Priority"
                    value={gatedPriority}
                    onValueChange={setGatedPriority}
                    placeholder="Must pick…"
                    options={[
                      { value: 'P1', label: 'P1 Critical' },
                      { value: 'P2', label: 'P2 High' },
                      { value: 'P3', label: 'P3 Medium' },
                      { value: 'P4', label: 'P4 Low' },
                    ]}
                  />
                </FormField>
                <FormField label="Due date" required>
                  <Input value={gatedDate} onChange={(e) => setGatedDate(e.target.value)} placeholder="YYYY-MM-DD" />
                </FormField>
              </Grid>
              <Cluster gap="sm" align="center">
                <Button type="submit" disabled={!gatedReady} disabledReason="Fill all 4 required fields first">
                  Create task
                </Button>
                <Text variant="note">
                  {gatedReady ? 'Unlocked' : 'Locked until all 4 fields are filled'}
                </Text>
              </Cluster>
            </Column>
          </form>
          <Separator decorative />
          <Column gap="xs">
            <Text variant="strong">All tasks dumped flat ({nowTasks.length + laterTasks.length} visible at once)</Text>
            <ItemList aria-label="Unchunked flat task list">
              {[...nowTasks, ...laterTasks].map((task) => (
                <ItemRow key={task.id} plain title={task.title} meta={task.area ?? 'Uncategorized'} />
              ))}
            </ItemList>
          </Column>
        </Column>
      )}
    </MockupWindow>
  )
}

/* ———— 3. Unified sensory profile & clean completion ———— */

type SensoryProfile = 'quiet' | 'balanced' | 'tactile'

const PROFILE_CONFIG: Record<
  SensoryProfile,
  {
    label: string
    tone: 'calm' | 'balanced' | 'vivid'
    motionEnabled: boolean
    motionPreset: MotionSettings['preset']
    soundEnabled: boolean
    volume: number
    sounds: InteractionSoundMap
    completeSound: 'felt-rise' | 'commit'
    saveSound: 'felt-tick' | 'detent'
    summary: { color: string; motion: string; audio: string; haptics: string }
  }
> = {
  quiet: {
    label: 'Quiet',
    tone: 'calm',
    motionEnabled: false,
    motionPreset: 'quiet',
    soundEnabled: false,
    volume: 0,
    sounds: { commit: null, toggle: null, undo: null, cue: null },
    completeSound: 'felt-rise',
    saveSound: 'felt-tick',
    summary: { color: 'Calm tone', motion: 'Motion off', audio: 'Muted', haptics: 'Off' },
  },
  balanced: {
    label: 'Balanced',
    tone: 'balanced',
    motionEnabled: true,
    motionPreset: 'calm',
    soundEnabled: true,
    volume: 0.28,
    sounds: { commit: 'felt-tick', toggle: 'felt-click', undo: 'felt-return', cue: 'felt-ping' },
    completeSound: 'felt-rise',
    saveSound: 'felt-tick',
    summary: { color: 'Balanced tone', motion: 'Calm spring', audio: 'Soft felt', haptics: 'Light' },
  },
  tactile: {
    label: 'Tactile',
    tone: 'vivid',
    motionEnabled: true,
    motionPreset: 'premium',
    soundEnabled: true,
    volume: 0.44,
    sounds: { commit: 'commit', toggle: 'toggle', undo: 'undo', cue: 'cue' },
    completeSound: 'commit',
    saveSound: 'detent',
    summary: { color: 'Vivid tone', motion: 'Lively completion', audio: 'Crisp precision', haptics: 'Crisp' },
  },
}

const SENSORY_TASKS = [
  { id: 's1', title: 'Send invoice to Studio Nord', meta: '2 min' },
  { id: 's2', title: 'Confirm venue deposit', meta: '1 min' },
  { id: 's3', title: 'Export Q3 summary', meta: '3 min' },
  { id: 's4', title: 'Book Milan train', meta: '2 min' },
  { id: 's5', title: 'Archive old drafts', meta: '1 min' },
] as const

function SensoryChecklistInner({
  profile,
  onProfileChange,
  soundSamples,
}: {
  profile: SensoryProfile
  onProfileChange: (next: SensoryProfile) => void
  soundSamples?: InteractionSoundSamples
}) {
  const cfg = PROFILE_CONFIG[profile]
  const bridge = useInteraction()
  const [remaining, setRemaining] = React.useState<readonly (typeof SENSORY_TASKS)[number][]>(SENSORY_TASKS.slice(0, 4))
  const [doneCount, setDoneCount] = React.useState(1)
  const [noteText, setNoteText] = React.useState('Call supplier after 14:00')
  const [saveState, setSaveState] = React.useState<'saved' | 'unsaved'>('saved')
  const [lastFeedback, setLastFeedback] = React.useState<string>('Pick a profile, then check a task or save a note.')
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  useInteractionUndo({
    onOffer: (entry) =>
      setNotices((prev) => [
        ...prev.slice(-2),
        { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } },
      ]),
    onConsumed: (entry) => setNotices((prev) => prev.filter((n) => n.id !== entry.id)),
  })

  const completeOne = (task: (typeof SENSORY_TASKS)[number]) => {
    setRemaining((prev) => prev.filter((item) => item.id !== task.id))
    setDoneCount((c) => c + 1)
    if (cfg.soundEnabled) {
      playInteractionSound(cfg.completeSound, { volume: cfg.volume, respectReducedMotion: false, samples: soundSamples })
    }
    bridge.emit({
      kind: 'commit',
      source: 'pointer',
      tone: 'commit',
      label: `Completed “${task.title}”`,
      cue: 'adhd-sensory-done',
      undo: {
        label: `Completed “${task.title}”`,
        hint: 'Z',
        run: () => {
          setRemaining((prev) => (prev.some((x) => x.id === task.id) ? prev : [task, ...prev]))
          setDoneCount((c) => Math.max(0, c - 1))
        },
      },
    })
    setLastFeedback(`Clean completion → ${cfg.soundEnabled ? `${cfg.completeSound} tone` : 'silent'} + destination counter cue + Undo`)
  }

  const completeBurst = () => {
    if (remaining.length === 0) return
    const batch = [...remaining]
    const count = batch.length
    setRemaining([])
    setDoneCount((c) => c + count)
    if (cfg.soundEnabled) {
      playInteractionSound(cfg.completeSound, { volume: cfg.volume, respectReducedMotion: false, samples: soundSamples })
    }
    bridge.emit({
      kind: 'commit',
      source: 'pointer',
      tone: 'commit',
      label: `Completed ${count} tasks`,
      cue: 'adhd-sensory-done',
      undo: {
        label: `Completed ${count} tasks`,
        hint: 'Z',
        run: () => {
          setRemaining((prev) => [...batch, ...prev])
          setDoneCount((c) => Math.max(0, c - count))
        },
      },
    })
    setLastFeedback(`Burst budget: ${count} tasks → coalesced into 1 sound, 1 counter pulse, and 1 summary Undo toast`)
  }

  const saveRoutineNote = () => {
    setSaveState('saved')
    if (cfg.soundEnabled) {
      playInteractionSound(cfg.saveSound, { volume: cfg.volume * 0.85, respectReducedMotion: false, samples: soundSamples })
    }
    setLastFeedback(`Ordinary save → ${cfg.soundEnabled ? `quiet ${cfg.saveSound} tap` : 'silent'} (distinct from task completion)`)
  }

  const resetChecklist = () => {
    setRemaining(SENSORY_TASKS.slice(0, 4))
    setDoneCount(1)
    setNotices([])
    setLastFeedback('Checklist reset. Switch between Quiet, Balanced, and Tactile to feel all channels shift together.')
  }

  return (
    <MockupWindow
      icon="sliders"
      title="Today · Unified Sensory Profile"
      headerEnd={
        <ToggleGroup
          aria-label="Sensory profile"
          value={profile}
          onValueChange={(v) => {
            if (v === 'quiet' || v === 'balanced' || v === 'tactile') {
              onProfileChange(v)
              setLastFeedback(`Switched all channels to ${PROFILE_CONFIG[v].label}`)
            }
          }}
          animated={cfg.motionEnabled}
        >
          <ToggleGroupItem value="quiet">Quiet</ToggleGroupItem>
          <ToggleGroupItem value="balanced">Balanced</ToggleGroupItem>
          <ToggleGroupItem value="tactile">Tactile</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <Column gap="md">
        <Cluster gap="xs" wrap align="center">
          <Badge variant="secondary">{cfg.summary.color}</Badge>
          <Badge variant="secondary">{cfg.summary.motion}</Badge>
          <Badge variant="secondary">{cfg.summary.audio}</Badge>
          <Badge variant="secondary">Touch haptics: {cfg.summary.haptics}</Badge>
        </Cluster>

        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <Column gap="sm">
            <Split>
              <Text variant="strong">Today’s unit of work</Text>
              <Cluster gap="xs" align="center">
                <Icon name="check" className="text-accent" />
                <Text variant="caption">Completed</Text>
                <Count value={doneCount} cue="adhd-sensory-done" label="completed today" reserve />
              </Cluster>
            </Split>

            <Progress
              aria-label="Today’s progress"
              value={doneCount}
              max={SENSORY_TASKS.length}
              valueText={`${doneCount} of ${SENSORY_TASKS.length} done today`}
              showValue
            />

            {remaining.length > 0 ? (
              <ItemList aria-label="Sensory test tasks" animated={cfg.motionEnabled}>
                {remaining.map((task) => (
                  <ItemRow
                    key={task.id}
                    title={task.title}
                    meta={task.meta}
                    control={
                      <Checkbox
                        aria-label={`Complete ${task.title}`}
                        checked={false}
                        onCheckedChange={() => completeOne(task)}
                        animated={cfg.motionEnabled}
                      />
                    }
                  />
                ))}
              </ItemList>
            ) : (
              <Empty
                icon={<Icon name="check" />}
                title={`All ${SENSORY_TASKS.length} tasks closed`}
                description="Notice the calm finish: clear outcome, no confetti loop, and press Z to undo."
                action={
                  <Button variant="outline" size="sm" onClick={resetChecklist}>
                    Reset demo
                  </Button>
                }
              />
            )}

            <Cluster gap="xs" wrap>
              <Button size="sm" disabled={remaining.length === 0} onClick={completeBurst}>
                Complete remaining ({remaining.length}) · burst test
              </Button>
              {remaining.length < 4 ? (
                <Button size="sm" variant="outline" onClick={resetChecklist}>
                  Reset
                </Button>
              ) : null}
            </Cluster>
          </Column>

          <Column gap="sm">
            <Heading level={3} size="small">Compare: ordinary save vs. completion</Heading>
            <FormField label="Scratch note" help="Saving uses a softer micro-tap so finishing a task feels distinct.">
              <Input
                value={noteText}
                onChange={(e) => {
                  setNoteText(e.target.value)
                  setSaveState('unsaved')
                }}
              />
            </FormField>
            <Cluster gap="sm" align="center" wrap>
              <Button size="sm" variant="outline" onClick={saveRoutineNote}>
                <Icon name="save" />
                Save note
              </Button>
              <SaveStatus state={saveState} />
            </Cluster>

            <Separator decorative />

            <Note tone="info" title="What just fired">
              {lastFeedback}
            </Note>
            <Text variant="note">
              Press <Kbd>Z</Kbd> anywhere inside this mockup to undo the newest completion.
            </Text>
          </Column>
        </div>

        {notices.length > 0 ? (
          <Toasts
            items={notices}
            inline
            animated={cfg.motionEnabled}
            onDismiss={(toastId) => setNotices((prev) => prev.filter((n) => n.id !== toastId))}
          />
        ) : null}
      </Column>
    </MockupWindow>
  )
}

function SensoryProfileMockup({
  color,
  harmony,
  scheme,
  soundSamples,
}: {
  color: string
  harmony: ColorHarmony
  scheme: ThemeScheme
  soundSamples?: InteractionSoundSamples
}) {
  const [profile, setProfile] = React.useState<SensoryProfile>('balanced')
  const [bridge] = React.useState(createInteractionBridge)
  const cfg = PROFILE_CONFIG[profile]

  const scopedVars = React.useMemo(
    () =>
      themeVariables({
        theme: colorTheme({ id: `adhd-sensory-${profile}`, label: cfg.label, color, harmony }),
        scheme,
        harmony,
        tone: presetTone(cfg.tone),
      }),
    [profile, cfg.label, cfg.tone, color, harmony, scheme],
  )

  const scopedMotion = React.useMemo<MotionSettings>(
    () => ({ ...DEFAULT_MOTION_SETTINGS, preset: cfg.motionPreset }),
    [cfg.motionPreset],
  )

  return (
    <div style={scopedVars as React.CSSProperties} data-adhd-sensory="">
      <MotionProvider animated={cfg.motionEnabled} settings={scopedMotion}>
        <InteractionProvider bridge={bridge}>
          <CommandsProvider palette={false} keysIn="[data-adhd-sensory]">
            <InteractionSound
              enabled={cfg.soundEnabled}
              volume={cfg.volume}
              sounds={cfg.sounds}
              kinds={['undo']}
              respectReducedMotion={false}
              samples={soundSamples}
            />
            <SensoryChecklistInner
              profile={profile}
              onProfileChange={setProfile}
              soundSamples={soundSamples}
            />
          </CommandsProvider>
        </InteractionProvider>
      </MotionProvider>
    </div>
  )
}

/* ———— 4. Concrete time & non-trapping waits ———— */

const SCHEDULE_ITEMS = [
  { id: 't1', title: 'Design critique with Leo', concrete: 'In 35 min · 16:00', raw: '2026-12-07 16:00', effort: '~25 min', soon: true },
  { id: 't2', title: 'Submit quarterly VAT', concrete: 'Tomorrow morning · 09:30', raw: '2026-12-08 09:30', effort: '~10 min · 3 steps', soon: false },
  { id: 't3', title: 'Renew TLS certificate', concrete: 'In 4 days · Fri 11 Dec', raw: '2026-12-11', effort: '~5 min', soon: false },
  { id: 't4', title: 'Prep sprint retrospective', concrete: 'Next Monday · 14:00', raw: '2026-12-14 14:00', effort: '~15 min', soon: false },
] as const

function ConcreteScheduleMockup({ animated }: { animated: boolean }) {
  const [format, setFormat] = React.useState<'concrete' | 'raw'>('concrete')
  const [minutesLeft, setMinutesLeft] = React.useState(12)
  const [running, setRunning] = React.useState(false)

  React.useEffect(() => {
    if (!running || minutesLeft <= 0) return
    const timer = window.setInterval(() => {
      setMinutesLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1500)
    return () => window.clearInterval(timer)
  }, [running, minutesLeft])

  return (
    <MockupWindow
      icon="clock"
      title="Upcoming & Focus Block"
      headerEnd={
        <ToggleGroup
          aria-label="Time display style"
          value={format}
          onValueChange={(v) => { if (v === 'concrete' || v === 'raw') setFormat(v) }}
          animated={animated}
        >
          <ToggleGroupItem value="concrete">Human anchors</ToggleGroupItem>
          <ToggleGroupItem value="raw">Raw dates</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <Column gap="md">
        <ItemList aria-label="Upcoming schedule">
          {SCHEDULE_ITEMS.map((item) => (
            <ItemRow
              key={item.id}
              plain
              title={item.title}
              facts={
                format === 'concrete'
                  ? [
                      { text: item.concrete, tone: item.soon ? 'accent' : 'strong', numeric: true },
                      { text: item.effort },
                    ]
                  : [{ text: item.raw, numeric: true }]
              }
            />
          ))}
        </ItemList>

        <Separator decorative />

        <div className="flex flex-wrap items-center gap-4">
          <ProgressRing
            size="md"
            value={minutesLeft}
            max={15}
            countdown
            aria-label="Focus block remaining"
            valueText={minutesLeft === 0 ? 'Block finished' : `${minutesLeft} min left`}
          >
            {minutesLeft}m
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <Column gap="xs">
              <Text variant="strong">
                {minutesLeft === 0 ? '15 min block complete' : `${minutesLeft} min left · ends at 15:45`}
              </Text>
              <Text variant="note">
                Calm shrinking ring with a fixed end anchor — never ticking seconds that trigger anxiety.
              </Text>
              <Cluster gap="xs" wrap>
                <Button
                  size="xs"
                  onClick={() => {
                    if (minutesLeft === 0) setMinutesLeft(15)
                    setRunning((prev) => !prev)
                  }}
                >
                  <Icon name={running ? 'pause' : 'play'} />
                  {running ? 'Pause' : minutesLeft === 0 ? 'Start again' : 'Start block'}
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={minutesLeft === 0}
                  onClick={() => setMinutesLeft((prev) => Math.max(0, prev - 5))}
                >
                  Step −5 min
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => { setRunning(false); setMinutesLeft(15) }}
                >
                  Reset
                </Button>
              </Cluster>
            </Column>
          </div>
        </div>
      </Column>
    </MockupWindow>
  )
}

type ExportJobState =
  | { phase: 'idle' }
  | { phase: 'running'; kind: 'fast' | 'medium' | 'long'; step: number; progress: number; secondsLeft: number; background: boolean }
  | { phase: 'done'; summary: string }

function NonTrappingWaitMockup({ animated }: { animated: boolean }) {
  const [job, setJob] = React.useState<ExportJobState>({ phase: 'idle' })
  const [scratchNotes, setScratchNotes] = React.useState('Add Q4 invoice reconciliation note before sending to accounting.')
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const timersRef = React.useRef<number[]>([])
  const backgroundRef = React.useRef(false)

  const clearTimers = React.useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []
  }, [])

  React.useEffect(() => clearTimers, [clearTimers])

  const startJob = (kind: 'fast' | 'medium' | 'long') => {
    clearTimers()
    backgroundRef.current = false
    setNotices([])

    if (kind === 'fast') {
      // Under 300 ms: skip intermediate loading chrome completely so nothing flickers.
      setJob({ phase: 'idle' })
      const t = window.setTimeout(() => {
        setJob({ phase: 'done', summary: 'Finished in 180 ms — no loading spinner flashed (under 300 ms threshold).' })
      }, 180)
      timersRef.current.push(t)
      return
    }

    if (kind === 'medium') {
      setJob({ phase: 'running', kind: 'medium', step: 1, progress: 45, secondsLeft: 1, background: false })
      const t = window.setTimeout(() => {
        setJob({ phase: 'done', summary: 'Finished in 1.2 s — calm inline status without locking the editor.' })
      }, 1200)
      timersRef.current.push(t)
      return
    }

    setJob({ phase: 'running', kind: 'long', step: 1, progress: 22, secondsLeft: 4, background: false })
    timersRef.current.push(
      window.setTimeout(() => {
        setJob((prev) => (prev.phase === 'running' ? { ...prev, step: 2, progress: 58, secondsLeft: 2 } : prev))
      }, 1600),
      window.setTimeout(() => {
        setJob((prev) => (prev.phase === 'running' ? { ...prev, step: 3, progress: 88, secondsLeft: 1 } : prev))
      }, 3200),
      window.setTimeout(() => {
        if (backgroundRef.current) {
          setNotices([{ id: `exp-${Date.now()}`, text: 'Quarterly report PDF ready · saved to Exports' }])
        }
        setJob({ phase: 'done', summary: 'Quarterly report PDF ready — completed cleanly without blocking your notes.' })
      }, 4800),
    )
  }

  const stepLabels = ['Gathering entries', 'Compiling PDF', 'Checking totals']

  return (
    <MockupWindow
      icon="download"
      title="Quarterly Report Export"
      status={
        job.phase === 'running' && job.background ? (
          <Badge tone="spot">Background · {job.progress}%</Badge>
        ) : undefined
      }
    >
      <Column gap="md">
        <Column gap="xs">
          <Text variant="strong">Test the three wait thresholds</Text>
          <Cluster gap="xs" wrap>
            <Button size="sm" variant="outline" onClick={() => startJob('fast')}>
              Fast (180 ms)
            </Button>
            <Button size="sm" variant="outline" onClick={() => startJob('medium')}>
              Medium (1.2 s)
            </Button>
            <Button size="sm" onClick={() => startJob('long')}>
              Long export (5 s)
            </Button>
          </Cluster>
        </Column>

        {job.phase === 'running' && !job.background ? (
          <Note
            tone="info"
            title={
              job.kind === 'medium'
                ? 'Preparing summary (~1 s)'
                : `Step ${job.step} of 3 · ${stepLabels[job.step - 1]} · ~${job.secondsLeft} s left`
            }
            actions={
              job.kind === 'long' ? (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    backgroundRef.current = true
                    setJob((prev) => (prev.phase === 'running' ? { ...prev, background: true } : prev))
                  }}
                >
                  Continue in background
                </Button>
              ) : undefined
            }
          >
            <Progress aria-label="Export progress" value={job.progress} showValue />
          </Note>
        ) : null}

        {job.phase === 'done' ? (
          <Note tone="success" title="Export ready">
            {job.summary}
          </Note>
        ) : null}

        <FormField
          label="Keep writing while it runs"
          help="Even during a 5-second export, the workspace stays interactive."
        >
          <Textarea
            value={scratchNotes}
            onChange={(e) => setScratchNotes(e.target.value)}
            rows={2}
          />
        </FormField>

        {notices.length > 0 ? (
          <Toasts
            items={notices}
            inline
            animated={animated}
            onDismiss={(toastId) => setNotices((prev) => prev.filter((n) => n.id !== toastId))}
          />
        ) : null}
      </Column>
    </MockupWindow>
  )
}

/* ———— 5. Shame-free flows & focus shield ———— */

type BacklogItem = { id: string; title: string; age: string }

const INITIAL_BACKLOG: readonly BacklogItem[] = [
  { id: 'b1', title: 'Review studio insurance renewal', age: '3 days ago' },
  { id: 'b2', title: 'Organize November receipts', age: 'Last week' },
  { id: 'b3', title: 'Reply to Alex on workshop date', age: '2 days ago' },
]

function ShameFreeFocusMockup({ animated }: { animated: boolean }) {
  const [focusShield, setFocusShield] = React.useState(false)
  const [nav, setNav] = React.useState<'today' | 'inbox' | 'waiting'>('today')
  const [unreadInbox, setUnreadInbox] = React.useState(4)
  const [heldPings, setHeldPings] = React.useState(0)
  const [backlog, setBacklog] = React.useState<readonly BacklogItem[]>(INITIAL_BACKLOG)
  const [todayCount, setTodayCount] = React.useState(2)
  const [email, setEmail] = React.useState('')
  const [emailError, setEmailError] = React.useState<string | undefined>(undefined)
  const [sentTo, setSentTo] = React.useState<string | null>(null)
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  const toggleShield = (next: boolean) => {
    setFocusShield(next)
    if (!next && heldPings > 0) {
      const released = heldPings
      setUnreadInbox((c) => c + released)
      setHeldPings(0)
      setNotices([
        {
          id: `digest-${Date.now()}`,
          text: `${released} background ${released === 1 ? 'update' : 'updates'} arrived while you focused`,
        },
      ])
    }
  }

  const simulatePing = () => {
    if (focusShield) {
      setHeldPings((c) => c + 1)
    } else {
      setUnreadInbox((c) => c + 1)
      setNotices([{ id: `ping-${Date.now()}`, text: 'New message in Inbox · Sara commented on Q4 brief' }])
    }
  }

  const recoverBacklog = (target: 'today' | 'next-week' | 'let-go') => {
    if (backlog.length === 0) return
    const snapshot = [...backlog]
    setBacklog([])
    if (target === 'today') setTodayCount((c) => c + snapshot.length)
    const label =
      target === 'today'
        ? `Moved ${snapshot.length} items to Today`
        : target === 'next-week'
          ? `Rescheduled ${snapshot.length} items to next week`
          : `Archived ${snapshot.length} items cleanly`
    setNotices([
      {
        id: `recover-${Date.now()}`,
        text: label,
        undo: {
          label: 'Undo',
          onClick: () => {
            setBacklog(snapshot)
            if (target === 'today') setTodayCount((c) => Math.max(0, c - snapshot.length))
            setNotices([])
          },
        },
      },
    ])
  }

  const validateEmail = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) {
      setEmailError('Enter a recipient address, e.g. marta@studio.it')
      return false
    }
    if (!trimmed.includes('@') || !trimmed.split('@')[1]?.includes('.')) {
      setEmailError('Add a domain after @, e.g. marta@studio.it')
      return false
    }
    setEmailError(undefined)
    return true
  }

  const sendRecap = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateEmail(email)) return
    setSentTo(email.trim())
    setEmail('')
    setNotices([{ id: `sent-${Date.now()}`, text: `Recap link sent to ${email.trim()}` }])
  }

  return (
    <MockupWindow
      icon="focus"
      title="Studio Desk · Backlog & Focus Shield"
      headerEnd={
        <>
          <Button size="xs" variant="outline" onClick={simulatePing}>
            <Icon name="notifications" />
            Simulate ping
          </Button>
          {/* R14: Focus shield switch stays in the exact same position in both states. */}
          <Switch checked={focusShield} onCheckedChange={toggleShield} animated={animated}>
            Focus shield
          </Switch>
        </>
      }
    >
      <Column gap="md">
        {focusShield ? (
          <Note tone="info" title="Focus shield active — sidebar and live notifications paused">
            {heldPings > 0
              ? `${heldPings} incoming ${heldPings === 1 ? 'ping is' : 'pings are'} held silently and will appear as one digest when you turn Focus shield off.`
              : 'Try clicking Simulate ping above: updates queue quietly without stealing focus or popping notices.'}
          </Note>
        ) : null}

        <div className={focusShield ? 'grid gap-4' : 'grid gap-4 @2xl:grid-cols-[12.5rem_minmax(0,1fr)]'}>
          {!focusShield ? (
            <div className="rounded-lg bg-sidebar-paper p-2 text-sidebar-ink">
              <NavList aria-label="Workspace folders" tone="sidebar" animated={animated}>
                <NavItem current={nav === 'today'} onClick={() => setNav('today')} icon={<Icon name="now" />} end={<Count value={todayCount} reserve />}>
                  Today
                </NavItem>
                <NavItem current={nav === 'inbox'} onClick={() => setNav('inbox')} icon={<Icon name="inbox" />} end={<Count value={unreadInbox} reserve />}>
                  Inbox
                </NavItem>
                <NavItem current={nav === 'waiting'} onClick={() => setNav('waiting')} icon={<Icon name="waiting" />} end={<Count value={backlog.length} reserve />}>
                  Earlier
                </NavItem>
              </NavList>
            </div>
          ) : null}

          <div className="min-w-0">
            <Column gap="md">
              {/* Shame-free backlog: spot/neutral tones instead of destructive red walls. */}
            <Column gap="sm">
              <Split>
                <Cluster gap="xs" align="center">
                  <Heading level={3} size="small">From earlier</Heading>
                  {backlog.length > 0 ? <Badge tone="spot">{backlog.length} waiting</Badge> : <Badge tone="success">Clear</Badge>}
                </Cluster>
                {backlog.length === 0 ? (
                  <Button size="xs" variant="ghost" onClick={() => setBacklog(INITIAL_BACKLOG)}>
                    Restore demo items
                  </Button>
                ) : null}
              </Split>

              {backlog.length > 0 ? (
                <>
                  <ItemList aria-label="Earlier items" animated={animated}>
                    {backlog.map((item) => (
                      <ItemRow
                        key={item.id}
                        plain
                        title={item.title}
                        end={<Badge tone="spot">{item.age}</Badge>}
                      />
                    ))}
                  </ItemList>
                  <Cluster gap="xs" wrap align="center">
                    <Button size="sm" onClick={() => recoverBacklog('today')}>
                      Move all to today
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => recoverBacklog('next-week')}>
                      Next week
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => recoverBacklog('let-go')}>
                      Let go
                    </Button>
                  </Cluster>
                </>
              ) : (
                <Text variant="soft">Fresh slate — nothing red, no lost streak, and Undo stays available.</Text>
              )}
            </Column>

            <Separator decorative />

            {/* Post-gesture validation: never flashes red while the user is still typing. */}
            <form onSubmit={sendRecap}>
              <Column gap="sm">
                <Split>
                  <Heading level={3} size="small">Post-gesture validation</Heading>
                  <Badge variant="secondary">
                    {emailError ? 'Calm fix shown' : email ? 'Typing — validation paused' : 'Validates on blur or send'}
                  </Badge>
                </Split>
                <FormField
                  label="Share recap link"
                  help={sentTo ? `Last sent to ${sentTo}. Try typing “marta@” — no red appears until blur.` : 'Try typing “marta@” — no error appears mid-keystroke; it clears as soon as you type.'}
                  error={emailError}
                  animated={animated}
                >
                  <Input
                    type="text"
                    value={email}
                    aria-invalid={Boolean(emailError)}
                    placeholder="marta@studio.it"
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (emailError) setEmailError(undefined)
                    }}
                    onBlur={() => {
                      if (email.trim()) validateEmail(email)
                    }}
                  />
                </FormField>
                <Cluster gap="xs">
                  <Button type="submit" size="sm" variant="outline">
                    <Icon name="send" />
                    Send link
                  </Button>
                </Cluster>
              </Column>
            </form>

            <Separator decorative />

            <Cluster justify="between" gap="sm" wrap align="center">
              <Text variant="note">Red is kept exclusively for irreversible data loss (with hold-to-confirm):</Text>
              <Button
                size="xs"
                variant="destructive"
                hold
                onAction={() => {
                  setBacklog([])
                  setNotices([{ id: `erase-${Date.now()}`, text: 'Permanent demo clear confirmed by hold' }])
                }}
              >
                <Icon name="delete" />
                Hold to erase permanently
              </Button>
            </Cluster>
            </Column>
          </div>
        </div>

        {notices.length > 0 ? (
          <Toasts
            items={notices}
            inline
            animated={animated}
            onDismiss={(toastId) => setNotices((prev) => prev.filter((n) => n.id !== toastId))}
          />
        ) : null}
      </Column>
    </MockupWindow>
  )
}

/* ———— Main view ———— */

export default function AdhdFlowsView({
  activeId,
  color,
  harmony,
  scheme,
  animated,
  soundSamples,
}: AdhdFlowsViewProps) {
  const link = useShowcaseLinks()

  return (
    <Page
      title="ADHD in practice"
      lead="Five realistic in-page app mockups showing how Sigrid’s flows, motion, colour and sound work together around working memory, task initiation, sensory load, time blindness and shame-free focus."
    >
      <div className="pb-6">
        <Cluster gap="xs" wrap aria-label="Jump to an ADHD mockup">
          {ADHD_FLOWS.map((flow, index) => {
            const isCurrent = activeId === flow.id
            return (
              <Button
                key={flow.id}
                size="sm"
                variant={isCurrent ? 'secondary' : 'outline'}
                asChild
              >
                <a {...link('adhd-flows', flow.id)}>
                  <Icon name={flow.icon} />
                  {index + 1}. {flow.shortLabel}
                </a>
              </Button>
            )
          })}
        </Cluster>
      </div>

      <Section
        id={'adhd-continuity' satisfies AdhdFlowId}
        icon="history"
        title="1. Zero-loss continuity & instant resume"
        note="Working memory drops on any interruption. Edit the note below, click Simulate interruption, then return — no modal blocks you, your draft stays kept, and your last item is anchored."
      >
        <Column gap="lg">
          <div className="grid gap-4 @4xl/showcase:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <ContinuityNotesMockup animated={animated} />
            <MultiStepTrailMockup animated={animated} />
          </div>
          <TakeawayStrip
            items={[
              { icon: 'save', label: 'Autosaved drafts first', text: 'Replace “Discard unsaved changes?” modals with quiet local drafts and 1-click resume in place.' },
              { icon: 'pin', label: 'Return anchor', text: 'When returning to a list after a pause or view switch, mark the last touched item instead of resetting to row 1.' },
              { icon: 'tasks', label: 'Visible decision trail', text: 'Multi-step flows keep earlier answers visible and editable above the current question.' },
            ]}
          />
          <See view="components" id="save-status">See SaveStatus &amp; Steps</See>
        </Column>
      </Section>

      <Section
        id={'adhd-capture' satisfies AdhdFlowId}
        icon="plus"
        title="2. Zero-friction start & capture-first"
        note="Type one task and press Enter to save immediately, check off the 3 items in Now to reach the Empty next-action state, then toggle Compare: gated form to feel the difference."
      >
        <Column gap="lg">
          <CaptureFirstMockup animated={animated} />
          <TakeawayStrip
            items={[
              { icon: 'plus', label: 'One field to start', text: 'Creation flows save with just a title; metadata stays optional behind a closed Disclosure or editable later.' },
              { icon: 'layers', label: 'Visible cap of 5', text: 'Keep the immediate working set to 3–5 actionable rows and fold the backlog into Later so the screen stays calm.' },
              { icon: 'moveRight', label: 'No dead ends', text: 'Clearing a list or finishing a step always offers one concrete next action runnable in seconds.' },
            ]}
          />
          <See view="assemblies" id="lines-composer">See LinesComposer &amp; Empty</See>
        </Column>
      </Section>

      <Section
        id={'adhd-sensory' satisfies AdhdFlowId}
        icon="sliders"
        title="3. Unified sensory profile & clean completion"
        note="Switch between Quiet, Balanced, and Tactile to shift colour tone, motion, and audio together. Compare Save note against checking a task, then try the burst test to see coalescing."
      >
        <Column gap="lg">
          <SensoryProfileMockup
            color={color}
            harmony={harmony}
            scheme={scheme}
            soundSamples={soundSamples}
          />
          <TakeawayStrip
            items={[
              { icon: 'sliders', label: 'One sensory dial', text: 'A single Quiet / Balanced / Tactile profile shifts colour chroma, motion, audio, and touch haptics together.' },
              { icon: 'check', label: 'Clean completion closure', text: 'Finishing a task feels warmer than a routine save and pulses the destination counter within 200 ms — zero confetti loops.' },
              { icon: 'undo', label: 'Anti-burst budget', text: 'Completing several items at once collapses into 1 calm sound, 1 counter pulse, and 1 grouped Undo toast.' },
            ]}
          />
          <See view="tutorial" id="tutorial-interaction">Open Interaction &amp; Sound tutorial</See>
        </Column>
      </Section>

      <Section
        id={'adhd-time' satisfies AdhdFlowId}
        icon="clock"
        title="4. Concrete time & non-trapping waits"
        note="Flip Human anchors vs. Raw dates on the left, step the calm focus ring, then trigger Fast (180 ms), Medium (1.2 s), and Long (5 s) exports on the right while typing in the notes box."
      >
        <Column gap="lg">
          <div className="grid gap-4 @4xl/showcase:grid-cols-2">
            <ConcreteScheduleMockup animated={animated} />
            <NonTrappingWaitMockup animated={animated} />
          </div>
          <TakeawayStrip
            items={[
              { icon: 'clock', label: 'Human anchors first', text: 'Lead with relative time and concrete effort (“In 35 min · ~25 min”) before raw calendar stamps.' },
              { icon: 'waiting', label: 'Three wait thresholds', text: 'Skip loading chrome under 300 ms, stay calm around 1 s, and offer Continue in background past 2 s.' },
              { icon: 'focus', label: 'Calm time passage', text: 'ProgressRing empties smoothly toward a fixed end time without blinking second-by-second urgency.' },
            ]}
          />
          <See view="primitives" id="progress">See Progress &amp; ProgressRing</See>
        </Column>
      </Section>

      <Section
        id={'adhd-calm-focus' satisfies AdhdFlowId}
        icon="focus"
        title="5. Shame-free flows & focus shield"
        note="Toggle Focus shield ON, click Simulate ping a couple of times, then turn it OFF to see the held digest. Try Move all to today on earlier items, and type an incomplete address to test post-gesture validation."
      >
        <Column gap="lg">
          <ShameFreeFocusMockup animated={animated} />
          <TakeawayStrip
            items={[
              { icon: 'now', label: 'Overdue is not danger', text: 'Earlier items use calm spot tones and one-click fresh starts (“Move to today”, “Let go”); red stays for true data loss.' },
              { icon: 'rename', label: 'Validate after the gesture', text: 'Never flash red mid-keystroke: check on blur or submit, explain the fix in one neutral line, and clear as soon as typing resumes.' },
              { icon: 'focus', label: 'Focus shield', text: 'One fixed toggle (R14) hides live counts and holds background pings silently until the user finishes.' },
            ]}
          />
          <See view="philosophy" id="philosophy-principles">Back to Design principles</See>
        </Column>
      </Section>
    </Page>
  )
}
