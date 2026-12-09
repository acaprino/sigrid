// Plate: a day of meals with one protagonist — what is left to eat today, large — over a live bento dashboard of
// A whole app in the toolkit's frame, written by hand (showcase/written/plate.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// resizable widgets (macros, hydration, next meal and weekly trend) and a plain meal list under them.
// The plan is a week: a strip of its days, and under it a feed of cards on the quiet ground, one for each meal of the
// chosen day: its picture, its name, what is in it. A press on a card opens the meal, which on a phone is a page.
// On a phone each screen begins with its own name, large (`PageHead`); in a window the app keeps its title bar.
import { useState, type ReactNode } from 'react'
import { Badge, Button, Card, Cluster, Column, Grid, Heading, Icon, Picture, Progress, ProgressRing, ProgressSegments, Section, Spacer, Split, Text, type IconName } from '@acaprino/sigrid/primitives'
import { DayStrip, DescriptionList, ItemList, ItemRow, Metric, Sparkline, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, Inspector, NavItem, PageHead, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'
import { WidgetGrid, type WidgetGridItem, type WidgetSize } from '@acaprino/sigrid/widget-grid'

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
const drawn = (...food: readonly [string, string, string]) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><circle cx="204" cy="208" r="172" fill="#000000" fill-opacity="0.14"/><circle cx="200" cy="200" r="170" fill="#2e3034"/><circle cx="200" cy="200" r="128" fill="#373a40" stroke="#484b52" stroke-width="3"/>${SPOTS.map(([x, y, r, at]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${food[at]}"/>`).join('')}</svg>`)}`
// design-check-ignore-next-line color-value: the colours of four sample pictures, which are content
const PICTURES = { breakfast: drawn('#f4e3c1', '#c98a4b', '#f7f3ea'), lunch: drawn('#e9d8a6', '#4f8a3c', '#c8553d'), snack: drawn('#f2efe6', '#b8413a', '#b98a5a'), dinner: drawn('#f1ede2', '#f0a58f', '#6aa35b') }
// What is in a meal: the food, how much of it, its energy.
const MEALS = [
  { id: 'breakfast', name: 'Breakfast', dish: 'Wholegrain pancakes with Greek yogurt, banana and almonds', kcal: 499, protein: 28, carbs: 62, fat: 14, parts: [['Wholegrain pancakes', '2', 219], ['Greek yogurt', '150 g', 88], ['Banana', '100 g', 99], ['Almonds', '15 g', 93]] },
  { id: 'lunch', name: 'Lunch', dish: 'Wholegrain pasta with chicken breast and rocket', kcal: 730, protein: 46, carbs: 88, fat: 19, parts: [['Wholegrain pasta', '200 g', 319], ['Chicken breast', '150 g', 235], ['Peppers', '100 g', 31], ['Rocket', '40 g', 13], ['Parmesan', '10 g', 43], ['Olive oil', '10 g', 89]] },
  { id: 'snack', name: 'Snack', dish: 'An apple and a handful of almonds', kcal: 210, protein: 6, carbs: 22, fat: 11, parts: [['Apple', '1', 95], ['Almonds', '20 g', 115]] },
  { id: 'dinner', name: 'Dinner', dish: 'Baked salmon with potatoes and green beans', kcal: 640, protein: 42, carbs: 48, fat: 27, parts: [['Salmon', '160 g', 333], ['Potatoes', '250 g', 193], ['Green beans', '150 g', 47], ['Olive oil', '8 g', 67]] },
] as const
type Meal = typeof MEALS[number]
const parts = (meal: Meal) => meal.parts.map(([name, value, kcal]) => ({ name, value, note: kcal }))

// The week of the plan: each day and the meals planned for it.
const WEEK = [
  { id: 'mon', label: 'Mon', name: 'Monday', meals: ['breakfast', 'lunch', 'snack', 'dinner'] },
  { id: 'tue', label: 'Tue', name: 'Tuesday', meals: ['breakfast', 'lunch', 'dinner'] },
  { id: 'wed', label: 'Wed', name: 'Wednesday', meals: ['breakfast', 'snack', 'lunch', 'dinner'] },
  { id: 'thu', label: 'Thu', name: 'Thursday', meals: ['lunch', 'snack', 'dinner'] },
  { id: 'fri', label: 'Fri', name: 'Friday', meals: ['breakfast', 'lunch', 'dinner'] },
  { id: 'sat', label: 'Sat', name: 'Saturday', meals: ['breakfast', 'lunch', 'snack', 'dinner'] },
  { id: 'sun', label: 'Sun', name: 'Sunday', meals: ['breakfast', 'dinner'] },
] as const
type DayId = typeof WEEK[number]['id']
const TODAY: DayId = 'mon'
const mealsOf = (day: typeof WEEK[number]) => MEALS.filter((meal) => (day.meals as readonly string[]).includes(meal.id))
const energyOf = (day: typeof WEEK[number]) => mealsOf(day).reduce((total, meal) => total + meal.kcal, 0)

// What is measured beside the energy, each with the colour the app gives it (`Progress color`).
const MACROS = [
  { id: 'protein', label: 'Protein', target: 148, color: 'red' },
  { id: 'carbs', label: 'Carbs', target: 241, color: 'amber' },
  { id: 'fat', label: 'Fat', target: 73, color: 'blue' },
] as const

const WATER_TARGET = 8
const WEEKLY_KCAL = [2260, 2190, 2080, 2210, 2050, 2120, 2140] as const
const WEEKLY_AVERAGE = Math.round(WEEKLY_KCAL.reduce((total, value) => total + value, 0) / WEEKLY_KCAL.length)

// Today's bento widgets: 4+2 / 2+4 on desktop (6 cols) and 2 / 1+1 / 2 on a phone (2 cols), with no orphan gaps.
const INITIAL_WIDGETS: readonly WidgetGridItem[] = [
  { id: 'macros', title: 'Macros', icon: 'flame', span: 4, size: 'medium' },
  { id: 'water', title: 'Hydration', icon: 'droplet', span: 2, size: 'small' },
  { id: 'next', title: 'Next meal', icon: 'meal', span: 2, size: 'small' },
  { id: 'trend', title: 'Weekly average', icon: 'trendUp', span: 4, size: 'medium' },
]

const number = new Intl.NumberFormat('en')

export function App() {
  const [view, setView] = useState<ViewId>('today')
  const [eaten, setEaten] = useState<readonly string[]>(['breakfast'])
  const [glasses, setGlasses] = useState(5)
  const [widgets, setWidgets] = useState<WidgetGridItem[]>(() => [...INITIAL_WIDGETS])
  const [notices, setNotices] = useState<ToastItem[]>([])
  // The meal a card opened, and whether its page is shown: the page keeps its meal while it closes.
  const [opened, setOpened] = useState<Meal>(MEALS[0])
  const [detail, setDetail] = useState(false)
  const [day, setDay] = useState<DayId>(TODAY)

  const logged = MEALS.filter((meal) => eaten.includes(meal.id))
  const sum = (key: 'kcal' | 'protein' | 'carbs' | 'fat') => logged.reduce((total, meal) => total + meal[key], 0)
  const left = Math.max(TARGET - sum('kcal'), 0)
  const next = MEALS.find((meal) => !eaten.includes(meal.id))
  const litres = (glasses * 0.25).toFixed(2)

  function log(meal: Meal) {
    setEaten((ids) => (ids.includes(meal.id) ? ids : [...ids, meal.id]))
    setNotices((list) => [...list, { id: `${meal.id}-${Date.now()}`, text: `Logged «${meal.name}»`, undo: { onClick: () => setEaten((ids) => ids.filter((id) => id !== meal.id)) } }])
  }

  const addGlass = () => setGlasses((count) => Math.min(count + 1, 16))
  const removeGlass = () => setGlasses((count) => Math.max(count - 1, 0))
  const openMeal = (meal: Meal) => {
    setOpened(meal)
    setView('plan')
    setDetail(true)
  }

  function renderWidget(item: WidgetGridItem, size: WidgetSize) {
    if (item.id === 'macros') {
      if (size === 'small') {
        return (
          <Column fill gap="xs">
            <Column gap="sm">
              {MACROS.slice(0, 2).map((macro) => (
                <Column key={macro.id} gap="xs">
                  <Split gap="xs">
                    <Text variant="note">{macro.label}</Text>
                    <Text variant="note" numeric>{sum(macro.id)}/{macro.target} g</Text>
                  </Split>
                  <Progress size="sm" aria-label={macro.label} value={sum(macro.id)} max={macro.target} color={macro.color} valueText={`${sum(macro.id)} of ${macro.target} grams`} />
                </Column>
              ))}
            </Column>
            <Spacer />
            <Text variant="caption" numeric>Fat {sum('fat')} / {MACROS[2].target} g</Text>
          </Column>
        )
      }
      if (size === 'large') {
        return (
          <Grid min="sm" gap="md">
            {MACROS.map((macro) => {
              const value = sum(macro.id)
              const pct = Math.min(Math.round((value / macro.target) * 100), 100)
              return (
                <Column key={macro.id} gap="sm">
                  <Metric variant="plain" label={macro.label} value={`${value} g`} caption={`${pct}% of ${macro.target} g`} />
                  <Progress size="md" aria-label={macro.label} value={value} max={macro.target} color={macro.color} valueText={`${value} of ${macro.target} grams`} />
                </Column>
              )
            })}
          </Grid>
        )
      }
      return (
        <Column fill gap="lg">
          {MACROS.map((macro) => (
            <Column key={macro.id} gap="xs">
              <Split gap="xs">
                <Text variant="note">{macro.label}</Text>
                <Text variant="note" numeric>
                  <Text variant="strong" numeric>{sum(macro.id)}</Text> / {macro.target} g
                </Text>
              </Split>
              <Progress size="md" aria-label={macro.label} value={sum(macro.id)} max={macro.target} color={macro.color} valueText={`${sum(macro.id)} of ${macro.target} grams`} />
            </Column>
          ))}
        </Column>
      )
    }

    if (item.id === 'water') {
      if (size === 'small') {
        return (
          <Column fill gap="xs">
            <Column gap="sm">
              <Metric variant="plain" rolling label={`${glasses} of ${WATER_TARGET} glasses`} value={`${litres} L`} />
              <Progress size="sm" color="blue" aria-label="Hydration" value={Math.min(glasses, WATER_TARGET)} max={WATER_TARGET} valueText={`${litres} litres of 2.00`} />
            </Column>
            <Spacer />
            <Cluster gap="xs">
              <Button variant="outline" size="xs" onClick={addGlass}><Icon name="plus" /> Glass</Button>
            </Cluster>
          </Column>
        )
      }
      if (size === 'large') {
        return (
          <Column fill gap="xs">
            <Split gap="md">
              <Metric
                variant="plain"
                rolling
                label="Daily hydration"
                value={`${litres} L`}
                caption={glasses >= WATER_TARGET ? 'Daily target reached' : `${WATER_TARGET - glasses} glasses left for 2.00 L`}
              />
              <Cluster gap="sm">
                <Button variant="outline" size="xs" onClick={addGlass}><Icon name="plus" /> Add glass</Button>
                <Button variant="ghost" size="xs" disabled={glasses === 0} onClick={removeGlass}>Remove</Button>
              </Cluster>
            </Split>
            <Spacer />
            <ProgressSegments size="md" color="blue" aria-label="Hydration" value={Math.min(glasses, WATER_TARGET)} max={WATER_TARGET} valueText={`${glasses} of ${WATER_TARGET} glasses`} />
          </Column>
        )
      }
      return (
        <Column fill gap="xs">
          <Column gap="sm">
            <Metric variant="plain" rolling label={`${glasses} of ${WATER_TARGET} glasses`} value={`${litres} L`} />
            <ProgressSegments size="sm" color="blue" aria-label="Hydration" value={Math.min(glasses, WATER_TARGET)} max={WATER_TARGET} valueText={`${glasses} of ${WATER_TARGET} glasses`} />
          </Column>
          <Spacer />
          <Cluster gap="sm">
            <Button variant="outline" size="xs" onClick={addGlass}><Icon name="plus" /> Add glass</Button>
            <Button variant="ghost" size="xs" disabled={glasses === 0} onClick={removeGlass}>Remove</Button>
          </Cluster>
        </Column>
      )
    }

    if (item.id === 'next') {
      if (!next) {
        return (
          <Column fill gap="xs">
            <Metric variant="plain" label="All meals logged" value={`${number.format(sum('kcal'))} kcal`} caption={`of ${number.format(TARGET)} kcal`} />
            <Spacer />
            <Cluster gap="xs">
              <Badge variant="secondary">Day complete</Badge>
            </Cluster>
          </Column>
        )
      }
      if (size === 'small') {
        return (
          <Column fill gap="xs">
            <Column gap="xs">
              <Metric variant="plain" label={next.name} value={`${next.kcal} kcal`} />
              <Text variant="caption" truncate>{next.dish}</Text>
            </Column>
            <Spacer />
            <Cluster gap="xs">
              <Button variant="outline" size="xs" onClick={() => log(next)}>Log</Button>
            </Cluster>
          </Column>
        )
      }
      if (size === 'large') {
        return (
          <Column fill gap="xs">
            <Split gap="md">
              <Metric variant="plain" label={next.name} value={`${next.kcal} kcal`} caption={`${next.protein} g protein · ${next.carbs} g carbs · ${next.fat} g fat`} />
              <Cluster gap="sm">
                <Button variant="outline" size="xs" onClick={() => log(next)}>Log {next.name.toLowerCase()}</Button>
                <Button variant="ghost" size="xs" onClick={() => openMeal(next)}>Details</Button>
              </Cluster>
            </Split>
            <Spacer />
            <Text variant="note" truncate>{next.dish}</Text>
          </Column>
        )
      }
      return (
        <Column fill gap="xs">
          <Column gap="xs">
            <Metric variant="plain" label={`${next.name} · ${next.protein} g protein`} value={`${next.kcal} kcal`} />
            <Text variant="note" truncate>{next.dish}</Text>
          </Column>
          <Spacer />
          <Cluster gap="sm">
            <Button variant="outline" size="xs" onClick={() => log(next)}>Log {next.name.toLowerCase()}</Button>
            <Button variant="ghost" size="xs" onClick={() => openMeal(next)}>Details</Button>
          </Cluster>
        </Column>
      )
    }

    if (size === 'small') {
      return (
        <Column fill gap="xs">
          <Metric variant="plain" label="kcal / day" value={number.format(WEEKLY_AVERAGE)} delta={{ value: '-3%', direction: 'down', tone: 'neutral' }} />
          <Spacer />
          <Text variant="caption">5 of 7 days on target</Text>
        </Column>
      )
    }
    if (size === 'large') {
      return (
        <Column fill gap="xs">
          <Split gap="md">
            <Metric variant="plain" label="Past 7 days" value={`${number.format(WEEKLY_AVERAGE)} kcal`} delta={{ value: '-3%', direction: 'down', tone: 'neutral' }} caption="vs last week" />
            <Column gap="xs" align="end">
              <Text variant="note">Days on target</Text>
              <Text variant="strong" numeric>5 of 7</Text>
            </Column>
          </Split>
          <Spacer />
          <Sparkline label="Weekly energy trend" values={WEEKLY_KCAL} height={36} area highlightLast />
        </Column>
      )
    }
    return (
      <Column fill gap="xs">
        <Metric variant="plain" label="Past 7 days" value={`${number.format(WEEKLY_AVERAGE)} kcal`} delta={{ value: '-3%', direction: 'down', tone: 'neutral' }} caption="vs last week" />
        <Spacer />
        <Sparkline label="Weekly energy trend" values={WEEKLY_KCAL} height={32} area highlightLast />
      </Column>
    )
  }

  const today = (
    <Column gap="xl" pad="lg" width="page">
      {/* The protagonist: one figure, the largest thing on the screen, with nothing beside it. */}
      <Column align="center" gap="sm">
        <ProgressRing size="lg" aria-label="Energy eaten today" value={sum('kcal')} max={TARGET} valueText={`${number.format(left)} kcal left of ${number.format(TARGET)}`} caption="kcal left">
          {number.format(left)}
        </ProgressRing>
      </Column>

      {/* Live bento dashboard: drag or resize tiles to adapt density across desktop (6 cols) and phone (2 cols). */}
      <WidgetGrid
        aria-label="Today's overview"
        items={widgets}
        onLayoutChange={setWidgets}
        rowHeight={204}
        headingLevel={2}
        renderItem={renderWidget}
      />

      {/* The rest of the day: a plain list. The next meal is the one row that asks for attention. */}
      <Section title="Meals" icon={<Icon name="meal" />} end={<Text variant="note">{logged.length} of {MEALS.length} logged</Text>}>
        <ItemList flush aria-label="Meals of today">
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

  const chosen = WEEK.find((item) => item.id === day) ?? WEEK[0]
  // The days of the week, to choose one: under each name the energy planned for it.
  const days = (
    <DayStrip
      aria-label="Day of the plan"
      value={day}
      onValueChange={(id) => setDay(id as DayId)}
      items={WEEK.map((item) => ({ value: item.id, label: item.label, note: number.format(energyOf(item)), name: `${item.name}, ${number.format(energyOf(item))} kcal`, today: item.id === TODAY }))}
    />
  )
  const plan = (
    <Column gap="lg" pad="lg" width="page">
      {/* In a window the week's name and its days open the page; on a phone they are in the screen's head. */}
      <ByWidth
        wide={
          <Column gap="md">
            <Column gap="xs">
              <Heading size="page">Weekly plan</Heading>
              <Text variant="muted">2 – 8 November</Text>
            </Column>
            {days}
          </Column>
        }
      />
      <Column gap="xs">
        <Heading size="card" level={2}>{chosen.name}</Heading>
        <Text variant="note">{mealsOf(chosen).length} meals · {number.format(energyOf(chosen))} kcal in all</Text>
      </Column>
      {/* A card for each meal: its picture to the card's edge, its name the largest text, what is in it under it. */}
      {mealsOf(chosen).map((meal) => (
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
      <ItemList flush aria-label="What was eaten today">
        {logged.map((meal) => <ItemRow key={meal.id} plain title={meal.name} description={meal.dish} meta={`${meal.kcal} kcal`} />)}
      </ItemList>
    </Column>
  )

  const stats = (
    <Column gap="xl" pad="lg" width="page">
      <Metric size="lg" variant="plain" label="Average this week" value={`${number.format(WEEKLY_AVERAGE)} kcal`} delta={{ value: '-3%', direction: 'down', tone: 'neutral' }} caption="against last week" sparkline={WEEKLY_KCAL} />
      <Grid min="sm">
        <Metric label="Protein" value="141 g" caption="a day" variant="quiet" />
        <Metric label="Days on target" value="5" caption="of 7" variant="quiet" />
      </Grid>
    </Column>
  )

  // The app's one solid action, in the head of each screen of a phone.
  const logNext = <Button disabled={!next} onClick={() => next && log(next)}><Icon name="plus" /> Log meal</Button>
  const shop = () => setNotices((list) => [...list, { id: `shop-${Date.now()}`, text: 'Shopping list made for the week' }])
  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME
  return (
    <>
      <AppShell
        contentLabel={viewLabel}
        // Raised bento widgets and meal cards sit on the quiet ground; plain lists and figures on paper.
        ground={view === 'today' || view === 'plan' ? 'quiet' : 'paper'}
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
          <ByWidth
            wide={
              <TitleBar>
                <Toolbar aria-label={APP_NAME}>
                  <ToolbarBrand name={APP_NAME} page={viewLabel} />
                  <ToolbarSpacer />
                  <ToolbarButton label="Log the next meal" variant={detail && view === 'plan' ? 'outline' : 'default'} icon={<Icon name="plus" />} disabled={!next} onClick={() => next && log(next)}>
                    Log meal
                  </ToolbarButton>
                </Toolbar>
              </TitleBar>
            }
            // On a phone the screen begins with its name. The plan's head holds what belongs to the whole week: its
            // two actions and its days.
            narrow={
              view === 'plan' ? (
                <PageHead
                  title="Weekly plan"
                  description="2 – 8 November"
                  end={
                    <Cluster gap="sm">
                      <Button variant="outline" size="icon" aria-label="Shopping list" onClick={shop}><Icon name="cart" /></Button>
                      {logNext}
                    </Cluster>
                  }
                >
                  {days}
                </PageHead>
              ) : (
                <PageHead title={viewLabel} description="Monday 2 November" end={logNext} />
              )
            }
          />
        }
        sidebar={
          <ByWidth
            wide={
              <Sidebar aria-label="Views">
                <SidebarGroup>
                  {VIEWS.map((item) => (
                    <NavItem key={item.id} current={view === item.id} onClick={() => setView(item.id)} icon={<Icon name={item.icon} />}>
                      {item.label}
                    </NavItem>
                  ))}
                </SidebarGroup>
              </Sidebar>
            }
          />
        }
        bottomBar={
          <ByWidth
            narrow={
              <BottomTabs aria-label="Views" value={view} onValueChange={(id) => setView(id as ViewId)}>
                {VIEWS.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
              </BottomTabs>
            }
          />
        }
      >
        {view === 'today' ? today : view === 'plan' ? plan : view === 'diary' ? diary : stats}
      </AppShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((item) => item.id !== id))} />
    </>
  )
}

// One thing in a window, another on a phone: the views in the sidebar or as tabs at the foot, the title bar or the
// screen's own head. The frame tells which (`useAppShell`), so the app follows its own width and not the window's.
function ByWidth({ wide = null, narrow = null }: { wide?: ReactNode; narrow?: ReactNode }) {
  return useAppShell().sidebar === 'drawer' ? narrow : wide
}
