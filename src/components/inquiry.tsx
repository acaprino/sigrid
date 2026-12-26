// An inline human-in-the-loop question inside a conversation (`Inquiry`): an agent pauses mid-turn to ask the person
// an open-ended question (free text, with optional quick-fill suggestions) or a structured choice (single or multiple,
// compacting >5 single choices into `Select` and optionally offering an «Other…» text input) before resuming its loop.
// Built exclusively from Sigrid's existing controls (`Input`, `Textarea`, `RadioGroup`, `Checkbox`, `Select`,
// `Suggestions`, `Button`) and matching `PermissionRequest`'s surface and settled-receipt choreography:
// - while asking (`decision` absent): one raised card (`bg-raised p-4 shadow-xs`, R4), with `outline` Continue and
//   `ghost` Skip so the screen's single solid button stays `PromptInput`'s (R3);
// - once answered or skipped (`decision` present): one quiet recessed line (`bg-paper-2 p-3`) announced via
//   `role="status"`, with optional «Change» (`onChange`) and automatic keyboard focus recovery (`FOCUS_TARGET`).
import * as React from "react"
import { Icon, type IconName } from "../icons"
import { useDecision, useDecisionAnnouncement, type AnswerHandler } from "../internal/use-decision"
import { FOCUS_TARGET } from "../internal/focus-target"
import { useDecisionStageMorph, useMotionState } from "../internal/motion"
import { cn } from "../lib/utils"
import { Button } from "../primitives/button"
import { Checkbox } from "../primitives/checkbox"
import { Input } from "../primitives/input"
import { RadioGroup, RadioGroupItem } from "../primitives/radio-group"
import { Select } from "../primitives/select"
import { Textarea } from "../primitives/textarea"
import { useWords } from "../words"
import { Suggestions, type Suggestion } from "./suggestions"

const CUSTOM_CHOICE_VALUE = "__sigrid_custom__"
const INLINE_CHOICE_CAP = 5

/** One structured option offered by a choice `Inquiry`. */
export type InquiryOption = {
  value: string
  label: string
  /** Short secondary context shown beside or under the label. */
  description?: string | undefined
}

/** Structured payload emitted when the person submits an `Inquiry`. */
export type InquiryAnswer =
  | { readonly kind: "text"; readonly text: string }
  | {
      readonly kind: "choice"
      readonly values: readonly string[]
      readonly labels: readonly string[]
      readonly customText?: string | undefined
    }

/** Settled receipt shown in place of the form once an `Inquiry` has been answered or skipped. */
export type InquiryDecision = {
  readonly answered: boolean
  readonly text: string
}

export type InquiryProps = {
  /** The question asked by the agent. */
  question: string
  /** Optional background context explaining why the agent needs this input. */
  context?: string | undefined
  /** Leading semantic icon. `'help'` by default. */
  icon?: IconName | undefined
  /** Structured options. Omit (or pass empty) for an open-ended free-text inquiry. */
  options?: readonly InquiryOption[] | undefined
  /** Allow picking more than one option when `options` are provided. */
  multiple?: boolean | undefined
  /** Controlled selected option values for a choice inquiry (persisting draft selections across visits). */
  selected?: readonly string[] | undefined
  /** Initial selected option values for an uncontrolled choice inquiry. */
  defaultSelected?: readonly string[] | undefined
  onSelectedChange?: ((selected: string[]) => void) | undefined
  /** Offer an «Other…» choice that reveals a free-text input. */
  allowCustom?: boolean | undefined
  /** Custom label for the «Other…» option. */
  customLabel?: string | undefined
  /** Placeholder for the «Other…» free-text input. */
  customPlaceholder?: string | undefined
  /** Controlled text for the «Other…» custom input. */
  customValue?: string | undefined
  /** Initial text for an uncontrolled «Other…» custom input. */
  defaultCustomValue?: string | undefined
  onCustomValueChange?: ((value: string) => void) | undefined
  /** Controlled text value for a free-text inquiry. */
  value?: string | undefined
  /** Initial text value for an uncontrolled free-text inquiry. */
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  /** Placeholder for a free-text inquiry. */
  placeholder?: string | undefined
  /** Use a growing multi-line `Textarea` (Ctrl/Cmd+Enter submits) instead of a single-line `Input` (Enter submits). */
  multiline?: boolean | undefined
  /** Quick-fill suggestion chips above a free-text input: clicking one fills and focuses the field. */
  suggestions?: readonly (string | Suggestion)[] | undefined
  /** Called with the structured answer on submit. Omit for a read-only question. */
  onSubmit?: AnswerHandler<[answer: InquiryAnswer]> | undefined
  /** Optional handler allowing the person to skip the question without answering. */
  onSkip?: AnswerHandler<[]> | undefined
  /** Override the submit button label («Continue» by default). */
  submitLabel?: string | undefined
  /** Override the skip button label («Skip» by default). */
  skipLabel?: string | undefined
  /** True while the app is sending the answer to resume the agent loop. */
  busy?: boolean | undefined
  /** Once answered or skipped, collapses the card into a single settled status row. */
  decision?: InquiryDecision | null | undefined
  /** Re-open or revise a settled answer («Change»). Absent: no button. */
  onChange?: (() => void) | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

/** Formats an `InquiryAnswer` as a human-readable summary string for a settled `InquiryDecision`. */
export function formatInquiryAnswer(answer: InquiryAnswer): string {
  if (answer.kind === "text") return answer.text
  return answer.labels.join(", ")
}

/** Inline human-in-the-loop question card for open-ended text or single/multiple-choice agent inquiries. */
function Inquiry({
  question,
  context,
  icon = "help",
  options,
  multiple = false,
  selected: controlledSelected,
  defaultSelected,
  onSelectedChange,
  allowCustom = false,
  customLabel,
  customPlaceholder,
  customValue,
  defaultCustomValue = "",
  onCustomValueChange,
  value,
  defaultValue = "",
  onValueChange,
  placeholder,
  multiline = false,
  suggestions,
  onSubmit,
  onSkip,
  submitLabel,
  skipLabel,
  busy: sending = false,
  decision,
  onChange,
  animated,
  className,
}: InquiryProps) {
  const allWords = useWords()
  const words = allWords.chat
  const answer = useDecision(Boolean(decision), allWords.decisionInbox.answerFailed)
  const summary = decision?.text || (decision && !decision.answered ? words.inquirySkipped : '')
  const local = useDecisionAnnouncement(question, summary || answer.problem)
  const live = local === null ? null : <span aria-live="polite" aria-atomic="true" className="sr-only">{local}</span>
  const busy = sending || Boolean(answer.pending)
  const { allowed: motionAllowed, motion } = useMotionState(animated)
  const id = React.useId()
  const card = React.useRef<HTMLElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const markRef = React.useRef<HTMLSpanElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const customInputRef = React.useRef<HTMLInputElement>(null)

  const [ownText, setOwnText] = React.useState(defaultValue)
  const text = value ?? ownText
  const setText = (next: string) => {
    if (value === undefined) setOwnText(next)
    onValueChange?.(next)
  }

  const isChoice = options !== undefined && options.length > 0
  const [ownSelected, setOwnSelected] = React.useState<readonly string[]>(() => defaultSelected ?? [])
  const selected = controlledSelected ?? ownSelected
  const updateSelected = (next: string[]) => {
    if (busy) return
    if (controlledSelected === undefined) setOwnSelected(next)
    onSelectedChange?.(next)
  }

  const [ownCustomText, setOwnCustomText] = React.useState(defaultCustomValue)
  const customText = customValue ?? ownCustomText
  const updateCustomText = (next: string) => {
    if (customValue === undefined) setOwnCustomText(next)
    onCustomValueChange?.(next)
  }

  // Keep focus anchored on the card when settling, and focus the first interactive control when reopened via Change.
  const decided = Boolean(decision)
  useDecisionStageMorph(card, stageRef, markRef, decided, motion)
  const wasDecided = React.useRef(decided)
  React.useEffect(() => {
    if (wasDecided.current === decided) return
    wasDecided.current = decided
    const root = card.current
    const doc = root?.ownerDocument
    if (!root || !doc) return
    if (!decided) {
      const target =
        inputRef.current ??
        textareaRef.current ??
        root.querySelector<HTMLElement>('input:not([type="hidden"]):not(:disabled), [role="combobox"]:not([aria-disabled="true"]), button:not(:disabled)') ??
        root
      target.focus({ preventScroll: true })
      return
    }
    if (doc.activeElement === null || doc.activeElement === doc.body) {
      root.focus({ preventScroll: true })
    }
  }, [decided])

  const otherText = customLabel ?? words.inquiryOther
  const { allOptions, customToken } = React.useMemo(() => {
    const seen = new Set<string>()
    const allOptions: InquiryOption[] = []
    for (const option of options ?? []) {
      if (seen.has(option.value)) continue
      seen.add(option.value)
      allOptions.push(option)
    }
    let customToken = CUSTOM_CHOICE_VALUE
    while (seen.has(customToken)) customToken += "_"
    if (allowCustom) allOptions.push({ value: customToken, label: otherText })
    return { allOptions, customToken }
  }, [allowCustom, options, otherText])

  const trimmedCustom = customText.trim()
  const trimmedText = text.trim()

  const validOptionValues = React.useMemo(() => {
    const allowed = new Set(allOptions.map((item) => item.value))
    const valid = [...new Set(selected)].filter((value) => allowed.has(value))
    return multiple ? valid : valid.slice(0, 1)
  }, [allOptions, multiple, selected])

  const customSelected = allowCustom && validOptionValues.includes(customToken)
  const disabled = !onSubmit
  const canSubmit = !disabled && (
    isChoice
      ? validOptionValues.length > 0 && (!customSelected || trimmedCustom !== "")
      : trimmedText !== ""
  )

  const handleSubmit = () => {
    if (busy || !canSubmit || !onSubmit) return
    if (!isChoice) {
      answer.submit("submit", () => onSubmit({ kind: "text", text: trimmedText }))
      return
    }
    const chosenValues: string[] = []
    const chosenLabels: string[] = []
    for (const option of allOptions) {
      if (option.value !== customToken && validOptionValues.includes(option.value)) {
        chosenValues.push(option.value)
        chosenLabels.push(option.label)
      }
    }
    if (customSelected && trimmedCustom !== "") {
      chosenValues.push(trimmedCustom)
      chosenLabels.push(trimmedCustom)
    }
    answer.submit("submit", () => onSubmit({
      kind: "choice",
      values: chosenValues,
      labels: chosenLabels,
      customText: customSelected ? trimmedCustom : undefined,
    }))
  }

  const suggestionItems = React.useMemo<readonly Suggestion[]>(() => {
    if (!suggestions || suggestions.length === 0) return []
    return suggestions.map((item, idx) =>
      typeof item === "string" ? { id: `s-${idx}-${item}`, label: item } : item,
    )
  }, [suggestions])

  if (decision) {
    return (
      <article
        ref={card}
        tabIndex={-1}
        aria-labelledby={`${id}-question`}
        data-slot="inquiry"
        data-animated={motionAllowed ? "" : undefined}
        data-state={decision.answered ? "answered" : "skipped"}
        className={cn("flex min-w-0 flex-col rounded-lg bg-paper-2 p-3", FOCUS_TARGET, className)}
      >
        {live}
        <div ref={stageRef} data-slot="inquiry-decided" className="flex min-h-(--control-sm) items-center gap-2">
          <span ref={markRef} data-slot="inquiry-mark" aria-hidden="true" className="inline-flex shrink-0 text-ink-mute">
            <Icon name={decision.answered ? "check" : "minus"} className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p id={`${id}-question`} className="truncate text-sm text-ink-soft">
              {question}
            </p>
            <p role="status" aria-live="off" data-slot="inquiry-decision" className="text-xs text-ink-mute wrap-anywhere">
              {summary}
            </p>
          </div>
          {onChange === undefined ? null : (
            <Button variant="ghost" size="sm" aria-describedby={`${id}-question`} animated={animated} onClick={onChange}>
              {allWords.permission.change}
            </Button>
          )}
        </div>
      </article>
    )
  }

  return (
    <article
      ref={card}
      tabIndex={-1}
      aria-labelledby={`${id}-question`}
      aria-describedby={context ? `${id}-context` : undefined}
      data-slot="inquiry"
      data-animated={motionAllowed ? "" : undefined}
      aria-busy={busy || undefined}
      onClickCapture={busy ? (event) => { event.preventDefault(); event.stopPropagation() } : undefined}
      onKeyDownCapture={busy ? (event) => {
        if (event.key !== "Tab" && event.key !== "Escape") { event.preventDefault(); event.stopPropagation() }
      } : undefined}
      data-kind={isChoice ? "choice" : "text"}
      data-state="asking"
      className={cn("flex min-w-0 flex-col rounded-lg bg-raised p-4 shadow-xs", FOCUS_TARGET, className)}
    >
      {live}
      <div ref={stageRef} data-slot="inquiry-asking" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-start gap-2">
        <Icon name={icon} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-mute" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p id={`${id}-question`} data-slot="inquiry-question" className="text-sm font-semibold text-ink wrap-anywhere">
            {question}
          </p>
          {context ? (
            <p id={`${id}-context`} data-slot="inquiry-context" className="text-sm text-ink-soft wrap-anywhere">
              {context}
            </p>
          ) : null}
        </div>
      </div>

      {isChoice ? (
        <div data-slot="inquiry-choices" className="flex min-w-0 flex-col gap-2">
          {multiple ? (
            <div role="group" aria-labelledby={`${id}-question`} className="flex min-w-0 flex-col gap-2">
              {allOptions.map((option) => {
                const checked = validOptionValues.includes(option.value)
                return (
                  <Checkbox
                    key={option.value}
                    aria-label={option.description ? `${option.label} — ${option.description}` : option.label}
                    checked={checked}
                    disabled={disabled}
                    animated={animated}
                    onCheckedChange={(next) => {
                      const on = next === true
                      const updated = on
                        ? [...selected.filter((v) => v !== option.value), option.value]
                        : selected.filter((v) => v !== option.value)
                      updateSelected(updated)
                      if (on && option.value === customToken) {
                        queueMicrotask(() => customInputRef.current?.focus())
                      }
                    }}
                    label={
                      option.description ? (
                        <span className="block">
                          <span className="block font-medium text-ink">{option.label}</span>
                          <span className="block text-xs text-ink-mute">{option.description}</span>
                        </span>
                      ) : (
                        option.label
                      )
                    }
                  />
                )
              })}
            </div>
          ) : allOptions.length > INLINE_CHOICE_CAP ? (
            <Select
              aria-label={question}
              aria-describedby={context ? `${id}-context` : undefined}
              options={allOptions}
              value={validOptionValues[0] ?? ""}
              onValueChange={(next) => {
                updateSelected([next])
                if (next === customToken) {
                  queueMicrotask(() => customInputRef.current?.focus())
                }
              }}
              placeholder={words.inquiryChoose}
              disabled={disabled}
              animated={animated}
            />
          ) : (
            <RadioGroup
              aria-labelledby={`${id}-question`}
              aria-describedby={context ? `${id}-context` : undefined}
              value={validOptionValues[0] ?? ""}
              onValueChange={(next) => {
                updateSelected([next])
                if (next === customToken) {
                  queueMicrotask(() => customInputRef.current?.focus())
                }
              }}
              disabled={disabled}
              className="flex min-w-0 flex-col gap-2"
            >
              {allOptions.map((option) => (
                <RadioGroupItem key={option.value} value={option.value}>
                  {option.description ? (
                    <span className="block">
                      <span className="block font-medium text-ink">{option.label}</span>
                      <span className="block text-xs font-normal text-ink-mute">{option.description}</span>
                    </span>
                  ) : (
                    option.label
                  )}
                </RadioGroupItem>
              ))}
            </RadioGroup>
          )}

          {customSelected ? (
            <Input
              ref={customInputRef}
              data-slot="inquiry-custom-input"
              aria-label={otherText}
              value={customText}
              disabled={disabled}
              readOnly={busy}
              placeholder={customPlaceholder ?? words.inquiryOtherPlaceholder}
              onChange={(event) => updateCustomText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return
                event.preventDefault()
                if (!event.repeat) handleSubmit()
              }}
            />
          ) : null}
        </div>
      ) : (
        <div data-slot="inquiry-field" className="flex min-w-0 flex-col gap-2">
          {suggestionItems.length > 0 ? (
            <Suggestions
              items={suggestionItems}
              disabled={disabled}
              animated={animated}
              onSelect={(item) => {
                setText(item.label)
                if (multiline) textareaRef.current?.focus()
                else inputRef.current?.focus()
              }}
            />
          ) : null}
          {multiline ? (
            <Textarea
              ref={textareaRef}
              data-slot="inquiry-input"
              aria-labelledby={`${id}-question`}
              aria-describedby={context ? `${id}-context` : undefined}
              value={text}
              disabled={disabled}
              readOnly={busy}
              placeholder={placeholder ?? words.inquiryPlaceholder}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.nativeEvent.isComposing || event.keyCode === 229) return
                event.preventDefault()
                if (!event.repeat) handleSubmit()
              }}
            />
          ) : (
            <Input
              ref={inputRef}
              data-slot="inquiry-input"
              aria-labelledby={`${id}-question`}
              aria-describedby={context ? `${id}-context` : undefined}
              value={text}
              disabled={disabled}
              readOnly={busy}
              placeholder={placeholder ?? words.inquiryPlaceholder}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return
                event.preventDefault()
                if (!event.repeat) handleSubmit()
              }}
            />
          )}
        </div>
      )}

      {answer.problem && <p className="text-sm text-destructive wrap-anywhere">{answer.problem}</p>}
      <div data-slot="inquiry-actions" className="flex flex-wrap items-center gap-2">
        <Button
          data-slot="inquiry-submit"
          variant="outline"
          size="sm"
          aria-describedby={`${id}-question`}
          loading={busy}
          disabled={!canSubmit}
          animated={animated}
          onClick={handleSubmit}
        >
          {submitLabel ?? words.inquirySubmit}
        </Button>
        {onSkip ? (
          <Button
            data-slot="inquiry-skip"
            variant="ghost"
            size="sm"
            aria-describedby={`${id}-question`}
            loading={busy}
            animated={animated}
            onClick={() => answer.submit("skip", onSkip)}
          >
            {skipLabel ?? words.inquirySkip}
          </Button>
        ) : null}
      </div>
      </div>
    </article>
  )
}

export { Inquiry }
