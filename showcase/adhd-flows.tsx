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
  colorPalette,
  createInteractionBridge,
  playInteractionSound,
  presetTone,
  themeVariables,
  useInteraction,
  type ColorHarmony,
  type InteractionSoundMap,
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
  Dot,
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
  ChipStrip,
  Disclosure,
  Empty,
  FormField,
  ItemGroup,
  ItemList,
  ItemRow,
  SearchField,
  Note,
  SaveStatus,
  Steps,
  Toasts,
  type StepItem,
  type ToastItem,
} from '../src/components'
import { NavItem, NavList } from '../src/layout'
import { CommandsProvider, useInteractionUndo } from '../src/assemblies'
import { ADHD_FLOWS, findAdhdFlow, type AdhdFlowId } from './catalog'
import { Go, See } from './parts'
import { StepStage, type StepMeta } from './step-stage'

export type AdhdFlowsViewProps = {
  activeId: string
  onSelectFlow?: (flow: AdhdFlowId) => void
  color: string
  harmony: ColorHarmony
  scheme: ThemeScheme
  animated: boolean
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper-2 px-4 py-3">
        <Cluster gap="sm" align="center" wrap>
          <Cluster gap="xs" wrap={false}>
            <Icon name={icon} className="shrink-0 text-accent" />
            <Text variant="strong">{title}</Text>
          </Cluster>
          {status}
        </Cluster>
        {headerEnd ? <Cluster gap="xs" align="center" wrap>{headerEnd}</Cluster> : null}
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

/* ———— 1. Zero-loss continuity & instant resume ———— */

type NoteItem = { id: string; title: string; updated: string; body: string }

const INITIAL_NOTES: readonly NoteItem[] = [
  { id: 'n1', title: 'Q4 vendor brief', updated: 'Edited 12 min ago', body: 'Confirm revised delivery window with Studio Nord before Friday.' },
  // design-check-ignore-next-line color-value: invoice reference number, not a colour
  { id: 'n2', title: 'Reply to Marta on invoice #412', updated: 'Edited yesterday', body: 'PO number matches; attach signed receipt PDF.' },
  { id: 'n3', title: 'Onboarding checklist', updated: 'Edited Mon', body: 'Keep first-run setup to three concrete steps.' },
  { id: 'n4', title: 'Book dentist follow-up', updated: 'Edited last week', body: 'Ask for Tuesday morning slot.' },
]

const REVIEW_TOPICS = ['Q4 budget', 'Hiring plan', 'Design critique'] as const
const REVIEW_LENGTHS = ['15 min', '30 min', '45 min'] as const

function ContinuityNotesMockup({ animated }: { animated: boolean }) {
  const [notes, setNotes] = React.useState<readonly NoteItem[]>(INITIAL_NOTES)
  const [tab, setTab] = React.useState<'notes' | 'calendar'>('notes')
  const [editingId, setEditingId] = React.useState<string | null>('n1')
  const [lastTouchedId, setLastTouchedId] = React.useState<string>('n1')
  const [justReturned, setJustReturned] = React.useState(false)
  const [saveState, setSaveState] = React.useState<'saved' | 'saving'>('saved')
  const [draft, setDraft] = React.useState<{ noteId: string; title: string; text: string } | null>({
    noteId: 'n1',
    title: 'Q4 vendor brief',
    text: 'Confirm revised delivery window with Studio Nord and check travel allowance.',
  })
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const editorRef = React.useRef<HTMLTextAreaElement>(null)
  const saveTimerRef = React.useRef<number | null>(null)
  const focusPendingRef = React.useRef(false)
  // Where the caret was in the draft, so Resume puts it back mid-sentence and not at the end.
  const caretRef = React.useRef<{ noteId: string; start: number; end: number } | null>(null)

  React.useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
    }
  }, [])

  React.useEffect(() => {
    if (!focusPendingRef.current || !editingId || tab !== 'notes') return
    focusPendingRef.current = false
    const el = editorRef.current
    if (!el) return
    el.focus()
    const length = el.value.length
    const caret = caretRef.current?.noteId === editingId ? caretRef.current : null
    el.setSelectionRange(Math.min(caret?.start ?? length, length), Math.min(caret?.end ?? length, length))
  }, [editingId, tab])

  const activeNote = notes.find((n) => n.id === editingId) ?? null

  const updateDraft = (text: string) => {
    if (!activeNote) return
    setDraft({ noteId: activeNote.id, title: activeNote.title, text })
    setLastTouchedId(activeNote.id)
    setSaveState('saving')
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(() => setSaveState('saved'), 320)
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
            focusPendingRef.current = true
            setEditingId(kept.noteId)
            setNotices([])
          },
        },
      },
    ])
  }

  const switchTab = (next: 'notes' | 'calendar') => {
    if (next === tab) return
    if (next === 'calendar') {
      // Leaving mid-edit never blocks with a "Discard changes?" modal: the draft stays kept automatically.
      setEditingId(null)
      setTab('calendar')
      setJustReturned(false)
    } else {
      setTab('notes')
      setJustReturned(true)
    }
  }

  const resumeDraft = () => {
    if (!draft) return
    focusPendingRef.current = true
    setEditingId(draft.noteId)
    setLastTouchedId(draft.noteId)
    setJustReturned(false)
  }

  return (
    <MockupWindow
      icon="file"
      title="Fieldwork"
      status={
        draft ? (
          <SaveStatus
            state={saveState}
            label={saveState === 'saving' ? 'Keeping draft…' : 'Draft kept locally'}
          />
        ) : undefined
      }
      headerEnd={
        /* R14: Workspace tab switcher stays fixed across states — switching tabs is the realistic interruption. */
        <ToggleGroup
          aria-label="Fieldwork views"
          value={tab}
          onValueChange={(v) => { if (v === 'notes' || v === 'calendar') switchTab(v) }}
          animated={animated}
        >
          <ToggleGroupItem value="notes">
            Notes
            {draft && tab === 'calendar' ? <Dot tone="spot" /> : null}
          </ToggleGroupItem>
          <ToggleGroupItem value="calendar">Calendar (interruption)</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      {tab === 'calendar' ? (
        <Column gap="md">
          <Note
            tone="info"
            title="You jumped to Calendar mid-sentence"
            actions={
              <Button size="sm" onClick={() => switchTab('notes')}>
                <Icon name="back" className="rtl:rotate-180" />
                Return to notes
              </Button>
            }
          >
            No “Discard unsaved changes?” dialog interrupted you. Notice the calm spot dot on Notes above — return to pick up right where your cursor stopped.
          </Note>
          <ItemList aria-label="Sample calendar detour">
            <ItemRow plain title="16:00 · Design critique with Leo" meta="Today" />
            <ItemRow plain title="09:30 · Finance check-in" meta="Tomorrow" />
          </ItemList>
        </Column>
      ) : (
        <Column gap="md">
          {draft && !editingId ? (
            <Note
              tone="info"
              title={`Unfinished draft kept: ${draft.title}`}
              actions={
                <>
                  <Button size="sm" onClick={resumeDraft}>
                    Resume draft
                  </Button>
                  <Button size="sm" variant="ghost" onClick={discardDraft}>
                    Discard
                  </Button>
                </>
              }
            >
              “{draft.text.slice(0, 84)}{draft.text.length > 84 ? '…' : ''}”
            </Note>
          ) : null}

          <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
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
                        focusPendingRef.current = true
                        setEditingId(item.id)
                        setLastTouchedId(item.id)
                        setJustReturned(false)
                      }}
                    />
                  )
                })}
              </ItemList>
            </Column>

            <div className="min-w-0 border-t border-line pt-4 @2xl:border-s @2xl:border-t-0 @2xl:ps-4 @2xl:pt-0">
              <Column gap="sm">
                {activeNote ? (
                  <>
                    <Split>
                      <Heading level={2} size="small">{activeNote.title}</Heading>
                      <Button size="xs" variant="ghost" onClick={() => setEditingId(null)}>
                        Close panel
                      </Button>
                    </Split>
                    <FormField
                      label="Notes"
                      help="Switch to Calendar or close this panel mid-sentence — your text stays kept."
                    >
                      <Textarea
                        ref={editorRef}
                        value={draft?.noteId === activeNote.id ? draft.text : activeNote.body}
                        onChange={(e) => updateDraft(e.target.value)}
                        onSelect={(e) => { caretRef.current = { noteId: activeNote.id, start: e.currentTarget.selectionStart, end: e.currentTarget.selectionEnd } }}
                        rows={3}
                      />
                    </FormField>
                    {/* Tip 5: Discard stays at the opposite end from Save so hurried clicks never hit it. */}
                    <Split>
                      {draft?.noteId === activeNote.id ? (
                        <Button size="sm" variant="ghost" onClick={discardDraft}>
                          Discard draft
                        </Button>
                      ) : <span />}
                      <Button
                        size="sm"
                        disabled={!draft || draft.noteId !== activeNote.id}
                        disabledReason="Edit the note above to enable saving"
                        onClick={saveDraft}
                      >
                        Save note
                      </Button>
                    </Split>
                  </>
                ) : (
                  <Empty
                    icon={<Icon name="file" />}
                    title="Select a note or resume your draft"
                    description="Resume draft puts the focus and the caret back where you left them in your sentence."
                  />
                )}
              </Column>
            </div>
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

  // Only show confirmed descriptions on steps already visited so upcoming steps never look pre-committed.
  const stepItems: readonly StepItem[] = [
    { label: 'Topic', ...(step > 0 || booked ? { description: topic } : {}) },
    { label: 'Length', ...(step > 1 || booked ? { description: length } : {}) },
    { label: 'Confirm' },
  ]

  return (
    <MockupWindow
      icon="date"
      title="Schedule team review"
      status={<Badge variant="secondary">Step {Math.min(step + 1, 3)} of 3</Badge>}
    >
      <Column gap="md">
        <Steps
          aria-label="Review booking steps"
          steps={stepItems}
          current={booked ? 3 : step}
          onStepSelect={(idx) => { setBooked(false); setStep(idx) }}
        />

        {/* Persistent editable decision trail keeps earlier answers outside working memory. */}
        {!booked && step > 0 ? (
          <Cluster gap="xs" wrap align="center">
            <Text variant="note">Chosen so far:</Text>
            <Button size="xs" variant="secondary" onClick={() => setStep(0)}>
              <Icon name="rename" />
              {topic}
            </Button>
            {step > 1 ? (
              <Button size="xs" variant="secondary" onClick={() => setStep(1)}>
                <Icon name="rename" />
                {length}
              </Button>
            ) : null}
          </Cluster>
        ) : null}

        <Separator decorative />

        {booked ? (
          <Empty
            icon={<Icon name="check" />}
            title={`${topic} booked (${length})`}
            description="Invite sent for tomorrow at 10:00 with the decision summary attached."
            action={
              <Cluster gap="xs" wrap>
                <Button variant="outline" size="sm" onClick={() => { setBooked(false); setStep(1) }}>
                  Change length
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setBooked(false); setStep(0) }}>
                  Schedule another
                </Button>
              </Cluster>
            }
          />
        ) : step === 0 ? (
          <Column gap="sm">
            <Text variant="strong">Which topic needs a decision?</Text>
            <ToggleGroup aria-label="Review topic" value={topic} onValueChange={(v) => v && setTopic(v)} animated={animated} className="flex-wrap">
              {REVIEW_TOPICS.map((item) => (
                <ToggleGroupItem key={item} value={item}>{item}</ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Split>
              <span />
              <Button size="sm" onClick={() => setStep(1)}>
                Continue
                <Icon name="moveRight" className="rtl:rotate-180" />
              </Button>
            </Split>
          </Column>
        ) : step === 1 ? (
          <Column gap="sm">
            <Text variant="strong">How long do you want to hold?</Text>
            <ToggleGroup aria-label="Meeting length" value={length} onValueChange={(v) => v && setLength(v)} animated={animated}>
              {REVIEW_LENGTHS.map((item) => (
                <ToggleGroupItem key={item} value={item}>{item}</ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Split>
              <Button size="sm" variant="outline" onClick={() => setStep(0)}>
                <Icon name="moveLeft" className="rtl:rotate-180" />
                Back
              </Button>
              <Button size="sm" onClick={() => setStep(2)}>
                Review
                <Icon name="moveRight" className="rtl:rotate-180" />
              </Button>
            </Split>
          </Column>
        ) : (
          <Column gap="sm">
            <Text variant="strong">Ready to send invite</Text>
            <Text variant="soft">
              <strong>{topic}</strong> · <strong>{length}</strong> · Tomorrow 10:00. Click any chip above to edit a choice without restarting.
            </Text>
            <Split>
              <Button size="sm" variant="outline" onClick={() => setStep(1)}>
                <Icon name="moveLeft" className="rtl:rotate-180" />
                Back
              </Button>
              <Button size="sm" onClick={() => setBooked(true)}>
                <Icon name="send" className="rtl:rotate-180" />
                Send invite
              </Button>
            </Split>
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

const QUICK_AREAS = ['Finance', 'Home', 'Studio', 'Travel'] as const
const NOW_CAP = 5

function CaptureFirstMockup({ animated }: { animated: boolean }) {
  const [mode, setMode] = React.useState<'adhd' | 'gated'>('adhd')
  const [nowTasks, setNowTasks] = React.useState<readonly CaptureTask[]>(INITIAL_NOW)
  const [laterTasks, setLaterTasks] = React.useState<readonly CaptureTask[]>(INITIAL_LATER)
  const [refiningId, setRefiningId] = React.useState<string | null>(null)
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
    quickInputRef.current?.focus()
  }

  const completeNow = (task: CaptureTask) => {
    setNowTasks((prev) => prev.filter((t) => t.id !== task.id))
    if (refiningId === task.id) setRefiningId(null)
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

  const assignArea = (taskId: string, area: string | undefined) => {
    setNowTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, area } : t)))
  }

  const deferToLater = (task: CaptureTask) => {
    setNowTasks((prev) => prev.filter((t) => t.id !== task.id))
    setLaterTasks((prev) => [{ id: task.id, title: task.title, ...(task.area ? { area: task.area } : {}) }, ...prev])
    setRefiningId(null)
    setNotices([{ id: `defer-${task.id}`, text: `Moved “${task.title}” to Later` }])
  }

  const pullNextBatch = () => {
    const slots = Math.max(1, Math.min(3, NOW_CAP - nowTasks.length))
    const pulled = laterTasks.slice(0, slots)
    setNowTasks((prev) => [...prev, ...pulled.map((t) => ({ ...t, when: 'Today' }))])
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

  const totalCount = nowTasks.length + laterTasks.length

  return (
    <MockupWindow
      icon="inbox"
      title="Daily Triage"
      status={
        <Badge variant="secondary">
          {mode === 'adhd' ? '1 field · max 5 visible' : `4 fields required · ${totalCount} flat`}
        </Badge>
      }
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
                <Button type="submit" disabled={!quickTitle.trim()} disabledReason="Type a task title first">
                  <Icon name="plus" />
                  Add task
                </Button>
              </div>
              <Text variant="note">Press Enter to save immediately. Click any saved row below to refine area or defer later.</Text>
              <Disclosure label="Add area while capturing (optional)" animated={animated}>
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
              <Cluster gap="xs" align="center">
                {doneCount > 0 ? (
                  <>
                    <Text variant="note">Done today</Text>
                    <Count value={doneCount} label="done today" reserve />
                  </>
                ) : (
                  <Text variant="note"><span className="tabular-nums">0</span> done today</Text>
                )}
              </Cluster>
            </Split>

            {nowTasks.length > 0 ? (
              <ItemList aria-label="Now tasks" animated={animated}>
                {nowTasks.map((task) => {
                  const isRefining = refiningId === task.id
                  return (
                    <ItemRow
                      key={task.id}
                      title={task.title}
                      current={isRefining}
                      facts={[
                        ...(task.when ? [{ text: task.when, tone: 'accent' as const }] : []),
                        ...(task.area ? [{ text: task.area }] : [{ text: 'Click row to tag later' }]),
                      ]}
                      control={
                        <Checkbox
                          aria-label={`Complete ${task.title}`}
                          checked={false}
                          onCheckedChange={() => completeNow(task)}
                          animated={animated}
                        />
                      }
                      onClick={() => setRefiningId((prev) => (prev === task.id ? null : task.id))}
                      below={
                        isRefining ? (
                          <div className="ps-9 pt-1 pb-2">
                            <Cluster gap="xs" wrap align="center">
                              <Text variant="note">Tag area:</Text>
                              {QUICK_AREAS.map((area) => (
                                <Button
                                  key={area}
                                  size="xs"
                                  variant={task.area === area ? 'secondary' : 'outline'}
                                  onClick={() => assignArea(task.id, task.area === area ? undefined : area)}
                                >
                                  {area}
                                </Button>
                              ))}
                              <Button size="xs" variant="ghost" onClick={() => deferToLater(task)}>
                                Move to Later
                              </Button>
                            </Cluster>
                          </div>
                        ) : undefined
                      }
                    />
                  )
                })}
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
            Requiring 4 fields before saving turns a 2-second thought into a form chore, and dumping all {totalCount} tasks flat creates instant decision fatigue.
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
            <Text variant="strong">All tasks dumped flat ({totalCount} visible at once)</Text>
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
    channels: readonly { label: string; value: string; active: boolean }[]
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
    channels: [
      { label: 'Colour', value: 'Calm', active: false },
      { label: 'Motion', value: 'Off', active: false },
      { label: 'Audio', value: 'Muted', active: false },
      { label: 'Haptics', value: 'Off', active: false },
    ],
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
    channels: [
      { label: 'Colour', value: 'Balanced', active: true },
      { label: 'Motion', value: 'Calm spring', active: true },
      { label: 'Audio', value: 'Soft felt', active: true },
      { label: 'Haptics', value: 'Light', active: true },
    ],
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
    channels: [
      { label: 'Colour', value: 'Vivid', active: true },
      { label: 'Motion', value: 'Lively close', active: true },
      { label: 'Audio', value: 'Crisp tones', active: true },
      { label: 'Haptics', value: 'Crisp', active: true },
    ],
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
}: {
  profile: SensoryProfile
  onProfileChange: (next: SensoryProfile) => void
}) {
  const cfg = PROFILE_CONFIG[profile]
  const bridge = useInteraction()
  const [remaining, setRemaining] = React.useState<readonly (typeof SENSORY_TASKS)[number][]>(SENSORY_TASKS.slice(0, 4))
  const [doneCount, setDoneCount] = React.useState(1)
  const [noteText, setNoteText] = React.useState('Call supplier after 14:00')
  const [saveState, setSaveState] = React.useState<'saved' | 'unsaved'>('saved')
  const [lastFeedback, setLastFeedback] = React.useState<string>('Switch Quiet / Balanced / Tactile above, then tap a task row or save the note.')
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  useInteractionUndo({
    onOffer: (entry) =>
      setNotices((prev) => [
        ...prev.slice(-2),
        { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } },
      ]),
    onConsumed: (entry) => {
      setNotices((prev) => prev.filter((n) => n.id !== entry.id))
      setLastFeedback(`Undone “${entry.label}” → restored cleanly${cfg.soundEnabled ? ' with reverse tone' : ' (silent)'}`)
    },
  })

  const completeOne = (task: (typeof SENSORY_TASKS)[number]) => {
    setRemaining((prev) => prev.filter((item) => item.id !== task.id))
    setDoneCount((c) => c + 1)
    if (cfg.soundEnabled) {
      playInteractionSound(cfg.completeSound, { volume: cfg.volume, respectReducedMotion: false })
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
      playInteractionSound(cfg.completeSound, { volume: cfg.volume, respectReducedMotion: false })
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
      playInteractionSound(cfg.saveSound, { volume: cfg.volume * 0.85, respectReducedMotion: false })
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
              setLastFeedback(`Switched all 4 sensory channels to ${PROFILE_CONFIG[v].label}`)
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
        {/* Live 4-channel readout makes the unified profile shift unmistakable across Quiet / Balanced / Tactile. */}
        <Cluster gap="xs" wrap align="center">
          {cfg.channels.map((ch) => (
            <Badge key={ch.label} variant={ch.active ? 'outline' : 'secondary'}>
              <Dot tone={ch.active ? 'accent' : 'neutral'} />
              {ch.label}: {ch.value}
            </Badge>
          ))}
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
                    onClick={() => completeOne(task)}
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
                description="Calm completion: clear outcome, zero confetti loops, and Undo in the notice (or Z on a keyboard)."
                action={
                  <Button variant="outline" size="sm" onClick={resetChecklist}>
                    Reset demo
                  </Button>
                }
              />
            )}

            {remaining.length > 0 ? (
              <Cluster gap="xs" wrap>
                <Button size="sm" onClick={completeBurst}>
                  Complete remaining ({remaining.length}) · burst test
                </Button>
                {remaining.length < 4 ? (
                  <Button size="sm" variant="outline" onClick={resetChecklist}>
                    Reset
                  </Button>
                ) : null}
              </Cluster>
            ) : null}
          </Column>

          <div className="min-w-0 border-t border-line pt-4 @2xl:border-s @2xl:border-t-0 @2xl:ps-4 @2xl:pt-0">
            <Column gap="sm">
              <Heading level={2} size="small">Compare: ordinary save vs. completion</Heading>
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
                Undo in the notice takes back the newest completion; on a keyboard, <Kbd inText>Z</Kbd> anywhere inside this mockup does the same.
              </Text>
            </Column>
          </div>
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
}: {
  color: string
  harmony: ColorHarmony
  scheme: ThemeScheme
}) {
  const [profile, setProfile] = React.useState<SensoryProfile>('balanced')
  const [bridge] = React.useState(createInteractionBridge)
  const cfg = PROFILE_CONFIG[profile]

  const scopedVars = React.useMemo(
    () =>
      themeVariables({
        theme: colorPalette({ id: `adhd-sensory-${profile}`, label: cfg.label, color, harmony }),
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
    <div data-scheme={scheme} style={scopedVars as React.CSSProperties} data-adhd-sensory="">
      <MotionProvider animated={cfg.motionEnabled} settings={scopedMotion}>
        <InteractionProvider bridge={bridge}>
          <CommandsProvider palette={false} keysIn="[data-adhd-sensory]">
            <InteractionSound
              enabled={cfg.soundEnabled}
              volume={cfg.volume}
              sounds={cfg.sounds}
              kinds={['undo']}
              respectReducedMotion={false}
            />
            <SensoryChecklistInner
              profile={profile}
              onProfileChange={setProfile}
            />
          </CommandsProvider>
        </InteractionProvider>
      </MotionProvider>
    </div>
  )
}

/* ———— 4. Concrete time & non-trapping waits ———— */

// One now for the whole demo, Monday 7 December 2026 at 15:25: the anchors of the list and the end of the block.
const BASE_CLOCK_MINUTES = 15 * 60 + 25

const SCHEDULE_ITEMS = [
  { id: 't1', title: 'Design critique with Leo', concrete: `In ${16 * 60 - BASE_CLOCK_MINUTES} min · 16:00`, raw: '2026-12-07 16:00', effort: '~25 min', soon: true },
  { id: 't2', title: 'Submit quarterly VAT', concrete: 'Tomorrow morning · 09:30', raw: '2026-12-08 09:30', effort: '~10 min · 3 steps', soon: false },
  { id: 't3', title: 'Renew TLS certificate', concrete: 'In 4 days · Fri 11 Dec', raw: '2026-12-11', effort: '~5 min', soon: false },
  { id: 't4', title: 'Prep sprint retrospective', concrete: 'Next Monday · 14:00', raw: '2026-12-14 14:00', effort: '~15 min', soon: false },
] as const

function formatClockAnchor(minutesFromNow: number): string {
  const total = BASE_CLOCK_MINUTES + minutesFromNow
  const hours = Math.floor(total / 60) % 24
  const mins = total % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

function ConcreteScheduleMockup({ animated }: { animated: boolean }) {
  const [format, setFormat] = React.useState<'concrete' | 'raw'>('concrete')
  const [minutesLeft, setMinutesLeft] = React.useState(12)
  // The end of the block, in minutes from the demo's now: fixed while the block runs (the time passes, the end does
  // not), set again only when the person starts a new block.
  const [endsAt, setEndsAt] = React.useState(12)
  const [running, setRunning] = React.useState(false)
  const restart = () => {
    setEndsAt(endsAt - minutesLeft + 15)
    setMinutesLeft(15)
  }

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

  const endAnchor = formatClockAnchor(endsAt)

  return (
    <MockupWindow
      icon="clock"
      title="Upcoming & Focus Block"
      status={running ? <Badge tone="spot">Demo speed</Badge> : undefined}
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
                <span className="tabular-nums">
                  {/* The end comes first, so it stays in its place while the minutes before it count down. */}
                  {minutesLeft === 0 ? `Block complete at ${endAnchor}` : `Ends at ${endAnchor} · ${minutesLeft} min left`}
                </span>
              </Text>
              <Text variant="note">
                Calm shrinking ring anchored to a real clock time — no ticking seconds to fuel urgency.
              </Text>
              <Cluster gap="xs" wrap>
                <Button
                  size="xs"
                  onClick={() => {
                    if (minutesLeft === 0) restart()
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
                  onClick={() => { setRunning(false); restart() }}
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

type ExportKind = 'fast' | 'medium' | 'long'

type ExportJobState =
  | { phase: 'idle' }
  | { phase: 'running'; kind: ExportKind; step: number; progress: number; secondsLeft: number; background: boolean }
  | { phase: 'done'; kind: ExportKind; summary: string }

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

  const startJob = (kind: ExportKind) => {
    clearTimers()
    backgroundRef.current = false
    setNotices([])

    if (kind === 'fast') {
      // Under 300 ms: skip intermediate loading chrome completely so nothing flickers.
      setJob({ phase: 'idle' })
      const t = window.setTimeout(() => {
        setJob({ phase: 'done', kind: 'fast', summary: 'Finished in 180 ms — no loading state flashed (under 300 ms threshold).' })
      }, 180)
      timersRef.current.push(t)
      return
    }

    if (kind === 'medium') {
      setJob({ phase: 'running', kind: 'medium', step: 1, progress: 45, secondsLeft: 1, background: false })
      const t = window.setTimeout(() => {
        setJob({ phase: 'done', kind: 'medium', summary: 'Finished in 1.2 s — calm inline status without locking the editor.' })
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
        setJob({ phase: 'done', kind: 'long', summary: 'Quarterly report PDF ready — completed cleanly without blocking your notes.' })
      }, 4800),
    )
  }

  const stepLabels = ['Gathering entries', 'Compiling PDF', 'Checking totals']
  const activeKind = job.phase === 'idle' ? null : job.kind

  return (
    <MockupWindow
      icon="download"
      title="Quarterly Report Export"
      status={
        job.phase === 'running' && job.background ? (
          <Button
            size="xs"
            variant="secondary"
            onClick={() => {
              backgroundRef.current = false
              setJob((prev) => (prev.phase === 'running' ? { ...prev, background: false } : prev))
            }}
          >
            <Dot tone="spot" />
            <span className="tabular-nums">Background · {job.progress}%</span>
          </Button>
        ) : undefined
      }
    >
      <Column gap="md">
        <Column gap="xs">
          <Text variant="strong">Test the three wait thresholds</Text>
          <Cluster gap="xs" wrap>
            <Button size="sm" variant={activeKind === 'fast' ? 'secondary' : 'outline'} onClick={() => startJob('fast')}>
              Fast (180 ms)
            </Button>
            <Button size="sm" variant={activeKind === 'medium' ? 'secondary' : 'outline'} onClick={() => startJob('medium')}>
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
          help="Even during a 5-second export, the workspace stays interactive. After Continue in background, the progress waits in the window's title bar: press it to see the steps again."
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

const INITIAL_TODAY_ITEMS: readonly { id: string; title: string; source?: string }[] = [
  { id: 'td1', title: 'Finalize Q4 design review slides' },
  { id: 'td2', title: 'Send signed NDA to partner studio' },
]

const INITIAL_INBOX_PINGS: readonly { id: string; title: string; time: string }[] = [
  // design-check-ignore-next-line color-value: invoice reference number, not a colour
  { id: 'in1', title: 'Marta shared invoice #412 receipt', time: '14:10' },
  { id: 'in2', title: 'Leo left 2 notes on onboarding flow', time: '14:42' },
]

function ShameFreeFocusMockup({ animated }: { animated: boolean }) {
  const [focusShield, setFocusShield] = React.useState(false)
  const [nav, setNav] = React.useState<'waiting' | 'today' | 'inbox'>('waiting')
  const [inboxItems, setInboxItems] = React.useState(INITIAL_INBOX_PINGS)
  const [heldPings, setHeldPings] = React.useState<readonly { id: string; title: string; time: string }[]>([])
  const [backlog, setBacklog] = React.useState<readonly BacklogItem[]>(INITIAL_BACKLOG)
  const [todayItems, setTodayItems] = React.useState(INITIAL_TODAY_ITEMS)
  const [email, setEmail] = React.useState('')
  const [emailError, setEmailError] = React.useState<string | undefined>(undefined)
  const [sentTo, setSentTo] = React.useState<string | null>(null)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const pingSeqRef = React.useRef(1)

  const toggleShield = (next: boolean) => {
    setFocusShield(next)
    if (!next && heldPings.length > 0) {
      const released = [...heldPings]
      setInboxItems((prev) => [...released, ...prev])
      setHeldPings([])
      setNotices([
        {
          id: `digest-${Date.now()}`,
          text: `${released.length} background ${released.length === 1 ? 'update' : 'updates'} arrived while you focused`,
        },
      ])
    }
  }

  const simulatePing = () => {
    const seq = pingSeqRef.current++
    const incoming = {
      id: `ping-${Date.now()}-${seq}`,
      title: seq % 2 === 1 ? 'Sara commented on Q4 brief' : 'Billing bot posted monthly export',
      time: 'Just now',
    }
    if (focusShield) {
      setHeldPings((prev) => [incoming, ...prev])
    } else {
      setInboxItems((prev) => [incoming, ...prev])
      setNotices([{ id: incoming.id, text: `New in Inbox · ${incoming.title}` }])
    }
  }

  const recoverBacklog = (target: 'today' | 'next-week' | 'let-go') => {
    if (backlog.length === 0) return
    const snapshot = [...backlog]
    setBacklog([])
    const addedToday = snapshot.map((item) => ({ id: `moved-${item.id}`, title: item.title, source: 'Moved from Earlier' }))
    if (target === 'today') {
      setTodayItems((prev) => [...addedToday, ...prev])
    }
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
            if (target === 'today') {
              const movedIds = new Set(addedToday.map((i) => i.id))
              setTodayItems((prev) => prev.filter((i) => !movedIds.has(i.id)))
            }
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
    const recipient = email.trim()
    setSentTo(recipient)
    setEmail('')
    setNotices([{ id: `sent-${Date.now()}`, text: `Recap link sent to ${recipient}` }])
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
            {heldPings.length > 0
              ? `${heldPings.length} incoming ${heldPings.length === 1 ? 'ping is' : 'pings are'} held silently and will appear as one digest in Inbox when you turn Focus shield off.`
              : 'Try clicking Simulate ping above: updates queue quietly without stealing focus or popping notices.'}
          </Note>
        ) : null}

        <div className={focusShield ? 'grid gap-4' : 'grid gap-4 @2xl:grid-cols-[12.5rem_minmax(0,1fr)]'}>
          {!focusShield ? (
            <div className="rounded-lg bg-sidebar-paper p-2 text-sidebar-ink">
              <NavList aria-label="Workspace folders" tone="sidebar" animated={animated}>
                <NavItem current={nav === 'waiting'} onClick={() => setNav('waiting')} icon={<Icon name="waiting" />} end={<Count value={backlog.length} reserve />}>
                  Earlier
                </NavItem>
                <NavItem current={nav === 'today'} onClick={() => setNav('today')} icon={<Icon name="now" />} end={<Count value={todayItems.length} reserve />}>
                  Today
                </NavItem>
                <NavItem current={nav === 'inbox'} onClick={() => setNav('inbox')} icon={<Icon name="inbox" />} end={<Count value={inboxItems.length} reserve />}>
                  Inbox
                </NavItem>
              </NavList>
            </div>
          ) : null}

          <div className="min-w-0">
            <Column gap="md">
              {nav === 'today' && !focusShield ? (
                <Column gap="sm">
                  <Split>
                    <Cluster gap="xs" align="center">
                      <Heading level={2} size="small">Today</Heading>
                      <Badge variant="secondary">{todayItems.length} planned</Badge>
                    </Cluster>
                    <Button size="xs" variant="ghost" onClick={() => setNav('waiting')}>
                      Back to Earlier
                    </Button>
                  </Split>
                  <ItemList aria-label="Today items" animated={animated}>
                    {todayItems.map((item) => (
                      <ItemRow
                        key={item.id}
                        plain
                        title={item.title}
                        end={item.source ? <Badge tone="spot">{item.source}</Badge> : undefined}
                      />
                    ))}
                  </ItemList>
                </Column>
              ) : nav === 'inbox' && !focusShield ? (
                <Column gap="sm">
                  <Split>
                    <Cluster gap="xs" align="center">
                      <Heading level={2} size="small">Inbox</Heading>
                      <Badge variant="secondary">{inboxItems.length} updates</Badge>
                    </Cluster>
                    <Button size="xs" variant="ghost" onClick={() => setNav('waiting')}>
                      Back to Earlier
                    </Button>
                  </Split>
                  <ItemList aria-label="Inbox updates" animated={animated}>
                    {inboxItems.map((item) => (
                      <ItemRow key={item.id} plain title={item.title} meta={item.time} />
                    ))}
                  </ItemList>
                </Column>
              ) : (
                /* Shame-free backlog: spot/neutral tones instead of destructive red walls. */
                <Column gap="sm">
                  <Split>
                    <Cluster gap="xs" align="center">
                      <Heading level={2} size="small">From earlier</Heading>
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
                    <Text variant="soft">
                      Fresh slate — nothing red, no lost streak, and moved items stay visible in Today.
                    </Text>
                  )}
                </Column>
              )}

              <Separator decorative />

              {/* Post-gesture validation: never flashes red while the user is still typing. */}
              <form onSubmit={sendRecap}>
                <Column gap="sm">
                  <Split>
                    <Heading level={2} size="small">Post-gesture validation</Heading>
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
                      <Icon name="send" className="rtl:rotate-180" />
                      Send link
                    </Button>
                  </Cluster>
                </Column>
              </form>

              <Separator decorative />

              <Cluster justify="between" gap="sm" wrap align="center">
                <Text variant="note">Red is kept for real failures (an address that cannot be used) and for irreversible loss, held to confirm:</Text>
                <Button
                  size="xs"
                  variant="destructive"
                  hold
                  disabled={backlog.length === 0}
                  disabledReason="No earlier items left to erase"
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

/* ———— 8. The frame holds still, the content changes (R14 inside one screen) ———— */

const FRAME_TASKS = [
  { id: 'f1', title: 'Pay the electricity bill', day: 'today', place: 'Bills' },
  { id: 'f2', title: 'Book the eye test', day: 'Fri 11', place: 'Health' },
  { id: 'f3', title: 'Call the plumber about the boiler', day: 'Sat 12', place: 'Home' },
  { id: 'f4', title: 'Pay the water bill', day: 'Sun 13', place: 'Bills' },
  { id: 'f5', title: 'Renew the gym for the year', day: '17 Dec', place: 'Health' },
] as const
const FRAME_PLACES = ['All', 'Bills', 'Health', 'Home'] as const

// The same small list twice. «Moves»: a count under the title, an Undo that appears among the tools, a search field
// on a row of its own. «Holds still»: two tools that are always there, and the field in the row of the chips. The
// readout measures how far the first row is from where it started: it is the defect made visible, and what the
// browser test reads.
function StillFrameMockup({ animated }: { animated: boolean }) {
  const [mode, setMode] = React.useState<'moving' | 'still'>('still')
  const [place, setPlace] = React.useState<string>('All')
  const [searching, setSearching] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [done, setDone] = React.useState<readonly string[]>([])
  const frame = React.useRef<HTMLDivElement>(null)
  const rows = React.useRef<HTMLDivElement>(null)
  const start = React.useRef<number | null>(null)
  const [shift, setShift] = React.useState(0)
  const still = mode === 'still'
  // Opening the search takes the focus into its field; closing it gives the focus back to the tool that opened it.
  const searchField = React.useRef<HTMLInputElement>(null)
  const searchButton = React.useRef<HTMLButtonElement>(null)
  const focusAfter = React.useRef<'field' | 'tool' | null>(null)
  React.useEffect(() => {
    const target = focusAfter.current === 'field' ? searchField.current : focusAfter.current === 'tool' ? searchButton.current : null
    focusAfter.current = null
    target?.focus()
  }, [searching])

  // Completing a task takes its row away, and its checkbox with the focus: the focus goes on to the next row's
  // checkbox (the one before where it was the last), or to the way out of an empty list, never to the page.
  const checks = React.useRef(new Map<string, HTMLInputElement>())
  const showAll = React.useRef<HTMLButtonElement>(null)
  const focusAfterDone = React.useRef<string | 'empty' | null>(null)
  React.useEffect(() => {
    const target = focusAfterDone.current
    focusAfterDone.current = null
    if (target === 'empty') showAll.current?.focus()
    else if (target !== null) checks.current.get(target)?.focus()
  }, [done])

  const words = query.trim().toLowerCase()
  const shown = FRAME_TASKS.filter((task) => !done.includes(task.id) && (place === 'All' || task.place === place) && (words === '' || task.title.toLowerCase().includes(words)))
  const toggleSearch = () => {
    if (searching) setQuery('')
    focusAfter.current = searching ? 'tool' : 'field'
    setSearching(!searching)
  }
  const reset = () => {
    setPlace('All')
    setSearching(false)
    setQuery('')
    setDone([])
  }
  const choose = (next: 'moving' | 'still') => {
    reset()
    start.current = null
    setMode(next)
  }

  // After every change, how far the rows are from where this version first drew them.
  React.useLayoutEffect(() => {
    if (!frame.current || !rows.current) return
    const top = Math.round(rows.current.getBoundingClientRect().top - frame.current.getBoundingClientRect().top)
    const untouched = place === 'All' && !searching && query === '' && done.length === 0
    if (start.current === null || untouched) start.current = top
    const moved = top - start.current
    if (moved !== shift) setShift(moved)
  }, [mode, place, searching, query, done.length, shift])

  const chips = (
    <ChipStrip aria-label="Project" surface="sheet" items={FRAME_PLACES.map((value) => ({ value, label: value, pressed: place === value }))} onToggle={setPlace} animated={animated} />
  )
  const field = (
    <SearchField
      ref={searchField}
      variant="quiet"
      aria-label={place === 'All' ? 'Search the tasks' : `Search the tasks in ${place}`}
      placeholder={place === 'All' ? 'Search the tasks' : `Search in ${place}`}
      value={query}
      onValueChange={setQuery}
      onKeyDown={(event) => { if (event.key === 'Escape' && query === '') toggleSearch() }}
    />
  )
  const searchTool = (
    <Button ref={searchButton} variant={searching ? 'secondary' : 'ghost'} size="icon" aria-label="Search" aria-pressed={searching} onClick={toggleSearch}>
      <Icon name="search" />
    </Button>
  )
  const undo = () => setDone((ids) => ids.slice(0, -1))
  const complete = (id: string) => {
    const at = shown.findIndex((task) => task.id === id)
    const next = shown[at + 1] ?? shown[at - 1]
    focusAfterDone.current = next ? next.id : 'empty'
    setDone((ids) => [...ids, id])
  }

  return (
    <MockupWindow
      icon="layout"
      title="Errands"
      status={<Badge variant="secondary">{still ? 'The frame holds still' : 'The frame moves'}</Badge>}
      headerEnd={
        <ToggleGroup aria-label="Version of the frame" value={mode} onValueChange={(value) => { if (value === 'moving' || value === 'still') choose(value) }} animated={animated}>
          <ToggleGroupItem value="moving">Moves</ToggleGroupItem>
          <ToggleGroupItem value="still">Holds still</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <div ref={frame} data-slot="still-frame" data-mode={mode} className="mx-auto flex w-full max-w-sm flex-col gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Column gap="xs">
              {/* The heading names the project in sight, so it stays named while the search covers the chips. */}
              <Heading level={2} size="card">{place}</Heading>
              {still ? null : <Text variant="note">{shown.length} tasks{done.length > 0 ? ` · ${done.length} done` : ''}</Text>}
            </Column>
            <Cluster gap="xs" wrap={false}>
              {still ? (
                <>
                  {searchTool}
                  <Button variant="ghost" size="icon" aria-label="Undo" disabled={done.length === 0} onClick={undo}>
                    <Icon name="undo" />
                  </Button>
                </>
              ) : (
                <>
                  {done.length > 0 ? <Button variant="outline" size="sm" onClick={undo}>Undo</Button> : null}
                  {searchTool}
                </>
              )}
            </Cluster>
          </div>
          {/* Holds still: the field takes the chips' row, at its height. Moves: the field is one more row. */}
          {still ? (
            <div className="grid min-w-0 items-center">
              <div inert={searching} className={searching ? 'invisible col-start-1 row-start-1 min-w-0' : 'col-start-1 row-start-1 min-w-0'}>{chips}</div>
              <div inert={!searching} className={searching ? 'col-start-1 row-start-1 min-w-0' : 'invisible col-start-1 row-start-1 min-w-0'}>{field}</div>
            </div>
          ) : chips}
          {!still && searching ? field : null}
        </div>
        <div ref={rows} data-slot="still-frame-rows">
          {shown.length > 0 ? (
            <Card pad="xs">
              <ItemList divided aria-label="Tasks" animated={animated}>
                {shown.map((task) => (
                  <ItemRow
                    key={task.id}
                    plain
                    title={task.title}
                    ledger={{ start: task.day === 'today' ? <Text tone="spot">{task.day}</Text> : task.day, text: task.place }}
                    actions={
                      <Checkbox
                        ref={(node) => { if (node) checks.current.set(task.id, node); else checks.current.delete(task.id) }}
                        aria-label={`Complete: ${task.title}`}
                        checked={false}
                        onCheckedChange={() => complete(task.id)}
                        animated={animated}
                      />
                    }
                  />
                ))}
              </ItemList>
            </Card>
          ) : (
            <Empty title="Nothing here" description="No task matches the filter and the search." action={<Button ref={showAll} variant="outline" onClick={reset}>Show all the tasks</Button>} />
          )}
        </div>
        <p role="status" data-slot="still-frame-shift" data-shift={shift} className="text-xs leading-5 text-ink-mute">
          {shift === 0 ? 'The first row is where it started: 0 px.' : `The first row moved ${shift} px from where it started.`}
        </p>
      </div>
    </MockupWindow>
  )
}

/* ———— 9. A list read at a glance ———— */

type GlanceTask = { id: string; title: string; day?: string; place: string; priority?: string; labels: readonly string[]; steps?: string; repeats?: boolean }
const GLANCE_GROUPS: readonly { title: string; tasks: readonly GlanceTask[] }[] = [
  {
    title: 'Today and tomorrow',
    tasks: [
      { id: 'g1', title: 'Transfer the mortgage instalment for the flat before four', day: 'today', place: 'Bills', priority: 'P1', labels: ['bank', 'monthly'], repeats: true },
      { id: 'g2', title: 'Renew the film subscription', day: 'today', place: 'Subscriptions', labels: ['compare'], steps: '1 of 3 steps', repeats: true },
      { id: 'g3', title: 'Send the receipt to the accountant', day: 'tomorrow', place: 'Work', priority: 'P2', labels: [] },
    ],
  },
  {
    title: 'This week',
    tasks: [
      { id: 'g4', title: 'Pay the electricity bill', day: 'Thu 10', place: 'Bills', labels: ['bank'], repeats: true },
      { id: 'g5', title: 'Book the eye test and ask whether the old prescription is still on file', day: 'Fri 11', place: 'Health', labels: ['phone', 'morning', 'waiting'] },
      { id: 'g6', title: 'Call the plumber about the boiler', day: 'Sat 12', place: 'Home', priority: 'P1', labels: ['phone'], steps: '0 of 2 steps' },
      { id: 'g7', title: 'Prepare the slides for the client', day: 'Sun 13', place: 'Work', labels: ['focus', 'deep work'], steps: '2 of 6 steps' },
    ],
  },
  {
    title: 'Later',
    tasks: [
      { id: 'g8', title: 'Renew the gym for the year', day: '17 Dec', place: 'Health', labels: ['compare'], repeats: true },
      { id: 'g9', title: 'Compare three quotes for the car insurance', day: '19 Dec', place: 'Home', priority: 'P2', labels: ['compare', 'bank'] },
      { id: 'g10', title: 'Fix the shelf in the hall', place: 'Home', labels: ['tools'] },
    ],
  },
]

// The same ten tasks twice, in a box that scrolls. «Before» is what a list becomes when every true detail is shown:
// titles on two lines, facts that wrap, each row its own height. «After» takes away and lines up: one line of title,
// the day and the project in fixed columns, one mark for what repeats, one card for each group, a heading that stays.
// The readout counts the different row heights in sight.
function GlanceListMockup({ animated }: { animated: boolean }) {
  const [mode, setMode] = React.useState<'before' | 'after'>('after')
  const box = React.useRef<HTMLDivElement>(null)
  const [heights, setHeights] = React.useState<readonly number[]>([])
  const after = mode === 'after'

  React.useLayoutEffect(() => {
    if (!box.current) return
    const found = [...box.current.querySelectorAll<HTMLElement>('[data-slot="item-list"] > li:not([data-slot="hover-highlight"])')].map((row) => Math.round(row.getBoundingClientRect().height))
    const unique = [...new Set(found)].sort((a, b) => a - b)
    if (unique.join() !== heights.join()) setHeights(unique)
  }, [mode, heights])

  const row = (task: GlanceTask) => after ? (
    <ItemRow
      key={task.id}
      plain
      title={task.title}
      ledger={{
        start: task.day === undefined ? undefined : task.day === 'today' ? <Text tone="spot">{task.day}</Text> : task.day,
        text: task.place,
        end: task.repeats ? <Icon name="repeat" /> : undefined,
      }}
    />
  ) : (
    <ItemRow
      key={task.id}
      plain
      title={task.title}
      wrapTitle
      facts={[
        { text: task.place },
        ...(task.day ? [{ text: task.day, tone: task.day === 'today' ? 'accent' as const : undefined }] : []),
        ...(task.priority ? [{ text: task.priority, tone: 'strong' as const }] : []),
        ...(task.repeats ? [{ text: 'Repeats' }] : []),
        ...task.labels.map((label) => ({ text: label })),
        ...(task.steps ? [{ text: task.steps }] : []),
      ]}
    />
  )

  return (
    <MockupWindow
      icon="tasks"
      title="Errands"
      status={<Badge variant="secondary">{after ? 'Read down its columns' : 'Every detail on every row'}</Badge>}
      headerEnd={
        <ToggleGroup aria-label="Version of the list" value={mode} onValueChange={(value) => { if (value === 'before' || value === 'after') setMode(value) }} animated={animated}>
          <ToggleGroupItem value="before">Before</ToggleGroupItem>
          <ToggleGroupItem value="after">After</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
        <div ref={box} data-slot="glance-list" data-mode={mode} tabIndex={0} role="group" aria-label="The list, scrolling" className="flex max-h-96 flex-col gap-4 overflow-y-auto">
          {GLANCE_GROUPS.map((group) => after ? (
            <ItemGroup key={group.title} title={group.title} count={group.tasks.length} sticky prominent flush level={3} variant="raised">
              <ItemList aria-label={group.title}>{group.tasks.map(row)}</ItemList>
            </ItemGroup>
          ) : (
            <ItemGroup key={group.title} title={group.title} count={group.tasks.length} flush level={3}>
              <ItemList flush aria-label={group.title}>{group.tasks.map(row)}</ItemList>
            </ItemGroup>
          ))}
        </div>
        <p role="status" data-slot="glance-list-heights" data-heights={heights.join(' ')} className="text-xs leading-5 text-ink-mute">
          {heights.length === 1 ? `Every row is ${heights[0]} px tall.` : `Rows of ${heights.length} different heights: ${heights.join(', ')} px.`}
        </p>
      </div>
    </MockupWindow>
  )
}

/* ———— Main view ———— */

const ADHD_STEPS: readonly StepMeta[] = ADHD_FLOWS.map((flow) => ({
  id: flow.id,
  shortLabel: flow.shortLabel,
  title: flow.title,
  lead: flow.summary,
}))

export default function AdhdFlowsView({
  activeId,
  onSelectFlow,
  color,
  harmony,
  scheme,
  animated,
}: AdhdFlowsViewProps) {
  const go = React.useContext(Go)
  const [selectedId, setSelectedId] = React.useState<AdhdFlowId>(() => findAdhdFlow(activeId)?.id ?? ADHD_FLOWS[0]!.id)

  React.useEffect(() => {
    const matched = findAdhdFlow(activeId)
    if (matched) setSelectedId(matched.id)
  }, [activeId])

  const activeIndex = Math.max(0, ADHD_FLOWS.findIndex((flow) => flow.id === selectedId))

  const pickFlow = (id: string) => {
    const matched = findAdhdFlow(id)
    if (!matched) return
    setSelectedId(matched.id)
    onSelectFlow?.(matched.id)
  }

  let stage: React.ReactNode
  let takeaway: string
  let footerLink: React.ReactNode

  switch (selectedId) {
    case 'adhd-continuity':
      stage = <ContinuityNotesMockup animated={animated} />
      takeaway = 'Auto-save local drafts instead of blocking with "Discard changes?" modals, and restore cursor position on resume.'
      footerLink = <See view="components" id="save-status">See SaveStatus</See>
      break
    case 'adhd-trail':
      stage = <MultiStepTrailMockup animated={animated} />
      takeaway = 'Keep prior answers visible and editable above the active question so users never hold earlier steps in working memory.'
      footerLink = <See view="components" id="steps">See Steps</See>
      break
    case 'adhd-capture':
      stage = <CaptureFirstMockup animated={animated} />
      takeaway = 'Capture with one field first, refine tags inline later, cap visible rows to 5, and always end empty states with one next action.'
      footerLink = <See view="assemblies" id="lines-composer">See LinesComposer &amp; Empty</See>
      break
    case 'adhd-sensory':
      stage = (
        <SensoryProfileMockup
          color={color}
          harmony={harmony}
          scheme={scheme}
        />
      )
      takeaway = 'One Quiet / Balanced / Tactile profile coordinates colour tone, motion, and audio; rapid completions coalesce into one calm cue and Undo.'
      footerLink = <See view="tutorial" id="tutorial-interaction">Open Undo &amp; cues step</See>
      break
    case 'adhd-time':
      stage = <ConcreteScheduleMockup animated={animated} />
      takeaway = 'Lead with human time anchors ("in 35 min · ~25 min") before raw calendar stamps, and show calm progress toward a concrete end time.'
      footerLink = <See view="primitives" id="progress">See ProgressRing</See>
      break
    case 'adhd-waits':
      stage = <NonTrappingWaitMockup animated={animated} />
      takeaway = 'Skip spinners under 300 ms, stay calm near 1 s, and let jobs over 2 s continue in the background without blocking work.'
      footerLink = <See view="primitives" id="skeleton">See Skeleton &amp; Loading</See>
      break
    case 'adhd-calm-focus':
      stage = <ShameFreeFocusMockup animated={animated} />
      takeaway = 'Keep overdue items out of destructive red, validate only after a user gesture, and let one fixed Focus shield buffer pings quietly.'
      footerLink = <See view="philosophy" id="philosophy-idea">See Design principles</See>
      break
    case 'adhd-still-frame':
      stage = <StillFrameMockup animated={animated} />
      takeaway = 'R14 inside one screen: decide what stands still first. The head, its tools and its filters keep their place and height; what opens takes room that is already there; only the rows change.'
      footerLink = <See view="theme-ashfall">Open Venti Workspace in Ashfall</See>
      break
    case 'adhd-glance-list':
      stage = <GlanceListMockup animated={animated} />
      takeaway = 'Order comes from taking away and lining up, not from styling: one height, two answers in fixed columns and one mark, the rest in the row’s own page.'
      footerLink = <See view="theme-ashfall">Open Venti Workspace in Ashfall</See>
      break
  }

  return (
    <StepStage
      kicker="ADHD in practice"
      steps={ADHD_STEPS}
      index={activeIndex}
      onSelect={pickFlow}
      takeaway={takeaway}
      footerLink={footerLink}
      finishLabel="Explore Themes"
      onFinish={() => go('theme-neotokyo')}
      animated={animated}
    >
      {stage}
    </StepStage>
  )
}
