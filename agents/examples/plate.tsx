// Plate: a day of meals with one protagonist: what is left to eat today, large, and everything else quieter under it.
// A whole app in the toolkit's frame, written by hand (showcase/written/plate.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { useState } from 'react'
import { useMedia } from '@acaprino/sigrid'
import { Cluster, Column, Grid, Icon, Progress, ProgressRing, Section, Text, type IconName } from '@acaprino/sigrid/primitives'
import { ItemList, ItemRow, Metric, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, NavItem, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer } from '@acaprino/sigrid/layout'

const APP_NAME = 'Plate'
const VIEWS = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'diary', label: 'Diary', icon: 'journal' },
  { id: 'stats', label: 'Stats', icon: 'stats' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type ViewId = typeof VIEWS[number]['id']

const TARGET = 2200
const MEALS = [
  { id: 'breakfast', name: 'Breakfast', dish: 'Wholegrain pancakes, yogurt and banana', kcal: 499, protein: 28, carbs: 62, fat: 14 },
  { id: 'lunch', name: 'Lunch', dish: 'Pasta with chicken and rocket', kcal: 730, protein: 46, carbs: 88, fat: 19 },
  { id: 'snack', name: 'Snack', dish: 'Apple and almonds', kcal: 210, protein: 6, carbs: 22, fat: 11 },
  { id: 'dinner', name: 'Dinner', dish: 'Salmon, potatoes and green beans', kcal: 640, protein: 42, carbs: 48, fat: 27 },
] as const
type Meal = typeof MEALS[number]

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
  // Under this width the frame is laid out as on a phone: the views are tabs at the foot.
  const narrow = useMedia('(width < 620px)')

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
        sidebar={
          narrow ? undefined : (
            <Sidebar aria-label="Views">
              <SidebarGroup>
                {VIEWS.map((item) => (
                  <NavItem key={item.id} current={view === item.id} onClick={() => setView(item.id)} icon={<Icon name={item.icon} />}>
                    {item.label}
                  </NavItem>
                ))}
              </SidebarGroup>
            </Sidebar>
          )
        }
        bottomBar={
          narrow ? (
            <BottomTabs aria-label="Views" value={view} onValueChange={(id) => setView(id as ViewId)}>
              {VIEWS.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
            </BottomTabs>
          ) : undefined
        }
      >
        {view === 'today' ? today : view === 'diary' ? diary : stats}
      </AppShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((item) => item.id !== id))} />
    </>
  )
}
