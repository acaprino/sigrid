// A contact form with name, reply address and message. The app supplies the send action.
import * as React from 'react'
import { isEmailAddress } from '../internal/email'
import { focusInvalid } from '../internal/focus-current'
import { useInteractionBridge, type InteractionSource } from '../internal/interaction'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Heading, type HeadingProps } from '../primitives/heading'
import { Input } from '../primitives/input'
import { Text } from '../primitives/layout'
import { Textarea } from '../primitives/textarea'
import { FormField } from '../components/form-field'
import { Note } from '../components/note'
import { useWords } from '../words'

/** The trimmed values of a contact message. */
export type ContactValues = { name: string; email: string; message: string }

export type ContactFormProps = {
  /** Sends a valid message. Return false, throw or reject to let the person retry with their draft intact. */
  onSubmit: (values: ContactValues) => void | boolean | Promise<void | boolean>
  /** The form's heading. Defaults to the title in `Words.contact`. */
  title?: string | undefined
  /** A short line of context under the heading. */
  description?: string | undefined
  /** The level of the form and confirmation headings in the page outline. Defaults to 2. */
  headingLevel?: HeadingProps['level']
  /** Lets the fields and buttons respond with motion. Defaults to the motion preference. */
  animated?: boolean | undefined
  className?: string | undefined
}

type ContactField = keyof ContactValues
type InvalidFields = Partial<Record<ContactField, true>>
type Phase = 'idle' | 'sending' | 'failed' | 'sent'

function readField(data: FormData, field: ContactField): string {
  const value = data.get(field)
  return typeof value === 'string' ? value.trim() : ''
}

function isValidField(field: ContactField, value: string, emailTypeMismatch: boolean): boolean {
  return field === 'email' ? !emailTypeMismatch && isEmailAddress(value) : value.trim() !== ''
}

/** A contact form that checks the fields before sending and gives feedback in place. */
function ContactForm({ onSubmit, title, description, headingLevel, animated, className }: ContactFormProps) {
  const words = useWords().contact
  const bridge = useInteractionBridge()
  const id = React.useId()
  const form = React.useRef<HTMLFormElement>(null)
  const email = React.useRef<HTMLInputElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const inFlight = React.useRef(false)
  const activation = React.useRef<{ button: HTMLButtonElement; source: InteractionSource } | null>(null)
  const nextFocus = React.useRef<'invalid' | 'heading' | null>(null)
  const [invalid, setInvalid] = React.useState<InvalidFields>({})
  const [phase, setPhase] = React.useState<Phase>('idle')
  const busy = phase === 'sending'
  const frame = cn('flex w-full max-w-sm min-w-0 flex-col gap-4 wrap-anywhere', className)

  React.useEffect(() => {
    if (nextFocus.current === 'invalid') focusInvalid(form.current)
    if (nextFocus.current === 'heading') heading.current?.focus()
    nextFocus.current = null
  }, [invalid, phase])

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clicked = activation.current
    activation.current = null
    if (inFlight.current || phase === 'sending' || phase === 'sent') return

    const data = new FormData(event.currentTarget)
    const values: ContactValues = { name: readField(data, 'name'), email: readField(data, 'email'), message: readField(data, 'message') }
    const nextInvalid: InvalidFields = {}
    if (!values.name) nextInvalid.name = true
    if (!isValidField('email', values.email, email.current?.validity.typeMismatch ?? false)) nextInvalid.email = true
    if (!values.message) nextInvalid.message = true
    setInvalid(nextInvalid)
    if (Object.keys(nextInvalid).length > 0) {
      nextFocus.current = 'invalid'
      setPhase('idle')
      return
    }

    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const action = {
      label: words.send,
      source: clicked && clicked.button === submitter ? clicked.source : 'program' as const,
      origin: submitter?.getBoundingClientRect(),
    }
    inFlight.current = true
    setPhase('sending')
    bridge?.emit({ ...action, kind: 'start', tone: 'commit' })
    try {
      if (await onSubmit(values) !== false) {
        bridge?.emit({ ...action, kind: 'commit', tone: 'commit' })
        nextFocus.current = 'heading'
        setPhase('sent')
        return
      }
    } catch {
      // Rejections and explicit refusals use the same local feedback.
    } finally {
      inFlight.current = false
    }
    bridge?.emit({ ...action, kind: 'reject', tone: 'reject' })
    setPhase('failed')
  }

  function clearError(field: ContactField, value: string, emailTypeMismatch = false) {
    if (!invalid[field] || !isValidField(field, value, emailTypeMismatch)) return
    setInvalid((previous) => {
      const next = { ...previous }
      delete next[field]
      return next
    })
  }

  if (phase === 'sent') {
    return (
      <div data-slot="contact-form" data-state={phase} className={frame}>
        <Heading ref={heading} level={headingLevel} tabIndex={-1}>{words.sent}</Heading>
        <Button type="button" variant="outline" animated={animated} className="self-start" onClick={() => {
          nextFocus.current = 'heading'
          setPhase('idle')
        }}>
          {words.another}
        </Button>
      </div>
    )
  }

  return (
    <form ref={form} data-slot="contact-form" data-state={phase} aria-labelledby={id} method="post" noValidate className={frame} onSubmit={send}>
      <div className="flex flex-col gap-1">
        <Heading ref={heading} id={id} level={headingLevel} tabIndex={-1}>{title ?? words.title}</Heading>
        {description && <Text as="p" variant="soft">{description}</Text>}
      </div>
      <FormField label={words.name} error={invalid.name ? words.missingName : undefined} animated={animated} required>
        <Input name="name" autoComplete="name" readOnly={busy} onChange={(event) => clearError('name', event.target.value)} />
      </FormField>
      <FormField label={words.email} error={invalid.email ? words.invalidEmail : undefined} animated={animated} required>
        <Input ref={email} type="email" name="email" autoComplete="email" readOnly={busy} onChange={(event) => clearError('email', event.target.value, event.target.validity.typeMismatch)} />
      </FormField>
      <FormField label={words.message} error={invalid.message ? words.missingMessage : undefined} animated={animated} required>
        <Textarea name="message" maxRows={8} readOnly={busy} onChange={(event) => clearError('message', event.target.value)} />
      </FormField>
      <Button
        type="submit"
        loading={busy}
        loadingText={words.sending}
        animated={animated}
        onClick={(event) => {
          // The native submit event provides the submitter. The click supplies how it was activated.
          const source = !event.nativeEvent.isTrusted ? 'program' : event.detail === 0 ? 'keyboard' : 'pointer'
          activation.current = { button: event.currentTarget, source }
        }}
      >
        {words.send}
      </Button>
      {phase === 'failed' && <Note tone="error" title={words.failed} />}
    </form>
  )
}

export { ContactForm }
