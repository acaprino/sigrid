// One streamed agent answer through every state: words arriving in a bounded window, stopped and continued from the
// exact word, failed with its reason and retried from there, or finished with copy, regenerate and token/time facts —
// plus steer and queued chips sent while it writes and quiet bend dividers where a steer changed course.
// Uses Sigrid's own tokens, controls (`Button`, `Badge`, `Kbd`, `Tooltip`, `CopyButton`), icons across all packs,
// contrast-solved `ownColorAttrs` for optional agent tints, and English/Italian words. Motion follows live data and
// gestures via the motion registry (`--motion-t-note`, `--motion-t-chip`, `--motion-t-live`; Dismiss leaves through
// Motion's presence in the chunk, `row-exit`) with no blur, no gradients and no looping animations: everything renders
// clearly with motion off or reduced.
'use client'

import * as React from 'react'
import { Icon } from '../icons'
import { holdsFocus, moves, useMotionState } from '../internal/motion'
import { MOTION_TIMES } from '../internal/motion-registry'
import { ownColorAttrs } from '../internal/own-color'
import {
  RESPONSE_CHIP_LIMIT,
  agentMarkCells,
  computeWordWindowStart,
  extractCompletedSentences,
  formatStreamMeta,
  parseStreamItems,
  visibleStreamText,
  type ResponseAgent,
  type ResponseBend,
  type ResponseSteer,
  type ResponseSteerKind,
  type ResponseStreamMeta,
  type ResponseStreamStatus,
  type StreamItem,
  type StreamWordToken,
} from '../internal/response-stream-model'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Badge } from '../primitives/badge'
import { Button, QUIET_ICON } from '../primitives/button'
import { Kbd } from '../primitives/kbd'
import { Tooltip } from '../primitives/tooltip'
import { useLocale, useWords, type Words } from '../words'
import { CopyButton } from '../components/copy-button'

export type {
  ResponseAgent,
  ResponseBend,
  ResponseSteer,
  ResponseSteerKind,
  ResponseStreamMeta,
  ResponseStreamStatus,
}

export type ResponseStreamProps = {
  /** The answer so far: keep appending while it streams. A trailing half word waits until whole; triple-backtick fences become code blocks. */
  text: string
  /** Which state the answer is in: the footer, caret, status label and agent pixel mark follow it. */
  status: ResponseStreamStatus
  /** What went wrong, in one sentence: shown under the partial text when `status` is `'failed'`. */
  error?: string | undefined
  /** Messages sent while it writes (`steer` bends now; `queued` waits as the next turn). The first queued chip reads Next; more than three fold behind «+ n more». */
  steer?: readonly ResponseSteer[] | undefined
  /** Character offsets in `text` where a steer bent the answer: draws a quiet dashed divider at each reached offset. */
  bends?: readonly ResponseBend[] | undefined
  /** Who answers: the 3x3 pixel mark is derived deterministically from `id`, with optional `color` from Sigrid hues or `#rrggbb`. Defaults to Assistant. */
  agent?: ResponseAgent | undefined
  /** Elapsed time (`ms`) and output `tokens` shown in tabular figures in the `done` footer. */
  meta?: ResponseStreamMeta | undefined
  /** Called by the Stop button and by Escape while streaming. */
  onStop?: (() => void) | undefined
  /** Called by Continue in the `stopped` footer: keep appending to the same `text`. */
  onContinue?: (() => void) | undefined
  /** Called by Retry in the `failed` footer: pick up from the text so far. */
  onRetry?: (() => void) | undefined
  /** Called once a stopped answer has faded out after pressing Dismiss. */
  onDismiss?: (() => void) | undefined
  /** Called by the remove button on a steer or queued chip. */
  onRemoveSteer?: ((id: string) => void) | undefined
  /** Called after Copy in the `done` footer puts `text` on the clipboard. */
  onCopy?: ((text: string) => void) | undefined
  /** Called by Regenerate in the `done` footer: the button renders only when supplied. */
  onRegenerate?: (() => void) | undefined
  /** Escape stops a streaming answer unless focus is in a text field or overlay. Default `true`. */
  escToStop?: boolean | undefined
  /** Word/chip entrances and live mark pulse follow motion preferences. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

const OPEN_MODAL_SELECTOR =
  '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [data-slot="command-palette"][data-state="open"], dialog[open]'

function isEditableOrOverlayTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return (
    target.closest(
      '[role="textbox"], [contenteditable="true"], [role="menu"], [role="listbox"], [role="combobox"], [role="dialog"], [role="alertdialog"]',
    ) !== null
  )
}

function hasOpenModalOverlay(): boolean {
  return typeof document !== 'undefined' && document.querySelector(OPEN_MODAL_SELECTOR) !== null
}

export function ResponseStreamChips({
  chips,
  expanded,
  onToggleExpanded,
  onSteerNow,
  onRemoveSteer,
  animated,
  words,
  steeringWords,
  className,
}: {
  chips: readonly ResponseSteer[]
  expanded: boolean
  onToggleExpanded: () => void
  onSteerNow?: ((chip: ResponseSteer) => void) | undefined
  onRemoveSteer?: ((id: string) => void) | undefined
  animated?: boolean | undefined
  words: Words['responseStream']
  steeringWords?: Words['steering'] | undefined
  className?: string | undefined
}) {
  if (chips.length === 0) return null
  const firstQueuedId = chips.find((chip) => chip.kind === 'queued')?.id
  const hiddenCount = Math.max(0, chips.length - RESPONSE_CHIP_LIMIT)
  const visible = expanded && hiddenCount > 0 ? chips : chips.slice(0, RESPONSE_CHIP_LIMIT)

  return (
    <div data-slot="response-stream-chips-wrap" className={cn('mb-3 flex min-w-0 flex-col items-start gap-1', className)}>
      <ul data-slot="response-stream-chips" role="list" aria-label={words.chipsLabel} className="grid w-full min-w-0 gap-1">
        {visible.map((chip) => {
          const isSteer = chip.kind === 'steer'
          const badgeText = isSteer ? words.steerBadge : chip.id === firstQueuedId ? words.nextBadge : words.queuedBadge
          return (
            <li
              key={chip.id}
              data-slot="response-stream-chip"
              data-kind={chip.kind}
              className="flex min-h-(--control-xs) min-w-0 items-center gap-2 rounded-md bg-raised ps-2 pe-1 shadow-xs pointer-coarse:min-h-11"
            >
              <span data-slot="response-stream-chip-icon" aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center text-ink-mute">
                <Icon name={isSteer ? 'forward' : 'clock'} className={cn('size-3.5', isSteer && 'rtl:-scale-x-100')} />
              </span>
              <Badge variant="secondary" tone={isSteer ? 'spot' : undefined}>
                {badgeText}
              </Badge>
              <span data-slot="response-stream-chip-text" dir="auto" title={chip.text} className="min-w-0 flex-1 truncate text-xs text-ink-soft">
                {chip.text}
              </span>
              {!isSteer && onSteerNow && steeringWords ? (
                <Button
                  data-slot="response-stream-chip-now"
                  variant="ghost"
                  size="xs"
                  animated={animated}
                  aria-label={steeringWords.nowOf(chip.text)}
                  onClick={() => onSteerNow(chip)}
                >
                  {steeringWords.now}
                </Button>
              ) : null}
              {onRemoveSteer ? (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  animated={animated}
                  aria-label={words.removeChip(chip.text)}
                  className={cn(QUIET_ICON, 'shrink-0')}
                  onClick={() => onRemoveSteer(chip.id)}
                >
                  <Icon name="close" />
                </Button>
              ) : null}
            </li>
          )
        })}
      </ul>
      {hiddenCount > 0 ? (
        <Button
          data-slot="response-stream-more"
          variant="ghost"
          size="xs"
          animated={animated}
          aria-expanded={expanded}
          className="text-2xs text-ink-mute hover:text-ink"
          onClick={onToggleExpanded}
        >
          {expanded ? words.fewerChips : words.moreChips(hiddenCount)}
        </Button>
      ) : null}
    </div>
  )
}

function ResponseStreamBody({
  items,
  status,
  error,
  caret,
  motionAllowed,
  initialOffset,
  stillCut,
  windowStart,
  animated,
  words,
  codeLabel,
}: {
  items: readonly StreamItem[]
  status: ResponseStreamStatus
  error?: string | undefined
  caret: React.ReactNode
  motionAllowed: boolean
  initialOffset: number
  /** The «Stopped» line was already there when the answer was drawn afresh with the chunk: it does not rise again. */
  stillCut: boolean
  windowStart: number
  animated?: boolean | undefined
  words: Words['responseStream']
  codeLabel: string
}) {
  const streaming = status === 'streaming'
  const hasVisibleContent = items.length > 0

  let lastParagraphIndex = -1
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i]!
    if (item.kind === 'block' && item.block.kind === 'p') {
      lastParagraphIndex = i
      break
    }
  }
  const trailingBlockIsParagraph = lastParagraphIndex === items.length - 1 && lastParagraphIndex !== -1

  return (
    <div data-slot="response-stream-body" className="mt-2 grid min-w-0 gap-3 ps-6">
      {!hasVisibleContent && streaming ? (
        <p data-slot="response-stream-wait" className="text-sm text-ink-mute">
          <span>{words.waiting}</span>
          {caret}
        </p>
      ) : null}

      {items.map((item, itemIndex) => {
        if (item.kind === 'bend') {
          const label = words.steered(item.text)
          return (
            <div
              key={item.key}
              data-slot="response-stream-bend"
              role="separator"
              aria-label={words.bendLabel(item.text)}
              className="flex min-w-0 items-center gap-2 text-2xs text-ink-mute"
            >
              <Icon name="forward" aria-hidden="true" className="size-3.5 shrink-0 rtl:-scale-x-100" />
              <span title={item.text} className="min-w-0 truncate">
                {label}
              </span>
            </div>
          )
        }

        const { block } = item
        if (block.kind === 'code') {
          const isNewCode = motionAllowed && block.startOffset >= initialOffset
          return (
            <div
              key={`code-${block.startOffset}`}
              data-slot="response-stream-code"
              data-new={isNewCode ? '' : undefined}
              {...(block.lang ? { 'data-lang': block.lang } : {})}
              className="min-w-0 rounded-md bg-paper-2"
            >
              <div className="flex min-h-(--control-sm) items-center justify-between gap-2 ps-3 pe-1 pt-1">
                <span data-slot="response-stream-lang" className="min-w-0 truncate font-mono text-2xs text-ink-mute">
                  {block.lang}
                </span>
                <CopyButton value={block.text} size="icon-xs" animated={animated} />
              </div>
              <pre
                tabIndex={0}
                aria-label={block.lang || codeLabel}
                className={cn('overflow-x-auto overscroll-x-contain px-3 pt-1 pb-3 font-mono text-xs leading-relaxed text-ink', FOCUS_RING_INSET)}
              >
                <code>{block.text}</code>
              </pre>
            </div>
          )
        }

        let staticPrefix = ''
        const tailTokens: StreamWordToken[] = []
        for (const token of block.tokens) {
          if (motionAllowed && token.offset >= windowStart && /\S/.test(token.text)) {
            tailTokens.push(token)
          } else if (tailTokens.length === 0) {
            staticPrefix += token.text
          } else {
            tailTokens.push(token)
          }
        }

        const showCaretHere = streaming && trailingBlockIsParagraph && itemIndex === lastParagraphIndex

        return (
          <p
            key={`p-${block.startOffset}`}
            data-slot="response-stream-p"
            dir="auto"
            className="text-sm text-ink whitespace-pre-wrap wrap-anywhere"
          >
            {staticPrefix}
            {tailTokens.map((token) =>
              /\S/.test(token.text) ? (
                <span key={token.offset} data-slot="response-stream-word">
                  {token.text}
                </span>
              ) : (
                <React.Fragment key={token.offset}>{token.text}</React.Fragment>
              ),
            )}
            {showCaretHere ? caret : null}
          </p>
        )
      })}

      {streaming && hasVisibleContent && !trailingBlockIsParagraph ? (
        <p data-slot="response-stream-p" className="text-sm text-ink">
          {caret}
        </p>
      ) : null}

      {status === 'stopped' ? (
        <div data-slot="response-stream-cut" data-still={stillCut || undefined} aria-hidden="true" className="flex min-w-0 items-center gap-2 text-2xs text-ink-mute">
          <span>{words.stopped}</span>
        </div>
      ) : null}

      {status === 'failed' && error ? (
        <p data-slot="response-stream-fail" className="text-2xs leading-normal text-ink-soft wrap-anywhere">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function ResponseStreamFooter({
  footerRef,
  status,
  text,
  metaText,
  escToStop,
  escapeKeyLabel,
  leaving,
  animated,
  words,
  onStop,
  onContinue,
  onDismiss,
  onRetry,
  onCopy,
  onRegenerate,
}: {
  footerRef: React.RefObject<HTMLElement | null>
  status: ResponseStreamStatus
  text: string
  metaText: string
  escToStop: boolean
  escapeKeyLabel: string
  leaving: boolean
  animated?: boolean | undefined
  words: Words['responseStream']
  onStop?: (() => void) | undefined
  onContinue?: (() => void) | undefined
  onDismiss?: (() => void) | undefined
  onRetry?: (() => void) | undefined
  onCopy?: ((text: string) => void) | undefined
  onRegenerate?: (() => void) | undefined
}) {
  const showFooter =
    (status === 'streaming' && onStop !== undefined) ||
    (status === 'stopped' && (onContinue !== undefined || onDismiss !== undefined)) ||
    status === 'failed' ||
    status === 'done'
  if (!showFooter) return null

  return (
    <footer ref={footerRef} data-slot="response-stream-foot" className="mt-3 flex min-h-(--control-sm) min-w-0 flex-wrap items-center gap-2 ps-6">
      {status === 'streaming' && onStop ? (
        <Button variant="outline" size="xs" animated={animated} onClick={onStop}>
          <Icon name="stop" />
          {words.stop}
          {escToStop ? <Kbd>{escapeKeyLabel}</Kbd> : null}
        </Button>
      ) : null}

      {status === 'stopped' ? (
        <>
          {onContinue ? (
            <Button variant="outline" size="xs" animated={animated} onClick={onContinue}>
              <Icon name="play" />
              {words.continue}
            </Button>
          ) : null}
          {onDismiss ? (
            <Button variant="ghost" size="xs" animated={animated} disabled={leaving} onClick={onDismiss}>
              <Icon name="close" />
              {words.dismiss}
            </Button>
          ) : null}
        </>
      ) : null}

      {status === 'failed' ? (
        <>
          <Badge tone="danger">{words.failed}</Badge>
          {onRetry ? (
            <Button variant="outline" size="xs" animated={animated} onClick={onRetry}>
              <Icon name="refresh" />
              {words.retry}
            </Button>
          ) : null}
        </>
      ) : null}

      {status === 'done' ? (
        <>
          <CopyButton value={text} label={words.copy} onCopied={onCopy} className={QUIET_ICON} animated={animated} />
          {onRegenerate ? (
            <Tooltip label={words.regenerate} side="bottom" animated={animated}>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={words.regenerate}
                className={QUIET_ICON}
                animated={animated}
                onClick={onRegenerate}
              >
                <Icon name="refresh" />
              </Button>
            </Tooltip>
          ) : null}
          {metaText ? (
            <span data-slot="response-stream-meta" className="ms-2 font-numeric text-2xs whitespace-nowrap text-ink-mute tabular-nums">
              {metaText}
            </span>
          ) : null}
        </>
      ) : null}
    </footer>
  )
}

/** One agent answer across streaming, stopped, failed and done states, with steer/queued chips and bend dividers. */
function ResponseStream({
  text,
  status,
  error,
  steer,
  bends,
  agent,
  meta,
  onStop,
  onContinue,
  onRetry,
  onDismiss,
  onRemoveSteer,
  onCopy,
  onRegenerate,
  escToStop = true,
  animated,
  className,
}: ResponseStreamProps) {
  const allWords = useWords()
  const words = allWords.responseStream
  const locale = useLocale()
  const { allowed: motionAllowed, motion } = useMotionState(animated)

  const agentId = agent?.id || 'assistant'
  const agentName = agent?.name || allWords.chat.assistant
  const markCells = React.useMemo(() => agentMarkCells(agentId), [agentId])
  const agentColorAttrs = React.useMemo(() => ownColorAttrs(agent?.color), [agent?.color])
  const visibleText = React.useMemo(() => visibleStreamText(text, status), [text, status])

  // Track baseline offset purely in an effect so already-present text never flashes on mount and resets cleanly on regenerate.
  const [initialOffset, setInitialOffset] = React.useState(() => visibleText.length)
  const prevVisibleLen = React.useRef(visibleText.length)
  React.useLayoutEffect(() => {
    if (visibleText.length < prevVisibleLen.current) {
      setInitialOffset((current) => Math.min(current, visibleText.length))
    }
    prevVisibleLen.current = visibleText.length
  }, [visibleText.length])

  // Dismissed with motion, the answer leaves through Motion's presence (`leaveUp`) and `onDismiss` runs once it is gone;
  // a new status gives it back. The chunk is taken while it stays and the focus is not inside: an answer drawn before it
  // arrived is drawn again in Motion's element, with the words and the «Stopped» line there kept still.
  const [article, setArticle] = React.useState<HTMLElement | null>(null)
  const [kit, setKit] = React.useState(motion)
  const [leaving, setLeaving] = React.useState(false)
  const [stillCut, setStillCut] = React.useState(false)
  if (leaving && status !== 'stopped') setLeaving(false)
  if (stillCut && status !== 'stopped') setStillCut(false)
  if (kit !== motion && !leaving && !(motion && holdsFocus(article))) {
    setKit(motion)
    setInitialOffset(visibleText.length)
    setStillCut(status === 'stopped')
  }

  // First-paint guard for chip entrances so chips present at mount (or drawn again with the chunk) do not enter.
  const [shown, setShown] = React.useState<unknown>(false)
  React.useEffect(() => setShown(kit), [kit])

  // Live-data diagonal wave step on the 3x3 pixel mark: advances strictly as words arrive while streaming (no idle loop).
  const [markStep, setMarkStep] = React.useState(0)
  const lastMarkPulseRef = React.useRef(0)
  const prevTextLenForPulse = React.useRef(text.length)
  React.useEffect(() => {
    if (status !== 'streaming' || !motionAllowed) {
      prevTextLenForPulse.current = text.length
      return
    }
    if (text.length > prevTextLenForPulse.current) {
      const now = Date.now()
      if (now - lastMarkPulseRef.current >= MOTION_TIMES.faster) {
        lastMarkPulseRef.current = now
        setMarkStep((step) => (step + 1) % 5)
      }
    }
    prevTextLenForPulse.current = text.length
  }, [text.length, status, motionAllowed])

  // Expand/collapse toggle when more than RESPONSE_CHIP_LIMIT (3) steer/queued chips are present.
  const [chipsExpanded, setChipsExpanded] = React.useState(false)
  const chips = steer ?? []
  React.useEffect(() => {
    if (chips.length <= RESPONSE_CHIP_LIMIT && chipsExpanded) setChipsExpanded(false)
  }, [chips.length, chipsExpanded])

  const handleDismiss = () => {
    if (kit && moves('row-exit')) setLeaving(true)
    else onDismiss?.()
  }

  // Keep keyboard focus inside the footer only when a footer action (or Esc while focused in footer) triggered the status change.
  const footerRef = React.useRef<HTMLElement>(null)
  const footerActedRef = React.useRef(false)
  const prevStatusForFocus = React.useRef(status)
  React.useLayoutEffect(() => {
    if (prevStatusForFocus.current === status) return
    prevStatusForFocus.current = status
    if (!footerActedRef.current) return
    footerActedRef.current = false
    const nextButton = footerRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    nextButton?.focus()
  }, [status])

  const triggerStop = onStop
    ? () => {
        if (status !== 'streaming') return
        footerActedRef.current = true
        onStop()
      }
    : undefined

  const triggerContinue = onContinue
    ? () => {
        footerActedRef.current = true
        onContinue()
      }
    : undefined

  const triggerRetry = onRetry
    ? () => {
        footerActedRef.current = true
        onRetry()
      }
    : undefined

  // Escape stops a streaming answer unless focus is in an input/overlay or an open modal overlay owns Escape.
  React.useEffect(() => {
    if (!escToStop || status !== 'streaming' || !onStop) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      if (isEditableOrOverlayTarget(event.target) || hasOpenModalOverlay()) return
      event.preventDefault()
      if (footerRef.current?.contains(document.activeElement)) {
        footerActedRef.current = true
      }
      onStop()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [escToStop, status, onStop])

  // Announce status transitions once, and re-announce if an error detail arrives after entering `failed`.
  const [statusAnnouncement, setStatusAnnouncement] = React.useState('')
  const prevStatusKey = React.useRef<string | null>(null)
  React.useEffect(() => {
    const statusKey = status === 'failed' ? `failed:${error ?? ''}` : status
    const first = prevStatusKey.current === null
    if (prevStatusKey.current === statusKey) return
    prevStatusKey.current = statusKey
    if (first && status !== 'streaming') return
    if (status === 'streaming') setStatusAnnouncement(words.announceWriting)
    else if (status === 'stopped') setStatusAnnouncement(words.announceStopped)
    else if (status === 'failed') setStatusAnnouncement(words.announceFailed(error))
    else setStatusAnnouncement(words.announceDone)
  }, [status, error, words])

  // Announce completed prose sentences politely without repeating prior sentences or speaking word by word.
  const [sentenceAnnouncement, setSentenceAnnouncement] = React.useState('')
  const announcedSentenceCount = React.useRef<number | null>(null)
  const prevTextLenForSr = React.useRef(visibleText.length)
  React.useEffect(() => {
    const reset = visibleText.length < prevTextLenForSr.current
    prevTextLenForSr.current = visibleText.length
    const completed = extractCompletedSentences(visibleText, status !== 'streaming', bends)
    if (announcedSentenceCount.current === null) {
      announcedSentenceCount.current = completed.length
      return
    }
    if (reset) {
      announcedSentenceCount.current = 0
      setSentenceAnnouncement('')
    }
    if (completed.length > announcedSentenceCount.current) {
      const fresh = completed.slice(announcedSentenceCount.current).join(' ')
      announcedSentenceCount.current = completed.length
      setSentenceAnnouncement(fresh)
    }
  }, [visibleText, status, bends])

  const { items, windowStart } = React.useMemo(() => {
    const parsed = parseStreamItems(visibleText, bends)
    return { items: parsed, windowStart: computeWordWindowStart(parsed, initialOffset) }
  }, [visibleText, bends, initialOffset])

  const metaText = React.useMemo(() => formatStreamMeta(meta, words.tokens, locale), [meta, words.tokens, locale])
  const streaming = status === 'streaming'
  const caret = streaming ? <span data-slot="response-stream-caret" aria-hidden="true" {...agentColorAttrs} /> : null

  const Article = (kit?.m.article ?? 'article') as 'article'
  const answer = (gone: boolean) => (
    <Article
      ref={setArticle}
      data-slot="response-stream"
      data-status={status}
      data-animated={motionAllowed ? '' : undefined}
      data-entering={motionAllowed && shown === kit ? '' : undefined}
      aria-label={words.answerOf(agentName)}
      aria-busy={streaming || undefined}
      className={cn('flex w-full min-w-0 flex-col', className)}
      {...(kit?.leaveUp('row-exit') as React.HTMLAttributes<HTMLElement>)}
    >
      <ResponseStreamChips
        chips={chips}
        expanded={chipsExpanded}
        onToggleExpanded={() => setChipsExpanded((open) => !open)}
        onRemoveSteer={onRemoveSteer}
        animated={animated}
        words={words}
      />

      <header data-slot="response-stream-head" className="flex min-w-0 items-center gap-2">
        <span data-slot="response-stream-mark" data-busy={streaming ? '' : undefined} aria-hidden="true" {...agentColorAttrs}>
          {markCells.map((lit, index) => {
            const diag = Math.floor(index / 3) + (index % 3)
            const dimmed = streaming && motionAllowed && lit && diag === markStep
            return <i key={index} data-on={lit ? '' : undefined} data-dim={dimmed ? '' : undefined} />
          })}
        </span>
        <span data-slot="response-stream-name" dir="auto" title={agentName} className="min-w-0 truncate text-sm font-medium text-ink">
          {agentName}
        </span>
        {streaming ? (
          <span data-slot="response-stream-state" className="shrink-0 text-2xs text-ink-mute">
            {words.writing}
          </span>
        ) : null}
      </header>

      <ResponseStreamBody
        items={items}
        status={status}
        error={error}
        caret={caret}
        motionAllowed={motionAllowed}
        initialOffset={initialOffset}
        stillCut={stillCut}
        windowStart={windowStart}
        animated={animated}
        words={words}
        codeLabel={allWords.code.label}
      />

      <ResponseStreamFooter
        footerRef={footerRef}
        status={status}
        text={text}
        metaText={metaText}
        escToStop={escToStop}
        escapeKeyLabel={allWords.keys.escape}
        leaving={gone}
        animated={animated}
        words={words}
        onStop={triggerStop}
        onContinue={triggerContinue}
        onDismiss={onDismiss ? handleDismiss : undefined}
        onRetry={triggerRetry}
        onCopy={onCopy}
        onRegenerate={onRegenerate}
      />

      <span data-slot="response-stream-sr-text" aria-live="polite" className="sr-only">
        {sentenceAnnouncement}
      </span>
      <span data-slot="response-stream-sr-status" role="status" className="sr-only">
        {statusAnnouncement}
      </span>
    </Article>
  )
  if (!kit) return answer(false)
  return <kit.Presence onExitComplete={onDismiss}>{leaving ? null : <kit.Leaving key="answer">{answer}</kit.Leaving>}</kit.Presence>
}

export { ResponseStream }
