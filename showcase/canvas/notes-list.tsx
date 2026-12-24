// The comments of one frame in the inspector: the field that adds one, the open ones, and the resolved ones with what
// the agent answered. The pins and the box on the canvas are the Comment tool's (antidraw/renderer/comments).
import * as React from 'react'
import { Button, Cluster, Column, Icon, Text, Textarea } from '../../src/primitives'
import { Disclosure, FormField } from '../../src/components'
import { commentId } from './antidraw/renderer/lib/api'
import { lightNote, useCommentStore } from './antidraw/renderer/comments/store'
import { MAX_NOTE, elementLabel, noteLimit, type BoardFrame, type Note } from './layout'

const CLOSED_BY = { done: 'Resolved by the agent', dismissed: 'Dismissed by the agent' } as const
const numberOf = (note: Note) => note.id.slice(note.id.indexOf('-') + 1)

/** The text of a comment in a field, in its row. What is typed is kept until Save or Cancel, as at the pin. */
function NoteEdit({ note, save, close }: { note: Note; save: (text: string) => void; close: () => void }) {
  const id = commentId(note.id)
  const text = useCommentStore(s => s.edits[id]) ?? note.text
  const { setEdit } = useCommentStore.getState()
  const field = React.useRef<HTMLTextAreaElement>(null)
  React.useEffect(() => {
    field.current?.focus()
    field.current?.setSelectionRange(field.current.value.length, field.current.value.length)
  }, [])
  const done = () => {
    setEdit(id, null)
    close()
  }
  const submit = () => {
    if (!text.trim()) return
    if (text !== note.text) save(text)
    done()
  }
  return <>
    <Textarea ref={field} aria-label="Edit comment" maxLength={MAX_NOTE} value={text} onChange={event => setEdit(id, event.target.value)}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') close()
        else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit()
        else return
        event.preventDefault()
        event.stopPropagation()
      }} />
    <Cluster gap="xs">
      <Button size="sm" variant="outline" disabled={!text.trim()} onClick={submit}>Save</Button>
      <Button size="sm" variant="ghost" onClick={done}>Cancel</Button>
    </Cluster>
  </>
}

export function NotesList({ frame, draft, setDraft, add, edit, resolve, reopen, remove, open }: {
  frame: BoardFrame
  draft: string
  setDraft: (text: string) => void
  add: () => void
  edit: (note: string, text: string) => void
  resolve: (note: string) => void
  reopen: (note: string) => void
  remove: (note: string) => void
  /** Shows a pinned comment at its pin. */
  open: (note: string) => void
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const field = React.useRef<HTMLTextAreaElement>(null)
  // Where the focus goes once what an action changed is drawn: a control that went away takes the focus with it.
  // The name of a control in a comment's row, or '' for the field of a new comment.
  const next = React.useRef<string | null>(null)
  const [editing, setEditing] = React.useState('')
  const edits = useCommentStore(s => s.edits)
  React.useEffect(() => {
    if (next.current === null) return
    const to = next.current && box.current?.querySelector<HTMLElement>(`[data-note-control="${next.current}"]`)
    next.current = null
    ;(to || field.current)?.focus()
  })
  const listed = frame.comments.filter(note => !note.resolved)
  const resolved = frame.comments.filter(note => note.resolved)
  const after = (list: Note[], note: Note) => {
    const at = list.indexOf(note)
    const beside = list[at + 1] ?? list[at - 1]
    next.current = beside ? `state ${beside.id}` : ''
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
  const place = (note: Note) => note.pin && <Cluster gap="xs">
    <Button size="sm" variant="ghost" edge="start" className="max-w-full" onClick={() => open(note.id)}>
      <span className="truncate">Pin {numberOf(note)}{note.element ? ` · ${elementLabel(note.element)}` : ''}</span>
    </Button>
  </Cluster>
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
      {place(note)}
      {editing === note.id ? <NoteEdit note={note} save={text => edit(note.id, text)} close={() => { next.current = `edit ${note.id}`; setEditing('') }} /> : <>
        {words(note)}
        <Cluster gap="xs">
          <Button size="sm" variant="ghost" edge="start" data-note-control={`state ${note.id}`} onClick={() => { after(listed, note); resolve(note.id) }}>Resolve</Button>
          <Button size="sm" variant="ghost" data-note-control={`edit ${note.id}`} onClick={() => setEditing(note.id)}>{edits[commentId(note.id)] === undefined ? 'Edit' : 'Continue editing'}</Button>
          <Button size="sm" variant="ghost" aria-label="Delete comment" icon={<Icon name="delete" />} onClick={() => { after(listed, note); remove(note.id) }}>Delete</Button>
        </Cluster>
      </>}
    </Column>)}
    {resolved.length > 0 && <Disclosure label={`Resolved · ${resolved.length}`}>
      <Column gap="md" align="stretch">
        {resolved.map(note => <Column key={note.id} data-note={note.id} gap="xs" align="stretch">
          {place(note)}
          {words(note)}
          {note.state && <Text variant="caption">{CLOSED_BY[note.state]}</Text>}
          {note.reply && <Text variant="note" as="div" pre selectable>{note.reply}</Text>}
          <Cluster gap="xs">
            <Button size="sm" variant="ghost" edge="start" onClick={() => { next.current = `state ${note.id}`; reopen(note.id) }}>Reopen</Button>
          </Cluster>
        </Column>)}
      </Column>
    </Disclosure>}
  </Column></div>
}
