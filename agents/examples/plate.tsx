// Plate: a day of meals with one protagonist: what is left to eat today, large, and everything else quieter under it.
// A whole app in the toolkit's frame, written by hand (showcase/written/plate.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// The plan is a feed of cards on the quiet ground, one for each meal: its picture, its name, what is in it. A press on
// a card opens the meal, which on a phone is a page.
import { useState } from 'react'
import { Badge, Button, Card, Cluster, Column, Grid, Heading, Icon, Picture, Progress, ProgressRing, Section, Text, type IconName } from '@acaprino/sigrid/primitives'
import { DescriptionList, ItemList, ItemRow, Metric, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, Inspector, NavItem, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'

const APP_NAME = 'Plate'
const VIEWS = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'plan', label: 'Plan', icon: 'date' },
  { id: 'diary', label: 'Diary', icon: 'journal' },
  { id: 'stats', label: 'Stats', icon: 'stats' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type ViewId = typeof VIEWS[number]['id']

const TARGET = 2200
// The picture of a dish, drawn here so the example needs no file: an app gives the address of its photograph, and a
// feed is as good as its photographs. A plate seen from above, with what is on it in three colours.
const SPOTS = [[168, 150, 46, 0], [236, 168, 40, 1], [196, 226, 44, 0], [150, 214, 30, 2], [228, 236, 26, 2], [206, 140, 24, 1], [252, 206, 22, 0], [176, 184, 26, 1], [214, 196, 30, 2]] as const
// design-check-ignore-next-line color-value: the colours of a sample picture, which are content
const drawn = (...food: readonly [string, string, string]) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#e4dfd6"/><circle cx="204" cy="208" r="172" fill="#d6d0c5"/><circle cx="200" cy="200" r="170" fill="#fbfaf7"/><circle cx="200" cy="200" r="128" fill="none" stroke="#efebe3" stroke-width="3"/>${SPOTS.map(([x, y, r, at]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${food[at]}"/>`).join('')}</svg>`)}`
// design-check-ignore-next-line color-value: the colours of four sample pictures, which are content
const PICTURES = { breakfast: drawn('#f4e3c1', '#c98a4b', '#f7f3ea'), lunch: drawn('#e9d8a6', '#4f8a3c', '#c8553d'), snack: drawn('#f2efe6', '#b8413a', '#b98a5a'), dinner: drawn('#f1ede2', '#f0a58f', '#6aa35b') }
const MEALS = [
  { id: 'breakfast', name: 'Breakfast', dish: 'Wholegrain pancakes, yogurt and banana', kcal: 499, protein: 28, carbs: 62, fat: 14, parts: [['Wholegrain pancakes', '2'], ['Greek yogurt', '150 g'], ['Banana', '100 g'], ['Almonds', '15 g']] },
  { id: 'lunch', name: 'Lunch', dish: 'Pasta with chicken and rocket', kcal: 730, protein: 46, carbs: 88, fat: 19, parts: [['Wholegrain pasta', '200 g'], ['Chicken breast', '150 g'], ['Peppers', '100 g'], ['Rocket', '40 g']] },
  { id: 'snack', name: 'Snack', dish: 'Apple and almonds', kcal: 210, protein: 6, carbs: 22, fat: 11, parts: [['Apple', '1'], ['Almonds', '20 g']] },
  { id: 'dinner', name: 'Dinner', dish: 'Salmon, potatoes and green beans', kcal: 640, protein: 42, carbs: 48, fat: 27, parts: [['Salmon', '160 g'], ['Potatoes', '250 g'], ['Green beans', '150 g']] },
] as const
type Meal = typeof MEALS[number]
const parts = (meal: Meal) => meal.parts.map(([name, value]) => ({ name, value }))

// What is measured beside the energy, each with the colour the app gives it (`Progress color`).
const MACROS = [
  { id: 'protein', label: 'Protein', target: 148, color: 'red' },
  { id: 'carbs', label: 'Carbs', target: 241, color: 'amber' },
  { id: 'fat', label: 'Fat', target: 73, color: 'blue' },
] as const

const number = new Intl.NumberFormat('en')

export function App() {
  const [view, setView] = useState<ViewId>('today')
  const [eaten, setEaten] = useState<readonly string[]>(['breakfast'])
  const [notices, setNotices] = useState<ToastItem[]>([])
  // The meal a card opened, and whether its page is shown: the page keeps its meal while it closes.
  const [opened, setOpened] = useState<Meal>(MEALS[0])
  const [detail, setDetail] = useState(false)

  const logged = MEALS.filter((meal) => eaten.includes(meal.id))
  const sum = (key: 'kcal' | 'protein' | 'carbs' | 'fat') => logged.reduce((total, meal) => total + meal[key], 0)
  const left = Math.max(TARGET - sum('kcal'), 0)
  const next = MEALS.find((meal) => !eaten.includes(meal.id))

  function log(meal: Meal) {
    setEaten((ids) => [...ids, meal.id])
    setNotices((list) => [...list, { id: `${meal.id}-${Date.now()}`, text: `Logged «${meal.name}»`, undo: { onClick: () => setEaten((ids) => ids.filter((id) => id !== meal.id)) } }])
  }

  const today = (
    <Column gap="xl" pad="lg" width="page">
      {/* The protagonist: one figure, the largest thing on the screen, with nothing beside it. */}
      <Column align="center" gap="lg">
        <ProgressRing size="lg" aria-label="Energy eaten today" value={sum('kcal')} max={TARGET} valueText={`${number.format(left)} kcal left of ${number.format(TARGET)}`} caption="kcal left">
          {number.format(left)}
        </ProgressRing>
        {/* Its supporting facts: smaller, quieter, one line each. */}
        <Cluster gap="lg" justify="center" wrap={false}>
          {MACROS.map((macro) => (
            <Column key={macro.id} gap="xs">
              <Text variant="note">{macro.label}</Text>
              <Text variant="strong">{sum(macro.id)} <Text variant="muted">/ {macro.target} g</Text></Text>
              <Progress size="sm" aria-label={macro.label} value={sum(macro.id)} max={macro.target} color={macro.color} valueText={`${sum(macro.id)} of ${macro.target} grams`} />
            </Column>
          ))}
        </Cluster>
      </Column>

      {/* The rest of the day: a plain list. The next meal is the one row that asks for attention. */}
      <Section title="Meals" icon={<Icon name="meal" />} end={<Text variant="note">{logged.length} of {MEALS.length} logged</Text>}>
        <ItemList aria-label="Meals of today">
          {MEALS.map((meal) => (
            <ItemRow
              key={meal.id}
              title={meal.name}
              description={meal.dish}
              meta={`${meal.kcal} kcal`}
              done={eaten.includes(meal.id)}
              unread={meal === next}
              onClick={eaten.includes(meal.id) ? undefined : () => log(meal)}
            />
          ))}
        </ItemList>
      </Section>
    </Column>
  )

  const plan = (
    <Column gap="lg" pad="lg" width="page">
      <Column gap="xs">
        <Heading size="page">Monday</Heading>
        <Text variant="muted">{MEALS.length} meals · {number.format(MEALS.reduce((total, meal) => total + meal.kcal, 0))} kcal</Text>
      </Column>
      {/* A card for each meal: its picture to the card's edge, its name the largest text, what is in it under it. */}
      {MEALS.map((meal) => (
        <Card
          key={meal.id}
          as="article"
          media={<Picture src={PICTURES[meal.id]} alt="" />}
          mediaSide="start"
          title={meal.name}
          description={meal.dish}
          end={<Badge variant="secondary">{meal.kcal} kcal</Badge>}
          onClick={() => { setOpened(meal); setDetail(true) }}
        >
          <DescriptionList values="end" aria-label={`What is in ${meal.name}`} items={parts(meal)} />
        </Card>
      ))}
    </Column>
  )

  const diary = (
    <Column gap="xl" pad="lg" width="page">
      <Metric size="lg" variant="plain" label="Eaten today" value={`${number.format(sum('kcal'))} kcal`} caption={`of ${number.format(TARGET)}`} />
      <ItemList aria-label="What was eaten today">
        {logged.map((meal) => <ItemRow key={meal.id} plain title={meal.name} description={meal.dish} meta={`${meal.kcal} kcal`} />)}
      </ItemList>
    </Column>
  )

  const stats = (
    <Column gap="xl" pad="lg" width="page">
      <Metric size="lg" variant="plain" label="Average this week" value="2,140 kcal" delta={{ value: '-3%', direction: 'down', tone: 'neutral' }} caption="against last week" sparkline={[2260, 2190, 2080, 2210, 2050, 2120, 2140]} />
      <Grid min="sm">
        <Metric label="Protein" value="141 g" caption="a day" variant="quiet" />
        <Metric label="Days on target" value="5" caption="of 7" variant="quiet" />
      </Grid>
    </Column>
  )

  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME
  return (
    <>
      <AppShell
        contentLabel={viewLabel}
        // The feed of cards lies on the quiet ground; the lists and the figures on the page.
        ground={view === 'plan' ? 'quiet' : 'paper'}
        inspector={
          <Inspector
            title={opened.name}
            open={detail && view === 'plan'}
            onOpenChange={setDetail}
            footer={
              <Button disabled={eaten.includes(opened.id)} onClick={() => { log(opened); setDetail(false) }}>
                {eaten.includes(opened.id) ? 'Logged' : 'Log this meal'}
              </Button>
            }
          >
            <Column gap="lg">
              <Picture src={PICTURES[opened.id]} alt="" ratio="wide" />
              <Column gap="xs">
                <Text variant="strong">{opened.dish}</Text>
                <Text variant="note">{opened.kcal} kcal · {opened.protein} g protein · {opened.carbs} g carbs · {opened.fat} g fat</Text>
              </Column>
              <DescriptionList values="end" aria-label={`What is in ${opened.name}`} items={parts(opened)} />
            </Column>
          </Inspector>
        }
        titleBar={
          <TitleBar>
            <Toolbar aria-label={APP_NAME}>
              <ToolbarBrand name={APP_NAME} page={viewLabel} />
              <ToolbarSpacer />
              <ToolbarButton label="Log the next meal" variant="default" icon={<Icon name="plus" />} disabled={!next} onClick={() => next && log(next)}>
                Log meal
              </ToolbarButton>
            </Toolbar>
          </TitleBar>
        }
        sidebar={<Views at="side" view={view} onView={setView} />}
        bottomBar={<Views at="foot" view={view} onView={setView} />}
      >
        {view === 'today' ? today : view === 'plan' ? plan : view === 'diary' ? diary : stats}
      </AppShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((item) => item.id !== id))} />
    </>
  )
}

// The views of the app, where the frame has room for them: in the sidebar on a wide frame, as tabs at the foot on a
// narrow one. The frame tells which (`useAppShell`), so the app follows its own width and not the window's.
function Views({ at, view, onView }: { at: 'side' | 'foot'; view: ViewId; onView: (view: ViewId) => void }) {
  const narrow = useAppShell().sidebar === 'drawer'
  if (narrow !== (at === 'foot')) return null
  if (at === 'foot') {
    return (
      <BottomTabs aria-label="Views" value={view} onValueChange={(id) => onView(id as ViewId)}>
        {VIEWS.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
      </BottomTabs>
    )
  }
  return (
    <Sidebar aria-label="Views">
      <SidebarGroup>
        {VIEWS.map((item) => (
          <NavItem key={item.id} current={view === item.id} onClick={() => onView(item.id)} icon={<Icon name={item.icon} />}>
            {item.label}
          </NavItem>
        ))}
      </SidebarGroup>
    </Sidebar>
  )
}
