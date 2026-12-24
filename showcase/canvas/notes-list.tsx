// The comments of one frame in the inspector: the field that adds one, the open ones, and the resolved ones with what
// the agent answered. The pins and the box on the canvas are the Comment tool's (antidraw/renderer/comments).
import * as React from 'react'
import { Button, Cluster, Column, Icon, Text, Textarea } from '../../src/primitives'
import { Disclosure, FormField } from '../../src/components'
import { lightNote } from './antidraw/renderer/comments/store'
import { MAX_NOTE, noteLimit, type BoardFrame, type Note } from './layout'

const CLOSED_BY = { done: 'Resolved by the agent', dismissed: 'Dismissed by the agent' } as const
const numberOf = (note: Note) => note.id.slice(note.id.indexOf('-') + 1)

export function NotesList({ frame, draft, setDraft, add, resolve, reopen, remove, open }: {
  frame: BoardFrame
  draft: string
  setDraft: (text: string) => void
  add: () => void
  resolve: (note: string) => void
  reopen: (note: string) => void
  remove: (note: string) => void
  /** Shows a pinned comment at its pin, to read or to change. */
  open: (note: string, edit: boolean) => void
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const field = React.useRef<HTMLTextAreaElement>(null)
  // Where the focus goes once what an action changed is drawn: a control that went away takes the focus with it.
  const next = React.useRef<string | null>(null)
  React.useEffect(() => {
    if (next.current === null) return
    const to = next.current && box.current?.querySelector<HTMLElement>(`[data-note="${next.current}"] button`)
    next.current = null
    ;(to || field.current)?.focus()
  })
  const listed = frame.comments.filter(note => !note.resolved)
  const resolved = frame.comments.filter(note => note.resolved)
  const after = (list: Note[], note: Note) => {
    const at = list.indexOf(note)
    next.current = (list[at + 1] ?? list[at - 1])?.id ?? ''
  }
  const limit = noteLimit(frame)
  const submit = () => {
    if (!draft.trim() || limit) return
    next.current = ''
    add()
  }
  const lights = (note: Note) => note.pin ? {
    onPointerEnter: () => lightNote(note.id), onPointerLeave: () => lightNote(null), onFocus: () => lightNote(note.id), onBlur: () => lightNote(null),
  } : {}
  const words = (note: Note) => <Text variant={note.resolved ? 'muted' : 'body'} as="div" pre selectable>{note.text}</Text>

  return <div ref={box}><Column gap="md" align="stretch">
    <FormField label="Frame comment" help={limit ?? 'Kept as a draft until you add it.'}>
      <Textarea ref={field} placeholder="What should change?" maxLength={MAX_NOTE} value={draft} onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.nativeEvent.isComposing) return
          event.preventDefault()
          submit()
        }} />
    </FormField>
    <Button variant="outline" size="sm" disabled={!draft.trim() || !!limit} onClick={submit}>Add comment</Button>
    {listed.map(note => <Column key={note.id} data-note={note.id} gap="xs" align="stretch" {...lights(note)}>
      {note.pin && <Text variant="caption" as="div" truncate>Pin {numberOf(note)}{note.element ? ` · ${note.element.tag}${note.element.text ? ` “${note.element.text}”` : ''}` : ''}</Text>}
      {words(note)}
      <Cluster gap="xs">
        <Button size="sm" variant="ghost" edge="start" onClick={() => { after(listed, note); resolve(note.id) }}>Resolve</Button>
        {note.pin && <Button size="sm" variant="ghost" onClick={() => open(note.id, true)}>Edit</Button>}
        <Button size="sm" variant="ghost" aria-label="Delete comment" icon={<Icon name="delete" />} onClick={() => { after(listed, note); remove(note.id) }}>Delete</Button>
      </Cluster>
    </Column>)}
    {resolved.length > 0 && <Disclosure label={`Resolved · ${resolved.length}`}>
      <Column gap="md" align="stretch">
        {resolved.map(note => <Column key={note.id} data-note={note.id} gap="xs" align="stretch">
          {words(note)}
          {note.state && <Text variant="caption">{CLOSED_BY[note.state]}</Text>}
          {note.reply && <Text variant="note" as="div" pre selectable>{note.reply}</Text>}
          <Cluster gap="xs">
            <Button size="sm" variant="ghost" edge="start" onClick={() => { next.current = note.id; reopen(note.id) }}>Reopen</Button>
          </Cluster>
        </Column>)}
      </Column>
    </Disclosure>}
  </Column></div>
}
