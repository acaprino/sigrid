// The layouts of the example apps: every whole app of the showcase, live, with the frame it chose for what it does.
// The frame is the app's own (a `ThemeShell frame`, or `AppShell` composed by hand), never its theme's: each app is
// shown here on the neutral base, and keeps the same structure under any theme.
import * as React from 'react'
import type { ThemeScheme } from '../src/index'
import { Button, Column, Icon, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { DescriptionList } from '../src/components'
import { ChoiceGallery, Code, Section, Step } from './parts'
import { ExampleAppRenderer, IsolatedThemeStage, exampleInfo } from './theme-page'

type AppId = 'ashfall' | 'kinetic' | 'meridian' | 'dreamdiver' | 'margin' | 'brera' | 'neotokyo'
type Nav = 'sidebar' | 'tabs' | 'rail'

/** What the drawing of an app's frame shows, and what is said under its live preview. */
type AppLayout = {
  readonly id: AppId
  readonly name: string
  /** What the app is for, in a few words: the line under its name in the gallery. */
  readonly use: string
  readonly nav: Nav
  readonly top: 'bar' | 'menu' | 'none'
  /** A second column beside the places (a form, a list of projects). */
  readonly panel?: boolean
  /** Details docked at the end. */
  readonly inspector?: boolean
  readonly foot?: boolean
  readonly code: string
  readonly places: string
  readonly around: string
  readonly phone: string
}

const APPS: readonly AppLayout[] = [
  {
    id: 'ashfall', name: 'Venti Workspace', use: 'Back office: mail, cases, agenda', nav: 'sidebar', top: 'menu',
    code: '<ThemeShell frame="workspace">',
    places: 'A whole sidebar, with the areas of the office under the five places',
    around: 'A menu bar with the search in its middle. No status, no foot',
    phone: 'Tabs at the foot, each screen under its own large name',
  },
  {
    id: 'kinetic', name: 'Phazly', use: 'A daily tracker, made for the phone', nav: 'sidebar', top: 'none',
    code: '<ThemeShell frame="feed">',
    places: 'A sidebar as tall as the window, with no bar over it',
    around: 'Nothing: the content takes the whole height',
    phone: 'Tabs at the foot with the one action in their middle',
  },
  {
    id: 'meridian', name: 'Atlante', use: 'An explorer: a form, a map, results', nav: 'sidebar', top: 'none', panel: true, inspector: true,
    code: '<AppShell sidebar={…} inspector={…}> with a SplitPane',
    places: 'A sidebar as tall as the window: three places, then the recent scans',
    around: 'The form beside the map, the results docked at the end. Composed by hand on AppShell: no named frame has four columns',
    phone: 'The map takes the screen; the form and the results open over it',
  },
  {
    id: 'dreamdiver', name: 'Daodan Studio', use: 'A creative suite with a few views', nav: 'tabs', top: 'bar', panel: true, foot: true,
    code: '<ThemeShell frame="suite">',
    places: 'Tabs in the title bar, after the app',
    around: 'The work on one sheet, a second sidebar for the projects, the status under the bar',
    phone: 'Tabs at the foot; the projects open in a drawer',
  },
  {
    id: 'margin', name: 'Margin Workstation', use: 'A dense desktop terminal', nav: 'tabs', top: 'menu', foot: true,
    code: "<ThemeShell frame={extendFrame('workstation', { window: 'square' })}>",
    places: 'Tabs in a low bar, after the menus (or a row of labelled keys)',
    around: 'Menus flush in the bar, a tape of quotes under it, the status and the keys at the foot',
    phone: 'Three tabs at the foot and the order ticket as the one action',
  },
  {
    id: 'brera', name: 'Brera Console', use: 'Reports for a board: figures, tables', nav: 'tabs', top: 'bar', foot: true,
    code: "<ThemeShell frame={{ id: 'suite', shell: 'line', nav: 'tabs', bar: 'tall', searchBar: 'inset', foot: 'status', … }}>",
    places: 'Tabs in a tall title bar, words alone',
    around: 'The search in the bar, the status at the foot, the whole width for the figures',
    phone: 'Tabs at the foot, each screen under its own large name',
  },
  {
    id: 'neotokyo', name: 'Relay HUD', use: 'A console that watches a system', nav: 'rail', top: 'bar', foot: true,
    code: '<ThemeShell frame="hud">',
    places: 'A rail of icons, so the readings keep the width',
    around: 'A low bar, the status under it, the keys that work now at the foot',
    phone: 'Tabs at the foot; the status strip is left out',
  },
]

/** A small drawing of an app's regions, shown inside its option before it is chosen. */
function AppMini({ app }: { app: AppLayout }) {
  const line = 'rounded-sm bg-ink/20'
  return (
    <div className="flex h-16 w-full flex-col overflow-hidden rounded-md bg-paper outline-1 -outline-offset-1 outline-(--image-outline)">
      {app.top === 'none' ? null : (
        <div className="flex h-3 shrink-0 items-center gap-1 border-b border-line px-2">
          <span className="size-1.5 rounded-sm bg-primary" />
          {app.top === 'menu' ? <span className={`h-1 w-4 ${line}`} /> : null}
          {app.nav === 'tabs' ? (
            <>
              <span className="ms-1 h-1 w-3 rounded-sm bg-ink/60" />
              <span className={`h-1 w-3 ${line}`} />
              <span className={`h-1 w-3 ${line}`} />
            </>
          ) : null}
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        {app.nav === 'sidebar' ? (
          <div className="flex w-7 shrink-0 flex-col gap-1 border-e border-line bg-sidebar-paper p-2">
            <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
            <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" />
            <span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
          </div>
        ) : null}
        {app.nav === 'rail' ? (
          <div className="flex w-3 shrink-0 flex-col items-center gap-1 border-e border-line bg-sidebar-paper py-2">
            <span className="size-1.5 rounded-sm bg-sidebar-selected" />
            <span className="size-1.5 rounded-sm bg-sidebar-ink/25" />
            <span className="size-1.5 rounded-sm bg-sidebar-ink/20" />
          </div>
        ) : null}
        {app.panel ? (
          <div className="flex w-6 shrink-0 flex-col gap-1 border-e border-line p-1.5">
            <span className={`h-1 w-full ${line}`} />
            <span className={`h-1 w-2/3 ${line}`} />
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-1 p-2">
          <span className="h-1.5 w-1/2 rounded-sm bg-ink/50" />
          <span className={`h-1 w-full ${line}`} />
          <span className={`h-1 w-3/4 ${line}`} />
        </div>
        {app.inspector ? (
          <div className="flex w-6 shrink-0 flex-col gap-1 border-s border-line p-1.5">
            <span className={`h-1 w-full ${line}`} />
            <span className={`h-1 w-1/2 ${line}`} />
          </div>
        ) : null}
      </div>
      {app.foot ? <div className="h-2 shrink-0 border-t border-line bg-sidebar-paper" /> : null}
    </div>
  )
}

const NO_PICK = {}

export default function AppLayouts({ animated, scheme }: { animated: boolean; scheme: ThemeScheme }) {
  const [id, setId] = React.useState<AppId>('ashfall')
  const [device, setDevice] = React.useState<'desktop' | 'phone'>('desktop')
  const app = APPS.find((entry) => entry.id === id)!
  const [place, setPlace] = React.useState(() => exampleInfo(id).places[0]!.id)
  const phone = device === 'phone'

  return (
    <Section
      id="app-layouts"
      icon="layout"
      title="Layouts of the example apps"
      note="Seven whole apps, each in the frame it chose for what it does. The frame is the app's own: it is the same under every theme, so each one is shown here on the neutral base."
    >
      <Step n={1} title="Choose an app" hint={app.use}>
        <ChoiceGallery<AppId>
          label="Example app"
          narrow="wrap"
          value={id}
          onValueChange={(next) => {
            setId(next)
            setPlace(exampleInfo(next).places[0]!.id)
          }}
          options={APPS.map((entry) => ({ value: entry.id, label: entry.name, description: entry.use, preview: <AppMini app={entry} /> }))}
        />
      </Step>
      <Step
        n={2}
        title="Try it"
        hint={phone ? app.phone : 'The app works: move between its places.'}
        end={
          <ToggleGroup aria-label="Where the app runs" value={device} onValueChange={(next) => (next === 'desktop' || next === 'phone') && setDevice(next)} animated={animated}>
            <ToggleGroupItem value="desktop">Computer</ToggleGroupItem>
            <ToggleGroupItem value="phone">Phone</ToggleGroupItem>
          </ToggleGroup>
        }
      >
        <IsolatedThemeStage
          stageId="app-layout"
          choice="base"
          scheme={scheme}
          pick={NO_PICK}
          desktop={!phone}
          width={phone ? 390 : undefined}
          height={phone ? 720 : 600}
          label={`${app.name} live preview`}
        >
          <ExampleAppRenderer
            key={id}
            colors={NO_PICK}
            exampleId={id}
            choice="base"
            scheme={scheme}
            onToggleScheme={() => {}}
            desktop={!phone}
            activePlace={place}
            onPlaceChange={setPlace}
            animated={animated}
          />
        </IsolatedThemeStage>
      </Step>
      <Column gap="sm" width="prose">
        <DescriptionList
          aria-label={`The frame of ${app.name}`}
          items={[
            { name: 'Frame', value: <Code>{app.code}</Code> },
            { name: 'Places', value: app.places },
            { name: 'Around the work', value: app.around },
            { name: 'On a phone', value: app.phone },
          ]}
        />
        <Text variant="soft">The same app in another theme keeps this frame: only its look changes.</Text>
        <Button variant="outline" size="sm" asChild className="self-start">
          <a href={`theme-bench.html?theme=base&app=${id}`} target="_blank" rel="noopener noreferrer">
            Open {app.name} in a whole window
            <Icon name="external" />
          </a>
        </Button>
      </Column>
    </Section>
  )
}
