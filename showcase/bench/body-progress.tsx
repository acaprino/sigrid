// Isolated bench for `BodyProgress`: the head of a phase with its facts, its weeks and its actions on the dark ground.
// The buttons under it change the value, who the figure is and how it stands; `none` is a phase with nothing to measure.
import * as React from 'react'
import { Button, Cluster, Column, ProgressSegments, Split } from '../../src/primitives'
import { Metric } from '../../src/components'
import { BodyProgress, type BodyFigure, type BodyStance } from '../../src/body-progress'

const VALUES: Record<string, number | null> = { '0%': 0, '29%': 0.29, '62%': 0.62, '100%': 1, none: null }
const FIGURES: readonly BodyFigure[] = ['male', 'female', 'neutral']
const STANCES: readonly BodyStance[] = ['lean', 'strong', 'relaxed']

export default function BodyProgressBench() {
  const [value, setValue] = React.useState('29%')
  const [figure, setFigure] = React.useState<BodyFigure>('male')
  const [stance, setStance] = React.useState<BodyStance>('lean')
  const [opened, setOpened] = React.useState(0)
  return (
    <Column gap="lg">
      <BodyProgress
        value={VALUES[value] ?? null}
        figure={figure}
        stance={stance}
        title="Cutting"
        label="Way to 76 kg"
        caption={value === 'none' ? 'Weight steady' : 'of the way to 76 kg'}
      >
        <Split>
          <Metric variant="plain" label="Start" value="82.5" unit="kg" />
          <Metric variant="plain" label="Today" value="80.6" unit="kg" />
          <Metric variant="plain" label="Goal" value="76" unit="kg" />
        </Split>
        <ProgressSegments aria-label="Week 5 of 12" value={5} max={12} />
        <Split>
          <Button variant="outline" glass="dark" onAction={() => setOpened((n) => n + 1)}>{`Goal · ${opened}`}</Button>
          <Button variant="outline" glass="dark">Update measures</Button>
        </Split>
      </BodyProgress>
      <Cluster>
        {Object.keys(VALUES).map((name) => <Button key={name} variant="outline" size="sm" aria-pressed={value === name} onAction={() => setValue(name)}>{name}</Button>)}
      </Cluster>
      <Cluster>
        {FIGURES.map((name) => <Button key={name} variant="outline" size="sm" aria-pressed={figure === name} onAction={() => setFigure(name)}>{name}</Button>)}
        {STANCES.map((name) => <Button key={name} variant="outline" size="sm" aria-pressed={stance === name} onAction={() => setStance(name)}>{name}</Button>)}
      </Cluster>
    </Column>
  )
}
