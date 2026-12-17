// One dispatch path for all generated controls, including app-defined parts.
import * as React from 'react'
import type { GenerativeActionEvent, GenerativeRenderHelpers, GenResolvedElement } from '../internal/generative-lang'

type ActionRequest = Parameters<GenerativeRenderHelpers<unknown>['triggerAction']>[0]
type Confirmation = NonNullable<ActionRequest['confirm']>

/** Host-owned policy for one allowed intent. */
export type GenerativeActionRule = {
  /** Check the payload against the application's schema before asking or dispatching. */
  readonly validate?: (values: GenerativeActionEvent['values']) => boolean
  /** Require confirmation with trusted wording, regardless of the model's label or flags. */
  readonly confirm?: Confirmation
}

/** Map intent names to GenerativeActionRule entries. Missing intents are denied, including requests from custom parts. */
export type GenerativeActions = Readonly<Record<string, GenerativeActionRule>>

export type GenerativeActionOptions = {
  /** Optional allowlist. Without a map the app must filter intents in onAction. */
  readonly actions?: GenerativeActions | undefined
  /** The app must authorize the intent and values again at the host boundary. Reject to report failure. */
  readonly onAction?: ((event: GenerativeActionEvent) => void | Promise<unknown>) | undefined
}

type Pending = { event: GenerativeActionEvent; confirm: Confirmation }

function ruleFor(actions: GenerativeActions | undefined, intent: string) {
  return actions && Object.prototype.hasOwnProperty.call(actions, intent) ? actions[intent] : undefined
}

export function useGenerativeActions({ actions, onAction }: GenerativeActionOptions, ready: boolean) {
  const [pending, setPending] = React.useState<Pending | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const locked = React.useRef(false)
  const live = React.useRef(false)
  React.useLayoutEffect(() => {
    live.current = true
    return () => { live.current = false }
  }, [])

  const canTrigger = (intent: string) =>
    ready && !busy && Boolean(onAction && intent.trim()) && (!actions || Boolean(ruleFor(actions, intent)))

  // Lock synchronously, including the interval before React commits the busy state.
  const execute = async (event: GenerativeActionEvent, confirm?: Confirmation) => {
    if (!live.current || locked.current || !canTrigger(event.intent) || !onAction) return
    const rule = ruleFor(actions, event.intent)
    locked.current = true
    setFailed(false)
    try {
      if (rule?.validate && rule.validate(event.values) !== true) {
        setFailed(true)
        setPending(null)
        return
      }
      const question = rule?.confirm ?? confirm
      if (question && !event.confirmed) {
        setPending({ event, confirm: question })
        return
      }
      const result = onAction(event)
      if (result && typeof result.then === 'function') {
        setBusy(true)
        await result
      }
    } catch {
      if (live.current) setFailed(true)
    } finally {
      locked.current = false
      if (live.current) {
        setBusy(false)
        if (event.confirmed) setPending(null)
      }
    }
  }

  const dispatch = (element: GenResolvedElement, request: ActionRequest) => {
    if (pending) return
    void execute({
      intent: request.intent,
      values: request.values ?? {},
      part: element.part,
      nodeId: element.id,
    }, request.confirm)
  }

  const close = () => { if (!locked.current) setPending(null) }
  const confirm = () => {
    if (!pending) return
    const rule = ruleFor(actions, pending.event.intent)
    const required = rule?.confirm
    if (!canTrigger(pending.event.intent) || (required && (
      required.title !== pending.confirm.title || required.description !== pending.confirm.description ||
      required.confirmLabel !== pending.confirm.confirmLabel || required.destructive !== pending.confirm.destructive
    ))) {
      close()
      return
    }
    void execute({ ...pending.event, confirmed: true })
  }
  return { busy, failed, pending, canTrigger, dispatch, confirm, close }
}
