// Isolated bench for Batch 8D (`triage-forms`): `DecisionInbox` (collapsed open focus, async reject retry + alert,
// `foldDelayMs={0}` auto-advance & empty state, Italian `WordsProvider`), `LinesComposer` (mirrored marks, empty &
// `readOnly` disabled commands, `Ctrl+Enter`/`Ctrl+Shift+Enter`, tools without secondary, narrow key-hint hiding),
// `SwipeDeck` (pinch-zoom cancel, pointer drag, `ArrowLeft`/`ArrowRight` & action buttons), `Board` + `BoardCard`
// (cards carried with the pointer, keyboard move menu & in-column reorder, checkbox & card open), `Wizard` (R14 stationary
// Back/Next controls, blocked reason, step completion), `AuthForm` (sign-in/sign-up/link modes, validation, show
// password, provider & submit), `ContactForm` (validation, refusal retry & confirmation), `ColorMatch` (seed,
// harmony, spot & tone preview updates), and `ThemeGallery` (preset + custom selection).
import * as React from 'react'
import {
  COLORS,
  ITALIAN_WORDS,
  WordsProvider,
  presetTone,
  themeSpec,
  tonePresetOf,
  type ColorHarmony,
  type ThemeDef,
  type ThemeScheme,
  type ThemeTone,
} from '../../src/index'
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  Cluster,
  Column,
  Heading,
  Icon,
  Input,
  Separator,
  Text,
  type BadgeTone,
} from '../../src/primitives'
import { FormField } from '../../src/components'
import {
  AuthForm,
  Board,
  BoardCard,
  ColorMatch,
  ContactForm,
  DecisionInbox,
  LinesComposer,
  SwipeDeck,
  ThemeGallery,
  Wizard,
  type AuthMode,
  type AuthValues,
  type BoardColumn,
  type ContactValues,
  type DecisionAnswer,
  type DecisionItem,
  type WizardStep,
} from '../../src/assemblies'

type DeckCard = {
  readonly id: string
  readonly title: string
  readonly note: string
  readonly tag: string
}

type TriageTask = {
  readonly id: string
  readonly key: string
  readonly title: string
  readonly note?: string
  readonly area: string
  readonly priority?: { readonly label: string; readonly tone: BadgeTone }
  readonly owner: string
  readonly due: string
  readonly checked?: boolean
}

const INITIAL_DECISIONS: readonly DecisionItem[] = [
  {
    id: 'one',
    title: 'First decision',
    detail: 'Replace legacy hook before running the workspace audit.',
    tags: ['muro', 'codex'],
    primary: 'Apply',
    secondary: 'Skip',
    collapsed: true,
  },
  {
    id: 'two',
    title: 'Second decision',
    detail: 'Remove shadowed binary from local PATH.',
    tone: 'warning',
    primary: 'Continue',
    secondary: 'Stop',
    collapsed: true,
  },
]

const ITALIAN_DECISIONS: readonly DecisionItem[] = [
  {
    id: 'it-1',
    title: 'Sostituisci hook',
    primary: 'Sì',
    secondary: 'No',
  },
]

const INITIAL_DECK_ITEMS: readonly DeckCard[] = [
  { id: 'card-1', title: 'Approve design tokens', note: 'OKLCH scale verified in light and dark', tag: 'Tokens' },
  { id: 'card-2', title: 'Review mobile spacing', note: 'Confirm 44px hit areas across pickers', tag: 'Mobile' },
  { id: 'card-3', title: 'Merge keyboard audit', note: 'Arrow navigation verified across lanes', tag: 'A11y' },
  { id: 'card-4', title: 'Tag release candidate', note: 'Changelog and provenance up to date', tag: 'Release' },
]

const INITIAL_BOARD_COLUMNS: readonly BoardColumn<TriageTask>[] = [
  {
    id: 'todo',
    title: 'To do',
    color: 'slate',
    movable: true,
    items: [
      {
        id: 'b-1',
        key: 'TRI-101',
        title: 'Triage incoming reports',
        note: 'Sort by severity and owner',
        area: 'Triage',
        priority: { label: 'High', tone: 'warning' },
        owner: 'Maya',
        due: 'Today',
      },
      {
        id: 'b-2',
        key: 'TRI-102',
        title: 'Check accessibility tree',
        area: 'A11y',
        owner: 'Leo',
        due: 'Tomorrow',
        checked: false,
      },
    ],
  },
  {
    id: 'progress',
    title: 'In progress',
    color: 'blue',
    movable: true,
    items: [
      {
        id: 'b-3',
        key: 'TRI-098',
        title: 'Verify RTL form flow',
        note: 'Confirm logical margins on mobile',
        area: 'Forms',
        owner: 'Ada',
        due: 'Today',
      },
    ],
  },
  {
    id: 'done',
    title: 'Done',
    color: 'green',
    movable: true,
    items: [],
  },
]

// The second name is longer than the form is wide: its button takes two lines.
const AUTH_PROVIDERS = [
  { id: 'acme', name: 'Acme', icon: 'key' as const },
  { id: 'nordlicht', name: 'Nordlicht Werkstätten Unternehmenskonto', icon: 'globe' as const },
] as const

const COLOR_MATCH_SWATCHES = [
  { color: COLORS[10], label: 'Cobalt' },
  { color: COLORS[7], label: 'Emerald' },
  { color: COLORS[14], label: 'Orchid' },
  { color: COLORS[0], label: 'Crimson' },
  { color: COLORS[4], label: 'Amber' },
] as const

const COLOR_MATCH_TEXT = {
  color: 'Brand colour',
  harmony: 'Colour harmony',
  spot: 'Spot colour',
  auto: 'Auto',
  own: 'Custom',
  none: 'None',
  tone: 'Vividness',
  sample: {
    action: 'Save',
    chosen: 'Inbox',
    row: 'Archive',
    due: 'Due today',
    running: 'Syncing',
  },
} as const

const GALLERY_THEMES: readonly ThemeDef[] = [
  themeSpec('ashfall'),
  themeSpec('meridian'),
  themeSpec('brera'),
  themeSpec('andante'),
  themeSpec('velina'),
  themeSpec('margin'),
]

/** Tracks the active document scheme set by `test-bench.tsx` so preview assemblies follow light/dark live. */
function useDocumentScheme(): ThemeScheme {
  const [scheme, setScheme] = React.useState<ThemeScheme>(() =>
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-scheme') === 'dark' ? 'dark' : 'light',
  )
  React.useEffect(() => {
    const root = document.documentElement
    const sync = () => setScheme(root.getAttribute('data-scheme') === 'dark' ? 'dark' : 'light')
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(root, { attributes: true, attributeFilter: ['data-scheme'] })
    return () => observer.disconnect()
  }, [])
  return scheme
}

export default function TriageFormsBench() {
  const scheme = useDocumentScheme()

  // 1. DecisionInbox state (deterministic first-attempt async failure -> retry -> foldDelayMs=0 auto-advance + Italian)
  const [decideCalls, setDecideCalls] = React.useState(0)
  const [decideLog, setDecideLog] = React.useState<string[]>([])
  const [hasPendingDecision, setHasPendingDecision] = React.useState(false)
  const failFirstDecisionRef = React.useRef(true)
  const pendingRejectRef = React.useRef<((reason?: unknown) => void) | null>(null)
  const [itDecided, setItDecided] = React.useState('open')
  // This app takes an answered decision out of its list, and puts it back when the answer is taken back.
  const [itDecisions, setItDecisions] = React.useState(ITALIAN_DECISIONS)

  const handleDecision = React.useCallback((decision: DecisionItem, answer: DecisionAnswer) => {
    setDecideCalls((n) => n + 1)
    if (decision.id === 'one' && failFirstDecisionRef.current) {
      failFirstDecisionRef.current = false
      setHasPendingDecision(true)
      return new Promise<void>((_, reject) => {
        pendingRejectRef.current = reject
      })
    }
    setDecideLog((prev) => [...prev, `${decision.id}:${answer}`])
    return Promise.resolve()
  }, [])

  const rejectPendingDecision = React.useCallback(() => {
    const reject = pendingRejectRef.current
    pendingRejectRef.current = null
    setHasPendingDecision(false)
    reject?.(new Error('offline'))
  }, [])

  // 2. LinesComposer state (marks/mirror, readOnly, tools without secondary, Ctrl+Enter / Ctrl+Shift+Enter)
  const [linesValue, setLinesValue] = React.useState('')
  const [linesReadOnly, setLinesReadOnly] = React.useState(false)
  const [linesToolsMode, setLinesToolsMode] = React.useState(false)
  const [linesPrimaryCount, setLinesPrimaryCount] = React.useState(0)
  const [linesSecondaryCount, setLinesSecondaryCount] = React.useState(0)
  const [linesLastPrimary, setLinesLastPrimary] = React.useState('none')
  const [linesLastSecondary, setLinesLastSecondary] = React.useState('none')
  const [attachHits, setAttachHits] = React.useState(0)

  const linesMarks = React.useMemo(() => {
    const out: { start: number; end: number; color?: string }[] = []
    const callAt = linesValue.indexOf('Call')
    if (callAt >= 0) out.push({ start: callAt, end: callAt + 4, color: '#00857a' })
    const adaAt = linesValue.indexOf('Ada')
    if (adaAt >= 0) out.push({ start: adaAt, end: adaAt + 3, color: 'blue' })
    const tomorrowAt = linesValue.indexOf('tomorrow')
    if (tomorrowAt >= 0) out.push({ start: tomorrowAt, end: tomorrowAt + 8 })
    if (linesValue.length > 0) {
      // Malformed, negative, out-of-range and overlapping marks that `MirroredText` must skip cleanly.
      out.push(
        { start: Number.NaN, end: 3 },
        { start: -1, end: 2 },
        { start: linesValue.length + 4, end: linesValue.length + 10 },
      )
      if (adaAt >= 0) out.push({ start: adaAt + 1, end: Math.min(linesValue.length, adaAt + 5), color: 'red' })
    }
    return out
  }, [linesValue])

  // 3. SwipeDeck state
  const [deckItems, setDeckItems] = React.useState<readonly DeckCard[]>(INITIAL_DECK_ITEMS)
  const [deckLog, setDeckLog] = React.useState<string[]>([])

  // 4. Board & BoardCard state
  const [columns, setColumns] = React.useState<readonly BoardColumn<TriageTask>[]>(INITIAL_BOARD_COLUMNS)
  const [openedCard, setOpenedCard] = React.useState('none')

  const moveItem = React.useCallback((key: string, columnId: string, beforeKey: string | null) => {
    setColumns((current) => {
      const source = current.find((col) => col.items.some((item) => item.id === key))
      const item = source?.items.find((entry) => entry.id === key)
      const destination = current.find((col) => col.id === columnId)
      if (!item || !destination) return current
      const next = destination.items.filter((entry) => entry.id !== key)
      const before = beforeKey === null ? -1 : next.findIndex((entry) => entry.id === beforeKey)
      next.splice(before < 0 ? next.length : before, 0, item)
      return current.map((col) => {
        if (col === destination) return { ...col, items: next }
        if (col === source) return { ...col, items: col.items.filter((entry) => entry.id !== key) }
        return col
      })
    })
  }, [])

  const moveColumn = React.useCallback((columnId: string, beforeId: string | null) => {
    setColumns((current) => {
      const moved = current.find((col) => col.id === columnId)
      if (!moved) return current
      const rest = current.filter((col) => col.id !== columnId)
      const before = beforeId ? rest.findIndex((col) => col.id === beforeId) : -1
      rest.splice(before < 0 ? rest.length : before, 0, moved)
      return rest
    })
  }, [])

  const toggleCardChecked = React.useCallback((id: string) => {
    setColumns((current) =>
      current.map((col) => ({
        ...col,
        items: col.items.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
      })),
    )
  }, [])

  // 5. Wizard state
  const [wizardStep, setWizardStep] = React.useState(0)
  const [workspaceName, setWorkspaceName] = React.useState('')
  const [leadName, setLeadName] = React.useState('Maya Lin')
  const [teamChannel, setTeamChannel] = React.useState('#triage-ops')
  const [wizardFinishes, setWizardFinishes] = React.useState(0)

  const wizardSteps = React.useMemo<readonly WizardStep[]>(
    () => [
      {
        id: 'workspace',
        label: 'Workspace',
        title: 'Name your workspace',
        description: 'Shown across boards and decision queues.',
        canContinue: workspaceName.trim().length > 0,
        blockedReason: 'Enter a workspace name',
      },
      {
        id: 'owner',
        label: 'Owner',
        title: 'Assign a triage lead',
        description: 'Receives escalation notices and weekly summaries.',
      },
      {
        id: 'review',
        label: 'Review',
        title: 'Confirm setup',
        description: 'Review your choices before creating the workspace.',
      },
    ],
    [workspaceName],
  )

  // 6. AuthForm state
  const [authMode, setAuthMode] = React.useState<AuthMode>('signIn')
  const [authSentTo, setAuthSentTo] = React.useState<string | undefined>(undefined)
  const [authProvider, setAuthProvider] = React.useState('none')
  const [authSubmits, setAuthSubmits] = React.useState(0)
  const [authLastSubmit, setAuthLastSubmit] = React.useState('none')

  const [authBusy, setAuthBusy] = React.useState(false)
  const [authError, setAuthError] = React.useState<string | undefined>(undefined)

  const handleAuthSubmit = React.useCallback((values: AuthValues, mode: AuthMode) => {
    setAuthError(undefined)
    if (mode === 'signIn' && values.email.startsWith('wrong')) {
      setAuthBusy(true)
      // The spec says when the refusal comes: what it does while the form is busy takes longer on a slow machine.
      window.addEventListener('auth-refuse', () => {
        setAuthBusy(false)
        setAuthError('That address and password do not match')
      }, { once: true })
      return
    }
    setAuthSubmits((n) => n + 1)
    setAuthLastSubmit(`${mode}:${values.email}${values.name ? `:${values.name}` : ''}`)
    if (mode === 'link') setAuthSentTo(values.email)
  }, [])

  // 7. ContactForm state
  const [contactFail, setContactFail] = React.useState(false)
  const [contactSubmits, setContactSubmits] = React.useState(0)
  const [contactLast, setContactLast] = React.useState('none')

  const handleContactSubmit = React.useCallback(
    (values: ContactValues) => {
      if (contactFail) return false
      setContactSubmits((n) => n + 1)
      setContactLast(`${values.name}|${values.email}`)
      return true
    },
    [contactFail],
  )

  // 8. ColorMatch state
  const [seed, setSeed] = React.useState<string>(COLORS[10])
  const [harmony, setHarmony] = React.useState<ColorHarmony>('complementary')
  const [spot, setSpot] = React.useState<string | null | undefined>(undefined)
  const [tone, setTone] = React.useState<ThemeTone | null>(presetTone('balanced'))
  const toneLabel = tonePresetOf(tone)

  // 9. ThemeGallery state
  const [selectedTheme, setSelectedTheme] = React.useState<string | null>('ashfall')
  const [customThemePicks, setCustomThemePicks] = React.useState(0)

  const boardSummary = columns.map((c) => `${c.id}(${c.items.map((i) => i.id).join(',')})`).join('|')
  const spotSummary = spot === undefined ? 'auto' : spot === null ? 'none' : spot

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Triage, forms and theme customization bench</Heading>
        <Text variant="muted" mono data-testid="triage-forms-telemetry">
          {`decideCalls:${decideCalls} decideLog:${decideLog.join(',') || 'none'} itDecided:${itDecided} linesP:${linesPrimaryCount} linesS:${linesSecondaryCount} lastP:${linesLastPrimary.replace(/\n/g, '|')} lastS:${linesLastSecondary.replace(/\n/g, '|')} attach:${attachHits} deckLeft:${deckItems.length} deckLog:${deckLog.join(',') || 'none'} board:${boardSummary} card:${openedCard} wizStep:${wizardStep} wizDone:${wizardFinishes} authMode:${authMode} authProv:${authProvider} authSubmits:${authSubmits} authLast:${authLastSubmit} contactSubmits:${contactSubmits} contactLast:${contactLast} seed:${seed} harmony:${harmony} spot:${spotSummary} tone:${toneLabel} theme:${selectedTheme ?? 'custom'} customPicks:${customThemePicks}`}
        </Text>
      </Column>

      {/* 1. DecisionInbox (English async reject/retry + auto-advance + empty state, plus Italian WordsProvider) */}
      <Column as="section" gap="md" data-testid="decision-inbox-section">
        <Heading level={2}>Decision inbox</Heading>
        <DecisionInbox foldDelayMs={0} onDecide={handleDecision} decisions={INITIAL_DECISIONS} />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasPendingDecision}
            onClick={rejectPendingDecision}
          >
            Reject pending decision
          </Button>
        </Cluster>
        <Column gap="xs" data-testid="decision-inbox-it">
          <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
            <DecisionInbox
              foldDelayMs={300}
              onDecide={(decision, answer) => {
                setItDecided(`${decision.id}:${answer}`)
                setItDecisions((prev) => prev.filter((item) => item.id !== decision.id))
              }}
              decisions={itDecisions}
            />
          </WordsProvider>
          <Cluster gap="sm" wrap>
            <Button variant="outline" size="sm" disabled={itDecisions.length > 0} onClick={() => setItDecisions(ITALIAN_DECISIONS)}>
              Take the answer back
            </Button>
          </Cluster>
        </Column>
      </Column>

      <Separator decorative />

      {/* 2. LinesComposer (R3: isolated primary region for its single solid primary command) */}
      <Column as="section" gap="md" data-primary-region="" data-testid="lines-composer-section">
        <Heading level={2}>Lines composer</Heading>
        <LinesComposer
          value={linesValue}
          onValueChange={setLinesValue}
          marks={linesMarks}
          readOnly={linesReadOnly}
          primary={{
            label: 'Keep as is',
            run: (text) => {
              setLinesPrimaryCount((n) => n + 1)
              setLinesLastPrimary(text)
            },
          }}
          secondary={
            linesToolsMode
              ? undefined
              : {
                  label: 'Sort',
                  run: (text) => {
                    setLinesSecondaryCount((n) => n + 1)
                    setLinesLastSecondary(text)
                  },
                }
          }
          tools={
            linesToolsMode ? (
              <Button variant="ghost" size="sm" onClick={() => setAttachHits((n) => n + 1)}>
                Attach
              </Button>
            ) : undefined
          }
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={linesReadOnly}
            onClick={() => setLinesReadOnly((v) => !v)}
          >
            Read-only
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={linesToolsMode}
            onClick={() => setLinesToolsMode((v) => !v)}
          >
            Tools without secondary
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 3. SwipeDeck (touch pinch-zoom abort, pointer drag, ArrowLeft/ArrowRight & buttons) */}
      <Column as="section" gap="md" data-testid="swipe-deck-section">
        <Heading level={2}>Swipe deck</Heading>
        <SwipeDeck
          items={deckItems}
          getKey={(card) => card.id}
          getLabel={(card) => card.title}
          label="Triage cards"
          leftLabel="Skip"
          rightLabel="Keep"
          onSwipe={(card, direction) => {
            setDeckItems((prev) => prev.filter((item) => item.id !== card.id))
            setDeckLog((prev) => [...prev, `${card.id}:${direction}`])
          }}
        >
          {(card) => (
            <Column gap="xs">
              <Cluster gap="xs" align="center">
                <Badge variant="secondary">{card.tag}</Badge>
              </Cluster>
              <Heading level={3} size="card">
                {card.title}
              </Heading>
              <Text variant="soft">{card.note}</Text>
            </Column>
          )}
        </SwipeDeck>
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDeckItems(INITIAL_DECK_ITEMS)}
          >
            Reset deck
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 4. Board & BoardCard (cards carried with the pointer, keyboard move menu, reorder & touch mobile chips) */}
      <Column as="section" gap="md" data-testid="board-section">
        <Heading level={2}>Kanban board</Heading>
        <Board
          aria-label="Triage workflow board"
          headingLevel={3}
          columns={columns.map((col) => ({
            ...col,
            count: col.items.length,
          }))}
          getKey={(task) => task.id}
          onItemReorder={moveItem}
          onColumnMove={moveColumn}
          renderItem={(task, { column, moveAction }) => (
            <BoardCard
              eyebrow={
                <Cluster gap="xs" align="center">
                  <Text variant="kicker" numeric>
                    {task.key}
                  </Text>
                  <Badge variant="secondary">{task.area}</Badge>
                  {task.priority ? <Badge tone={task.priority.tone}>{task.priority.label}</Badge> : null}
                </Cluster>
              }
              title={task.title}
              description={task.note}
              done={column === 'done' || task.checked === true}
              control={
                task.checked !== undefined ? (
                  <Checkbox
                    aria-label={`Complete ${task.title}`}
                    checked={task.checked}
                    onCheckedChange={() => toggleCardChecked(task.id)}
                  />
                ) : undefined
              }
              onClick={() => setOpenedCard(task.id)}
              actions={moveAction?.(task.title)}
              footer={
                <>
                  <Cluster gap="xs" align="center" wrap={false}>
                    <Avatar name={task.owner} size="xs" decorative />
                    <Text variant="caption">{task.owner}</Text>
                  </Cluster>
                  <Cluster gap="xs" align="center" wrap={false}>
                    <Icon name="date" />
                    <Text variant="caption" numeric>
                      {task.due}
                    </Text>
                  </Cluster>
                </>
              }
            />
          )}
        />
      </Column>

      <Separator decorative />

      {/* 5. Wizard (R3 primary region + bounded `h-96` frame so R14 keeps Back/Next coordinates stationary) */}
      <Column as="section" gap="md" data-primary-region="" data-testid="wizard-section">
        <Heading level={2}>Guided wizard</Heading>
        <Wizard
          label="Workspace setup"
          steps={wizardSteps}
          current={wizardStep}
          onCurrentChange={setWizardStep}
          onFinish={() => setWizardFinishes((n) => n + 1)}
          finishLabel="Complete"
          className="h-96"
        >
          {(step) => {
            if (step.id === 'workspace') {
              return (
                <FormField label="Workspace name" required>
                  <Input
                    value={workspaceName}
                    onChange={(event) => setWorkspaceName(event.target.value)}
                  />
                </FormField>
              )
            }
            if (step.id === 'owner') {
              return (
                <Column gap="md">
                  <FormField label="Lead name">
                    <Input
                      value={leadName}
                      onChange={(event) => setLeadName(event.target.value)}
                    />
                  </FormField>
                  <FormField label="Team channel">
                    <Input
                      value={teamChannel}
                      onChange={(event) => setTeamChannel(event.target.value)}
                    />
                  </FormField>
                </Column>
              )
            }
            return (
              <Column gap="xs" data-testid="wizard-review-summary">
                <Text>{`Workspace: ${workspaceName}`}</Text>
                <Text variant="soft">{`Lead: ${leadName}`}</Text>
                <Text variant="soft">{`Channel: ${teamChannel}`}</Text>
              </Column>
            )
          }}
        </Wizard>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setWizardStep(0)}>
            Start over
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 6. AuthForm (R3 primary region; sign-in / sign-up / magic-link modes, validation & submit) */}
      <Column as="section" gap="md" data-primary-region="" data-testid="auth-form-section">
        <Heading level={2}>Authentication form</Heading>
        <AuthForm
          mode={authMode}
          busy={authBusy}
          error={authError}
          onModeChange={(next) => {
            setAuthError(undefined)
            setAuthSentTo(undefined)
            setAuthMode(next)
          }}
          sentTo={authSentTo}
          askName
          headingLevel={3}
          providers={AUTH_PROVIDERS}
          onProvider={setAuthProvider}
          onForgot={() => {
            setAuthSentTo(undefined)
            setAuthMode('link')
          }}
          onSubmit={handleAuthSubmit}
        />
      </Column>

      <Separator decorative />

      {/* 7. ContactForm (R3 primary region; validation, refusal retry & sent state) */}
      <Column as="section" gap="md" data-primary-region="" data-testid="contact-form-section">
        <Heading level={2}>Contact form</Heading>
        <ContactForm
          headingLevel={3}
          description="Questions about triage queues or theme presets."
          onSubmit={handleContactSubmit}
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={contactFail}
            onClick={() => setContactFail((v) => !v)}
          >
            Simulate send failure
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 8. ColorMatch (seed, harmony, spot & tone selection with live preview token updates) */}
      <Column as="section" gap="md" data-testid="color-match-section">
        <Heading level={2}>Color match</Heading>
        <ColorMatch
          colors={COLOR_MATCH_SWATCHES}
          color={seed}
          harmony={harmony}
          spot={spot}
          tone={tone}
          scheme={scheme}
          onColor={setSeed}
          onHarmony={setHarmony}
          onSpot={setSpot}
          onTone={setTone}
          text={COLOR_MATCH_TEXT}
        />
      </Column>

      <Separator decorative />

      {/* 9. ThemeGallery (built-in preset & custom tile selection) */}
      <Column as="section" gap="md" data-testid="theme-gallery-section">
        <Heading level={2}>Theme gallery</Heading>
        <ThemeGallery
          themes={GALLERY_THEMES}
          scheme={scheme}
          label="Workspace themes"
          selected={selectedTheme}
          onTheme={(theme) => setSelectedTheme(theme.id)}
          custom={{
            label: 'Custom',
            onChoose: () => {
              setSelectedTheme(null)
              setCustomThemePicks((n) => n + 1)
            },
          }}
        />
      </Column>
    </Column>
  )
}
