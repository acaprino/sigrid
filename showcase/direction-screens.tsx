// The reference app of the Style Directions pages: the same four screens in every direction, so that what differs from
// one direction to the next is the direction and nothing else. Each screen is one of the layouts an app is usually made
// of (a protagonist over a plain list, a list read at a glance, a feed of cards, a page of settings), drawn through
// `DirectionShell` with the direction's own frame, on a computer and on a phone, from Sigrid's parts alone.
import * as React from 'react'
import { directionFrame, type DirectionId } from '../src/index'
import { Badge, Button, Card, Checkbox, Column, Icon, ProgressRing, Section, Switch, Text } from '../src/primitives'
import { DescriptionList, ItemGroup, ItemList, ItemRow, SettingRow } from '../src/components'
import { DirectionShell, StatusBar, StatusCell, ToolbarButton, WindowControls, type DirectionPlace } from '../src/layout'

export type ReferenceScreenId = 'today' | 'tasks' | 'projects' | 'settings'

/** The four screens, in the order they are shown: the places of the reference app. */
export const REFERENCE_SCREENS: readonly (DirectionPlace & { readonly id: ReferenceScreenId; readonly layout: string })[] = [
  { id: 'today', label: 'Today', icon: 'now', layout: 'One protagonist over a plain list' },
  { id: 'tasks', label: 'Tasks', icon: 'tasks', count: 3, countLabel: 'due', layout: 'A list read at a glance' },
  { id: 'projects', label: 'Projects', icon: 'folder', ground: 'quiet', layout: 'A feed of cards' },
  { id: 'settings', label: 'Settings', icon: 'settings', layout: 'A page of settings' },
]

type Task = { readonly id: string; readonly title: string; readonly day: string; readonly today?: boolean; readonly project: string; readonly repeats?: boolean }

const TASKS: readonly Task[] = [
  { id: 't1', title: 'Send the survey to the tenants', day: 'Today', today: true, project: 'Via Roma 12' },
  { id: 't2', title: 'Confirm the electrician', day: 'Today', today: true, project: 'Via Roma 12' },
  { id: 't3', title: 'Order the kitchen tiles', day: 'Today', today: true, project: 'Kitchen' },
  { id: 't4', title: 'Renew the site insurance', day: 'Fri 12', project: 'Office', repeats: true },
  { id: 't5', title: 'Measure the east wall again', day: 'Mon 15', project: 'Kitchen' },
  { id: 't6', title: 'File the November receipts', day: 'Tue 16', project: 'Office', repeats: true },
]

const PROJECTS = [
  { id: 'p1', name: 'Via Roma 12', note: 'Two flats, full renovation', state: 'On site', facts: [{ name: 'Open tasks', value: '7' }, { name: 'Budget used', value: '62%' }, { name: 'Handover', value: '14 Feb' }] },
  { id: 'p2', name: 'Kitchen', note: 'Casa Bianchi, ground floor', state: 'Ordering', facts: [{ name: 'Open tasks', value: '4' }, { name: 'Budget used', value: '31%' }, { name: 'Handover', value: '20 Jan' }] },
  { id: 'p3', name: 'Office', note: 'Everything that is not a site', state: 'Ongoing', facts: [{ name: 'Open tasks', value: '2' }, { name: 'Budget used', value: '—' }, { name: 'Handover', value: '—' }] },
] as const

const TODAY = TASKS.filter((task) => task.today)
const DONE_BEFORE = 5
const DAY_TOTAL = DONE_BEFORE + TODAY.length

/** One of the four reference screens inside a direction's own frame. */
export function ReferenceApp({
  direction,
  screen,
  onScreenChange,
  desktop,
  animated,
}: {
  direction: DirectionId
  screen: ReferenceScreenId
  onScreenChange: (screen: ReferenceScreenId) => void
  desktop: boolean
  animated: boolean
}) {
  const frame = directionFrame(direction)
  const [done, setDone] = React.useState<readonly string[]>([])
  const [settings, setSettings] = React.useState({ digest: true, quiet: false, archive: true })
  const tick = (id: string) => setDone((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))
  const doneToday = DONE_BEFORE + TODAY.filter((task) => done.includes(task.id)).length

  const row = (task: Task) => {
    const ticked = done.includes(task.id)
    return (
      <ItemRow
        key={task.id}
        title={task.title}
        ledger={{
          start: task.today ? <Text tone="spot">{task.day}</Text> : task.day,
          text: task.project,
          end: task.repeats ? <><Icon name="repeat" /><Text srOnly>Repeats</Text></> : undefined,
        }}
        done={ticked}
        onClick={() => tick(task.id)}
        control={<Checkbox aria-label={`${ticked ? 'Not done' : 'Complete'}: ${task.title}`} checked={ticked} onCheckedChange={() => tick(task.id)} />}
      />
    )
  }

  const body =
    screen === 'today' ? (
      <Column gap="xl" pad="lg" width="page">
        <Column align="center" gap="sm">
          <ProgressRing size="lg" aria-label="Tasks done today" value={doneToday} max={DAY_TOTAL} valueText={`${doneToday} of ${DAY_TOTAL} done`} caption={`of ${DAY_TOTAL} done`}>
            {doneToday}
          </ProgressRing>
        </Column>
        <Section title="Still to do" icon={<Icon name="tasks" />} end={<Text variant="note">{TODAY.length - (doneToday - DONE_BEFORE)} left</Text>}>
          <ItemList flush aria-label="Tasks of today">
            {TODAY.map((task) => {
              const ticked = done.includes(task.id)
              return (
                <ItemRow
                  key={task.id}
                  title={task.title}
                  description={task.project}
                  done={ticked}
                  onClick={() => tick(task.id)}
                  control={<Checkbox aria-label={`${ticked ? 'Not done' : 'Complete'}: ${task.title}`} checked={ticked} onCheckedChange={() => tick(task.id)} />}
                />
              )
            })}
          </ItemList>
        </Section>
      </Column>
    ) : screen === 'tasks' ? (
      <Column gap="lg" pad="lg" width="page">
        <ItemGroup title="Today" count={TODAY.length} prominent flush variant="raised">
          <ItemList aria-label="Today">{TODAY.map(row)}</ItemList>
        </ItemGroup>
        <ItemGroup title="Later" count={TASKS.length - TODAY.length} prominent flush variant="raised">
          <ItemList aria-label="Later">{TASKS.filter((task) => !task.today).map(row)}</ItemList>
        </ItemGroup>
      </Column>
    ) : screen === 'projects' ? (
      <Column gap="lg" pad="lg" width="page">
        {PROJECTS.map((project) => (
          <Card key={project.id} as="article" title={project.name} description={project.note} end={<Badge variant="secondary">{project.state}</Badge>}>
            <DescriptionList values="end" aria-label={`${project.name} at a glance`} items={[...project.facts]} />
          </Card>
        ))}
      </Column>
    ) : (
      <Column gap="lg" pad="lg" width="page">
        <Card title="Notices" description="What reaches you, and when">
          <Column gap="xs">
            <SettingRow
              label="Morning digest"
              description="What is due today, at 8:30"
              control={<Switch aria-label="Morning digest" checked={settings.digest} onCheckedChange={(digest) => setSettings((s) => ({ ...s, digest }))} animated={animated} />}
            />
            <SettingRow
              label="Quiet hours"
              description="No notices outside working hours"
              control={<Switch aria-label="Quiet hours" checked={settings.quiet} onCheckedChange={(quiet) => setSettings((s) => ({ ...s, quiet }))} animated={animated} />}
            />
            <SettingRow
              label="Archive by itself"
              description="Closed projects leave the list after 30 days"
              control={<Switch aria-label="Archive by itself" checked={settings.archive} onCheckedChange={(archive) => setSettings((s) => ({ ...s, archive }))} animated={animated} />}
            />
          </Column>
        </Card>
      </Column>
    )

  // The app's one action: in the middle of the tabs at the foot where the direction puts it there, else in the head.
  const actionInBar = direction === 'kinetic' || direction === 'desk'
  const showsStatus = desktop ? frame.statusBar : frame.narrowStatus === true

  return (
    <DirectionShell
      direction={direction}
      desktop={desktop}
      animated={animated}
      brand="Fieldwork"
      places={REFERENCE_SCREENS}
      place={screen}
      onPlaceChange={(id) => onScreenChange(id as ReferenceScreenId)}
      windowControls={
        desktop && frame.top !== 'none' ? (
          <div inert aria-hidden="true" className="flex self-stretch">
            <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
          </div>
        ) : undefined
      }
      tools={
        <ToolbarButton label="New task" icon={<Icon name="plus" />} variant="default" onClick={() => {}}>
          New task
        </ToolbarButton>
      }
      bottomAction={actionInBar ? { label: 'New task', onClick: () => {} } : undefined}
      pageHead={actionInBar ? undefined : { end: <Button size="icon-sm" aria-label="New task"><Icon name="plus" /></Button> }}
      status={
        showsStatus ? (
          <StatusBar aria-label="Day status">
            <StatusCell tone="success">Synced</StatusCell>
            <StatusCell mono>{`${doneToday} / ${DAY_TOTAL} done`}</StatusCell>
          </StatusBar>
        ) : undefined
      }
    >
      {body}
    </DirectionShell>
  )
}
