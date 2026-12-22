// The section of the gallery for `BodyProgress` (`./body-progress`): a phase of training read on a figure in 3D, with its
// facts, its weeks and its actions on the same dark ground, the controls that change how much is done, who the figure is
// and how it stands, and a phase with nothing to measure (`value={null}`). The weights are made up, and one value holds
// them all: the number, the figure and the facts always tell the same story.
import * as React from 'react'
import { BodyProgress, type BodyFigure, type BodyStance } from '../src/body-progress'
import { Metric } from '../src/components'
import { Button, Column, ProgressSegments, Slider, Split, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Row, Section } from './parts'

const START = 82.5
const GOAL = 76
/** How much one more weighing moves the way, in points of a hundred: half a kilo. */
const WEIGHING = 8

const FIGURES: readonly { value: BodyFigure; label: string }[] = [
  { value: 'neutral', label: 'Neutral' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
]
const STANCES: readonly { value: BodyStance; label: string }[] = [
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'lean', label: 'Lean' },
  { value: 'strong', label: 'Strong' },
]

export function BodyProgressDemo() {
  const [done, setDone] = React.useState(29)
  const [figure, setFigure] = React.useState<BodyFigure>('neutral')
  const [stance, setStance] = React.useState<BodyStance>('relaxed')
  const lost = ((START - GOAL) * done) / 100

  return (
    <Section
      id="body-progress"
      title="BodyProgress"
      note="How far a person is on the way to a goal of the body, on a figure cut into a hundred slices and lit from the feet up. `value` goes from 0 to 1, and `null` is a phase with nothing to measure: the figure stays unlit and has no number. `label` names the number for who does not see the figure, and `valueText` says it in words. `figure` is `neutral` unless the person has said who they are, and `stance` is how it stands, never a judgement. What goes inside stands on a ground that is dark in both schemes: a `Metric` with `variant` `plain`, a `ProgressSegments`, and buttons with `variant` `outline` and `glass` `dark`. Drag the figure or use the arrows to turn it. With the Rich preset it fills while it turns twice, the first time it is in sight on a page: reload the page to see that again. Without WebGL 2 its still outline takes its place. It has its own entry, `@acaprino/sigrid/body-progress`."
    >
      <Row label="a phase of training">
        <div data-sample="body-progress" className="w-full">
          <div className="flex max-w-4xl flex-col gap-6">
            <BodyProgress
              value={done / 100}
              figure={figure}
              stance={stance}
              title="Cutting"
              label="Way to 76 kg"
              valueText={`${done}%, ${lost.toFixed(1)} kg of ${(START - GOAL).toFixed(1)} kg`}
              caption="of the way to 76 kg"
            >
              <Split>
                <Metric variant="plain" label="Start" value={START.toFixed(1)} unit="kg" />
                <Metric variant="plain" label="Today" value={(START - lost).toFixed(1)} unit="kg" />
                <Metric variant="plain" label="Goal" value={GOAL.toFixed(1)} unit="kg" />
              </Split>
              <ProgressSegments aria-label="Week 5 of 12" value={5} max={12} />
              <Split>
                <Button variant="outline" glass="dark" onAction={() => setDone(0)}>Start again</Button>
                <Button variant="outline" glass="dark" disabled={done === 100} onAction={() => setDone((n) => Math.min(100, n + WEIGHING))}>Add a weighing</Button>
              </Split>
            </BodyProgress>
            <Column gap="md">
              <Slider aria-label="How much is done" value={done} min={0} max={100} onValueChange={setDone} valueBubble formatValue={(n) => `${n}%`} />
              <ToggleGroup aria-label="Who the figure is" value={figure} onValueChange={setFigure}>
                {FIGURES.map(({ value, label }) => <ToggleGroupItem key={value} value={value}>{label}</ToggleGroupItem>)}
              </ToggleGroup>
              <ToggleGroup aria-label="How the figure stands" value={stance} onValueChange={setStance}>
                {STANCES.map(({ value, label }) => <ToggleGroupItem key={value} value={value}>{label}</ToggleGroupItem>)}
              </ToggleGroup>
            </Column>
          </div>
        </div>
      </Row>
      <Row label="nothing to measure">
        <div data-sample="body-progress-steady" className="w-full">
          <div className="max-w-md">
            <BodyProgress value={null} figure="female" title="Keeping the weight" label="Weight" caption="Steady around 61 kg for six weeks" />
          </div>
        </div>
      </Row>
    </Section>
  )
}
