// A notebook with document tabs, a reading pane and a draft editor in the unified sheet frame.
import * as React from 'react'
import { colorTheme, focusCurrent } from '../src/index'
import { Badge, Button, Cluster, Column, Count, Heading, Icon, Input, Select, Split, Text, Textarea, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { ConfirmDialog, Empty, FormField, ItemList, ItemRow, MarkdownBlocks, SearchField, type ToastItem } from '../src/components'
import { CommandsProvider, useInteractionUndo } from '../src/assemblies'
import { AppShell, BottomTab, BottomTabs, ContentSplit, DocumentTab, DocumentTabs, NavItem, Panel, Sidebar, Toolbar, ToolbarBrand, ToolbarButton } from '../src/layout'
import { Host, appKeys, type AppProps } from './hosts'

const APP = 'leaf-notes'
const APP_NAME = 'Leaf Notes'
// design-check-ignore-next-line color-value: Leaf Notes' accent is an input to the theme engine.
const THEME = colorTheme({ id: APP, label: APP_NAME, color: '#2e7d4f', spot: 'balanced' })

const FOLDERS = [
  { id: 'travel', label: 'Travel', icon: 'globe' },
  { id: 'home', label: 'Home', icon: 'folder' },
] as const
const PLACES = [
  { id: 'all', label: 'All notes', icon: 'all' },
  ...FOLDERS,
  { id: 'archive', label: 'Archive', icon: 'archive' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
const FOLDER_OPTIONS = FOLDERS.map(({ id, label }) => ({ value: id, label }))

type Folder = (typeof FOLDERS)[number]['id']
type Place = (typeof PLACES)[number]['id']
type Draft = { title: string; folder: Folder; text: string }
type Note = Draft & { id: string; when: string; archived?: boolean }

const NOTES: readonly Note[] = [
  { id: 'trip', title: 'Four days in Lisbon', folder: 'travel', when: 'Today', text: 'May 14–17. Start in Alfama and take the train north on Sunday.\n\n## Before leaving\n\n- [x] Book the flight\n- [ ] Reserve the train to Porto\n- [ ] Ask Marta about the tram passes\n\n## A slow Saturday\n\nThe tile museum in the morning. Walk back along the river for sunset.' },
  { id: 'packing', title: 'Packing list', folder: 'travel', when: 'Mon', text: 'A carry-on for Lisbon and Porto.\n\n- [x] Chargers and adapter\n- [ ] Rain jacket\n- [ ] Comfortable shoes' },
  { id: 'hotels', title: 'Hotels near Campanhã', folder: 'travel', when: 'Sun', text: 'Two places within a ten-minute walk of the station. The first includes breakfast. The second has a quiet courtyard.' },
  { id: 'ideas', title: 'A free afternoon', folder: 'home', when: 'Sat', text: 'Things to do when the house is quiet.\n\n- Put up a shelf over the desk\n- Bake with the old starter\n- Make an album of last year’s photos' },
  { id: 'quote', title: 'Kitchen quote', folder: 'home', when: 'Fri', text: 'Marta sent a second estimate with the quartz top and built-in hood. The total is €380 lower.\n\n- [ ] Confirm the earliest start date\n- [ ] Send Tuesday’s measurements' },
  { id: 'plants', title: 'Plants to repot', folder: 'home', when: 'Thu', text: 'The fig needs a pot two sizes up. The ferns can share the long planter on the balcony.' },
  { id: 'old-route', title: 'Lisbon by car', folder: 'travel', when: 'Oct 21', text: 'The original route via Évora. Keep the guesthouse name for a longer trip.', archived: true },
]

const titleOf = (item: Draft | undefined) => item?.title.trim() || 'New note'
const excerpt = (text: string) => text.trim().split('\n').find((line) => line.trim())?.replace(/^[#>*\s-]+/, '') || 'Empty note'

export function LeafNotes(props: AppProps) {
  return (
    <CommandsProvider keysIn={appKeys(APP)} palette={false}>
      <Notebook {...props} />
    </CommandsProvider>
  )
}

function Notebook({ device, host, animated, density, look }: AppProps) {
  const phone = device === 'phone'
  const ownWindow = !phone && host === 'native'
  const [notes, setNotes] = React.useState(NOTES)
  const [place, setPlace] = React.useState<Place>('all')
  const [open, setOpen] = React.useState<readonly string[]>(['trip', 'quote'])
  const [current, setCurrent] = React.useState<string | null>(phone ? null : 'trip')
  const [collapsed, setCollapsed] = React.useState(false)
  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const [onePane, setOnePane] = React.useState(phone)
  const [pane, setPane] = React.useState<'aside' | 'main'>(phone ? 'aside' : 'main')
  const [drafts, setDrafts] = React.useState<Partial<Record<string, Draft>>>({})
  const [discard, setDiscard] = React.useState<{ id: string; closeTab: boolean } | null>(null)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const nextId = React.useRef(0)
  const searchField = React.useRef<HTMLInputElement>(null)
  const emptyList = React.useRef<HTMLDivElement>(null)
  const lastOpenedRow = React.useRef<HTMLElement>(null)
  const noteTitle = React.useRef<HTMLHeadingElement>(null)

  const dismiss = React.useCallback((id: string) => setNotices((list) => list.filter((notice) => notice.id !== id)), [])
  useInteractionUndo({
    keys: phone ? false : 'Z',
    onConsumed: ({ id }) => dismiss(id),
    onOffer: ({ id, label, undo, hint }) => setNotices((items) => [...items, { id, text: label, undo: { onClick: undo, ...(hint ? { hint } : {}) } }]),
  })

  const inPlace = (destination: Place) => notes.filter((note) => destination === 'archive' ? note.archived : !note.archived && (destination === 'all' || note.folder === destination))
  const query = search.trim().toLowerCase()
  const shown = inPlace(place).filter((note) => `${note.title} ${note.text}`.toLowerCase().includes(query))
  const placeName = PLACES.find((destination) => destination.id === place)!.label
  const note = notes.find((item) => item.id === current)
  const draft = current ? drafts[current] : undefined
  const reading = !onePane || pane === 'main'
  const selectedTab = reading ? current : null

  const show = (id: string) => {
    setOpen((ids) => ids.includes(id) ? ids : [...ids, id])
    setCurrent(id)
    setPane('main')
  }

  const newNote = () => {
    const id = `note-${++nextId.current}`
    const folder = place === 'travel' ? 'travel' : 'home'
    setDrafts((all) => ({ ...all, [id]: { title: '', text: '', folder } }))
    show(id)
  }

  const startEditing = (target: Note) => {
    const { title, text, folder } = target
    setDrafts((all) => ({ ...all, [target.id]: { title, text, folder } }))
  }

  const dropDraft = (id: string) => setDrafts((all) => {
    const next = { ...all }
    delete next[id]
    return next
  })

  const closeTab = (id: string) => {
    const at = open.indexOf(id)
    const remaining = open.filter((tab) => tab !== id)
    setOpen(remaining)
    if (current !== id) return
    const next = remaining[Math.min(at, remaining.length - 1)] ?? null
    setCurrent(next)
    if (!next) setPane('aside')
  }

  const focusNoteTitle = () => requestAnimationFrame(() => noteTitle.current?.focus({ preventScroll: true }))

  const cancelEdit = (id: string, close = false) => {
    const item = notes.find((entry) => entry.id === id)
    const pending = drafts[id]
    const hasChanges = pending && (item
      ? pending.title !== item.title || pending.text !== item.text || pending.folder !== item.folder
      : pending.title.trim() || pending.text.trim())
    const closeAfter = close || !item
    if (hasChanges) {
      setDiscard({ id, closeTab: closeAfter })
      return
    }
    dropDraft(id)
    if (closeAfter) closeTab(id)
    else focusNoteTitle()
  }

  const save = (id: string, pending: Draft) => {
    const title = pending.title.trim()
    if (!title) return
    const saved: Note = { ...pending, id, title, when: 'Now' }
    setNotes((items) => [saved, ...items.filter((item) => item.id !== id)])
    if (place === 'archive' || (place !== 'all' && place !== saved.folder)) setPlace(saved.folder)
    setSearch('')
    dropDraft(id)
    setNotices((items) => [...items, { id: `saved-${++nextId.current}`, text: `Saved “${title}”` }])
    focusNoteTitle()
  }

  const go = (next: Place) => {
    if (next !== place) setSearch('')
    setPlace(next)
    setPane('aside')
  }

  const setArchived = (target: Note, archived: boolean) => {
    setNotes((items) => items.map((item) => item.id === target.id ? { ...item, archived } : item))
  }

  const archiveFromReader = (target: Note, archived: boolean) => {
    setArchived(target, archived)
    focusNoteTitle()
  }

  const backToList = () => {
    setPane('aside')
    requestAnimationFrame(() => {
      if (lastOpenedRow.current?.isConnected) {
        lastOpenedRow.current.focus()
        return
      }
      if (!focusCurrent(searchField.current?.closest('section'))) emptyList.current?.focus({ preventScroll: true })
    })
  }

  const list = (
    <Panel
      title={placeName}
      subtitle={shown.length === 1 ? '1 note' : `${shown.length} notes`}
      tools={<SearchField ref={searchField} value={search} onValueChange={setSearch} aria-label={`Search ${placeName.toLowerCase()}`} placeholder="Search notes" variant="quiet" />}
    >
      {shown.length > 0 ? (
        <Column pad="xs">
          <ItemList aria-label={placeName} animated={animated}>
            {shown.map((item) => (
              <ItemRow
                key={item.id}
                title={item.title}
                description={excerpt(item.text)}
                facts={place === 'all' ? [{ text: FOLDERS.find((folder) => folder.id === item.folder)!.label }] : undefined}
                meta={item.when}
                current={selectedTab === item.id}
                wrapTitle={onePane}
                onClick={(event) => {
                  lastOpenedRow.current = event.currentTarget
                  show(item.id)
                }}
              />
            ))}
          </ItemList>
        </Column>
      ) : (
        <Empty
          fill
          ref={emptyList}
          tabIndex={-1}
          title={query ? 'No matching notes' : place === 'archive' ? 'Archive is empty' : 'No notes here yet'}
          description={query ? 'Try another word from the title or text.' : place === 'archive' ? 'Archived notes will be available here to restore.' : undefined}
          action={query ? <Button variant="outline" onClick={() => { setSearch(''); searchField.current?.focus() }}>Clear search</Button> : place === 'archive' ? undefined : <Button variant="outline" onClick={newNote}>New note</Button>}
        />
      )}
    </Panel>
  )

  const reader = note ? (
    <Column gap="xl" pad="xl" width="prose">
      <Column gap="md">
        <Cluster gap="sm">
          <Text variant="caption">{FOLDERS.find((folder) => folder.id === note.folder)!.label} · {note.when}</Text>
          {note.archived ? <Badge variant="secondary">Archived</Badge> : null}
        </Cluster>
        <Heading ref={noteTitle} tabIndex={-1} size="page">{note.title}</Heading>
        <Cluster>
          {note.archived ? (
            <Button animated={animated} onAction={() => archiveFromReader(note, false)} undo={{ label: `Restored “${note.title}”`, run: () => setArchived(note, true) }}>
              <Icon name="undo" /> Restore note
            </Button>
          ) : (
            <>
              <Button animated={animated} onClick={() => startEditing(note)}><Icon name="rename" /> Edit note</Button>
              <Button variant="ghost" animated={animated} onAction={() => archiveFromReader(note, true)} undo={{ label: `Archived “${note.title}”`, run: () => setArchived(note, false) }}>
                <Icon name="archive" /> Archive
              </Button>
            </>
          )}
        </Cluster>
      </Column>
      {note.text ? <MarkdownBlocks text={note.text} variant="article" /> : <Text as="p" variant="muted">This note has no text yet.</Text>}
    </Column>
  ) : (
    <Empty fill title="Open a note" description="Choose a note from the list to read or edit it." action={<Button onClick={newNote}>New note</Button>} />
  )

  return (
    <Host app={APP} device={device} host={host} animated={animated} theme={THEME} look={look} density={density} address={`${APP}.example/${place}`} notices={notices} onDismiss={dismiss}>
      <AppShell
        desktop={ownWindow}
        frame="sheet"
        top="unified"
        contentLabel={note && reading ? note.title : placeName}
        sidebarHead={<ToolbarBrand name={APP_NAME} />}
        sidebarCollapsed={collapsed}
        onSidebarCollapsedChange={setCollapsed}
        onSidebarOpen={() => setSidebarOpen(true)}
        dragProps={ownWindow ? { 'data-tauri-drag-region': '' } : undefined}
        topActions={
          onePane ? (
            <Toolbar aria-label={`${APP_NAME} navigation`}>
              <ToolbarButton label={`Back to ${placeName}`} icon={<Icon name="back" />} absent={!reading} onClick={backToList} animated={animated} />
            </Toolbar>
          ) : undefined
        }
        tabs={
          <DocumentTabs aria-label="Open notes" value={selectedTab} onValueChange={show} onAdd={newNote} addLabel="New note" animated={animated}>
            {open.map((id) => (
              <DocumentTab key={id} value={id} onClose={() => cancelEdit(id, true)}>
                {titleOf(notes.find((item) => item.id === id) ?? drafts[id])}
              </DocumentTab>
            ))}
          </DocumentTabs>
        }
        sidebar={
          phone ? undefined : (
            <Sidebar aria-label="Notebook folders" open={sidebarOpen} onOpenChange={setSidebarOpen} animated={animated}>
              {PLACES.map((destination) => (
                <NavItem key={destination.id} current={place === destination.id} onClick={() => go(destination.id)} icon={<Icon name={destination.icon} />} end={<Count value={inPlace(destination.id).length} label="notes" reserve />}>
                  {destination.label}
                </NavItem>
              ))}
            </Sidebar>
          )
        }
        bottomBar={
          phone ? (
            <BottomTabs aria-label="Notebook folders" value={place} onValueChange={(next) => go(next as Place)} onReselect={() => go(place)}>
              {PLACES.map((destination) => (
                <BottomTab key={destination.id} value={destination.id} icon={<Icon name={destination.icon} />}>{destination.label}</BottomTab>
              ))}
            </BottomTabs>
          ) : undefined
        }
      >
        <ContentSplit aside={list} asideLabel="Note list" width="sm" show={pane} onPanesChange={(panes) => setOnePane(panes === 1)}>
          {current && draft ? (
            <NoteEditor
              key={current}
              draft={draft}
              existing={Boolean(note)}
              animated={animated}
              onChange={(next) => setDrafts((all) => ({ ...all, [current]: next }))}
              onSave={() => save(current, draft)}
              onCancel={() => cancelEdit(current)}
            />
          ) : reader}
        </ContentSplit>
        <ConfirmDialog
          open={discard !== null}
          onOpenChange={(shown) => { if (!shown) setDiscard(null) }}
          title="Discard unsaved changes?"
          description="Changes to this draft will be lost."
          confirmLabel="Discard changes"
          onConfirm={() => {
            if (!discard) return
            dropDraft(discard.id)
            if (discard.closeTab) closeTab(discard.id)
            else focusNoteTitle()
            setDiscard(null)
          }}
          animated={animated}
        />
      </AppShell>
    </Host>
  )
}
function NoteEditor({ draft, existing, animated, onChange, onSave, onCancel }: { draft: Draft; existing: boolean; animated: boolean; onChange: (draft: Draft) => void; onSave: () => void; onCancel: () => void }) {
  const [mode, setMode] = React.useState<'write' | 'preview'>('write')
  const titleField = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => { titleField.current?.focus({ preventScroll: true }) }, [])

  return (
    <form onSubmit={(event) => { event.preventDefault(); onSave() }}>
      <Column gap="lg" pad="xl" width="prose">
        <Heading size="page">{existing ? 'Edit note' : 'New note'}</Heading>
        <FormField label="Title" required>
          <Input ref={titleField} value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} placeholder="Give this note a name" />
        </FormField>
        <FormField label="Folder">
          <Select options={FOLDER_OPTIONS} value={draft.folder} onValueChange={(folder) => onChange({ ...draft, folder: folder as Folder })} animated={animated} />
        </FormField>
        <Split>
          <Heading level={2} size="small" icon={<Icon name="file" />}>Note body</Heading>
          <ToggleGroup aria-label="Note body mode" value={mode} onValueChange={setMode} animated={animated}>
            <ToggleGroupItem value="write">Write</ToggleGroupItem>
            <ToggleGroupItem value="preview">Preview</ToggleGroupItem>
          </ToggleGroup>
        </Split>
        {mode === 'write' ? (
          <Textarea aria-label="Note body" value={draft.text} onChange={(event) => onChange({ ...draft, text: event.target.value })} placeholder="Write here. Markdown is supported." maxRows={12} />
        ) : draft.text.trim() ? (
          <MarkdownBlocks text={draft.text} variant="article" />
        ) : (
          <Text as="p" variant="muted">Your preview will appear here as you write.</Text>
        )}
        <Cluster justify="end">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={!draft.title.trim()} disabledReason="Enter a note title to save" animated={animated}>Save note</Button>
        </Cluster>
      </Column>
    </form>
  )
}
