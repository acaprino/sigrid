// The sections of the gallery for the dock and the menu on a thing: a dock of panels (Dockview, in the toolkit's look)
// whose content keeps its own state when a tab is moved, floated or its group filled (each panel counts up on its own,
// so a restart would show), and a list whose rows have a menu with the right button or the Menu key.
import * as React from 'react'
import { Dock, DockTab, dockTabMenu, type DockTabParams, type DockviewApi, type IDockviewPanelHeaderProps, type IDockviewPanelProps } from '../src/dock'
import { Button, Column, Cluster, Text } from '../src/primitives'
import { ContextMenu, ItemList, ItemRow, type ContextMenuEntry } from '../src/components'
import { useWords } from '../src/words'
import { Code, Row, Section } from './parts'

/** A panel with a life of its own: it counts the seconds it has been mounted, and a button that counts presses. */
function Session({ api }: IDockviewPanelProps<DockTabParams>) {
  const [seconds, setSeconds] = React.useState(0)
  const [presses, setPresses] = React.useState(0)
  React.useEffect(() => {
    const timer = setInterval(() => setSeconds((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <Column gap="sm" pad="md">
      <Text as="p">{api.title}</Text>
      <Text as="p" variant="soft">
        Mounted for {seconds} s. A tab that is moved, floated or filled does not start again.
      </Text>
      <Cluster>
        <Button variant="outline" size="sm" onClick={() => setPresses((n) => n + 1)}>
          Pressed {presses}
        </Button>
      </Cluster>
    </Column>
  )
}

/** The log's tab counts its lines: the count is the app's, `DockTab` draws it. */
function LogTab(props: IDockviewPanelHeaderProps) {
  const [lines, setLines] = React.useState(3)
  React.useEffect(() => {
    const timer = setInterval(() => setLines((n) => n + 1), 2500)
    return () => clearInterval(timer)
  }, [])
  return <DockTab {...props} count={lines} countLabel={(n) => (n === 1 ? 'line' : 'lines')} />
}

const COMPONENTS = { session: Session }
const TABS = { log: LogTab }

function lay(api: DockviewApi) {
  api.addPanel({ id: 'build', title: 'Build', component: 'session', params: { icon: 'terminal' } })
  api.addPanel({ id: 'tests', title: 'Tests', component: 'session', params: { icon: 'terminal' } })
  api.addPanel({ id: 'notes', title: 'Notes', component: 'session', params: { icon: 'file', closable: false } })
  api.addPanel({ id: 'server', title: 'Server log', component: 'session', tabComponent: 'log', params: { icon: 'code' }, position: { referencePanel: 'build', direction: 'right' }, initialWidth: 320 })
  api.addPanel({ id: 'shell-1', title: 'Shell', component: 'session', params: { color: '#2f9e6e' }, position: { referencePanel: 'server', direction: 'below' } })
  api.getPanel('build')?.api.setActive()
}

export function Docks({ animated }: { animated: boolean }) {
  const words = useWords().dock
  const [saved, setSaved] = React.useState<string>('nothing yet')
  const [marked, setMarked] = React.useState<string | null>(null)
  const [last, setLast] = React.useState('nothing yet')
  const api = React.useRef<DockviewApi | null>(null)
  const count = React.useRef(1)
  const addShell = () => {
    const dock = api.current
    if (!dock) return
    count.current += 1
    dock.addPanel({ id: `shell-${count.current}`, title: `Shell ${count.current}`, component: 'session', params: { icon: 'terminal' } })
  }
  return (
    <Section
      id="dock"
      title="Dock and ContextMenu"
      note={
        <>
          A dock of panels: Dockview (<Code>@acaprino/sigrid/dock</Code>) in the toolkit&rsquo;s look and words. Drag a tab by its title: onto a strip to put it in order, onto a group to join it, onto a side to split there, out
          of the grid to float it. A group&rsquo;s bar floats it, puts it back and fills the dock with it; a tab&rsquo;s menu (right button, Menu key) closes, fills and floats. The content of a panel is drawn once: moving it never
          restarts it. The app keeps the layout (<Code>onLayoutChange</Code>, put back with <Code>layout</Code>). A menu on a thing, <Code>ContextMenu</Code>, is on every row of the list below.
        </>
      }
    >
      <Row label="groups, tabs and floating groups">
        <div data-sample="dock" className="h-96 w-full max-w-5xl overflow-hidden rounded-lg border border-line">
          <Dock
            label="Sessions"
            animated={animated}
            components={COMPONENTS}
            tabComponents={TABS}
            defaultLayout={lay}
            onReady={(ready) => {
              api.current = ready
            }}
            onLayoutChange={(layout) => setSaved(`${Object.keys(layout.panels).length} panels, ${layout.floatingGroups?.length ?? 0} floating`)}
            groupActions={['float', 'maximize', 'close']}
            getTabContextMenuItems={(params) => [{ label: `Mark ${params.panel.title ?? ''}`, action: () => setMarked(params.panel.title ?? null) }, { element: separatorLine() }, ...dockTabMenu(params, words)]}
          />
        </div>
        <Cluster>
          <Button variant="outline" size="sm" onClick={addShell}>
            New shell
          </Button>
          <Text as="p" variant="soft">
            Layout kept: {saved}. {marked ? `Last menu action: Mark ${marked}.` : 'The first entry of a tab’s menu is the app’s.'}
          </Text>
        </Cluster>
      </Row>
      <Row label="a menu on a thing">
        <div data-sample="context-menu" className="w-full max-w-md">
          {/* One menu around the whole list: the row is read from the element pressed. */}
          <ContextMenu animated={animated} label="Actions for the session" items={(target) => rowMenu(target.closest('li')?.textContent ?? 'the session', setLast)}>
            <ItemList aria-label="Sessions with a menu">
              {['Plan the release', 'Review the diff', 'Write the notes'].map((title) => (
                <ItemRow key={title} title={title} onClick={() => setLast(`opened ${title}`)} />
              ))}
            </ItemList>
          </ContextMenu>
          <Text as="p" variant="soft">
            Right button or Menu key on a row; last action: {last}.
          </Text>
        </div>
      </Row>
    </Section>
  )
}

function separatorLine(): HTMLElement {
  const line = document.createElement('div')
  line.className = 'dv-context-menu-separator'
  return line
}

function rowMenu(title: string, say: (text: string) => void): ContextMenuEntry[] {
  return [
    { label: 'Open', icon: 'folderOpen', onSelect: () => say(`open ${title}`) },
    { label: 'Rename', icon: 'rename', shortcut: 'F2', onSelect: () => say(`rename ${title}`) },
    { label: 'Move to', icon: 'move', items: [{ label: 'Inbox', icon: 'inbox', onSelect: () => say(`${title} to the inbox`) }, { label: 'Archive', icon: 'archive', onSelect: () => say(`${title} to the archive`) }] },
    'separator',
    { label: 'Delete', icon: 'delete', destructive: true, shortcut: 'Del', onSelect: () => say(`delete ${title}`) },
  ]
}
