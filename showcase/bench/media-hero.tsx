// Isolated bench for `MediaHero`, as the head of a whole screen: the picture with its name and actions, the sheet with
// the day's figure (`Metric unit`), the parts of the day (`ProgressSegments parts`), small tiles (`MediaCard captionAt="below" done`)
// and a quiet centre action in the bar (`BottomTabs action.emphasis`). The buttons in the sheet switch the picture's state.
import * as React from 'react'
import { Button, Cell, Cluster, Column, Icon, Page, ProgressSegments, Text } from '../../src/primitives'
import { MediaCard, MediaHero, Metric } from '../../src/components'
import { AppShell, BottomTab, BottomTabs } from '../../src/layout'

const plate = (ground: string, food: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="${ground}"/><circle cx="600" cy="450" r="410" fill="#ffffff"/><circle cx="600" cy="430" r="250" fill="${food}"/></svg>`,
  )}`

const MEALS = [
  { id: 'breakfast', kind: 'Breakfast', at: '08:00', title: 'Oat pancakes', kcal: 426, src: plate('#e7ddcf', '#b9793a') },
  { id: 'lunch', kind: 'Lunch', at: '13:00', title: 'Fusilli with chicken, peppers and rocket', kcal: 710, src: plate('#ffffff', '#c2632f') },
  { id: 'snack', kind: 'Snack', at: '16:30', title: 'Yogurt and mango', kcal: 266, src: plate('#f3ead9', '#f2b233') },
  { id: 'dinner', kind: 'Dinner', at: '20:00', title: 'Potato gnocchi with turkey breast, tomatoes and peppers', kcal: 761, src: plate('#dfe4e2', '#e2795a') },
] as const

const TOTAL = MEALS.reduce((sum, meal) => sum + meal.kcal, 0)
type PictureState = 'image' | 'pending' | 'empty' | 'broken' | 'media'
const STATES: readonly PictureState[] = ['image', 'pending', 'empty', 'broken', 'media']

export default function MediaHeroBench() {
  const [current, setCurrent] = React.useState<string>('lunch')
  const [done, setDone] = React.useState<readonly string[]>(['breakfast'])
  const [picture, setPicture] = React.useState<PictureState>('image')
  const [turned, setTurned] = React.useState(0)
  const [place, setPlace] = React.useState('home')
  const meal = MEALS.find((m) => m.id === current) ?? MEALS[1]
  // A tile leaves for the head of the screen: the focus goes with it, to the name it has become.
  const title = React.useRef<HTMLHeadingElement>(null)
  const chosen = React.useRef(false)
  React.useEffect(() => {
    if (chosen.current) title.current?.focus()
    chosen.current = false
  }, [current])
  const logged = done.includes(meal.id)
  const left = TOTAL - MEALS.reduce((sum, m) => sum + (done.includes(m.id) ? m.kcal : 0), 0)
  return (
    <AppShell
      contentLabel="Home"
      bottomBar={
        <BottomTabs aria-label="Places" value={place} onValueChange={setPlace} action={{ label: 'Add food', emphasis: 'quiet', onClick: () => undefined }}>
          <BottomTab value="home" icon={<Icon name="home" />}>Home</BottomTab>
          <BottomTab value="diary" icon={<Icon name="journal" />}>Diary</BottomTab>
          <BottomTab value="stats" icon={<Icon name="stats" />}>Stats</BottomTab>
          <BottomTab value="profile" icon={<Icon name="profile" />}>Profile</BottomTab>
        </BottomTabs>
      }
    >
      <MediaHero
        src={picture === 'image' ? meal.src : picture === 'broken' ? 'data:image/png;base64,AAAA' : null}
        pending={picture === 'pending'}
        media={picture === 'media' ? <Button variant="outline" glass="dark" onAction={() => setTurned((n) => n + 1)}>{`Turn the plate · ${turned}`}</Button> : undefined}
        title={meal.title}
        titleRef={title}
        kicker={logged ? `${meal.kind} logged` : `${meal.kind}, ${meal.at}`}
        credit="Image made with AI"
        start={picture === 'media' ? undefined : <Text variant="strong">Wednesday 16</Text>}
        end={<Button variant="outline" glass="dark" shape="pill" actionDisplay="icons" icon={<Icon name="date" />}>Open the calendar</Button>}
        actions={
          <>
            <Cell grow>
              <Column>
                {logged
                  ? <Button size="lg" shape="pill" variant="outline" glass="dark" onAction={() => setDone(done.filter((id) => id !== meal.id))}>Undo</Button>
                  : <Button size="lg" shape="pill" onAction={() => setDone([...done, meal.id])}>{`Log · ${meal.kcal} kcal`}</Button>}
              </Column>
            </Cell>
            <Button size="lg" shape="pill" variant="outline" glass="dark">Open</Button>
          </>
        }
      >
        <Page>
          <Metric variant="plain" size="lg" label="Left today" value={left} format={(n) => n.toLocaleString('en')} unit="kcal" />
          <ProgressSegments aria-label="Meals logged today" size="lg" parts={MEALS.map((m) => ({ id: m.id, value: m.kcal, done: done.includes(m.id) }))}
            valueText={`${done.length} of ${MEALS.length} meals, ${left} kcal left`} />
          <Cluster wrap={false} align="start" gap="sm">
            {MEALS.filter((m) => m.id !== meal.id).map((m) => (
              <Cell key={m.id} grow>
                <MediaCard src={m.src} alt="" ratio="photo" captionAt="below" title={m.kind} description={done.includes(m.id) ? 'Logged' : m.at} done={done.includes(m.id)} onClick={() => { chosen.current = true; setCurrent(m.id) }} />
              </Cell>
            ))}
          </Cluster>
          <Cluster>
            {STATES.map((state) => (
              <Button key={state} variant="outline" size="sm" aria-pressed={picture === state} onAction={() => setPicture(state)}>{state}</Button>
            ))}
          </Cluster>
        </Page>
      </MediaHero>
    </AppShell>
  )
}
