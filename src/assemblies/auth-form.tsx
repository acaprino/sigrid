// The form a person signs in or signs up with, the same in every app, in three forms: `signIn` (an address and a
// password), `signUp` (the same, and a name when the app asks for one) and `link` (an address alone: the app sends a
// link that opens the account, and the form then says to look in the inbox).
// It asks for as little as it can: every field more costs people who would have signed up; what else the app needs
// is asked after, when they are in (a `Wizard`).
// Above the fields, when the app offers them, the accounts kept elsewhere («Continue with Acme»), each with its logo;
// then the word «or», then the fields. One solid button (R3): the form's own. The way to the other form, and to a
// forgotten password, are links under it. Signing up, the least length of the password is said under its field from the start.
// What is wrong is said under the field it is about, when the form is sent, and the focus goes to the first such
// field; a failure the server reports (`error`) is a note above the fields. While the app works (`busy`) the button
// waits in its place and the fields are read-only, so the focus stays where it was. When the form changes under the
// focus (a forgotten password, the link sent) its title takes it. The form knows no server: it gives the app what was written and the app answers.
import * as React from 'react'
import { useMergedRef } from '../lib/refs'
import { FOCUS_TARGET } from '../internal/focus-target'
import { watchHeading } from '../internal/typography'
import { cn } from '../lib/utils'
import { useWords } from '../words'
import { isEmailAddress } from '../internal/email'
import { Icon, type IconName } from '../icons'
import { Button } from '../primitives/button'
import { Input } from '../primitives/input'
import { Logo } from '../primitives/logo'
import { FormField } from '../components/form-field'
import { InputGroup, InputGroupButton } from '../components/input-group'
import { Note } from '../components/note'

/** Which form it is: signing in, signing up, or asking for a link that opens the account. */
export type AuthMode = 'signIn' | 'signUp' | 'link'

/** What the person wrote. `name` only when asked for; no `password` in the `link` form. */
export type AuthValues = { email: string; password?: string; name?: string }

/** An account kept elsewhere that the app lets a person go on with. */
export type AuthProvider = {
  id: string
  /** Its name («Acme»), said by its button («Continue with Acme»). */
  name: string
  /** The address of its logo (an SVG or a PNG the app serves). */
  logo?: string | undefined
  /** One of Sigrid's icons, drawn while the logo loads, or in its place. */
  icon?: IconName | undefined
}

/** The least characters a new password has, when the app does not say. */
export const AUTH_PASSWORD_MIN = 8

export type AuthFormProps = {
  mode: AuthMode
  /** The person asks for another form (the links under the button). Absent: no such links. */
  onModeChange?: ((mode: AuthMode) => void) | undefined
  /** The form was sent with nothing wrong in it. */
  onSubmit: (values: AuthValues, mode: AuthMode) => void
  /** The app is working on it: the button waits in its place. */
  busy?: boolean | undefined
  /** What the server answered when it refused («That address and password do not match»): a note above the fields. */
  error?: string | undefined
  /** In the `link` form, the address the link was sent to: the form then says where to look. Absent: the field. */
  sentTo?: string | undefined
  /** Signing up, also ask for a name. Pass `'optional'` when the field is not required. */
  askName?: boolean | 'optional' | undefined
  /** The accounts kept elsewhere, above the fields. */
  providers?: readonly AuthProvider[] | undefined
  onProvider?: ((id: string) => void) | undefined
  /** «Forgot your password?», under the password of the `signIn` form. Absent: no link. */
  onForgot?: (() => void) | undefined
  /** The least characters of a new password. Default 8. */
  passwordMin?: number | undefined
  /** The title of the form. Absent: the toolkit's words for its `mode`. */
  title?: string | undefined
  /** A line under the title: what signing up gives. */
  description?: string | undefined
  /** The level of the title, and of the line that says the link was sent, in the page's outline. Default 1: the form is
   * the page; 2 or lower where it sits under a heading of the page (in a dialog, a card, a step of a path). */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
  /** Optional input placeholders for name, email and password fields. */
  placeholders?: { name?: string | undefined; email?: string | undefined; password?: string | undefined } | undefined
  /** Its buttons answer the press. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

// These two buttons are as wide as the form: a long label (a provider's name, another language) takes a second line.
const FULL_WIDTH = 'h-auto min-h-(--control-md) w-full py-0.5 whitespace-normal text-balance'

type Wrong = { name?: string; email?: string; password?: string }

/** The form a person signs in or signs up with. */
function AuthForm({ mode, onModeChange, onSubmit, busy = false, error, sentTo, askName = false, providers, onProvider, onForgot, passwordMin = AUTH_PASSWORD_MIN, title, description, headingLevel = 1, placeholders, animated, className }: AuthFormProps) {
  const { auth: words, common } = useWords()
  const Title = `h${headingLevel}` as const
  const id = React.useId()
  const form = React.useRef<HTMLFormElement>(null)
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [shown, setShown] = React.useState(false)
  // What was wrong when the form was last sent; a field is cleared of it as soon as it is written in again. It belongs
  // to that form: another one opens with nothing wrong in it.
  const [wrong, setWrong] = React.useState<Wrong>({})
  const [wrongIn, setWrongIn] = React.useState(mode)
  if (wrongIn !== mode) {
    setWrongIn(mode)
    setWrong({})
  }
  const sent = mode === 'link' && sentTo !== undefined
  const view = sent ? 'sent' : mode
  const titleElement = React.useRef<HTMLHeadingElement>(null)
  const titleRef = useMergedRef<HTMLHeadingElement>(titleElement, watchHeading)
  const shownView = React.useRef(view)
  React.useEffect(() => {
    if (shownView.current === view) return
    shownView.current = view
    // The focus is on the page only when the control that had it went away with the form before.
    const element = titleElement.current
    if (element && element.ownerDocument.activeElement === element.ownerDocument.body) element.focus()
  }, [view])
  const withName = mode === 'signUp' && Boolean(askName)
  const nameRequired = askName === true
  const withPassword = mode !== 'link'
  const heading = title ?? (mode === 'signIn' ? words.signIn : mode === 'signUp' ? words.signUp : words.link)
  const action = mode === 'signIn' ? words.signIn : mode === 'signUp' ? words.signUp : words.sendLink

  const send = () => {
    if (busy) return
    const found: Wrong = {}
    if (withName && nameRequired && name.trim() === '') found.name = words.missingName
    if (!isEmailAddress(email)) found.email = words.invalidEmail
    // Signing in, any password is sent: only the server knows the right one. A new one has a least length.
    if (mode === 'signIn' && password === '') found.password = common.required ?? words.shortPassword(1)
    if (mode === 'signUp' && password.length < passwordMin) found.password = words.shortPassword(passwordMin)
    setWrong(found)
    const first = (['name', 'email', 'password'] as const).find((field) => found[field] !== undefined)
    if (first) {
      form.current?.ownerDocument.getElementById(`${id}-${first}`)?.focus()
      return
    }
    onSubmit({ email: email.trim(), ...(withPassword ? { password } : {}), ...(withName && name.trim() !== '' ? { name: name.trim() } : {}) }, mode)
  }

  const other = (to: AuthMode, question: string, link: string) => (
    <p data-slot="auth-form-other" className="text-sm text-ink-soft">
      {question}{' '}
      <Button type="button" variant="link" size="sm" className="h-auto min-w-0 p-0" onClick={() => onModeChange?.(to)}>
        {link}
      </Button>
    </p>
  )

  // What the form was first shown with never moves: only a failure or a success that arrives later does.
  const [first] = React.useState({ error, sentTo })

  if (sent) {
    return (
      <div data-slot="auth-form" data-mode={mode} className={cn('flex w-full max-w-sm min-w-0 flex-col gap-4', className)}>
        <div className="flex flex-col gap-1">
          {/* The link was sent: the end of the path, its one moment (`peak`), only when it arrives after the form. */}
          <Title ref={titleRef} tabIndex={-1} aria-describedby={`${id}-sent`} data-peak={sentTo !== first.sentTo ? '' : undefined} className={cn('self-start type-heading text-ink', FOCUS_TARGET)}>{words.sentTitle}</Title>
          <p id={`${id}-sent`} className="text-sm text-ink-soft wrap-anywhere">{words.sentText(sentTo)}</p>
        </div>
        {onModeChange ? (
          <Button type="button" variant="outline" animated={animated} className="self-start" onClick={() => onModeChange('link')}>
            {words.another}
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <form
      ref={form}
      data-slot="auth-form"
      data-mode={mode}
      aria-labelledby={`${id}-title`}
      noValidate
      className={cn('flex w-full max-w-sm min-w-0 flex-col gap-4', className)}
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      <div className="flex flex-col gap-1">
        <Title ref={titleRef} id={`${id}-title`} tabIndex={-1} className={cn('type-heading text-ink', FOCUS_TARGET)}>
          {heading}
        </Title>
        {description ? <p className="text-sm text-ink-mute">{description}</p> : null}
      </div>
      {providers && providers.length > 0 ? (
        <>
          <div data-slot="auth-form-providers" className="flex flex-col gap-2">
            {providers.map((provider) => (
              <Button key={provider.id} type="button" variant="outline" disabled={busy} animated={animated} className={FULL_WIDTH} onClick={() => onProvider?.(provider.id)}>
                {provider.logo !== undefined ? <Logo src={provider.logo} icon={provider.icon} decorative /> : provider.icon !== undefined ? <Icon name={provider.icon} /> : null}
                {words.continueWith(provider.name)}
              </Button>
            ))}
          </div>
          <div data-slot="auth-form-or" className="flex items-center gap-3 text-xs text-ink-mute">
            <span aria-hidden="true" className="h-px flex-1 bg-line" />
            {words.or}
            <span aria-hidden="true" className="h-px flex-1 bg-line" />
          </div>
        </>
      ) : null}
      {/* A failure that arrives after the form was shown is a refusal: its note swings once (`reject`). */}
      {error ? <Note key={error} tone="error" title={error} {...(error !== first.error ? { 'data-reject': '' } : {})} /> : null}
      {withName ? (
        <FormField id={`${id}-name`} label={words.name} error={wrong.name} required={nameRequired}>
          <Input value={name} placeholder={placeholders?.name} autoComplete="name" readOnly={busy} onChange={(event) => { setName(event.target.value); setWrong((now) => ({ ...now, name: undefined })) }} />
        </FormField>
      ) : null}
      <FormField id={`${id}-email`} label={words.email} error={wrong.email} required>
        <Input type="email" inputMode="email" value={email} placeholder={placeholders?.email} autoComplete="email" readOnly={busy} onChange={(event) => { setEmail(event.target.value); setWrong((now) => ({ ...now, email: undefined })) }} />
      </FormField>
      {withPassword ? (
        <div className="flex flex-col gap-2">
          <FormField id={`${id}-password`} label={words.password} help={mode === 'signUp' ? words.shortPassword(passwordMin) : undefined} error={wrong.password} required>
            <InputGroup
              type={shown ? 'text' : 'password'}
              value={password}
              placeholder={placeholders?.password}
              autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
              readOnly={busy}
              onChange={(event) => { setPassword(event.target.value); setWrong((now) => ({ ...now, password: undefined })) }}
              end={<InputGroupButton icon={<Icon name={shown ? 'hide' : 'show'} />} label={words.show} pressed={shown} onClick={() => setShown(!shown)} />}
            />
          </FormField>
          {mode === 'signIn' && onForgot ? (
            <Button type="button" variant="ghost" size="xs" edge="start" className="self-start" onClick={onForgot}>
              {words.forgot}
            </Button>
          ) : null}
        </div>
      ) : null}
      <Button type="submit" loading={busy} animated={animated} className={FULL_WIDTH}>
        {action}
      </Button>
      {onModeChange ? (mode === 'signUp' ? other('signIn', words.haveAccount, words.signIn) : other('signUp', words.noAccount, words.signUp)) : null}
    </form>
  )
}

export { AuthForm }
