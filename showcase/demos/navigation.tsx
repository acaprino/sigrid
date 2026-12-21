// Working examples for place navigation, folder history, application menus and contextual tools.
import * as React from 'react'
import { Badge, Button, Checkbox, Cluster, Column, DropdownMenuItem, Icon, Text, type IconName } from '../../src/primitives'
import { ItemList, ItemRow } from '../../src/components'
import {
  AppMenu, AppShell, Breadcrumbs, HistoryButtons, NavDock, NavStrip, PlaceSwitcher, Ribbon, SelectionToolbar,
  Toolbar, ToolbarBrand, ToolbarButton, ToolbarMenu, ToolbarSpacer, ToolbarSplitButton, ToolRail, type FramePlace,
} from '../../src/layout'
import { Section } from '../parts'

const places: readonly FramePlace[] = [
  { id: 'review', label: 'Review', icon: 'inbox', description: 'Needs approval', count: 2, countLabel: 'waiting' },
  { id: 'drafts', label: 'Drafts', icon: 'rename', description: 'Work in progress' },
  { id: 'library', label: 'Library', icon: 'folder', description: 'Ready to use' },
  { id: 'archive', label: 'Archive', icon: 'archive', description: 'Past releases', disabled: true },
]
const files = [
  { title: 'Field recordings', place: 'review', type: 'Audio', length: '04:26' },
  { title: 'Opening credits', place: 'review', type: 'Video', length: '00:32' },
  { title: 'Director’s cut', place: 'drafts', type: 'Video', length: '12:45' },
  { title: 'Piano theme', place: 'library', type: 'Audio', length: '02:17' },
]
const patterns = {
  'nav-dock': ['NavDock', 'Put a short row of destinations at the foot of the window. Try the arrows, Home and End, then press Enter.'],
  'nav-strip': ['NavStrip', 'Compare sections and queue counts. Use the arrows to explore, then press Enter. Tab back into the row to return to the current section.'],
  'place-switcher': ['PlaceSwitcher', 'Keep the full width for the work. Open the current section to see the other destinations.'],
} as const

export function PlacesSample({ id }: { id: keyof typeof patterns }) {
  const [place, setPlace] = React.useState('review')
  const [title, note] = patterns[id]
  const current = places.find((p) => p.id === place)!
  const nav = { 'aria-label': 'Production folders', places, value: place, onValueChange: setPlace }
  return (
    <Section id={id} title={title} note={note}>
      <div className="mx-auto flex w-full max-w-3xl flex-col">
        <Toolbar aria-label="Production">
          <ToolbarBrand name="Studio" page={id === 'place-switcher' ? undefined : current.label} />
          {id === 'place-switcher' && <PlaceSwitcher {...nav} />}
        </Toolbar>
        {id === 'nav-strip' && <NavStrip {...nav} />}
        <div className="mt-2 min-h-36 border-t border-line pt-2">
          <ItemList aria-label={current.label}>
            {files.filter((file) => file.place === place).map((file) => <ItemRow key={file.title} title={file.title} description={file.type} meta={file.length} />)}
          </ItemList>
        </div>
        {id === 'nav-dock' && <NavDock {...nav} />}
      </div>
    </Section>
  )
}

const path = ['Files', 'Projects', 'North', 'Artwork', 'Print']
export function TrailSample() {
  const [visits, setVisits] = React.useState([0, 1, 2, 3, 4])
  const [index, setIndex] = React.useState(4)
  const depth = visits[index]!
  const open = (next: number) => {
    setVisits([...visits.slice(0, index + 1), next])
    setIndex(index + 1)
  }
  return (
    <Section id="breadcrumbs" title="Breadcrumbs and HistoryButtons" note="Choose a parent folder from the path or its menu. Focus follows the new folder. Back and Forward follow your visits, including repeat visits.">
      <Column gap="md">
        <Toolbar aria-label="File browser">
          <HistoryButtons aria-label="Visit history" entries={visits.map((at) => path[at]!)} index={index} onNavigate={setIndex} backLabel="Back" forwardLabel="Forward" />
          <ToolbarSpacer />
          <Badge variant="secondary">{index + 1} / {visits.length}</Badge>
        </Toolbar>
        <Breadcrumbs aria-label="Folder path" items={path.slice(0, depth + 1).map((label, at) => ({ id: String(at), label }))} onNavigate={(id) => open(Number(id))} moreLabel="Parent folders" />
        <ItemList aria-label="Folder contents">
          {depth < path.length - 1 ? <ItemRow title={path[depth + 1]!} description="Folder" onClick={() => open(depth + 1)} /> : <ItemRow title="Poster.pdf" description="Ready for print" meta="2.4 MB" />}
        </ItemList>
      </Column>
    </Section>
  )
}

export function MenuSample({ application }: { application: boolean }) {
  const [documents, setDocuments] = React.useState(['Project brief', 'Shot list'])
  const [reverse, setReverse] = React.useState(false)
  const [allowDocuments, setAllowDocuments] = React.useState(true)
  const create = (what: string) => setDocuments((all) => [...all, `${what} ${all.length + 1}`])
  const newItems = ['Document', 'Folder', 'Checklist'].map((type) => <DropdownMenuItem key={type} disabled={type === 'Document' && !allowDocuments} onSelect={() => create(type)}>{type}</DropdownMenuItem>)
  const sortItems = <>
    <DropdownMenuItem onSelect={() => setReverse(false)}>Oldest first</DropdownMenuItem>
    <DropdownMenuItem onSelect={() => setReverse(true)}>Newest first</DropdownMenuItem>
  </>
  return (
    <Section
      id={application ? 'app-menu' : 'toolbar-menu'}
      title={application ? 'AppMenu' : 'ToolbarMenu and ToolbarSplitButton'}
      note={application ? 'Open the application menu to create or sort files. The same groups can also populate Menubar.' : 'Press New to create a document. Turn off document creation and use the arrow beside New to create a folder or checklist.'}
    >
      <Column gap="md">
        <Toolbar aria-label="File actions">
          {application ? <>
            <AppMenu label="File manager" menus={[
              { id: 'create', icon: 'plus', label: 'New', items: newItems },
              { id: 'sort', icon: 'listOrdered', label: 'Sort', items: sortItems },
              { id: 'share', icon: 'send', label: 'Share', items: null, disabled: true },
            ]} />
            <ToolbarBrand name="Files" />
          </> : <>
            <ToolbarMenu label="Sort" icon={<Icon name="listOrdered" />}>{sortItems}</ToolbarMenu>
            <ToolbarSpacer />
            <ToolbarSplitButton label="New" icon={<Icon name="plus" />} primaryDisabled={!allowDocuments} onClick={() => create('Document')} menuLabel="Other formats">{newItems}</ToolbarSplitButton>
          </>}
        </Toolbar>
        {!application && <Checkbox label="Allow new documents" checked={allowDocuments} onCheckedChange={(checked) => setAllowDocuments(checked === true)} />}
        <Text variant="muted" role="status">{documents.length} items · {reverse ? 'Newest' : 'Oldest'} first</Text>
        <ItemList aria-label="Files">{(reverse ? [...documents].reverse() : documents).map((title) => <ItemRow key={title} title={title} />)}</ItemList>
      </Column>
    </Section>
  )
}

const formatting = [
  ['bold', 'Bold', 'font-semibold'], ['italic', 'Italic', 'italic'], ['underline', 'Underline', 'underline'],
] as const
const sizes = [['sm', 'Small', 'text-sm'], ['md', 'Medium', 'text-base'], ['lg', 'Large', 'text-lg']] as const

export function FormatSample({ vertical, animated }: { vertical: boolean; animated: boolean }) {
  const [tab, setTab] = React.useState('type')
  const [marks, setMarks] = React.useState<readonly IconName[]>(['bold'])
  const [size, setSize] = React.useState('md')
  const tools = formatting.map(([key, label]) => (
    <ToolbarButton key={key} label={label} icon={<Icon name={key} />} pressed={marks.includes(key)} onClick={() => setMarks(marks.includes(key) ? marks.filter((v) => v !== key) : [...marks, key])} />
  ))
  const scale = sizes.map(([key, label]) => <ToolbarButton key={key} label={label} pressed={size === key} onClick={() => setSize(key)}>{label}</ToolbarButton>)
  return (
    <Section
      id={vertical ? 'tool-rail' : 'ribbon'}
      title={vertical ? 'ToolRail' : 'Ribbon'}
      note={vertical ? 'Up and Down move between menus and tools. Enter or Space opens a menu or toggles a tool. Escape closes the menu.' : 'Switch tabs with Left and Right. Press Tab to reach Reset and again to enter the active toolbar. Reset clears both groups.'}
    >
      <div className={vertical ? 'flex min-w-0 items-center gap-3' : 'flex min-w-0 flex-col gap-3'}>
        {vertical ? (
          <ToolRail aria-label="Formatting">
            <ToolbarMenu label="Text style" icon={<Icon name="layout" />} iconOnly>
              <DropdownMenuItem onSelect={() => setMarks([])}>Plain</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setMarks(['bold', 'italic'])}>Emphasis</DropdownMenuItem>
            </ToolbarMenu>
            {tools}
            <ToolbarMenu label="Text size" icon={<Icon name="more" />} iconOnly>
              {sizes.map(([key, label]) => <DropdownMenuItem key={key} onSelect={() => setSize(key)}>{label}</DropdownMenuItem>)}
            </ToolbarMenu>
          </ToolRail>
        ) : (
          <Ribbon
            aria-label="Text tools"
            value={tab}
            onValueChange={setTab}
            animated={animated}
            tabs={[{ id: 'type', label: 'Format', tools }, { id: 'size', label: 'Size', tools: scale }]}
            end={<Button size="sm" variant="ghost" onClick={() => { setSize('md'); setMarks([]) }}>Reset</Button>}
          />
        )}
        <div className="flex min-h-40 min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-md bg-paper-2 p-4 text-center">
          <Icon name="music" className="size-8 text-accent" />
          <p className={[...formatting.filter(([key]) => marks.includes(key)).map(([, , style]) => style), sizes.find(([key]) => key === size)?.[2]].join(' ')}>Songs of the North</p>
          <Text variant="muted">Field recordings · Vol. 02</Text>
        </div>
      </div>
    </Section>
  )
}

export function SelectionSample() {
  const [selected, setSelected] = React.useState([0, 1])
  const [pinned, setPinned] = React.useState<number[]>([])
  const first = React.useRef<HTMLInputElement>(null)
  const allPinned = selected.every((index) => pinned.includes(index))
  const actions = (
    <SelectionToolbar aria-label="File selection" summary={selected.length ? `${selected.length} selected` : null} clearLabel="Clear selection" onClear={() => setSelected([])} returnFocus={first}>
      <ToolbarButton
        label={allPinned ? 'Unpin' : 'Pin'}
        icon={<Icon name="pin" />}
        onClick={() => setPinned(allPinned ? pinned.filter((at) => !selected.includes(at)) : [...new Set([...pinned, ...selected])])}
      >
        {allPinned ? 'Unpin' : 'Pin'}
      </ToolbarButton>
    </SelectionToolbar>
  )
  return (
    <Section id="selection-toolbar" title="SelectionToolbar" note="Select files to pin them together. Press Escape inside the toolbar to return to the first file; a hint that shows closes first. The action area disappears with the selection.">
      <AppShell className="h-auto" contentLabel="Files" actions={actions}>
        <Column gap="md" pad="md">
          {files.map((file, index) => (
            <Cluster key={file.title} justify="between" align="center">
              <Checkbox ref={index === 0 ? first : undefined} label={file.title} checked={selected.includes(index)} onCheckedChange={(checked) => setSelected(checked ? [...selected, index] : selected.filter((item) => item !== index))} />
              {pinned.includes(index) && <Badge variant="secondary">Pinned</Badge>}
            </Cluster>
          ))}
        </Column>
      </AppShell>
    </Section>
  )
}
