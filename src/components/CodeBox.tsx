// A read-only box for code snippets with lazy Lezer syntax highlighting (using the same grammars and semantic palette
// as `CodeView`), a quiet header (title/file name, language label, or multi-file tabs), an always-visible `CopyButton`,
// optional line numbers, highlighted lines, diff lines (`+`/`-` in `success`/`destructive` or automatic unified diff),
// soft-wrap toggle, and expandable height capping (`maxHeight` with «Show all» / «Show less»).
// Exported from `@acaprino/sigrid/code` so apps that display no code never pull Lezer/CodeMirror into their bundle.
import * as React from 'react'
import { CopyButton } from './copy-button'
import { Icon } from '../icons'
import {
  highlightDiffLines,
  normalizeCode,
  syntaxClassFor,
  useHighlightedLines,
  type DiffLineKind,
  type HighlightedLine,
} from '../internal/code-highlight'
import { isDiffLanguage, resolveCodeLanguage, type CodeLanguageId } from '../internal/code-languages'
import { useMotionAllowed } from '../internal/motion'
import { useReveal } from '../internal/reveal'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Tabs, TabsList, TabsTrigger } from '../primitives/tabs'
import { DEFAULT_WORDS, useWords } from '../words'

/** Language id, short alias (`ts`, `js`, `py`, `rs`, `md`), `'diff'`, or any display label string. */
export type CodeBoxLanguage = CodeLanguageId | 'diff' | (string & {})

/** One file or snippet tab inside a multi-tab `CodeBox`. */
export type CodeBoxItem = {
  /** Stable identifier for the tab (used by `activeTab`, `defaultTab`, and `onTabChange`). */
  readonly id: string
  /** Tab label shown in the header (e.g. `src/App.tsx`, `TypeScript`, `npm`). */
  readonly label: string
  /** Source code text displayed in this tab and copied by `CopyButton`. */
  readonly code: string
  /** File name or path used to infer the language when `language` is omitted. */
  readonly fileName?: string | undefined
  /** Explicit language id, short alias, `'diff'`, or display label. */
  readonly language?: CodeBoxLanguage | undefined
  /** 1-based displayed line numbers emphasized with the selection tint and logical-start accent stripe. */
  readonly highlightLines?: readonly number[] | undefined
  /** 1-based displayed line numbers marked as added (`+`, `success` tone). */
  readonly addedLines?: readonly number[] | undefined
  /** 1-based displayed line numbers marked as removed (`-`, `destructive` tone). */
  readonly removedLines?: readonly number[] | undefined
  /** First line number displayed when `lineNumbers` is on. Defaults to `1`. */
  readonly startLine?: number | undefined
  /** Default wrap behavior for this tab when `wrap` is uncontrolled and the user has not toggled wrapping. */
  readonly wrap?: boolean | undefined
}

export type CodeBoxProps = {
  /** Source text for a single-snippet box. Ignored when `items` is non-empty. */
  code?: string | undefined
  /** Language id, alias (`ts`, `py`, `rs`, `diff`), or display name. Inferred from `fileName` when omitted. */
  language?: CodeBoxLanguage | undefined
  /** File name or path shown in the header (unless `title` is set) and used for language detection. */
  fileName?: string | undefined
  /** Custom heading shown at the start of the header bar instead of `fileName`. */
  title?: React.ReactNode
  /** Multiple files or snippets switched via accessible tabs in the header. */
  items?: readonly CodeBoxItem[] | undefined
  /** Controlled active tab id when `items` is given. Falls back to `items[0]` if the id is not present. */
  activeTab?: string | undefined
  /** Initial active tab id when uncontrolled (`items[0].id` by default). */
  defaultTab?: string | undefined
  /** Called when the user selects another tab in `items`. */
  onTabChange?: ((id: string) => void) | undefined
  /** Accessible name of the tab list when `items` is given (`words.code.files` by default). */
  tabsLabel?: string | undefined
  /** Show right-aligned `tabular-nums` line numbers (non-selectable). Defaults to `false`. */
  lineNumbers?: boolean | undefined
  /** First line number shown when `lineNumbers` is on. Defaults to `1`. */
  startLine?: number | undefined
  /** 1-based displayed line numbers highlighted with a calm selection tint and accent stripe. */
  highlightLines?: readonly number[] | undefined
  /** 1-based displayed line numbers marked as added (`+`, `success` tone). */
  addedLines?: readonly number[] | undefined
  /** 1-based displayed line numbers marked as removed (`-`, `destructive` tone). */
  removedLines?: readonly number[] | undefined
  /** Controlled wrap state: wraps long lines at the width of the box instead of scrolling sideways. */
  wrap?: boolean | undefined
  /** Initial wrap state when `wrap` is uncontrolled. Defaults to `false`. */
  defaultWrap?: boolean | undefined
  /** Called when the user toggles wrapping via `wrapToggle`. */
  onWrapChange?: ((wrap: boolean) => void) | undefined
  /** Show a quiet Wrap toggle button in the header (`aria-pressed`). Defaults to `false`. */
  wrapToggle?: boolean | undefined
  /** Show `CopyButton` in the header. Defaults to `true`. */
  copyable?: boolean | undefined
  /** Custom accessible label for `CopyButton`. */
  copyLabel?: string | undefined
  /** Called after the active code is copied to the clipboard. */
  onCopied?: ((value: string) => void) | undefined
  /** Maximum height of the code body in pixels before capping with a «Show all» / «Show less» footer button. */
  maxHeight?: number | undefined
  /** Controlled expanded state when `maxHeight` caps the box. */
  expanded?: boolean | undefined
  /** Initial expanded state when `maxHeight` is set. Defaults to `false`. */
  defaultExpanded?: boolean | undefined
  /** Called when the user expands or collapses a height-capped box. */
  onExpandedChange?: ((expanded: boolean) => void) | undefined
  /** Optional quiet actions rendered in the header before `CopyButton`. */
  actions?: React.ReactNode
  /** Show secondary actions on hover and keyboard focus. Touch devices keep them visible. */
  contextualActions?: boolean | undefined
  /** Follows motion preferences (`MotionProvider` when omitted). */
  animated?: boolean | undefined
  /** Accessible name of the scrollable code region (`title`, `fileName`, or `words.code.label` by default). */
  'aria-label'?: string | undefined
  className?: string | undefined
}

type ActiveSnippet = {
  readonly id: string
  readonly code: string
  readonly fileName?: string | undefined
  readonly language?: CodeBoxLanguage | undefined
  readonly highlightLines?: readonly number[] | undefined
  readonly addedLines?: readonly number[] | undefined
  readonly removedLines?: readonly number[] | undefined
  readonly startLine: number
  readonly wrap?: boolean | undefined
  readonly label?: string | undefined
}

type LineState = DiffLineKind | 'highlight'

const LINE_STATE_CLASS: Record<LineState, string> = {
  highlight: 'border-accent-mark bg-selected',
  added: 'border-success bg-success-soft',
  removed: 'border-destructive bg-destructive-soft',
}

/** Width token on the 4px grid for right-aligned line numbers, scaled by the highest displayed line number. */
function gutterWidthClass(maxLine: number): string {
  const digits = String(Math.max(1, maxLine)).length
  if (digits <= 2) return 'w-6'
  if (digits === 3) return 'w-8'
  if (digits === 4) return 'w-10'
  return 'w-12'
}

/** Measures the code element's natural height so `maxHeight` toggles only when content meaningfully overflows. */
function useNaturalHeight(ref: React.RefObject<HTMLElement | null>, enabled: boolean, key: string): number {
  const [height, setHeight] = React.useState(0)
  React.useLayoutEffect(() => {
    if (!enabled) {
      setHeight(0)
      return
    }
    const node = ref.current
    if (!node) return
    const measure = () => setHeight(node.scrollHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, enabled, key])
  return height
}

type CodeLinesProps = {
  readonly lines: readonly HighlightedLine[]
  readonly startLine?: number
  readonly lineNumbers?: boolean
  readonly showDiffGutter?: boolean
  readonly diffNumbers?: Pick<ReturnType<typeof highlightDiffLines>, 'numbers' | 'maxLine'>
  readonly diffMarks: ReadonlyMap<number, DiffLineKind> | null
  readonly highlightSet?: ReadonlySet<number>
  readonly addedSet?: ReadonlySet<number>
  readonly removedSet?: ReadonlySet<number>
  readonly wrapped: boolean
  readonly addedWord: string
  readonly removedWord: string
}

export function CodeLines({
  lines,
  startLine = 1,
  lineNumbers,
  showDiffGutter,
  diffNumbers,
  diffMarks,
  highlightSet,
  addedSet,
  removedSet,
  wrapped,
  addedWord,
  removedWord,
}: CodeLinesProps) {
  const widthClass = gutterWidthClass(diffNumbers?.maxLine ?? (startLine + lines.length - 1))
  return (
    <>
      {lines.map((spans, index) => {
        const lineNumber = startLine + index
        const change = diffNumbers?.numbers.get(index)
        const state: LineState | undefined =
          removedSet?.has(lineNumber) || diffMarks?.get(index) === 'removed'
            ? 'removed'
            : addedSet?.has(lineNumber) || diffMarks?.get(index) === 'added'
              ? 'added'
              : highlightSet?.has(lineNumber)
                ? 'highlight'
                : undefined
        const diffSign = state === 'added' ? '+' : state === 'removed' ? '-' : ''
        return (
          <span
            key={lineNumber}
            data-slot="code-box-line"
            data-line={lineNumber}
            data-line-state={state}
            className={cn(
              'flex min-w-full items-baseline border-s-2 pe-3',
              lineNumbers || showDiffGutter || diffNumbers ? 'ps-2' : 'ps-3',
              state ? LINE_STATE_CLASS[state] : 'border-transparent',
            )}
          >
            {diffNumbers ? (
              <span aria-hidden="true" data-selectable="false" className="me-3 flex shrink-0 gap-2 text-end text-2xs tabular-nums text-ink-mute select-none">
                <span data-slot="diff-before" className={cn('min-w-max', widthClass)}>{change?.before}</span>
                <span data-slot="diff-after" className={cn('min-w-max', widthClass)}>{change?.after}</span>
              </span>
            ) : null}
            {lineNumbers ? (
              <span
                aria-hidden="true"
                data-slot="code-box-gutter"
                data-selectable="false"
                className={cn(
                  'me-3 inline-block shrink-0 select-none text-end font-mono text-2xs tabular-nums text-ink-mute',
                  widthClass,
                )}
              >
                {lineNumber}
              </span>
            ) : null}
            {showDiffGutter ? (
              <span
                aria-hidden="true"
                data-slot="code-box-diff-sign"
                data-selectable="false"
                className={cn(
                  'me-2 inline-block w-3 shrink-0 select-none text-center font-mono text-xs font-medium',
                  state === 'added' ? 'text-success' : state === 'removed' ? 'text-destructive' : 'text-ink-mute',
                )}
              >
                {diffSign}
              </span>
            ) : null}
            {state === 'added' ? <span data-selectable="false" className="sr-only select-none">{`${addedWord}: `}</span> : null}
            {state === 'removed' ? <span data-selectable="false" className="sr-only select-none">{`${removedWord}: `}</span> : null}
            <span
              data-slot="code-box-text"
              className={cn(
                'min-h-5 min-w-0 flex-1',
                wrapped ? 'whitespace-pre-wrap wrap-anywhere' : 'whitespace-pre',
              )}
            >
              {spans.length > 0
                ? spans.map((span, spanIdx) => {
                    const cls = syntaxClassFor(span.kind)
                    return cls ? (
                      <span key={spanIdx} data-token={span.kind} className={cls}>
                        {span.text}
                      </span>
                    ) : (
                      <React.Fragment key={spanIdx}>{span.text}</React.Fragment>
                    )
                  })
                : '\n'}
            </span>
          </span>
        )
      })}
    </>
  )
}

function resolveActiveSnippet(props: CodeBoxProps, activeTabId: string): ActiveSnippet {
  const { items, code = '', fileName, language, highlightLines, addedLines, removedLines, startLine = 1, wrap } = props
  if (items && items.length > 0) {
    const found = items.find((item) => item.id === activeTabId) ?? items[0]!
    return {
      id: found.id,
      code: found.code,
      fileName: found.fileName,
      language: found.language,
      highlightLines: found.highlightLines,
      addedLines: found.addedLines,
      removedLines: found.removedLines,
      startLine: found.startLine ?? startLine,
      wrap: found.wrap,
      label: found.label,
    }
  }
  return { id: 'single', code, fileName, language, highlightLines, addedLines, removedLines, startLine, wrap }
}

/** Read-only code snippet box with Lezer syntax highlighting, tabs, line numbers, highlights, diff marks, wrap and expand. */
function CodeBox(props: CodeBoxProps) {
  const {
    items,
    activeTab,
    defaultTab,
    onTabChange,
    tabsLabel,
    title,
    lineNumbers = false,
    wrap,
    defaultWrap = false,
    onWrapChange,
    wrapToggle = false,
    copyable = true,
    copyLabel,
    onCopied,
    maxHeight,
    expanded,
    defaultExpanded = false,
    onExpandedChange,
    actions,
    contextualActions,
    animated,
    'aria-label': ariaLabel,
    className,
  } = props

  const words = useWords().code
  const fallbackWords = DEFAULT_WORDS.code
  const hasTabs = Boolean(items && items.length > 0)
  const baseId = React.useId()

  // Active tab state (controlled or uncontrolled), always clamped to an existing item id.
  const firstTabId = items?.[0]?.id ?? ''
  const [innerTab, setInnerTab] = React.useState(defaultTab ?? firstTabId)
  const requestedTabId = activeTab ?? innerTab
  const currentTabId = items?.some((item) => item.id === requestedTabId) ? requestedTabId : firstTabId
  const handleTabChange = (next: string) => {
    if (activeTab === undefined) setInnerTab(next)
    onTabChange?.(next)
  }

  const active = resolveActiveSnippet(props, currentTabId)

  // Wrap state: `wrap` is controlled; otherwise user toggle > per-tab `item.wrap` > `defaultWrap`.
  const [innerWrap, setInnerWrap] = React.useState<boolean | undefined>(undefined)
  const wrapped = wrap ?? innerWrap ?? active.wrap ?? defaultWrap
  const toggleWrap = () => {
    const next = !wrapped
    if (wrap === undefined) setInnerWrap(next)
    onWrapChange?.(next)
  }

  // Expand state for `maxHeight` capping.
  const [innerExpanded, setInnerExpanded] = React.useState(defaultExpanded)
  const isExpanded = expanded ?? innerExpanded
  const reveal = useReveal(isExpanded)
  const toggleExpanded = (event: React.MouseEvent) => {
    if (event.detail > 0) reveal.pressed()
    const next = !isExpanded
    if (expanded === undefined) setInnerExpanded(next)
    onExpandedChange?.(next)
  }

  // Normalize once for display (dropping one trailing newline); `CopyButton` copies `active.code` verbatim.
  const displayCode = normalizeCode(active.code)
  const diffMode = isDiffLanguage(active.language) || (!active.language && isDiffLanguage(active.fileName))
  const spec = diffMode
    ? null
    : (active.language ? resolveCodeLanguage(active.language) : null) ??
      (active.fileName ? resolveCodeLanguage(active.fileName) : null)
  const diffResult = React.useMemo(() => (diffMode ? highlightDiffLines(displayCode) : null), [diffMode, displayCode])
  const { lines: lezerLines, highlighted } = useHighlightedLines(displayCode, spec?.id ?? null)
  const lines = diffResult ? diffResult.lines : lezerLines
  const diffMarks = diffResult ? diffResult.marks : null

  const highlightSet = React.useMemo(() => new Set(active.highlightLines ?? []), [active.highlightLines])
  const addedSet = React.useMemo(() => new Set(active.addedLines ?? []), [active.addedLines])
  const removedSet = React.useMemo(() => new Set(active.removedLines ?? []), [active.removedLines])
  const showDiffGutter = !diffMode && (addedSet.size > 0 || removedSet.size > 0)

  // Measure natural height for `maxHeight` capping.
  const codeRef = React.useRef<HTMLElement>(null)
  const measureKey = `${active.id}:${lines.length}:${wrapped ? 1 : 0}`
  const naturalHeight = useNaturalHeight(codeRef, maxHeight !== undefined && maxHeight > 0, measureKey)
  const capped = maxHeight !== undefined && maxHeight > 0 && naturalHeight > maxHeight + 24
  const motionAllowed = useMotionAllowed(capped ? animated : false)
  const revealCap = motionAllowed && reveal.byPress

  // Header display values.
  const languageLabel = diffMode ? 'Diff' : (spec?.label ?? active.language ?? '')
  const heading = !hasTabs ? (title ?? active.fileName ?? null) : null
  const showHeader = hasTabs || Boolean(heading) || Boolean(languageLabel) || wrapToggle || Boolean(actions) || copyable
  const regionLabel =
    ariaLabel ??
    (typeof title === 'string' && title ? title : undefined) ??
    active.fileName ??
    active.label ??
    words.label

  const wrapWord = words.wrap ?? fallbackWords.wrap!
  const filesWord = tabsLabel ?? words.files ?? fallbackWords.files!
  const showAllWord = (words.showAll ?? fallbackWords.showAll!)(lines.length)
  const showLessWord = words.showLess ?? fallbackWords.showLess!
  const addedWord = words.addedLine ?? fallbackWords.addedLine!
  const removedWord = words.removedLine ?? fallbackWords.removedLine!

  const tabIds = React.useMemo(
    () => ({
      trigger: (value: string) => `${baseId}-tab-${value}`,
      content: (value: string) => `${baseId}-panel-${value}`,
    }),
    [baseId],
  )

  const body = (
    <pre
      dir="ltr"
      tabIndex={0}
      aria-label={regionLabel}
      data-slot="code-box-body"
      data-reveal={revealCap ? 'cap' : undefined}
      data-capped={capped && !isExpanded ? '' : undefined}
      data-wrap={wrapped ? '' : undefined}
      style={capped && (!isExpanded || revealCap) ? ({ '--code-box-max': isExpanded ? 'max-content' : `${maxHeight}px` } as React.CSSProperties) : undefined}
      className={cn(
        'm-0 overflow-x-auto overscroll-x-contain font-mono text-xs leading-5 text-ink',
        !showHeader && !capped && 'rounded-md',
        showHeader && !capped && 'rounded-b-md',
        !showHeader && capped && 'rounded-t-md',
        FOCUS_RING_INSET,
      )}
    >
      <code
        ref={codeRef}
        data-slot="code-box-code"
        data-selectable=""
        className={cn('block py-3', wrapped ? 'w-full min-w-0' : 'w-max min-w-full')}
      >
        <CodeLines
          lines={lines}
          startLine={active.startLine}
          lineNumbers={lineNumbers}
          showDiffGutter={showDiffGutter}
          diffMarks={diffMarks}
          highlightSet={highlightSet}
          addedSet={addedSet}
          removedSet={removedSet}
          wrapped={wrapped}
          addedWord={addedWord}
          removedWord={removedWord}
        />
      </code>
    </pre>
  )

  const box = (
    <div
      data-slot="code-box"
      data-lang={diffMode ? 'diff' : (spec?.id ?? active.language) || undefined}
      data-highlighted={highlighted || diffMode ? '' : undefined}
      className={cn('flex min-w-0 flex-col rounded-md bg-paper-2', !hasTabs && className)}
    >
      {showHeader ? (
        <div
          data-slot="code-box-header"
          className="flex min-h-9 items-center justify-between gap-2 rounded-t-md border-b border-line px-3 py-1 pointer-coarse:min-h-11"
        >
          {hasTabs && items ? (
            <TabsList aria-label={filesWord} scroll className="min-w-0 flex-1 items-center gap-1 pointer-coarse:gap-2">
              {items.map((item) => (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="h-7 min-w-0 px-2 font-mono text-xs pointer-coarse:h-9"
                >
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              {heading ? (
                <span data-slot="code-box-title" className="min-w-0 truncate font-mono text-xs font-medium text-ink-soft">
                  {heading}
                </span>
              ) : languageLabel ? (
                <span data-slot="code-box-lang" className="min-w-0 truncate font-mono text-xs text-ink-mute">
                  {languageLabel}
                </span>
              ) : null}
            </div>
          )}
          <div data-slot="code-box-actions" className="flex shrink-0 items-center gap-2">
            {!hasTabs && heading && languageLabel ? (
              <span data-slot="code-box-lang" className="font-mono text-2xs text-ink-mute">
                {languageLabel}
              </span>
            ) : null}
            {contextualActions && actions ? <span data-contextual-actions="group" className="flex items-center gap-2">{actions}</span> : actions}
            {wrapToggle ? (
              <Button
                data-slot="code-box-wrap"
                variant="ghost"
                size="xs"
                animated={animated}
                aria-pressed={wrapped}
                className={cn(wrapped && 'bg-selected text-selected-ink hover:bg-selected')}
                onClick={toggleWrap}
              >
                {wrapWord}
              </Button>
            ) : null}
            {copyable ? <CopyButton value={active.code} label={copyLabel} size="icon-xs" animated={animated} onCopied={onCopied} /> : null}
          </div>
        </div>
      ) : null}
      {hasTabs ? (
        <div
          role="tabpanel"
          id={tabIds.content(active.id)}
          aria-labelledby={tabIds.trigger(active.id)}
          data-slot="code-box-panel"
          className="min-w-0"
        >
          {body}
        </div>
      ) : (
        body
      )}
      {capped ? (
        <div data-slot="code-box-footer" className="flex items-center justify-center rounded-b-md border-t border-line px-3 py-1">
          <Button
            data-slot="code-box-toggle"
            variant="ghost"
            size="xs"
            animated={animated}
            aria-expanded={isExpanded}
            className="text-ink-soft hover:text-ink"
            onClick={toggleExpanded}
          >
            <Icon name={isExpanded ? 'chevronUp' : 'chevronDown'} />
            {isExpanded ? showLessWord : showAllWord}
          </Button>
        </div>
      ) : null}
    </div>
  )

  if (hasTabs) {
    return (
      <Tabs
        value={currentTabId}
        onValueChange={handleTabChange}
        ids={tabIds}
        animated={animated}
        className={cn('gap-0', className)}
      >
        {box}
      </Tabs>
    )
  }
  return box
}

export { CodeBox }
