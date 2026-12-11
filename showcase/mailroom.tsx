// Mailroom's sample mailbox: prioritize the inbox, read a message, reply or file it, and recover what was moved.
// The same account, folders and message list become a drawer and a reading page as the frame narrows.
import * as React from 'react'
import { RichTextField } from '../src/rich-text'
import { VirtualList } from '../src/virtual'
import { ambientFrame, colorTheme, useInteraction, type InteractionUndo, type ThemeDef } from '../src/index'
import { Avatar, Badge, Button, Cluster, Column, Dot, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Heading, Icon, Input, Kbd, ScrollArea, Select, Separator, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Spacer, Split, Text, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { ChipsInput, Disclosure, Empty, FormField, ItemGroup, ItemList, ItemRow, Prose, SearchField, type ToastItem } from '../src/components'
import { AmbientShell, ContentSplit, NavItem, Panel, SidebarGroup, StatusBar, StatusCell, ToolbarButton, ToolbarSearch, WindowControls, type AmbientPlace } from '../src/layout'
import { AttachmentMarks, CommandsProvider, KeyHints, UNDO_COMMAND, useCommand, useInteractionUndo } from '../src/assemblies'
import { Host, appKeys, type AppProps } from './hosts'
import { focusLost, focusRowAt } from './parts'

const APP_SLUG = 'mailroom'
const APP_NAME = 'Mailroom'
const DEFAULT_FRAME = ambientFrame('corporate')

/** Mailroom's own theme: its indigo, and the dark column for the sidebar in both schemes. */
// design-check-ignore-next-line color-value: Mailroom's app accent enters through the theme engine.
export const THEME: ThemeDef = { ...colorTheme({ id: APP_SLUG, label: APP_NAME, color: '#4f46e5' }), sidebar: 'scura' }

const ACCOUNTS = [
  // design-check-ignore-next-line color-value: the mailbox owner's colour for the Work account, shown as a Dot.
  { id: 'work', name: 'Work', address: 'alex@studio-example.com', color: '#297abc' },
  // design-check-ignore-next-line color-value: the mailbox owner's colour for the Personal account, shown as a Dot.
  { id: 'personal', name: 'Personal', address: 'alex.home@example.org', color: '#ee6449' },
] as const
type Account = (typeof ACCOUNTS)[number]['id']
type Folder = 'inbox' | 'todo' | 'drafts' | 'sent' | 'archive' | 'trash'

const FOLDERS: readonly { id: Folder; label: string; icon: IconName }[] = [
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'todo', label: 'To do', icon: 'tasks' },
  { id: 'drafts', label: 'Drafts', icon: 'rename' },
  { id: 'sent', label: 'Sent', icon: 'send' },
  { id: 'archive', label: 'Archive', icon: 'archive' },
  { id: 'trash', label: 'Trash', icon: 'delete' },
]
// design-check-ignore-next-line color-value: the mailbox owner's label colours, each shown as a Dot.
const LABELS = { Finance: '#f5a623', Projects: '#a35fd0', Reading: '#2f9e6e', Team: '#e5659a', Travel: '#1fa3b4' } as const
type Label = keyof typeof LABELS

const SECTIONS = [
  { id: 'priority', label: 'Needs a reply', icon: 'reply' },
  { id: 'new', label: 'Recent', icon: 'clock' },
  { id: 'seen', label: 'Earlier', icon: 'history' },
  { id: 'newsletters', label: 'Newsletters', icon: 'mail' },
] as const
type SectionId = (typeof SECTIONS)[number]['id']

type SampleFile = { name: string; title: string; paragraphs: readonly string[] }
type Mail = {
  id: string
  from: string
  address: string
  account: Account
  subject: string
  snippet: string
  body: readonly string[]
  essentials?: string
  date: string
  unread: boolean
  section: SectionId
  label?: Label
  file?: SampleFile
  folder: Folder
  recipients?: readonly string[]
  html?: string
}
const MAIL: readonly Mail[] = [
  { id: 'q4', from: 'Maria Rossi', address: 'maria.rossi@studio-example.com', account: 'work', subject: 'Can you review the Q4 budget by Thursday?', snippet: 'The travel estimate and two licences still need your sign-off.', body: ['Hi Alex,', 'Could you check the travel and software estimates in the attached budget? Nico confirmed a remote kickoff this morning, so we may only need one trip.', 'If I have your notes by Thursday, I can send the proposal to the client on Friday.', 'Thanks, Maria'], essentials: 'Reply by Thursday. Confirm whether to budget for one or two trips and approve the two new licences.', date: '09:42', unread: true, section: 'priority', label: 'Projects', file: { name: 'Q4-budget-review.txt', title: 'Q4 budget for review', paragraphs: ['Travel · €1,240 estimated for two client visits. One visit is €620. Confirm whether the kickoff will be remote.', 'Software · €720 for two annual design licences, €360 per seat.', 'Approval due Thursday. The client proposal goes out on Friday.'] }, folder: 'inbox' },
  { id: 'review', from: 'Luca Bianchi', address: 'luca.bianchi@studio-example.com', account: 'work', subject: 'Design review moved to 3 pm', snippet: 'The room was taken at two. Same link, one hour later.', body: ['The room was taken at two, so the design review moves to 3 pm. Same link, one hour later.', 'Bring the two versions of the onboarding: we choose one today.', 'Luca'], essentials: 'The design review is now at 3 pm, same link. Bring both versions of the onboarding.', date: '08:15', unread: true, section: 'new', label: 'Team', folder: 'inbox' },
  { id: 'dinner', from: 'Sofia', address: 'sofia@example.org', account: 'personal', subject: 'Dinner on Saturday?', snippet: 'Marco found a place near the river. Eight, if it suits you.', body: ['Marco found a place near the river that takes six people. Eight o\'clock, if it suits you.', 'Tell me by tomorrow and I will book.'], essentials: 'Sofia asks if you can come to dinner on Saturday at eight. She books tomorrow.', date: 'Sun', unread: true, section: 'new', folder: 'inbox' },
  { id: 'kickoff', from: 'Paolo Verdi', address: 'paolo.verdi@partner-example.com', account: 'work', subject: 'Invitation: Partnership kickoff, Tue 10:00', snippet: 'One hour, on a call. The agenda is in the invitation.', body: ['You are invited to the partnership kickoff on Tuesday at 10:00. One hour, on a call.', 'Agenda: who does what, the dates of the first release, the shared folder.'], essentials: 'Kickoff call on Tuesday at 10:00, one hour. No answer given yet.', date: 'Sun', unread: false, section: 'new', folder: 'inbox' },
  { id: 'invoice', from: 'Accounting', address: 'accounting@studio-example.com', account: 'work', subject: 'Invoice 2291 for October', snippet: 'Due on 30 November. The bank details are unchanged.', body: ['Please find the details for invoice 2291 attached. Payment is due on 30 November.'], essentials: 'Invoice 2291 for October, due on 30 November.', date: 'Fri', unread: false, section: 'seen', label: 'Finance', file: { name: 'invoice-2291.txt', title: 'Invoice 2291', paragraphs: ['October hosting and maintenance · €240.00', 'Payment due 30 November.', 'Reference: INV-2291'] }, folder: 'inbox' },
  { id: 'flight', from: 'Travel Desk', address: 'bookings@travel-example.com', account: 'work', subject: 'Your flight to Berlin is confirmed', snippet: 'Thu 3 Dec, 07:10. Check-in opens 24 hours before.', body: ['Your flight to Berlin on Thursday 3 December at 07:10 is confirmed.', 'Check-in opens 24 hours before departure. One cabin bag is included.'], essentials: 'Flight to Berlin confirmed for Thursday 3 December at 07:10.', date: 'Fri', unread: false, section: 'seen', label: 'Travel', folder: 'inbox' },
  { id: 'brief', from: 'The Weekly Brief', address: 'brief@newsletter-example.com', account: 'personal', subject: 'This week: 5 tools for focused work', snippet: 'A timer that hides the clock, and four more.', body: ['This week: five tools for focused work. A timer that hides the clock, a list that shows one thing, and three more.'], essentials: 'A newsletter: five tools for focused work.', date: 'Thu', unread: false, section: 'newsletters', label: 'Reading', folder: 'inbox' },
  { id: 'digest', from: 'Design Digest', address: 'digest@newsletter-example.com', account: 'personal', subject: 'Typography trends for 2027', snippet: 'Wider letters, fewer weights, and what it means for interfaces.', body: ['Wider letters, fewer weights, and what it means for interfaces: our yearly look at type.'], essentials: 'A newsletter: the type trends of the year.', date: 'Wed', unread: false, section: 'newsletters', folder: 'inbox' },
]
const PEOPLE: Readonly<Record<string, string>> = Object.fromEntries(MAIL.map((m) => [m.address, m.from]))

/** Years of mail put away: made from the mail above, the same at every load, so the Archive is as long as a real one. */
const MONTHS = ['Oct', 'Sep', 'Aug', 'Jul', 'Jun', 'May', 'Apr', 'Mar', 'Feb', 'Jan', 'Dec', 'Nov']
const ARCHIVE: readonly Mail[] = Array.from({ length: 5000 }, (_, i): Mail => {
  const { file: _file, label: _label, ...old } = MAIL[(i * 3 + 1) % MAIL.length]!
  return { ...old, id: `old-${i}`, date: `${28 - (i % 28)} ${MONTHS[Math.floor(i / 28) % 12]}`, unread: false, section: 'seen', folder: 'archive' }
})

type Draft = {
  id: string
  account: Account
  kind: 'new' | 'reply' | 'forward'
  to: string[]
  subject: string
  body: string
  replyTo?: string
  edited?: boolean
}
type FilableFolder = 'inbox' | 'todo' | 'archive' | 'trash'

const FILING: Record<FilableFolder, string> = {
  inbox: 'Moved to Inbox',
  todo: 'Moved to To do',
  archive: 'Message archived',
  trash: 'Moved to Trash',
}
const EMPTY_FOLDER: Record<Folder, string> = {
  inbox: 'You’re all caught up',
  todo: 'No messages to follow up',
  drafts: 'No saved drafts',
  sent: 'No sent messages yet',
  archive: 'No archived messages',
  trash: 'Trash is empty',
}
const ATTACHMENTS = [{ kind: 'file' }] as const

function accountDetails(account: Account) {
  return account === 'personal' ? ACCOUNTS[1] : ACCOUNTS[0]
}

function hasAddressError(address: string) {
  return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)
}

function displayAddress(address: string) {
  return PEOPLE[address] ?? address
}

function draftText(html: string) {
  return new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() ?? ''
}

function forwardedBody(message: Mail) {
  const quote = document.createElement('blockquote')
  const lines = [`From ${message.from} · ${message.address}`, message.subject, ...message.body]
  if (message.html) lines.push(draftText(message.html))
  for (const line of lines) {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    quote.append(paragraph)
  }
  return `<p></p>${quote.outerHTML}`
}

/** Only rich-text field formatting is carried from the editor into a sent message. */
function SentBody({ html }: { html: string }) {
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  const formatting = new Set(['p', 'strong', 'em', 'u', 'blockquote', 'ol', 'ul', 'li', 'br'])
  const render = (node: ChildNode, index: number): React.ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent
    if (!(node instanceof Element)) return null
    const children = Array.from(node.childNodes, render)
    return formatting.has(node.localName)
      ? React.createElement(node.localName, { key: index }, children.length ? children : undefined)
      : <React.Fragment key={index}>{children}</React.Fragment>
  }
  return <Prose>{Array.from(body.childNodes, render)}</Prose>
}

export function Mailroom(props: AppProps) {
  return (
    <CommandsProvider keysIn={appKeys(APP_SLUG)} palette={false}>
      <MailroomApp {...props} />
    </CommandsProvider>
  )
}

function MailroomApp({ device, host, animated, density, look }: AppProps) {
  const phone = device === 'phone'
  const [mail, setMail] = React.useState<readonly Mail[]>(() => [...MAIL, ...ARCHIVE])
  const [account, setAccount] = React.useState<Account | 'all'>('all')
  const [folder, setFolder] = React.useState<Folder>('inbox')
  const [label, setLabel] = React.useState<Label | null>(null)
  const [filter, setFilter] = React.useState('smart')
  const [openId, setOpenId] = React.useState<string | null>(phone ? null : 'q4')
  const [drafts, setDrafts] = React.useState<readonly Draft[]>([])
  const [draft, setDraft] = React.useState<Draft | null>(null)
  const [menu, setMenu] = React.useState(false)
  const [one, setOne] = React.useState(phone)
  const [text, setText] = React.useState('')
  const [searching, setSearching] = React.useState(false)
  const [attachmentOpen, setAttachmentOpen] = React.useState(false)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const lastRow = React.useRef<HTMLElement | null>(null)
  // The list's rows, and the place of a row that just left it: the focus goes to the row now there.
  const listRef = React.useRef<HTMLDivElement>(null)
  const leftAt = React.useRef<number | null>(null)
  const composeButton = React.useRef<HTMLButtonElement>(null)
  const readTitle = React.useRef<HTMLHeadingElement>(null)
  const id = React.useId()
  const interaction = useInteraction()

  const matchesAccount = (item: { account: Account }) => account === 'all' || item.account === account
  const word = text.trim().toLowerCase()
  const matchesSearch = (...parts: string[]) => !word || parts.join(' ').toLowerCase().includes(word)
  const here = mail.filter((m) => matchesAccount(m) && (label ? m.label === label && m.folder !== 'trash' : m.folder === folder))
  const opened = here.find((m) => m.id === openId)
  const isInbox = folder === 'inbox' && !label
  const reading = one && Boolean(opened)
  const shown = here.filter((m) => (
    (!isInbox || filter !== 'unread' || m.unread || m.id === openId) &&
    matchesSearch(m.from, m.address, m.subject, m.snippet, m.date, m.label ?? '', ...(m.recipients ?? []))
  ))
  const shownDrafts = drafts.filter((item) => matchesAccount(item) && matchesSearch(item.subject, ...item.to, draftText(item.body)))
  const folderLabel = label ?? FOLDERS.find((item) => item.id === folder)!.label
  const unread = mail.filter((m) => matchesAccount(m) && m.folder === 'inbox' && m.unread).length
  const draftCount = drafts.filter(matchesAccount).length

  React.useEffect(() => {
    if (reading) readTitle.current?.focus({ preventScroll: true })
  }, [reading, openId])
  // A message filed away took the focus with its row (or with the reader's Archive): it goes to the row now at its
  // place, or to New message when the list is empty, so Z still undoes.
  React.useEffect(() => {
    const at = leftAt.current
    if (at === null) return
    leftAt.current = null
    if (focusLost() && !focusRowAt(listRef.current, at)) composeButton.current?.focus({ preventScroll: true })
  })

  const dismiss = React.useCallback((notice: string) => setNotices((list) => list.filter((item) => item.id !== notice)), [])
  const say = (text: string, actions?: ToastItem['actions']) => setNotices((list) => [...list, { id: crypto.randomUUID(), text, actions }])
  useInteractionUndo({
    onOffer: ({ id, label, hint, undo }) => setNotices((list) => [...list, { id, text: label, undo: { hint: phone ? undefined : hint, onClick: undo } }]),
    onConsumed: ({ id }) => dismiss(id),
  })

  const read = (message: Mail, control?: HTMLElement) => {
    if (control) lastRow.current = control
    setOpenId(message.id)
    if (message.unread) setMail((list) => list.map((item) => (item.id === message.id ? { ...item, unread: false } : item)))
  }
  const goBack = () => {
    setOpenId(null)
    requestAnimationFrame(() => {
      const target = lastRow.current?.isConnected ? lastRow.current : composeButton.current
      target?.focus({ preventScroll: true })
    })
  }
  const go = (next: Folder, nextLabel: Label | null = null) => {
    setFolder(next)
    setLabel(nextLabel)
    setOpenId(null)
    setMenu(false)
    setText('')
    setSearching(false)
    setFilter('smart')
    lastRow.current = null
  }
  const undoFiling = (message: Mail, destination: FilableFolder): InteractionUndo => ({
    label: `${FILING[destination]}: ${message.subject}`,
    run: () => setMail((list) => list.map((item) => (
      item.id === message.id && item.folder === destination ? { ...item, folder: message.folder } : item
    ))),
  })
  // The message leaves the list and the reader closes: the next one is not opened for the person, so nothing is marked
  // read that they did not open. The focus goes to the row now at its place.
  const fileMessage = (message: Mail, destination: FilableFolder) => {
    setMail((list) => list.map((item) => (item.id === message.id ? { ...item, folder: destination } : item)))
    if (label && destination !== 'trash') return
    leftAt.current = Math.max(shown.findIndex((item) => item.id === message.id), 0)
    if (message.id === openId) setOpenId(null)
  }
  const fileFromControl = (message: Mail, destination: FilableFolder) => {
    fileMessage(message, destination)
    interaction.emit({ kind: 'commit', source: 'pointer', tone: destination === 'trash' ? 'delete' : 'commit', undo: undoFiling(message, destination) })
  }
  const markUnread = (message: Mail) => {
    setMail((list) => list.map((item) => (item.id === message.id ? { ...item, unread: true } : item)))
    if (one) goBack()
    say('Marked unread')
  }

  const write = (kind: Draft['kind'], message?: Mail) => {
    if (draft) return
    const prefix = kind === 'reply' ? 'Re: ' : 'Fwd: '
    const subject = message ? (message.subject.startsWith(prefix) ? message.subject : prefix + message.subject) : ''
    const sendingAccount = message?.account ?? (account === 'all' ? 'work' : account)
    setDraft({
      id: crypto.randomUUID(),
      account: sendingAccount,
      kind,
      to: kind === 'reply' && message ? [message.address] : [],
      subject,
      body: kind === 'forward' && message ? forwardedBody(message) : '',
      ...(kind === 'reply' && message ? { replyTo: message.id } : {}),
    })
  }
  const setDraftField = (change: Partial<Pick<Draft, 'subject' | 'body' | 'to'>>) => {
    setDraft((current) => current ? { ...current, ...change, edited: true } : current)
  }
  const hasDraftEdits = draft !== null && Boolean(
    drafts.some((item) => item.id === draft.id) || (draft.edited && (draft.to.length || draft.subject.trim() || draftText(draft.body))),
  )
  const saveDraft = () => {
    if (!draft) return
    if (hasDraftEdits) {
      setDrafts((list) => [draft, ...list.filter((item) => item.id !== draft.id)])
      say('Saved to Drafts')
    }
    setDraft(null)
  }
  const discardDraft = (item: Draft) => {
    setDrafts((list) => list.filter((draft) => draft.id !== item.id))
    setDraft(null)
  }
  const invalidReason = !draft?.to.length
    ? 'Add a recipient'
    : draft.to.some(hasAddressError)
      ? 'Correct the invalid email address'
      : !draftText(draft.body)
        ? 'Write a message'
        : undefined
  const send = () => {
    if (!draft || invalidReason) return
    const sender = accountDetails(draft.account)
    const message: Mail = {
      id: draft.id, from: 'Alex', address: sender.address, account: draft.account,
      subject: draft.subject.trim() || '(No subject)', snippet: draftText(draft.body), body: [], html: draft.body,
      recipients: draft.to, date: 'Now', unread: false, section: 'seen', folder: 'sent',
    }
    setMail((list) => [message, ...list.map((item) => (
      item.id === draft.replyTo && item.section === 'priority' ? { ...item, section: 'seen' as const } : item
    ))])
    setDrafts((list) => list.filter((item) => item.id !== draft.id))
    setDraft(null)
    say(`Sent to ${draft.to.map(displayAddress).join(', ')} in the demo`, [{
      label: 'Sent message',
      items: [{
        id: message.id,
        label: 'View message',
        onClick: () => {
          go('sent')
          setAccount(message.account)
          read(message)
        },
      }],
    }])
  }

  const canReply = Boolean(opened && !opened.recipients && !draft)
  const canArchive = Boolean(opened && opened.folder !== 'archive' && !draft)
  useCommand({ id: 'mail.compose', label: 'New message', keys: 'N', when: !draft, run: () => write('new') })
  useCommand({ id: 'mail.reply', label: 'Reply', keys: 'R', when: canReply, run: () => write('reply', opened) })
  useCommand({
    id: 'mail.archive', label: 'Archive', keys: 'E', when: canArchive,
    run: () => { if (opened) fileMessage(opened, 'archive') },
    undo: opened ? undoFiling(opened, 'archive') : undefined,
  })
  useCommand({ id: 'mail.back', label: `Back to ${folderLabel}`, keys: 'Escape', when: reading && !draft && !attachmentOpen, run: goBack })

  // Every folder holds Mailroom's split list-and-reader (`ContentSplit`), so each place keeps `measure: 'full'` and
  // `ground: 'paper'` even when an ambient defaults to a narrow card feed or prose column. Six folders also exercise
  // `AmbientShell`'s >5-place fallback (`tabs` → `sidebar` on wide frames, `Drawer` instead of `BottomTabs` on narrow).
  const places: readonly AmbientPlace[] = FOLDERS.map((item) => ({
    id: item.id,
    label: item.label,
    icon: item.icon,
    count: item.id === 'inbox' ? unread : item.id === 'drafts' && draftCount > 0 ? draftCount : undefined,
    countLabel: item.id === 'inbox' ? 'unread' : item.id === 'drafts' ? 'drafts' : undefined,
    measure: 'full',
    ground: 'paper',
  }))

  const sidebarHeader = (
    <Select
      aria-label="Account"
      size="sm"
      value={account}
      animated={animated}
      onValueChange={(next) => {
        setAccount(next === 'work' || next === 'personal' ? next : 'all')
        setOpenId(null)
        setMenu(false)
      }}
      options={[{ value: 'all', label: 'All accounts' }, ...ACCOUNTS.map((item) => ({ value: item.id, label: item.name }))]}
    />
  )

  const sidebarExtra = (
    <SidebarGroup label="Labels" icon={<Icon name="labels" />} collapsible>
      {(Object.keys(LABELS) as Label[]).map((name) => (
        <NavItem key={name} current={label === name} icon={<Dot color={LABELS[name]} />} onClick={() => go('inbox', name)}>
          {name}
        </NavItem>
      ))}
    </SidebarGroup>
  )

  const desktopTools = reading ? (
    <ToolbarButton label={`Back to ${folderLabel}`} icon={<Icon name="back" />} keepWord onClick={goBack} animated={animated}>
      {folderLabel}
    </ToolbarButton>
  ) : (
    <>
      <ToolbarSearch label="Search mail" closed={one ? 'icon' : 'field'} value={text} onValueChange={(value) => { setText(value); setOpenId(null) }} open={searching} onOpenChange={setSearching} animated={animated} />
      <ToolbarButton ref={composeButton} label="New message" shortcut="N" variant={opened || draft ? 'outline' : 'default'} icon={<Icon name="plus" />} onClick={() => write('new')} disabled={draft !== null} animated={animated}>
        Compose
      </ToolbarButton>
    </>
  )

  const statusStrip = (
    <StatusBar>
      <StatusCell>{account === 'all' ? 'All accounts' : accountDetails(account).name}</StatusCell>
      <StatusCell mono>{unread} unread{draftCount > 0 ? ` · ${draftCount} drafts` : ''}</StatusCell>
      <StatusCell end tone="success">Synced</StatusCell>
    </StatusBar>
  )

  const row = (message: Mail) => (
    <ItemRow
      key={message.id}
      title={message.subject}
      wrapTitle={one && shown.length <= 100}
      description={`${message.recipients ? message.recipients.map(displayAddress).join(', ') : message.from} · ${message.snippet}`}
      meta={message.date}
      unread={message.unread}
      current={message.id === openId}
      end={message.file ? <AttachmentMarks attachments={ATTACHMENTS} /> : undefined}
      swipe={isInbox && one ? { end: { label: 'Archive', icon: 'archive', onAction: () => fileFromControl(message, 'archive') } } : undefined}
      onClick={(event) => read(message, event.currentTarget)}
    />
  )

  const draftsVisible = folder === 'drafts'
  const empty = draftsVisible ? shownDrafts.length === 0 : shown.length === 0
  const listSubtitle = draftsVisible
    ? `${shownDrafts.length} saved`
    : isInbox && !word
      ? unread > 0 ? `${unread} unread` : `${shown.length} messages`
      : `${shown.length} messages`
  const listRows = empty ? (
    <Empty fill
      title={word ? 'No matching messages' : label ? `No messages labeled ${label}` : isInbox && filter === 'unread' ? 'No unread messages' : EMPTY_FOLDER[folder]}
      action={word ? <Button variant="outline" onClick={() => setText('')}>Clear search</Button> : undefined}
    />
  ) : draftsVisible ? (
    <Column pad="lg">
      <ItemList flush aria-label="Saved drafts">
        {shownDrafts.map((item) => (
          <ItemRow key={item.id} title={item.subject.trim() || '(No subject)'} description={item.to.length ? item.to.map(displayAddress).join(', ') : 'No recipients'} onClick={() => setDraft(item)} />
        ))}
      </ItemList>
    </Column>
  ) : isInbox && filter === 'smart' && !word ? (
    <Column gap="md" pad="lg">
      {SECTIONS.map((section) => {
        const messages = shown.filter((message) => message.section === section.id)
        return messages.length ? (
          <ItemGroup key={section.id} title={section.label} icon={<Icon name={section.icon} />} count={messages.length} collapsible={section.id === 'newsletters'} defaultOpen={section.id !== 'newsletters'} flush animated={animated}>
            <ItemList flush aria-label={section.label} animated={animated}>{messages.map(row)}</ItemList>
          </ItemGroup>
        ) : null
      })}
    </Column>
  ) : shown.length > 100 ? (
    <VirtualList key={`${folderLabel} ${word}`} aria-label={folderLabel} count={shown.length} rowKey={(index) => shown[index]!.id} estimateSize={56} fill pad="sm">
      {(index) => row(shown[index]!)}
    </VirtualList>
  ) : (
    <Column pad="lg">
      <ItemList flush aria-label={folderLabel} animated={animated}>{shown.map(row)}</ItemList>
    </Column>
  )
  // A box of no layout of its own around the rows, for the focus to find the row that takes a filed one's place.
  const listBody = <div ref={listRef} className="contents">{listRows}</div>
  const filterToggle = isInbox && !word ? (
    <ToggleGroup
      aria-label="Show"
      fill
      value={filter}
      onValueChange={(next) => { if (next) setFilter(next) }}
      animated={animated}
    >
      <ToggleGroupItem value="smart">Smart</ToggleGroupItem>
      <ToggleGroupItem value="all">All</ToggleGroupItem>
      <ToggleGroupItem value="unread">Unread</ToggleGroupItem>
    </ToggleGroup>
  ) : undefined
  const list = phone ? (
    listBody
  ) : (
    <Panel title={folderLabel} subtitle={listSubtitle} tools={filterToggle}>
      {listBody}
    </Panel>
  )

  const reader = opened ? (
    <Column key={opened.id} gap="xl" pad="xl" width="prose">
      <Column gap="md">
        <Cluster gap="sm">
          <Dot color={accountDetails(opened.account).color} />
          <Text variant="caption">{accountDetails(opened.account).name} account</Text>
          {opened.label ? <Badge variant="secondary"><Dot color={LABELS[opened.label]} />{opened.label}</Badge> : null}
        </Cluster>
        <Heading ref={readTitle} tabIndex={-1} size="page">{opened.subject}</Heading>
        <Split>
          <Cluster gap="sm" wrap={false}>
            <Avatar name={opened.from} size="sm" decorative />
            <Column gap="xs">
              <Text variant="strong">{opened.from}</Text>
              <Text variant="note" title={opened.address} truncate>{opened.recipients ? `To ${opened.recipients.map(displayAddress).join(', ')}` : opened.address}</Text>
            </Column>
          </Cluster>
          <Text variant="caption">{opened.date}</Text>
        </Split>
      </Column>
      <Separator decorative />
      <Column gap="md" data-selectable="">
        {opened.html ? <SentBody html={opened.html} /> : opened.body.map((paragraph) => (
          <Text key={paragraph} as="p">{paragraph}</Text>
        ))}
      </Column>
      {opened.file || opened.essentials ? (
        <Column gap="md">
          <Separator decorative />
          {opened.file ? (
            <ItemList flush aria-label="Attachments">
              <ItemRow title={opened.file.name} description="Open attachment" leading={<Icon name="file" />} onClick={() => setAttachmentOpen(true)} />
            </ItemList>
          ) : null}
          {opened.essentials ? (
            <Disclosure label={<><Icon name="ai" /> Message summary</>} animated={animated}>
              <Text as="p" variant="soft">{opened.essentials}</Text>
            </Disclosure>
          ) : null}
        </Column>
      ) : null}
    </Column>
  ) : <Empty fill title="Choose a message" description="Read and reply without leaving the mailbox." />

  const actions = opened ? (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild animated={animated}>
          <Button variant="ghost" size="icon" aria-label="More message actions"><Icon name="more" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" animated={animated}>
          <DropdownMenuItem disabled={draft !== null} onSelect={() => write('forward', opened)}><Icon name="forward" /> Forward</DropdownMenuItem>
          {!opened.recipients ? <DropdownMenuItem onSelect={() => markUnread(opened)}><Icon name="mail" /> Mark unread</DropdownMenuItem> : null}
          {opened.folder !== 'todo' && !opened.recipients ? <DropdownMenuItem onSelect={() => fileFromControl(opened, 'todo')}><Icon name="tasks" /> Move to To do</DropdownMenuItem> : null}
          {opened.folder !== 'inbox' && !opened.recipients ? <DropdownMenuItem onSelect={() => fileFromControl(opened, 'inbox')}><Icon name="inbox" /> Move to Inbox</DropdownMenuItem> : null}
          {opened.folder !== 'trash' ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => fileFromControl(opened, 'trash')}><Icon name="delete" /> Move to Trash</DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="outline" command="mail.archive" disabledReason={opened.folder === 'archive' ? 'Already in Archive' : undefined}>
        <Icon name="archive" /> Archive {!one ? <Kbd>E</Kbd> : null}
      </Button>
      <Button variant={draft ? 'outline' : 'default'} command="mail.reply" disabledReason={opened.recipients ? 'This is a sent message' : undefined}>
        <Icon name="reply" /> Reply {!one ? <Kbd>R</Kbd> : null}
      </Button>
    </>
  ) : undefined

  const composeTitle = draft?.kind === 'reply' ? 'Reply' : draft?.kind === 'forward' ? 'Forward' : 'New message'
  const composer = (
    <Sheet open={draft !== null} onOpenChange={(open) => { if (!open) saveDraft() }} modal={one} disablePointerDismissal={!one}>
      <SheetContent side={one ? 'bottom' : 'right'} width="md" animated={animated}>
        <SheetHeader>
          <SheetTitle>{composeTitle}</SheetTitle>
          <SheetDescription>From {accountDetails(draft?.account ?? 'work').address}. Demo mailbox.</SheetDescription>
        </SheetHeader>
        {draft ? (
          <ScrollArea aria-label={composeTitle} pad="lg">
            <Column gap="lg">
              <FormField label="To" id={`${id}-to`}>
                <ChipsInput id={`${id}-to`} value={draft.to} onChange={(to) => setDraftField({ to })} suggestions={Object.keys(PEOPLE)} display={displayAddress} dot={false} invalid={hasAddressError} separators={[',', ';', ' ']} placeholder="Name or email address" animated={animated} />
              </FormField>
              <FormField label="Subject">
                <Input value={draft.subject} onChange={(event) => setDraftField({ subject: event.target.value })} placeholder="Add a subject" autoComplete="off" />
              </FormField>
              <FormField label="Message" required>
                <RichTextField value={draft.body} onChange={(body) => setDraftField({ body })} />
              </FormField>
            </Column>
          </ScrollArea>
        ) : null}
        <SheetFooter>
          <Cluster justify="end">
            <Button variant="ghost" onAction={() => { if (draft) discardDraft(draft) }} undo={draft && hasDraftEdits ? {
              label: 'Draft discarded',
              run: () => setDrafts((list) => [draft, ...list.filter((item) => item.id !== draft.id)]),
            } : undefined}>Discard</Button>
            <Button variant="outline" disabled={!hasDraftEdits} disabledReason="Edit the message to save a draft" onAction={saveDraft}>Save draft</Button>
            <Button disabled={Boolean(invalidReason)} disabledReason={invalidReason} onAction={send}>
              <Icon name="send" /> Send
            </Button>
          </Cluster>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )

  const file = opened?.file
  const attachment = file ? (
    <Sheet open={attachmentOpen} onOpenChange={setAttachmentOpen}>
      <SheetContent side={one ? 'bottom' : 'right'} width="lg" animated={animated}>
        <SheetHeader>
          <SheetTitle>{file.name}</SheetTitle>
          <SheetDescription>Text document</SheetDescription>
        </SheetHeader>
        <ScrollArea pad="lg" aria-label={file.title}>
          <Column width="prose" gap="md" data-selectable="">
            <Heading level={2}>{file.title}</Heading>
            <Prose>{file.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</Prose>
          </Column>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  ) : null

  const isNativeDesktop = !phone && host === 'native'
  const shellFrame = look.ambient
    ? { ambient: look.ambient, ...(label ? { frame: { measure: 'full' as const, ground: 'paper' as const } } : {}) }
    : { frame: DEFAULT_FRAME }

  return (
    <Host app={APP_SLUG} device={device} host={host} animated={animated} theme={THEME} look={look} density={density} address={`${APP_SLUG}.example/${folder}`} notices={notices} onDismiss={dismiss} wide>
      <AmbientShell
        {...shellFrame}
        desktop={isNativeDesktop}
        dragProps={isNativeDesktop ? { 'data-tauri-drag-region': '' } : undefined}
        windowControls={isNativeDesktop ? (
          <div inert aria-hidden="true" className="hidden self-stretch @xl/showcase:flex">
            <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
          </div>
        ) : undefined}
        brand={{ name: APP_NAME, page: folderLabel }}
        places={places}
        place={label ? `label:${label}` : folder}
        onPlaceChange={(next) => go(next as Folder)}
        navLabel="Accounts and folders"
        sidebarHeader={sidebarHeader}
        sidebarExtra={sidebarExtra}
        sidebarExtraLabel="Accounts and labels"
        drawerOpen={menu}
        onDrawerOpenChange={setMenu}
        tools={desktopTools}
        status={statusStrip}
        actions={actions}
        footer={
          <>
            <Text>Demo mailbox</Text>
            <Text>{unread} unread</Text>
            <Spacer />
            <KeyHints ids={[UNDO_COMMAND]} />
          </>
        }
        pageHead={
          reading
            ? {
                level: 2,
                title: folderLabel,
                start: (
                  <Button variant="ghost" size="icon-sm" aria-label={`Back to ${folderLabel}`} onClick={goBack}>
                    <Icon name="back" />
                  </Button>
                ),
              }
            : {
                level: 2,
                title: folderLabel,
                description: listSubtitle,
                end: (
                  <Cluster gap="xs">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Search mail"
                      aria-expanded={searching || Boolean(word)}
                      aria-pressed={searching || Boolean(word)}
                      onClick={() => {
                        if (searching && !word) setSearching(false)
                        else setSearching((open) => !open)
                      }}
                    >
                      <Icon name="search" />
                    </Button>
                    <Button ref={composeButton} variant={draft ? 'outline' : 'default'} size="icon-sm" aria-label="New message" onClick={() => write('new')} disabled={draft !== null}>
                      <Icon name="plus" />
                    </Button>
                  </Cluster>
                ),
                search: <SearchField aria-label="Search mail" placeholder="Search mail" value={text} onValueChange={(value) => { setText(value); setOpenId(null) }} />,
                searching: searching || Boolean(word),
                children: filterToggle,
              }
        }
        overlays={<>{composer}{attachment}</>}
        contentLabel={reading && opened ? opened.subject : folderLabel}
        animated={animated}
      >
        <ContentSplit aside={list} asideLabel={draftsVisible ? 'Drafts' : 'Messages'} width="md" show={opened ? 'main' : 'aside'} onPanesChange={(panes) => setOne(panes === 1)}>
          {reader}
        </ContentSplit>
      </AmbientShell>
    </Host>
  )
}
