// Sigrid Canvas: a whole app made of the toolkit's parts, by dragging. What is edited is the frame every app of the
// suite has (`AppShell`): its regions are the places components are dropped into, and each region takes only what
// belongs there (docs/patterns.md). An app has screens; the bar, and the regions the app chooses to have (a sidebar,
// tabs, the bar and the strip at the foot), are shared by all of them and are the same on each (R14); the content,
// the status row, the details and the actions are each screen's own. The frame is the line one or Xiox's sheet.
// - The canvas is the app at the width of a device (a phone, a tablet, a laptop, or the room there is), in a browser
//   tab or as a native window in Tauri. One layout serves them all: a region can be there always, or only where the
//   frame is narrow or wide, and so can any component.
// - «Canvas» compares live previews of the same screens, with editor-only layout and comments (editor/board.tsx).
// - «Run» is the app running by itself (run.html), from the same description the export prints.
// - «Export» is the app as source: one component that uses the toolkit as any app does, in a project that runs in a
//   browser and, after a few steps, as a native app. The data of the app can be copied and read back.
// The dragging, the selection, and the outline are Puck's (`@puckeditor/core`, MIT, a development
// dependency, pinned); everything it draws here is the toolkit's. The editor is itself an app in the one frame.
// Development only, like the showcase it lives in. The pieces are in editor/: the catalogue of components
// (catalog.ts), the app as data (model.ts), what it draws (plan.ts, ir.ts), the canvas (puck.tsx), the app running
// (render.tsx), the export (codegen.ts), the look (look.tsx).
import './builder.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { Puck, createUsePuck, type Data } from '@puckeditor/core'
import { BASE_THEME, applyTheme, cn, useMedia } from '../src/index'
import { Button, Icon, Input, Select, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, Switch, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { FormField, SearchField } from '../src/components'
import { APP_SHELL_STEPS, AppShell, Inspector, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSeparator, ToolbarSpacer, ToolbarTab, ToolbarTabs, appShellLayout } from '../src/layout'
import type { Viewport } from '@xyflow/react'
import { DesignCanvas } from './editor/board'
import { readBoard } from './editor/board-model'
import { PreviewFrame, usePreviewApp } from './editor/preview'
import { project, revise, type Selection } from './editor/project'
import { CATALOG, ICON_OPTIONS, isKind } from './editor/catalog'
import { exportFiles, zip } from './editor/codegen'
import { slug } from './editor/ir'
import { LookPanel, type Look } from './editor/look'
import { STARTERS, STORE_KEY, copyNodes, countNodes, freshScreenName, loadApp, readApp, saveApp, screen as newScreen, type AppModel, type Screen, type Settings, type Vis } from './editor/model'
import { isUnified, overSidebar } from './editor/plan'
import { CanvasDocument, EditEnvContext, FIELD_CONTROLS, PartActions, configOf, fromData, paletteOf, rootSlots, toData, type EditEnv } from './editor/puck'
import type { HostKind } from './editor/render'
import { Address, Clock, HomeIndicator } from './hosts'

/** What the library knows, one piece at a time: a part of the editor is drawn again only when its piece changes. */
const usePuck = createUsePuck()

/* ———— The devices of the canvas ———— */

const DEVICES = {
  frame: { label: 'Frame', width: 0, height: 0 },
  phone: { label: 'Phone', width: 390, height: 780 },
  tablet: { label: 'Tablet', width: 768, height: 960 },
  laptop: { label: 'Laptop', width: 1280, height: 760 },
  fill: { label: 'Fill', width: 0, height: 0 },
} as const
type Device = keyof typeof DEVICES

const VIS_WORDS: Record<Vis, string> = { off: 'Not there', always: 'Always', wide: 'Wide only', narrow: 'Narrow only' }
const vis = (...values: Vis[]) => values.map((value) => ({ value, label: VIS_WORDS[value] }))

/* ———— Small parts of the panels ———— */

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b border-line pb-4 last:border-0">
      <h3 className="text-2xs font-semibold tracking-wide text-ink-mute uppercase">{label}</h3>
      {children}
    </section>
  )
}

/** A choice of a few words: its name above, the words in a row, and what it is for under them. */
function Choice<Value extends string>({ label, about, value, options, onChange }: { label: string; about?: string; value: Value; options: readonly (readonly [Value, string])[]; onChange: (value: Value) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-ink">{label}</span>
      <ToggleGroup aria-label={label} value={value} onValueChange={onChange} className="w-full">
        {options.map(([id, word]) => (
          <ToggleGroupItem key={id} value={id} className="min-w-0 flex-1 px-2">
            {word}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {about ? <span className="text-xs text-ink-mute">{about}</span> : null}
    </div>
  )
}

const OnOff = ({ label, about, checked, onChange }: { label: string; about?: string; checked: boolean; onChange: (checked: boolean) => void }) => (
  <label className="flex items-center justify-between gap-4 text-sm text-ink">
    <span className="flex min-w-0 flex-col">
      {label}
      {about ? <span className="text-xs text-ink-mute">{about}</span> : null}
    </span>
    <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
  </label>
)

/**
 * A region every screen shares: a switch that adds it to the app or takes it away (what it holds is kept, for when it
 * comes back), and while it is there, at which widths, and what else it has.
 */
function RegionSetting({ label, about, value, fresh, where, help, onChange, children }: { label: string; about: string; value: Vis; fresh: Vis; where: readonly Vis[]; help?: string; onChange: (value: Vis) => void; children?: React.ReactNode }) {
  return (
    <div data-region-setting={label} className="flex flex-col gap-3">
      <OnOff label={label} about={about} checked={value !== 'off'} onChange={(on) => onChange(on ? fresh : 'off')} />
      {value !== 'off' ? (
        <>
          <FormField label="Shown" help={help}>
            <Select aria-label={`${label}, shown`} options={vis(...where)} value={value} onValueChange={(next) => onChange(next as Vis)} />
          </FormField>
          {children}
        </>
      ) : null}
    </div>
  )
}

function download(name: string, data: string | Uint8Array, type: string) {
  const url = URL.createObjectURL(new Blob([typeof data === 'string' ? data : new Uint8Array(data)], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/* ———— The panels of the inspector ———— */

/** The fields of the component chosen on the canvas (the library's, drawn with the toolkit's controls). */
function PartPanel() {
  const selectedItem = usePuck((puck) => puck.selectedItem)
  const def = selectedItem && isKind(selectedItem.type) ? CATALOG[selectedItem.type] : null
  return (
    <div data-panel="part" className="flex flex-col gap-3">
      {def ? (
        <div className="flex flex-col gap-1">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <span aria-hidden="true" className="inline-flex text-ink-mute [&_svg]:size-4">
              <Icon name={def.icon} />
            </span>
            {def.label}
          </h3>
          <p className="text-xs text-ink-mute">{def.about}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-mute">Press a component on the canvas to set it here. Drag one from the list at the start into a region of the frame to add it.</p>
      )}
      <div className={def ? 'editor-fields' : 'hidden'}>
        <Puck.Fields wrapFields={false} />
      </div>
    </div>
  )
}

/** The solid button of a screen's actions is somewhere other than at the end (R3, R14). */
const solidNotLast = (screen: Screen): boolean => {
  const at = screen.actions.findIndex((node) => node.type === 'Button' && (node.props['variant'] ?? 'default') === 'default')
  return at !== -1 && at !== screen.actions.length - 1
}

function ScreenPanel({ app, screen, onScreen, onDuplicate, onDelete, onStart }: { app: AppModel; screen: Screen; onScreen: (change: Partial<Screen>) => void; onDuplicate: () => void; onDelete: () => void; onStart: () => void }) {
  return (
    <div data-panel="screen" className="flex flex-col gap-4">
      <Group label="This screen">
        <FormField label="Name">
          <Input value={screen.name} onChange={(event) => onScreen({ name: event.target.value })} autoComplete="off" />
        </FormField>
        <FormField label="Icon" help="In the tabs at the foot, where the screens are tabs.">
          <Select options={ICON_OPTIONS.filter(([id]) => id !== 'none').map(([value, label]) => ({ value, label }))} value={screen.icon} onValueChange={(icon) => onScreen({ icon: icon as IconName })} />
        </FormField>
        <OnOff label="The app starts here" checked={app.start === screen.id} onChange={(on) => on && onStart()} />
      </Group>
      <Group label="Content">
        <OnOff label="Fits one screen" about="As tall as the frame's content and no taller: the content gives way and scrolls inside itself, never the page. The page keeps its own room and width." checked={screen.fit} onChange={(fit) => onScreen({ fit })} />
        {screen.fit ? null : (
          <>
            <Choice label="As wide as" value={screen.width} options={[['full', 'Its place'], ['page', 'A page'], ['prose', 'A text']]} onChange={(width) => onScreen({ width })} />
            <Choice label="Room around it" value={screen.pad} options={[['none', 'None'], ['sm', '8'], ['md', '16'], ['lg', '24']]} onChange={(pad) => onScreen({ pad })} />
          </>
        )}
      </Group>
      <Group label="Regions of this screen">
        <OnOff label="Details" about="The inspector: what is selected, beside the content." checked={screen.details === 'on'} onChange={(on) => onScreen({ details: on ? 'on' : 'off' })} />
        {screen.details === 'on' ? (
          <FormField label="Heading of the details">
            <Input value={screen.detailsTitle} onChange={(event) => onScreen({ detailsTitle: event.target.value })} autoComplete="off" />
          </FormField>
        ) : null}
        <OnOff label="Actions" about="A bar under the content, the main action last." checked={screen.actionsOn} onChange={(actionsOn) => onScreen({ actionsOn })} />
        {screen.actionsOn && solidNotLast(screen) ? <p className="text-xs text-ink-soft">The solid button is not last in the actions: on every screen the main action is at the end of the bar, where the eye finds it again.</p> : null}
        <OnOff label="Status row" about="Under the bar: the last result, a summary, the progress of a job." checked={screen.statusOn} onChange={(statusOn) => onScreen({ statusOn })} />
      </Group>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onDuplicate}>
          <Icon name="copy" />
          Duplicate
        </Button>
        <Button variant="ghost" size="sm" disabled={app.screens.length < 2} onClick={onDelete}>
          <Icon name="delete" />
          Delete
        </Button>
      </div>
    </div>
  )
}

function AppPanel({ app, onApp, onSettings, onReplace, onSay }: { app: AppModel; onApp: (change: Partial<AppModel>) => void; onSettings: (change: Partial<Settings>) => void; onReplace: (next: AppModel) => void; onSay: (text: string) => void }) {
  const [starter, setStarter] = React.useState(STARTERS[0]!.id)
  const file = React.useRef<HTMLInputElement>(null)
  const s = app.settings
  return (
    <div data-panel="app" className="flex flex-col gap-4">
      <Group label="The app">
        <FormField label="Name" help="In the bar, and the name of the exported project.">
          <Input value={app.name} onChange={(event) => onApp({ name: event.target.value })} autoComplete="off" />
        </FormField>
        <Choice
          label="Frame"
          about={s.frame === 'sheet' ? 'As Xiox: the bar and the sidebar on the window’s ground, the work one sheet with a corner.' : 'One surface, with a line between the regions.'}
          value={s.frame}
          options={[['line', 'Line'], ['sheet', 'Sheet']]}
          onChange={(frame) => onSettings({ frame })}
        />
        {/* The one top row is the sheet frame's, over a sidebar: the line frame has no ground for it to sit on, and
            without a sidebar the row would have no head for the app's name. Both keep their bar. */}
        {s.frame === 'sheet' && s.sidebar !== 'off' ? (
          <Choice
            label="Top row"
            about={s.top === 'unified' ? 'One row above the sheet: the sidebar’s button and the app over the sidebar, the tabs beside them joined to the sheet, the bar’s tools at its end.' : 'The bar across the window, and the tabs under it.'}
            value={s.top}
            options={[['bar', 'Title bar'], ['unified', 'Unified sheet']]}
            onChange={(top) => onSettings({ top })}
          />
        ) : null}
        {/* The one top row is as tall as the window's bar: its size is not a choice there. */}
        {isUnified(s) ? null : <Choice label="The bar at the head" value={s.barSize} options={[['default', 'Regular'], ['compact', 'Compact']]} onChange={(barSize) => onSettings({ barSize })} />}
      </Group>
      <Group label="Regions">
        <p className="text-xs text-ink-mute">Drop a full-screen menu, place switcher or application menu in the title bar. These regions appear on every screen. Each one is a choice; the content is always there, and the details, the actions and the status row are each screen’s own.</p>
        <RegionSetting label="Sidebar" about="The places of the app, at the start." value={s.sidebar} fresh="always" where={['always', 'wide']} help="Always: a rail on a tablet, a drawer on a phone (give the bar a menu button). Wide only: on a phone it is gone, and the tabs at the foot take its place." onChange={(sidebar) => onSettings({ sidebar })}>
          <OnOff label="Search in the sidebar" checked={s.sidebarSearch} onChange={(sidebarSearch) => onSettings({ sidebarSearch })} />
          {s.sidebarSearch ? <OnOff label="Keep search on the rail" checked={!!s.sidebarRailSearch} onChange={(sidebarRailSearch) => onSettings({ sidebarRailSearch })} /> : null}
          <FormField label="Account at its foot" help="A name, with its avatar. Empty: nothing there.">
            <Input value={s.account} onChange={(event) => onSettings({ account: event.target.value })} autoComplete="off" />
          </FormField>
        </RegionSetting>
        <RegionSetting label="Tabs under the bar" about="Add view tabs, a section strip or a ribbon here." value={s.tabs} fresh="always" where={['always', 'wide', 'narrow']} onChange={(tabs) => onSettings({ tabs })} />
        <RegionSetting label="Bar at the foot" about="Add bottom tabs or a navigation dock for up to five screens." value={s.bottom} fresh="narrow" where={['always', 'narrow', 'wide']} onChange={(bottom) => onSettings({ bottom })} />
        <RegionSetting label="Strip at the foot" about="The state of the service, counts, keys." value={s.foot} fresh="wide" where={['always', 'wide']} help="With a finger it is as tall as a control: leave it to wide frames." onChange={(foot) => onSettings({ foot })} />
      </Group>
      <Group label="Start again from">
        <Select
          aria-label="An app or a layout to start from"
          options={[]}
          groups={[
            { label: 'Apps', options: STARTERS.filter((option) => option.kind === 'app').map((option) => ({ value: option.id, label: option.name })) },
            { label: 'Layouts', options: STARTERS.filter((option) => option.kind === 'layout').map((option) => ({ value: option.id, label: option.name })) },
          ]}
          value={starter}
          onValueChange={setStarter}
        />
        <p className="text-xs text-ink-mute">{STARTERS.find((option) => option.id === starter)?.about}</p>
        <Button variant="outline" size="sm" className="w-fit" onClick={() => onReplace(STARTERS.find((option) => option.id === starter)!.make())}>
          Replace this app
        </Button>
      </Group>
      <Group label="The app as data">
        {app.board?.some(frame => frame.comments.length > 0) && <p className="text-xs text-ink-mute">Saved designs include frame comments. The project ZIP omits them.</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => download(`${slug(app.name, 'app')}.json`, `${JSON.stringify(app, null, 2)}\n`, 'application/json')}>
            <Icon name="download" />
            Save as a file
          </Button>
          <Button variant="outline" size="sm" onClick={() => file.current?.click()}>
            <Icon name="upload" />
            Open a file
          </Button>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          aria-label="An app saved as a file"
          className="sr-only"
          onChange={async (event) => {
            const chosen = event.target.files?.[0]
            event.target.value = ''
            if (!chosen) return
            try {
              const read = readApp(JSON.parse(await chosen.text()))
              if (read) onReplace(read)
              else onSay('That file does not hold an app.')
            } catch {
              onSay('That file could not be read.')
            }
          }}
        />
      </Group>
    </div>
  )
}

/* ———— The export ———— */

function ExportSheet({ app, open, onOpenChange }: { app: AppModel; open: boolean; onOpenChange: (open: boolean) => void }) {
  const files = React.useMemo(() => (open ? exportFiles(app, { bundled: true }) : []), [app, open])
  const [packing, setPacking] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [path, setPath] = React.useState('src/App.tsx')
  const [copied, setCopied] = React.useState(false)
  const file = files.find((f) => f.path === path) ?? files[0]
  const id = slug(app.name, 'app')
  const downloadProject = async () => {
    setPacking(true)
    setFailed(false)
    try {
      const response = await fetch('./sigrid.tgz', { cache: 'no-store' })
      if (!response.ok) throw new Error('Missing toolkit package')
      const bytes = new Uint8Array(await response.arrayBuffer())
      // A static host can serve index.html with HTTP 200 for a missing asset.
      if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) throw new Error('Invalid toolkit package')
      download(`${id}.zip`, zip([...files, { path: 'sigrid.tgz', bytes }], id), 'application/zip')
    } catch {
      setFailed(true)
    } finally {
      setPacking(false)
    }
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-4xl" data-export="">
        <SheetHeader>
          <SheetTitle>Export «{app.name}»</SheetTitle>
          <SheetDescription>The ZIP includes this editor’s toolkit build in sigrid.tgz. Keep it beside package.json, then run npm install and npm run dev. The README covers Tauri.</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 sm:flex-row">
          <ul role="list" aria-label="Files" className="flex max-h-36 w-full shrink-0 flex-col gap-0.5 overflow-y-auto sm:max-h-none sm:w-48">
            {files.map((f) => (
              <li key={f.path}>
                <button
                  type="button"
                  aria-current={f.path === file?.path ? 'true' : undefined}
                  onClick={() => {
                    setPath(f.path)
                    setCopied(false)
                  }}
                  className="flex min-h-(--control-sm) w-full items-center rounded-md px-2 text-start font-mono text-xs text-ink-soft outline-hidden hover:bg-ink/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-[current=true]:bg-selected aria-[current=true]:text-selected-ink"
                >
                  {f.path}
                </button>
              </li>
            ))}
          </ul>
          <pre data-export-source="" data-selectable="" tabIndex={0} className="min-w-0 flex-1 overflow-auto rounded-md bg-paper-2 p-3 font-mono text-xs text-ink outline-hidden focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid">
            <code>{file?.text}</code>
          </pre>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3">
          <span role="status" className="me-auto text-xs text-ink-mute">
            {packing ? 'Preparing the toolkit…' : failed ? 'Could not load the toolkit. Retry the download.' : copied ? `${file?.path} is on the clipboard.` : `${files.length} files + sigrid.tgz`}
          </span>
          <Button
            variant="outline"
            onClick={async () => {
              if (!file) return
              try {
                await navigator.clipboard.writeText(file.text)
                setCopied(true)
              } catch {
                setCopied(false)
              }
            }}
          >
            <Icon name="copy" />
            Copy this file
          </Button>
          <Button loading={packing} onClick={downloadProject}>
            <Icon name="download" />
            Download the project
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/* ———— The editor ———— */

/** The list of components shows only what holds the word being looked for: the library keeps the list, and is told. */
function PaletteFilter({ find }: { find: string }) {
  const dispatch = usePuck((puck) => puck.dispatch)
  React.useEffect(() => {
    dispatch({ type: 'setUi', ui: { componentList: { ...paletteOf(find), other: { visible: false } } }, recordHistory: false })
  }, [dispatch, find])
  return null
}

/** Tells the editor which component is chosen on the canvas, so its panel comes forward. */
function Chosen({ restore, onChosen }: { restore: React.RefObject<string | null>; onChosen: (id: string | null) => void }) {
  const selector = usePuck(puck => puck.getSelectorForId)
  const dispatch = usePuck(puck => puck.dispatch)
  React.useEffect(() => {
    if (!restore.current) return
    const itemSelector = selector(restore.current)
    restore.current = null
    if (itemSelector) dispatch({ type: 'setUi', ui: { itemSelector }, recordHistory: false })
  }, [dispatch, restore, selector])
  const selectedItem = usePuck((puck) => puck.selectedItem)
  const id = selectedItem ? String(selectedItem.props.id) : null
  React.useEffect(() => onChosen(id), [id, onChosen])
  return null
}

const params = new URLSearchParams(location.search)
const startDevice = (Object.keys(DEVICES) as Device[]).find((device) => device === params.get('device')) ?? 'frame'
/** `?starter=workspace`: the app to start from where this browser keeps none yet. What is kept is never replaced. */
const firstStarter = STARTERS.find((starter) => starter.id === params.get('starter')) ?? STARTERS[0]!

function Editor() {
  const [initial] = React.useState(loadApp)
  const [history, dispatch] = React.useReducer(revise, initial, app => project(app ?? firstStarter.make()))
  const { app, screenId, frameId, partId } = history.current
  const setApp = React.useCallback((update: React.SetStateAction<AppModel>) => dispatch({ type: 'change', update }), [])
  const select = React.useCallback((selection: Partial<Selection>) => dispatch({ type: 'select', selection }), [])
  const setScreenId = (id: string) => select({ screenId: id, frameId: null, partId: null })
  const frames = React.useMemo(() => readBoard(app.board, app.screens), [app.board, app.screens])
  const frame = frames.find(f => f.screen === screenId && f.id === frameId) ?? frames.find(f => f.screen === screenId) ?? frames[0]!
  const preview = usePreviewApp(app)
  const viewport = React.useRef<{ frame: string; view: Viewport } | null>(null)
  const compact = useMedia('(max-width: 899px)')
  const [session, restartView] = React.useReducer((n: number) => n + 1, 0)
  const epoch = session + history.epoch
  const [device, setDevice] = React.useState<Device>(startDevice)
  const [host, setHost] = React.useState<HostKind>(params.get('host') === 'native' ? 'native' : 'web')
  const [mode, setMode] = React.useState<'canvas' | 'edit' | 'run'>(() => {
    const view = params.get('mode')
    if (view === 'edit' || view === 'run') return view
    return !view && params.has('device') ? 'edit' : 'canvas'
  })
  const restorePart = React.useRef<string | null>(null)
  const [saved, setSaved] = React.useState(true)
  const [conflict, setConflict] = React.useState(false)
  const previous = React.useRef(initial)
  const [panel, setPanel] = React.useState<'part' | 'screen' | 'app' | 'look'>('part')
  const [side, setSide] = React.useState<'add' | 'outline'>('add')
  const [sideOpen, setSideOpen] = React.useState(() => window.innerWidth >= 1024)
  const [panelOpen, setPanelOpen] = React.useState(() => window.innerWidth >= 1000)
  const [menu, setMenu] = React.useState(false)
  const [details, setDetails] = React.useState(false)
  const [collapsed, setCollapsed] = React.useState(false)
  const [exporting, setExporting] = React.useState(false)
  const [said, setSaid] = React.useState('')
  const [find, setFind] = React.useState('')
  const [room, setRoom] = React.useState({ width: 1000, height: 640 })
  // The library draws the editor's own parts again as it starts, so the canvas is followed as an element, not held as a ref.
  const [canvas, setCanvas] = React.useState<HTMLDivElement | null>(null)

  const screen = app.screens.find((s) => s.id === screenId) ?? app.screens[0]!

  // Don't rewrite an existing project just by opening another tab. Pause on an external save
  // so an older tab cannot silently replace the newer design on its next edit.
  React.useEffect(() => {
    const changed = (event: StorageEvent) => {
      if ((event.key === STORE_KEY || event.key === null) && event.storageArea === localStorage) setConflict(true)
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  React.useEffect(() => {
    if (conflict || previous.current === app) return
    previous.current = app
    setSaved(saveApp(app))
  }, [app, conflict])
  React.useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('mode', mode)
    window.history.replaceState(null, '', url)
    document.title = app.name + ' · Sigrid Canvas'
  }, [mode, app.name])
  React.useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => setSaid(''), 4000)
    return () => clearTimeout(timer)
  }, [said])
  // The editor itself is drawn in the toolkit's gray baseline, in the scheme of the app: the colours are the app's.
  React.useLayoutEffect(() => applyTheme(document.documentElement, { theme: BASE_THEME, scheme: app.look.scheme }), [app.look.scheme])
  React.useLayoutEffect(() => {
    if (!canvas) return
    const read = () => setRoom({ width: canvas.clientWidth, height: canvas.clientHeight })
    read()
    const observer = new ResizeObserver(read)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [canvas])
  const travel = React.useCallback((type: 'undo' | 'redo') => {
    const stack = type === 'undo' ? history.past : history.future
    const next = stack[stack.length - 1]
    if (!next) return
    restorePart.current = next.partId
    setSaid('')
    dispatch({ type })
  }, [history])
  React.useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || exporting || mode === 'run') return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input,textarea'))) return
      event.preventDefault()
      event.stopImmediatePropagation()
      travel(key === 'y' || event.shiftKey ? 'redo' : 'undo')
    }
    window.addEventListener('keydown', shortcut, true)
    return () => window.removeEventListener('keydown', shortcut, true)
  }, [exporting, mode, travel])

  const size = device === 'frame' ? frame : DEVICES[device]
  const touch = device === 'phone' || (device === 'frame' && size.width < APP_SHELL_STEPS.rail)
  const strips = host === 'web' ? (touch ? 44 : 36) : touch ? 56 : 0
  const frameWidth = device === 'fill' ? Math.max(320, room.width - 32) : size.width
  // The frame and the strips of its host fit the room there is; a phone and a tablet keep their own height, and the canvas scrolls.
  const frameHeight = device === 'fill' || device === 'laptop' ? Math.max(480, Math.min(room.height - 32, device === 'laptop' ? 760 : 4000) - strips) : size.height
  const layout = appShellLayout(frameWidth)
  const narrow = frameWidth < APP_SHELL_STEPS.rail
  const drawer = layout.sidebar === 'drawer' && app.settings.sidebar === 'always'
  const panelOver = layout.inspector === 'drawer' && screen.details === 'on'
  // The one top row's button shrinks the sidebar on the canvas where the sidebar is whole (a laptop, the room there
  // is); where the width forces the rail (a tablet) the button stays in its place, disabled.
  const railable = overSidebar(app.settings) && layout.sidebar === 'full'

  const switchMode = (next: typeof mode) => {
    if (next === mode) return
    restorePart.current = partId
    if (next === 'edit') restartView()
    if (mode === 'canvas' && partId && next === 'edit') setPanel('part')
    if (next === 'canvas') setPanel('part')
    if (window.innerWidth < 1000) setPanelOpen(false)
    setMenu(false)
    setDetails(false)
    setMode(next)
  }
  const goScreen = (id: string) => {
    if (id === screenId) return
    restorePart.current = null
    setScreenId(id)
    restartView()
  }
  const replace = (next: AppModel) => {
    viewport.current = null
    restorePart.current = null
    setApp(next)
    setScreenId(next.start)
    restartView()
    setSaid(`«${next.name}» is on the canvas.`)
  }
  const onScreen = (change: Partial<Screen>) => setApp((now) => ({ ...now, screens: now.screens.map((s) => (s.id === screen.id ? { ...s, ...change } : s)) }))
  const addScreen = () => {
    const made = newScreen(freshScreenName(app), 'all')
    setApp((now) => ({ ...now, screens: [...now.screens, made] }))
    setScreenId(made.id)
    if (mode !== 'canvas') restartView()
    setPanel('screen')
    setPanelOpen(true)
  }
  const duplicateScreen = () => {
    const name = freshScreenName(app, `${screen.name} copy`)
    const made: Screen = { ...screen, id: slug(name, 'screen'), name, content: copyNodes(screen.content), statusItems: copyNodes(screen.statusItems), detailsItems: copyNodes(screen.detailsItems), actions: copyNodes(screen.actions) }
    setApp((now) => ({ ...now, screens: [...now.screens, made] }))
    setScreenId(made.id)
    restartView()
  }
  const deleteScreen = () => {
    if (app.screens.length < 2) return
    const left = app.screens.filter((s) => s.id !== screen.id)
    setApp((now) => ({ ...now, ...(now.board ? { board: now.board.filter(frame => frame.screen !== screen.id) } : {}), screens: left, start: now.start === screen.id ? left[0]!.id : now.start }))
    setScreenId(left[0]!.id)
    restartView()
    setSaid(`«${screen.name}» is gone.`)
  }

  const screensKey = app.screens.map((s) => `${s.id}:${s.name}`).join('|')
  // The regions the canvas has: a region added or taken away makes the canvas again, as another screen does. Only
  // while editing: while the app runs in the frame the screen in sight follows the app, and the frame must stay.
  const slots = rootSlots(app, screen)
  const slotsSeen = React.useRef(slots.join('|'))
  // Made again, the canvas makes the panels around it again too: the switch that was pressed keeps the focus, and the
  // settings keep their scroll. Both are read here, while the panels that go are still on the page.
  const kept = React.useRef<{ label: string | null; scroll: number }>({ label: null, scroll: 0 })
  if (mode === 'edit' && slotsSeen.current !== slots.join('|')) {
    const focused = document.activeElement
    kept.current = {
      label: focused?.getAttribute('role') === 'switch' ? focused.getAttribute('aria-label') : null,
      scroll: document.querySelector<HTMLElement>('[data-slot="inspector-body"]')?.scrollTop ?? 0,
    }
    slotsSeen.current = slots.join('|')
  }
  const slotsKey = slotsSeen.current
  const configCache = React.useRef<{ key: string; value: ReturnType<typeof configOf> } | null>(null)
  const configKey = `${screensKey}::${slotsKey}`
  if (!configCache.current || configCache.current.key !== configKey) {
    configCache.current = { key: configKey, value: configOf(app.screens, slots) }
  }
  const config = configCache.current.value
  const slotsBefore = React.useRef(slotsKey)
  React.useEffect(() => {
    if (slotsBefore.current === slotsKey) return
    slotsBefore.current = slotsKey
    const frame = requestAnimationFrame(() => {
      const body = document.querySelector<HTMLElement>('[data-slot="inspector-body"]')
      if (body) body.scrollTop = kept.current.scroll
      const label = kept.current.label
      if (label) document.querySelector<HTMLElement>(`[role="switch"][aria-label="${CSS.escape(label)}"]`)?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [slotsKey])
  // The screen the canvas was made with. While the app runs in the frame the user goes to other screens, and the
  // canvas, still mounted, still holds this one: what it changes belongs here, not to the screen in sight.
  const drawn = React.useRef(screen.id)
  const dataCache = React.useRef<{ key: string; value: Data } | null>(null)
  const dataKey = `${epoch}::${slotsKey}`
  if (!dataCache.current || dataCache.current.key !== dataKey) {
    drawn.current = screen.id
    dataCache.current = { key: dataKey, value: toData(app, screen) }
  }
  const data = dataCache.current.value
  const onChange = React.useCallback((next: Data) => {
    setApp(now => {
      const updated = fromData(now, drawn.current, next)
      // Puck can emit its initial data when the focused view remounts. Leave Redo intact.
      return JSON.stringify(now.shared) === JSON.stringify(updated.shared) && JSON.stringify(now.screens) === JSON.stringify(updated.screens) ? now : updated
    })
  }, [setApp])
  const onChosen = React.useCallback((id: string | null) => {
    select({ partId: id })
    if (id) {
      setPanel('part')
      setPanelOpen(true)
    }
  }, [select])
  const env: EditEnv = { app, screen, host, width: frameWidth, touch, menu: drawer && menu, details: panelOver && details, collapsed: railable && collapsed, onCollapsed: setCollapsed }

  // The address of the app running: made when running starts, so going from screen to screen does not load it again.
  const runAddressCache = React.useRef<{ key: string; value: string } | null>(null)
  const runKey = `${mode}::${host}::${device}::${epoch}`
  if (!runAddressCache.current || runAddressCache.current.key !== runKey) {
    runAddressCache.current = { key: runKey, value: `run.html?host=${host}&touch=${touch ? 1 : 0}&screen=${encodeURIComponent(screenId)}` }
  }
  const runAddress = runAddressCache.current.value
  const status = conflict ? 'Another tab changed the project. Save a file in App, then reload.' : saved ? said : 'Changes are in memory only. Use App → Save as a file before leaving.'
  const board = mode === 'canvas'
  const titleBar = <TitleBar>
    <Toolbar aria-label="Sigrid Canvas" wrap className="py-1">
      <ToolbarBrand name="Sigrid" page={[app.name]} className="hidden max-w-56 lg:flex" />
      <ToolbarButton label="Open design canvas" keepWord pressed={board} icon={<Icon name="layers" />} onClick={() => switchMode('canvas')}>Canvas</ToolbarButton>
      <ToolbarButton label="Edit selected screen" keepWord pressed={mode === 'edit'} icon={<Icon name="penTool" />} onClick={() => switchMode('edit')}>Edit</ToolbarButton>
      <ToolbarButton label="Run the app" keepWord pressed={mode === 'run'} icon={<Icon name="play" />} onClick={() => switchMode('run')}>Run</ToolbarButton>
      <ToolbarSpacer />
      <ToggleGroup aria-label="Host" value={host} onValueChange={setHost}>
        <ToggleGroupItem value="web">Web</ToggleGroupItem>
        <ToggleGroupItem value="native">Native</ToggleGroupItem>
      </ToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton label="Undo" shortcut="Ctrl Z" icon={<Icon name="undo" />} disabled={!history.past.length} onClick={() => travel('undo')} />
      <ToolbarButton label="Redo" shortcut="Ctrl Shift Z" icon={<Icon name="redo" />} disabled={!history.future.length} onClick={() => travel('redo')} />
      <ToolbarButton label={board ? 'Frame settings and comments' : panelOpen ? 'Hide the settings' : 'Show the settings'} icon={<Icon name="sliders" />} pressed={panelOpen} onClick={() => setPanelOpen(!panelOpen)} />
      <ToolbarButton label="Export the app as source" actionDisplay="both" variant="default" icon={<Icon name="download" />} onClick={() => setExporting(true)}>Export</ToolbarButton>
    </Toolbar>
  </TitleBar>
  const inspector = (content: React.ReactNode) => (
    <Inspector title={board ? 'Design' : 'Settings'} open={panelOpen} onOpenChange={setPanelOpen}>
      <div className="flex flex-col gap-4">
        <ToggleGroup aria-label="What to set" value={panel} onValueChange={setPanel} className="w-full">
          <ToggleGroupItem value="part" className="min-w-0 flex-1 px-1">{board ? 'Frame' : 'Part'}</ToggleGroupItem>
          <ToggleGroupItem value="screen" className="min-w-0 flex-1 px-1">Screen</ToggleGroupItem>
          <ToggleGroupItem value="app" className="min-w-0 flex-1 px-1">App</ToggleGroupItem>
          <ToggleGroupItem value="look" className="min-w-0 flex-1 px-1">Look</ToggleGroupItem>
        </ToggleGroup>
        <div className={panel === 'part' ? 'flex flex-col gap-4' : 'hidden'}>{content}</div>
        {panel === 'screen' ? <ScreenPanel app={app} screen={screen} onScreen={onScreen} onDuplicate={duplicateScreen} onDelete={deleteScreen} onStart={() => setApp((now) => ({ ...now, start: screen.id }))} /> : null}
        {panel === 'app' ? <AppPanel app={app} onApp={(change) => setApp((now) => ({ ...now, ...change }))} onSettings={(change) => setApp((now) => ({ ...now, settings: { ...now.settings, ...change } }))} onReplace={replace} onSay={setSaid} /> : null}
        {panel === 'look' ? <LookPanel look={app.look} onLook={(change: Partial<Look>) => setApp((now) => ({ ...now, look: { ...now.look, ...change } }))} /> : null}
      </div>
    </Inspector>
  )
  const heading = <h1 className="sr-only">Sigrid Canvas — {app.name}</h1>
  const sheet = <ExportSheet app={app} open={exporting} onOpenChange={setExporting} />
  if (board) return <>
    {heading}
    <DesignCanvas key={session} app={app} host={host} frames={frames} frame={frame} preview={preview} partId={partId} viewport={viewport} onSelect={select} onChange={setApp}
      titleBar={titleBar} inspector={inspector} onAdd={addScreen} download={download} status={status} />
    {sheet}
  </>
  const total = countNodes(app)

  return (
    <EditEnvContext.Provider value={env}>
      <Puck key={`${epoch}:${slotsKey}`} config={config} data={data} onChange={onChange} iframe={{ enabled: true }} overrides={{ iframe: CanvasDocument, actionBar: PartActions, fieldTypes: FIELD_CONTROLS, drawerItem: PaletteItem }}>
        {mode === 'edit' && <Chosen restore={restorePart} onChosen={onChosen} />}
        <PaletteFilter find={find} />
        {heading}
        <AppShell
          className="text-ink"
          contentLabel="Canvas"
          // Inspector docks from 1000px and overlays below it so narrow viewports keep canvas room.
          steps={{ sidebar: 0, rail: 0, inspector: 1000 }}
          titleBar={titleBar}
          tabs={
            <Toolbar aria-label="Screens">
              {mode === 'edit' && <ToolbarButton label={sideOpen ? 'Hide the components' : 'Show the components'} icon={<Icon name={sideOpen ? 'sidebarClose' : 'sidebarOpen'} />} pressed={sideOpen} onClick={() => setSideOpen(!sideOpen)}>Components</ToolbarButton>}
              <ToolbarTabs aria-label="Screens of the app" value={screen.id} onValueChange={goScreen}>
                {app.screens.map((s) => (
                  <ToolbarTab key={s.id} value={s.id} icon={<Icon name={s.icon} />}>
                    {s.name || 'Screen'}
                  </ToolbarTab>
                ))}
              </ToolbarTabs>
              <ToolbarButton label="Add a screen" icon={<Icon name="plus" />} onClick={addScreen} />
              <ToolbarSpacer />
              {mode === 'edit' && drawer ? (
                <ToolbarButton label="Show the drawer on the canvas" pressed={menu} onClick={() => setMenu(!menu)}>
                  Drawer
                </ToolbarButton>
              ) : null}
              {mode === 'edit' && panelOver ? (
                <ToolbarButton label="Show the details on the canvas" pressed={details} onClick={() => setDetails(!details)}>
                  Details
                </ToolbarButton>
              ) : null}
              {mode === 'edit' && railable ? (
                <ToolbarButton label="Show the sidebar as a rail on the canvas" pressed={collapsed} onClick={() => setCollapsed(!collapsed)}>
                  Rail
                </ToolbarButton>
              ) : null}
              {compact ? <div className="w-28">
                <Select aria-label="Device" options={Object.entries(DEVICES).map(([value, { label }]) => ({ value, label }))}
                  value={device} onValueChange={value => setDevice(value as Device)} />
              </div> : <ToggleGroup aria-label="Device" value={device} onValueChange={setDevice}>
                {(Object.keys(DEVICES) as Device[]).map(id => <ToggleGroupItem key={id} value={id}>{DEVICES[id].label}</ToggleGroupItem>)}
              </ToggleGroup>}
              <ToolbarButton label="Open the app in a tab of its own" disabled={!saved || conflict} icon={<Icon name="external" />} onClick={() => window.open(`run.html?host=${host}&screen=${encodeURIComponent(screenId)}`, '_blank', 'noopener,noreferrer')} />
            </Toolbar>
          }
          sidebar={
            mode === 'edit' && sideOpen ? (
              <aside aria-label="Components and outline" data-editor-side="" className="flex w-60 max-w-full shrink-0 flex-col border-e border-line bg-sidebar-paper">
                <div className="shrink-0 p-2">
                  <ToggleGroup aria-label="What the panel shows" value={side} onValueChange={setSide} className="w-full">
                    <ToggleGroupItem value="add" className="flex-1">
                      Components
                    </ToggleGroupItem>
                    <ToggleGroupItem value="outline" className="flex-1">
                      Outline
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>
                {/* Both stay mounted: the list of components is what a drag starts from, whatever is in sight. */}
                <div className={cn('editor-palette min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-4', side !== 'add' && 'hidden')}>
                  <SearchField aria-label="Find a component" placeholder="Component, pattern, flow or app" value={find} onValueChange={setFind} />
                  <p className="px-2 pt-2 pb-1 text-xs text-sidebar-mute">Drag a component into a region of the frame. A region takes only what belongs there.</p>
                  <Puck.Components />
                </div>
                <div className={cn('editor-outline min-h-0 flex-1 overflow-y-auto px-2 pb-4', side !== 'outline' && 'hidden')}>
                  <Puck.Outline />
                </div>
              </aside>
            ) : undefined
          }
          inspector={inspector(mode === 'edit' ? <PartPanel /> : <p className="text-sm text-ink-mute">Use the running app here. Choose Edit to change a component.</p>)}
          footer={
            <>
              <span className="shrink-0 tabular-nums">{frameWidth} × {frameHeight} px</span>
              {!compact && <>
                {app.settings.sidebar !== 'off' && <span>Sidebar · {app.settings.sidebar === 'wide' && narrow ? 'hidden' : layout.sidebar}</span>}
                {screen.details === 'on' && <span>Details · {layout.inspector === 'docked' ? 'docked' : 'panel'}</span>}
                <span className="tabular-nums">
                  {app.screens.length} {app.screens.length === 1 ? 'screen' : 'screens'} · {total} {total === 1 ? 'component' : 'components'}
                </span>
              </>}
              <span role="status" className="ms-auto">
                {status || 'Saved in this browser'}
              </span>
            </>
          }
        >
          <div ref={setCanvas} data-editor-canvas="" className="flex h-full min-h-0 items-start justify-center-safe overflow-auto bg-paper-2 sm:p-4">
            <div data-canvas-device={device} data-canvas-host={host} data-canvas-mode={mode} style={{ width: frameWidth, height: frameHeight + strips }} className="flex shrink-0 flex-col overflow-hidden rounded-lg bg-paper shadow-lg">
              {host === 'web' ? <Address address={`${slug(app.name, 'app')}.example/${screen.id}`} device={touch ? 'phone' : 'desktop'} /> : touch ? <Clock /> : null}
              <div className="min-h-0 flex-1">{mode === 'edit' ? <Puck.Preview /> : <PreviewFrame app={preview} onScreen={id => { if (id !== screenId) setScreenId(id) }} title={`${app.name}, running`} src={runAddress} data-run-frame="" className="size-full border-0" />}</div>
              {host === 'native' && touch ? <HomeIndicator /> : null}
            </div>
          </div>
        </AppShell>
        {sheet}
      </Puck>
    </EditEnvContext.Provider>
  )
}

/** A component in the list at the start: its icon and its name; the sentence about it is its hint. */
function PaletteItem({ name }: { children: React.ReactNode; name: string }) {
  const def = isKind(name) ? CATALOG[name] : null
  return (
    <div data-palette-item={name} title={def?.about} className="flex min-h-(--control-sm) cursor-grab items-center gap-2 rounded-md px-2 text-sm text-sidebar-ink hover:bg-sidebar-selected/70">
      <span aria-hidden="true" className="inline-flex shrink-0 text-sidebar-mute [&_svg]:size-4">
        {def ? <Icon name={def.icon} /> : null}
      </span>
      <span className="min-w-0 flex-1 truncate">{def?.label ?? name}</span>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Editor />)
