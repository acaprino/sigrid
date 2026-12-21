// Isolated fullscreen bench for `DayStrip`, `PageHead` (inside `AppShell titleBar` and standalone bare mode, and a
// head that follows the scroll: `collapse` with a `stickyBar` whose figures stand first in the content, over a long
// list of groups whose headings stay),
// and `DescriptionList` second-figure `note` column (`values="end"` with/without note, and `values="start"`).
import * as React from 'react'
import { Button, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'
import { DayStrip, DescriptionList, ItemGroup, ItemList, ItemRow, type DayStripItem } from '../../src/components'
import { AppShell, PageHead } from '../../src/layout'

const DAYS: readonly DayStripItem[] = [
  { value: 'mon', label: 'Mon', note: '2,079', name: 'Monday, 2,079 kcal', today: true },
  { value: 'tue', label: 'Tue', note: '1,869' },
  { value: 'wed', label: 'Wed', note: '2,079', disabled: true },
  { value: 'thu', label: 'Thu' },
]

const FULL_WEEK: readonly DayStripItem[] = [
  { value: 'mon', label: 'Mon', note: '2,079', today: true },
  { value: 'tue', label: 'Tue', note: '1,869' },
  { value: 'wed', label: 'Wed', note: '2,120' },
  { value: 'thu', label: 'Thu', note: '1,940' },
  { value: 'fri', label: 'Fri', note: '2,010' },
  { value: 'sat', label: 'Sat', note: '2,250' },
  { value: 'sun', label: 'Sun', note: '1,880' },
]

/** The list under a head that follows the scroll: long enough to scroll well past the head's threshold. */
const LOG_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
const LOG_MEALS = ['breakfast', 'lunch', 'snack', 'dinner'] as const

export default function DayStripBench() {
  const [mode, setMode] = React.useState<'plan' | 'bare-head'>('plan')
  const titleRef = React.useRef<HTMLHeadingElement>(null)
  const [day, setDay] = React.useState('mon')
  const [noneDay, setNoneDay] = React.useState('none')
  const [showFullWeek, setShowFullWeek] = React.useState(false)
  const [weekDay, setWeekDay] = React.useState('mon')
  const [backClicks, setBackClicks] = React.useState(0)
  const [addClicks, setAddClicks] = React.useState(0)
  const [follow, setFollow] = React.useState(false)
  const [logged, setLogged] = React.useState('none')
  const summaryRef = React.useRef<HTMLDivElement | null>(null)

  if (mode === 'bare-head') {
    return (
      <Column gap="md">
        <PageHead title="Today" />
        <main aria-label="Bare head view">
          <Column gap="sm" pad="lg" align="start">
            <Text variant="muted" data-testid="bare-head-status">
              Standalone bare PageHead with title only.
            </Text>
            <Button variant="outline" size="sm" onClick={() => setMode('plan')}>
              Back to weekly plan
            </Button>
          </Column>
        </main>
      </Column>
    )
  }

  return (
    <AppShell
      contentLabel="Plan"
      titleBar={
        <PageHead
          title="Weekly plan"
          titleRef={titleRef}
          description="2 – 8 November"
          start={
            <Button variant="ghost" size="sm" onClick={() => setBackClicks((n) => n + 1)}>
              Back
            </Button>
          }
          end={
            <Button variant="ghost" size="sm" onClick={() => setAddClicks((n) => n + 1)}>
              Add
            </Button>
          }
          collapse={follow || undefined}
          stickySource={follow ? summaryRef : undefined}
          stickyBar={follow ? <Text variant="caption" numeric>Week 8,215 kcal · 14 of 24 meals logged</Text> : undefined}
          stickyBarLabel={follow ? 'Back to the week' : undefined}
        >
          <DayStrip aria-label="Day" items={DAYS} value={day} onValueChange={setDay} />
        </PageHead>
      }
    >
      <Column gap="lg" pad="lg">
        {/* The figures the strip repeats come first, one short line at the top of the content: back in sight, the
            strip leaves again although it would cover them. */}
        {follow ? (
          <div ref={summaryRef}>
            <Text variant="muted" data-testid="follow-telemetry">
              logged:{logged}
            </Text>
          </div>
        ) : null}

        <Text variant="muted" data-testid="day-strip-telemetry">
          mode:{mode} day:{day} noneDay:{noneDay} weekDay:{weekDay} back:{backClicks} add:{addClicks}
        </Text>

        {follow ? (
          <Column as="section" gap="md" data-testid="follow-section">
            {LOG_DAYS.map((name) => (
              <ItemGroup key={name} title={name} sticky>
                <ItemList aria-label={`Meals of ${name}`}>
                  {LOG_MEALS.map((meal) => (
                    <ItemRow
                      key={meal}
                      title={meal}
                      actions={
                        <Button variant="outline" size="xs" onClick={() => setLogged(`${name} ${meal}`)}>
                          Log {name} {meal}
                        </Button>
                      }
                    />
                  ))}
                </ItemList>
              </ItemGroup>
            ))}
          </Column>
        ) : null}

        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" aria-pressed={follow} onClick={() => setFollow((v) => !v)}>
            Follow the scroll
          </Button>
          <Button variant="outline" size="sm" onClick={() => setMode('bare-head')}>
            Show bare PageHead
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showFullWeek}
            onClick={() => setShowFullWeek((v) => !v)}
          >
            Full week strip
          </Button>
          <Button variant="outline" size="sm" onClick={() => setNoneDay('none')}>
            Reset unselected
          </Button>
        </Cluster>

        {/* Unselected DayStrip (`value="none"`) gives the first enabled day `tabIndex=0`. */}
        <Column as="section" gap="sm" data-testid="unselected-day-strip-section">
          <Heading level={2}>Unselected strip</Heading>
          <DayStrip aria-label="Unselected day" items={DAYS} value={noneDay} onValueChange={setNoneDay} />
        </Column>

        {showFullWeek ? (
          <Column as="section" gap="sm" data-testid="full-week-section">
            <Heading level={2}>Full week</Heading>
            <DayStrip aria-label="Full week" items={FULL_WEEK} value={weekDay} onValueChange={setWeekDay} />
            <Cluster gap="sm" wrap>
              <Button variant="outline" size="sm" onClick={() => setWeekDay('sun')}>
                Select Sunday
              </Button>
            </Cluster>
          </Column>
        ) : null}

        <Separator decorative />

        {/* `DescriptionList` second-figure `note` column variants (`values="end"` with/without note, `values="start"`). */}
        <Column as="section" gap="md" data-testid="description-notes-section">
          <Heading level={2}>Ingredients and notes</Heading>

          <Column gap="xs" data-testid="desc-end-with-note">
            <Text variant="kicker">End values with note</Text>
            <DescriptionList
              aria-label="Ingredients with energy"
              values="end"
              items={[
                { name: 'Banana', value: '100 g', note: 99 },
                { name: 'Almonds', value: '15 g' },
              ]}
            />
          </Column>

          <Column gap="xs" data-testid="desc-end-no-note">
            <Text variant="kicker">End values without note</Text>
            <DescriptionList
              aria-label="Ingredients without energy"
              values="end"
              items={[{ name: 'Banana', value: '100 g' }]}
            />
          </Column>

          <Column gap="xs" data-testid="desc-start-with-note">
            <Text variant="kicker">Start values with note ignored</Text>
            <DescriptionList
              aria-label="Facts beside names"
              items={[{ name: 'Banana', value: '100 g', note: 99 }]}
            />
          </Column>
        </Column>
      </Column>
    </AppShell>
  )
}
