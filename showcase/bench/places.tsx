// Isolated fullscreen bench for `Places` (R15): three places in an `AppShell`, each one kept as it was left and
// prepared before its first visit. `Report` draws its structure at once and waits only for its figures, in a
// `Loading` of skeletons of their size. «Use a web-style switch» swaps `Places` for a plain `screens[place]` with a
// screen that answers its load with nothing, the pattern `auditPlaces` reports.
import * as React from 'react'
import { Button, Cluster, Column, Heading, Input, Loading, Skeleton, Text } from '../../src/primitives'
import { FormField, ItemList, ItemRow } from '../../src/components'
import { useMedia } from '../../src/index'
import { AppShell, BottomTab, BottomTabs, NavItem, Places, Sidebar, SidebarGroup } from '../../src/layout'

type Place = 'inbox' | 'report' | 'settings'
const PLACES: readonly { id: Place; label: string }[] = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'report', label: 'Report' },
  { id: 'settings', label: 'Settings' },
]
const ROWS = Array.from({ length: 40 }, (_, i) => ({ id: `m${i}`, title: `Message ${i + 1}`, description: 'From the team' }))
const made: Record<Place, number> = { inbox: 0, report: 0, settings: 0 }
const numbered = new WeakMap<object, number>()
const FIGURES_AFTER = 400

/**
 * Which screen of its place this is (`data-instance`): 1 for a place that is kept. It is counted when the screen is
 * committed and shown, as its effects start: a render React sets aside and starts again makes no screen (under load it
 * does), and a place prepared out of sight gets its number on its first visit.
 */
function useInstance(place: Place) {
  const [screen] = React.useState(() => ({}))
  const [instance, setInstance] = React.useState<number>()
  React.useLayoutEffect(() => {
    if (!numbered.has(screen)) numbered.set(screen, (made[place] += 1))
    setInstance(numbered.get(screen))
  }, [screen, place])
  return instance
}

function Inbox() {
  const instance = useInstance('inbox')
  const [draft, setDraft] = React.useState('')
  return (
    <Column gap="lg" pad="lg" data-instance={instance}>
      <Heading level={1}>Inbox</Heading>
      <FormField label="Draft">
        <Input value={draft} onChange={(event) => setDraft(event.target.value)} />
      </FormField>
      <ItemList aria-label="Messages">
        {ROWS.map((row) => (
          <ItemRow key={row.id} title={row.title} description={row.description} />
        ))}
      </ItemList>
    </Column>
  )
}

/** The pattern: the head at once, the figures in skeletons of their size until they come. */
function Report() {
  const instance = useInstance('report')
  const [figures, setFigures] = React.useState<readonly string[] | null>(null)
  React.useEffect(() => {
    const timer = window.setTimeout(() => setFigures(['Sent 128', 'Read 96', 'Answered 41']), FIGURES_AFTER)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <Column gap="lg" pad="lg" data-instance={instance}>
      <Heading level={1}>Report</Heading>
      <Text variant="muted">This week</Text>
      {figures ? (
        <Column gap="sm" data-testid="report-figures">
          {figures.map((figure) => (
            <Text key={figure}>{figure}</Text>
          ))}
        </Column>
      ) : (
        <Loading label="Loading the figures" immediate>
          <Column gap="sm">
            <Skeleton line width={96} />
            <Skeleton line width={80} />
            <Skeleton line width={112} />
          </Column>
        </Loading>
      )}
    </Column>
  )
}

/** The defect: nothing at all until the data come. */
function WaitingReport() {
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), FIGURES_AFTER)
    return () => window.clearTimeout(timer)
  }, [])
  // design-check-ignore-next-line screen-first: the bench draws the defect that auditPlaces reports
  if (!ready) return null
  return (
    <Column gap="lg" pad="lg">
      <Heading level={1}>Report</Heading>
      <Text>Sent 128</Text>
    </Column>
  )
}

function SettingsPlace() {
  const instance = useInstance('settings')
  return (
    <Column gap="lg" pad="lg" data-instance={instance}>
      <Heading level={1}>Settings</Heading>
      <Text variant="muted">Nothing to set yet.</Text>
    </Column>
  )
}

export default function PlacesBench() {
  const [place, setPlace] = React.useState<Place>('inbox')
  const [web, setWeb] = React.useState(false)
  const [prepare, setPrepare] = React.useState(true)
  // On a phone the places are tabs at the foot, as in the starter.
  const narrow = useMedia('(width < 620px)')
  const screens: Record<Place, React.ReactNode> = {
    inbox: <Inbox />,
    report: web ? <WaitingReport /> : <Report />,
    settings: <SettingsPlace />,
  }
  return (
    <AppShell
      contentLabel={PLACES.find((p) => p.id === place)?.label ?? ''}
      bottomBar={
        narrow ? (
          <BottomTabs aria-label="Places" value={place} onValueChange={(to) => setPlace(to as Place)}>
            {PLACES.map((p) => (
              <BottomTab key={p.id} value={p.id}>
                {p.label}
              </BottomTab>
            ))}
          </BottomTabs>
        ) : undefined
      }
      sidebar={
        narrow ? undefined : (
        <Sidebar aria-label="Places">
          <SidebarGroup>
            {PLACES.map((p) => (
              <NavItem key={p.id} current={place === p.id} onClick={() => setPlace(p.id)}>
                {p.label}
              </NavItem>
            ))}
          </SidebarGroup>
          <Column gap="sm" pad="sm">
            <Text variant="note" data-testid="places-telemetry">
              place:{place} web:{String(web)} prepare:{String(prepare)}
            </Text>
            <Cluster gap="sm" wrap>
              <Button variant="outline" size="sm" onClick={() => setWeb((w) => !w)}>
                {web ? 'Use Places' : 'Use a web-style switch'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPrepare((p) => !p)}>
                {prepare ? 'Prepare none' : 'Prepare all'}
              </Button>
            </Cluster>
          </Column>
        </Sidebar>
        )
      }
    >
      {web ? screens[place] : <Places current={place} screens={screens} prepare={prepare} />}
    </AppShell>
  )
}
