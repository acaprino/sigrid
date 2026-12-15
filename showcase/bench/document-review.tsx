// Isolated bench for Batch 8C document-review components & assemblies:
// `DocumentAssistant`, `ContextPicker`, `CitedAnswer`, `SourceExcerpt`, `Citation`, `SourceList`,
// `DocumentSearch`, `TextDiff`, `RevisionReview`, `ExtractionField`, `ExtractionReview`,
// `RedactionPreview`, and `RedactionReview`.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src/index'
import { Button, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'
import {
  Citation,
  CitedAnswer,
  ContextPicker,
  DocumentSearch,
  ExtractionField,
  RedactionPreview,
  SourceExcerpt,
  SourceList,
  TextDiff,
  type AnswerPart,
  type DocumentSource,
  type ExtractedField,
  type ExtractedValue,
} from '../../src/components'
import {
  DocumentAssistant,
  ExtractionReview,
  RedactionReview,
  RevisionReview,
  type DocumentEdit,
  type DocumentQuestion,
  type DocumentResult,
  type EditDecision,
  type RedactionDraft,
} from '../../src/assemblies'

type AssistantMode = 'local' | 'provider'
type ProviderPhase =
  | 'base'
  | 'more'
  | 'edited'
  | 'empty'
  | 'restored'
  | 'controlled-ab'
  | 'controlled-b'
  | 'duplicate'

type AskCallLog = {
  step: number
  question: string
  sourceIds: string[]
  aborted: boolean
}

type BenchLog = {
  openedSources: string[]
  askCalls: AskCallLog[]
  resultChanges: Array<string | null>
  searchMatches: Array<{ start: number; end: number } | null>
  revisionChanges: Array<{ text: string; decisions: Readonly<Record<string, EditDecision>> }>
}

const LOCAL_SOURCES: readonly DocumentSource[] = [
  {
    id: 'print',
    title: 'Print estimate',
    location: 'p. 2',
    text: 'The first edition of Night Atlas contains 800 copies. The print budget is €4,800 including proofs.',
  },
  {
    id: 'delivery',
    title: 'Delivery note',
    location: 'p. 4',
    text: 'The shipping budget is €320. Deliver by 14 May.',
  },
]

const PROVIDER_SOURCES: readonly DocumentSource[] = [
  { id: 'a', title: 'Print', text: 'Il caffè costa €4.' },
  { id: 'b', title: 'Food', text: 'Lunch for two.' },
]

const PROVIDER_SOURCES_MORE: readonly DocumentSource[] = [
  ...PROVIDER_SOURCES,
  { id: 'notes', title: 'Private', text: 'Private budget' },
]

const PROVIDER_SOURCES_EDITED: readonly DocumentSource[] = [
  { ...PROVIDER_SOURCES[0]!, text: 'New edition' },
]

const PROVIDER_SOURCES_EMPTY: readonly DocumentSource[] = []

const PROVIDER_SOURCES_DUPLICATE: readonly DocumentSource[] = [
  PROVIDER_SOURCES[0]!,
  PROVIDER_SOURCES[0]!,
]

const CONTROLLED_IDS_AB: readonly string[] = ['a', 'b']
const CONTROLLED_IDS_B: readonly string[] = ['b']

const SAVED_CONTROLLED_RESULT: DocumentResult = {
  question: 'Cost?',
  sources: PROVIDER_SOURCES,
  parts: [{ text: 'Current', cite: ['a'] }],
}

const STANDALONE_SOURCES: readonly DocumentSource[] = [
  {
    id: 's1',
    title: 'Editorial brief',
    location: 'Section 1',
    text: 'First print run targets 800 numbered copies with stitched binding.',
  },
  {
    id: 's2',
    title: 'Paper quote',
    location: 'Section 2',
    text: 'Uncoated 120gsm stock reserved for delivery on 10 May.',
  },
]

const STANDALONE_DUPLICATE_SOURCES: readonly DocumentSource[] = [
  STANDALONE_SOURCES[0]!,
  STANDALONE_SOURCES[0]!,
]

const STANDALONE_CITED_PARTS: readonly AnswerPart[] = [
  { text: 'Stitched binding covers 800 copies.', cite: ['s1', 's1', 's2'] },
  { text: 'Missing passage notice.', cite: ['missing'] },
  { text: 'Unverified draft note.' },
]

const ITALIAN_DUP_SOURCE: DocumentSource = {
  id: 'a',
  title: 'Preventivo',
  text: 'Il caffè costa €4.',
}

const ITALIAN_DUP_SOURCES: readonly DocumentSource[] = [ITALIAN_DUP_SOURCE, ITALIAN_DUP_SOURCE]
const ITALIAN_CITED_PARTS: readonly AnswerPart[] = [{ text: 'Testo verificato', cite: ['a'] }]

const REVISION_ORIGINAL = '📚 Print by 14 May'
const REVISION_EDITS: readonly DocumentEdit[] = [
  {
    id: 'date',
    start: REVISION_ORIGINAL.indexOf('14'),
    before: '14',
    after: '16',
    reason: 'Updated print date',
  },
  {
    id: 'period',
    start: REVISION_ORIGINAL.length,
    before: '',
    after: '.',
  },
]

const STANDALONE_EXTRACTION_FIELD: ExtractedField = {
  id: 'invoice',
  label: 'Invoice code',
  value: 'INV-42',
  confidence: 0.92,
  source: {
    id: 'inv-src',
    title: 'Invoice PDF',
    location: 'p. 1',
    text: 'Invoice INV-42 due 14 May.',
  },
}

const EXTRACTION_FIELDS: readonly ExtractedField[] = [
  {
    id: 'cost',
    label: 'Cost',
    value: '45',
    confidence: 0.94,
    source: {
      id: 's-cost',
      title: 'Print estimate',
      location: 'p. 2',
      text: 'Unit cost is 45 per batch.',
    },
  },
  {
    id: 'shipping',
    label: 'Shipping budget',
    value: '€310',
    confidence: 0.78,
    source: {
      id: 's-ship',
      title: 'Delivery note',
      location: 'p. 4',
      text: 'The shipping budget is €320. Deliver by 14 May.',
    },
  },
]

const DUPLICATE_EXTRACTION_FIELDS: readonly ExtractedField[] = [
  EXTRACTION_FIELDS[0]!,
  EXTRACTION_FIELDS[0]!,
]

const REDACTION_INITIAL_DRAFT: RedactionDraft = {
  text: 'Send proof AT-042 to marco@example.org or +39 06 1234 5678.',
  terms: ['AT-042'],
  email: true,
  phone: true,
}

export default function DocumentReviewBench() {
  const [log, setLog] = React.useState<BenchLog>({
    openedSources: [],
    askCalls: [],
    resultChanges: [],
    searchMatches: [],
    revisionChanges: [],
  })

  // 1. DocumentAssistant state (single mounted instance keeps strictly one solid primary action on the page — R3).
  const [assistantMode, setAssistantMode] = React.useState<AssistantMode>('local')
  const [providerPhase, setProviderPhase] = React.useState<ProviderPhase>('base')
  const askStepRef = React.useRef(0)
  const lateResolversRef = React.useRef<{
    first: ((parts: AnswerPart[]) => void) | null
    second: ((parts: AnswerPart[]) => void) | null
  }>({ first: null, second: null })
  const [pendingLate, setPendingLate] = React.useState<{ first: boolean; second: boolean }>({
    first: false,
    second: false,
  })

  // 2. Standalone ContextPicker state.
  const [standaloneSelected, setStandaloneSelected] = React.useState<string[]>(['s1'])
  const [pickerMode, setPickerMode] = React.useState<'normal' | 'empty' | 'duplicate'>('normal')

  // 4. RevisionReview state.
  const [revOriginal, setRevOriginal] = React.useState(REVISION_ORIGINAL)
  const [revEdits, setRevEdits] = React.useState<readonly DocumentEdit[]>(REVISION_EDITS)
  const [revRevision, setRevRevision] = React.useState<string | undefined>(undefined)

  // 5. ExtractionField + ExtractionReview state.
  const [standaloneFieldVal, setStandaloneFieldVal] = React.useState<ExtractedValue>({
    value: STANDALONE_EXTRACTION_FIELD.value,
    verified: false,
  })
  const [duplicateExtraction, setDuplicateExtraction] = React.useState(false)
  const [extractionCount, setExtractionCount] = React.useState(0)

  // 6. RedactionReview state.
  const [redactionDraft, setRedactionDraft] = React.useState<RedactionDraft>(REDACTION_INITIAL_DRAFT)

  const recordOpenedSource = React.useCallback((source: DocumentSource) => {
    setLog((prev) => ({ ...prev, openedSources: [...prev.openedSources, source.id] }))
  }, [])

  const recordResultChange = React.useCallback((next: DocumentResult | null) => {
    setLog((prev) => ({
      ...prev,
      resultChanges: [...prev.resultChanges, next ? next.question : null],
    }))
  }, [])

  const recordSearchMatch = React.useCallback((match: { start: number; end: number } | null) => {
    setLog((prev) => ({ ...prev, searchMatches: [...prev.searchMatches, match] }))
  }, [])

  const recordRevisionChange = React.useCallback(
    (text: string, decisions: Readonly<Record<string, EditDecision>>) => {
      setLog((prev) => ({
        ...prev,
        revisionChanges: [...prev.revisionChanges, { text, decisions }],
      }))
    },
    [],
  )

  const handleProviderAsk = React.useCallback((request: DocumentQuestion): Promise<readonly AnswerPart[]> => {
    askStepRef.current += 1
    const step = askStepRef.current
    const entry: AskCallLog = {
      step,
      question: request.question,
      sourceIds: request.sources.map((s) => s.id),
      aborted: request.signal.aborted,
    }
    setLog((prev) => ({ ...prev, askCalls: [...prev.askCalls, entry] }))
    request.signal.addEventListener(
      'abort',
      () => {
        setLog((prev) => ({
          ...prev,
          askCalls: prev.askCalls.map((call) => (call.step === step ? { ...call, aborted: true } : call)),
        }))
      },
      { once: true },
    )

    if (step === 1) {
      setPendingLate((prev) => ({ ...prev, first: true }))
      return new Promise<AnswerPart[]>((resolve) => {
        lateResolversRef.current.first = resolve
      })
    }
    if (step === 2) {
      return Promise.reject(new Error('private error'))
    }
    if (step === 3) {
      return Promise.resolve([{ text: 'Current', cite: ['a', 'a', 'b'] }])
    }
    if (step === 4) {
      setPendingLate((prev) => ({ ...prev, second: true }))
      return new Promise<AnswerPart[]>((resolve) => {
        lateResolversRef.current.second = resolve
      })
    }
    return Promise.resolve([{ text: 'Current', cite: ['a'] }])
  }, [])

  const enterProviderMode = React.useCallback(() => {
    askStepRef.current = 0
    lateResolversRef.current = { first: null, second: null }
    setPendingLate({ first: false, second: false })
    setProviderPhase('base')
    setAssistantMode('provider')
    setLog((prev) => ({ ...prev, askCalls: [], resultChanges: [] }))
  }, [])

  const enterLocalMode = React.useCallback(() => {
    lateResolversRef.current = { first: null, second: null }
    setPendingLate({ first: false, second: false })
    setAssistantMode('local')
  }, [])

  const resolveLateFirst = React.useCallback(() => {
    const fn = lateResolversRef.current.first
    lateResolversRef.current.first = null
    setPendingLate((prev) => ({ ...prev, first: false }))
    fn?.([{ text: 'Late answer' }])
  }, [])

  const resolveLateSecond = React.useCallback(() => {
    const fn = lateResolversRef.current.second
    lateResolversRef.current.second = null
    setPendingLate((prev) => ({ ...prev, second: false }))
    fn?.([{ text: 'Obsolete' }])
  }, [])

  const providerSources =
    providerPhase === 'more'
      ? PROVIDER_SOURCES_MORE
      : providerPhase === 'edited'
        ? PROVIDER_SOURCES_EDITED
        : providerPhase === 'empty'
          ? PROVIDER_SOURCES_EMPTY
          : providerPhase === 'duplicate'
            ? PROVIDER_SOURCES_DUPLICATE
            : PROVIDER_SOURCES

  const controlledSelection =
    providerPhase === 'controlled-ab'
      ? CONTROLLED_IDS_AB
      : providerPhase === 'controlled-b'
        ? CONTROLLED_IDS_B
        : undefined

  const isControlledProvider = providerPhase === 'controlled-ab' || providerPhase === 'controlled-b'

  const pickerSources =
    pickerMode === 'empty'
      ? PROVIDER_SOURCES_EMPTY
      : pickerMode === 'duplicate'
        ? STANDALONE_DUPLICATE_SOURCES
        : STANDALONE_SOURCES

  const lastSearch = log.searchMatches[log.searchMatches.length - 1]
  const searchSummary = lastSearch ? `${lastSearch.start}-${lastSearch.end}` : 'none'

  return (
    <div data-testid="document-review-bench" data-log={JSON.stringify(log)}>
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1}>Document review bench</Heading>
          <Text variant="muted" data-testid="document-review-telemetry">
            mode:{assistantMode}:{providerPhase} opened:{log.openedSources.length ? log.openedSources.join(',') : 'none'} search:{searchSummary} picker:{standaloneSelected.length ? standaloneSelected.join(',') : 'none'} field:{standaloneFieldVal.value}:{String(standaloneFieldVal.verified)} extChecked:{extractionCount}
          </Text>
        </Column>

        {/* 1. DocumentAssistant: local passage search + abortable provider, stale-answer guard, controlled result & duplicate ids. */}
        <Column gap="md" data-testid="assistant-section">
          <Heading level={2}>Document assistant</Heading>
          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={assistantMode === 'local'}
              onClick={enterLocalMode}
            >
              Local mode
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={assistantMode === 'provider'}
              onClick={enterProviderMode}
            >
              Provider mode
            </Button>
          </Cluster>
          {assistantMode === 'provider' && (
            <Cluster gap="sm" wrap data-testid="provider-controls">
              <Button variant="outline" size="sm" onClick={() => setProviderPhase('more')}>
                Add private source
              </Button>
              <Button variant="outline" size="sm" onClick={() => setProviderPhase('edited')}>
                Edit source text
              </Button>
              <Button variant="outline" size="sm" onClick={() => setProviderPhase('empty')}>
                Clear sources
              </Button>
              <Button variant="outline" size="sm" onClick={() => setProviderPhase('restored')}>
                Restore sources
              </Button>
              <Button variant="outline" size="sm" onClick={() => setProviderPhase('controlled-ab')}>
                Controlled result a b
              </Button>
              <Button variant="outline" size="sm" onClick={() => setProviderPhase('controlled-b')}>
                Controlled result b
              </Button>
              <Button variant="outline" size="sm" onClick={() => setProviderPhase('duplicate')}>
                Duplicate source ids
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!pendingLate.first}
                onClick={resolveLateFirst}
              >
                Resolve late 1
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!pendingLate.second}
                onClick={resolveLateSecond}
              >
                Resolve late 2
              </Button>
            </Cluster>
          )}
          {assistantMode === 'local' ? (
            <DocumentAssistant
              key="local"
              sources={LOCAL_SOURCES}
              onOpenSource={recordOpenedSource}
            />
          ) : (
            <DocumentAssistant
              key="provider"
              sources={providerSources}
              defaultQuestion="Cost?"
              selectedIds={controlledSelection}
              result={isControlledProvider ? SAVED_CONTROLLED_RESULT : undefined}
              onResultChange={isControlledProvider ? recordResultChange : undefined}
              onAsk={isControlledProvider ? undefined : handleProviderAsk}
              onOpenSource={recordOpenedSource}
            />
          )}
        </Column>

        <Separator decorative />

        {/* 2. Standalone ContextPicker, CitedAnswer, Citation, SourceExcerpt, SourceList & Italian WordsProvider. */}
        <Column gap="md" data-testid="citations-section">
          <Heading level={2}>Sources and citations</Heading>
          <div data-testid="standalone-context-picker">
            <Column gap="sm">
              <ContextPicker
                sources={pickerSources}
                value={standaloneSelected}
                onValueChange={setStandaloneSelected}
              />
              <Cluster gap="sm" wrap>
                <Button
                  variant="outline"
                  size="sm"
                  aria-pressed={pickerMode === 'empty'}
                  onClick={() => setPickerMode((m) => (m === 'empty' ? 'normal' : 'empty'))}
                >
                  Toggle empty picker
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  aria-pressed={pickerMode === 'duplicate'}
                  onClick={() => setPickerMode((m) => (m === 'duplicate' ? 'normal' : 'duplicate'))}
                >
                  Toggle duplicate picker
                </Button>
              </Cluster>
            </Column>
          </div>

          <div data-testid="standalone-cited-answer">
            <CitedAnswer
              sources={STANDALONE_SOURCES}
              parts={STANDALONE_CITED_PARTS}
              onOpenSource={recordOpenedSource}
            />
          </div>

          <Cluster gap="sm" wrap align="center" data-testid="standalone-citations">
            <Citation source={STANDALONE_SOURCES[0]!} onOpenSource={recordOpenedSource} />
            <Citation source={STANDALONE_SOURCES[1]!} number={2} onOpenSource={recordOpenedSource} />
          </Cluster>

          <div data-testid="standalone-source-excerpt">
            <SourceExcerpt source={STANDALONE_SOURCES[0]!} onOpenSource={recordOpenedSource} />
          </div>

          <div data-testid="standalone-source-list">
            <Column gap="sm">
              <SourceList sources={STANDALONE_SOURCES} onOpenSource={recordOpenedSource} />
              <div data-testid="empty-source-list">
                <SourceList sources={[]} />
              </div>
            </Column>
          </div>

          <div data-testid="italian-cited-section">
            <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
              <CitedAnswer parts={ITALIAN_CITED_PARTS} sources={ITALIAN_DUP_SOURCES} />
            </WordsProvider>
          </div>
        </Column>

        <Separator decorative />

        {/* 3. DocumentSearch: regex-safe literal query, UTF-16 offsets, Enter / Shift+Enter wrap, 44px touch spacing. */}
        <Column gap="md" data-testid="search-section">
          <Heading level={2}>Document search</Heading>
          <DocumentSearch text="€[A] 👋[a]" onMatch={recordSearchMatch} />
        </Column>

        <Separator decorative />

        {/* 4. TextDiff & RevisionReview: inline diff, copy/idle reset, accept, clone stability, undo, reject focus, revision reset & conflict alert. */}
        <Column gap="md" data-testid="revision-section">
          <Heading level={2}>Text diff and revision review</Heading>
          <div data-testid="standalone-text-diff">
            <Column gap="sm">
              <div data-testid="text-diff-changed">
                <TextDiff before={'one  two\nthree 📚'} after={'one two\nfour 📖'} />
              </div>
              <div data-testid="text-diff-unchanged">
                <TextDiff before="Same copy" after="Same copy" />
              </div>
            </Column>
          </div>
          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRevEdits((prev) => prev.map((edit) => ({ ...edit })))}
            >
              Clone edits
            </Button>
            <Button variant="outline" size="sm" onClick={() => setRevRevision('updated')}>
              Bump revision
            </Button>
            <Button variant="outline" size="sm" onClick={() => setRevOriginal('Changed')}>
              Change original
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRevOriginal(REVISION_ORIGINAL)
                setRevEdits(REVISION_EDITS)
                setRevRevision(undefined)
              }}
            >
              Reset revision
            </Button>
          </Cluster>
          <div data-testid="revision-review-wrap">
            <RevisionReview
              original={revOriginal}
              edits={revEdits}
              revision={revRevision}
              onChange={recordRevisionChange}
            />
          </div>
        </Column>

        <Separator decorative />

        {/* 5. ExtractionField & ExtractionReview: confidence/corrected SwapLabel stability, verify gating JSON copy, edit invalidation & duplicate ids. */}
        <Column gap="md" data-testid="extraction-section">
          <Heading level={2}>Extraction review</Heading>
          <div data-testid="standalone-extraction-field">
            <ExtractionField
              field={STANDALONE_EXTRACTION_FIELD}
              value={standaloneFieldVal}
              onValueChange={setStandaloneFieldVal}
            />
          </div>
          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={duplicateExtraction}
              onClick={() => setDuplicateExtraction((v) => !v)}
            >
              Toggle duplicate fields
            </Button>
          </Cluster>
          <div data-testid="extraction-review-wrap">
            <ExtractionReview
              fields={duplicateExtraction ? DUPLICATE_EXTRACTION_FIELDS : EXTRACTION_FIELDS}
              onChange={(values) => {
                const count = Object.values(values).filter((item) => item.verified && item.value.trim()).length
                setExtractionCount(count)
              }}
            />
          </div>
        </Column>

        <Separator decorative />

        {/* 6. RedactionPreview & RedactionReview: zero raw PII leak in preview, email/phone/custom term toggling & masked copy. */}
        <Column gap="md" data-testid="redaction-section">
          <Heading level={2}>Redaction preview and review</Heading>
          <div data-testid="standalone-redaction-preview">
            <RedactionPreview text="Send to dana@example.org" />
          </div>
          <div data-testid="redaction-review-wrap">
            <RedactionReview value={redactionDraft} onValueChange={setRedactionDraft} />
          </div>
        </Column>
      </Column>
    </div>
  )
}
