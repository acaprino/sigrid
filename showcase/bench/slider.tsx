// Isolated bench for `Slider` (controlled single-thumb horizontal slider with min/max/step, formatValue aria-valuetext,
// keyboard arrows/PageUp/PageDown/Home/End + RTL direction, pointer click & drag, disabled state, feedback detent cue
// opt-out, custom accent colors, and narrow-container / mobile touch adaptivity).
import * as React from 'react'
import { PortalContainerProvider } from '../../src/index'
import { Button, Cluster, Column, Heading, Separator, Slider, Split, Text } from '../../src/primitives'

const INITIAL_VOLUME = 40

export default function SliderBench() {
  const [volume, setVolume] = React.useState(INITIAL_VOLUME)
  const [volumeChanges, setVolumeChanges] = React.useState(0)
  const [temperature, setTemperature] = React.useState(10)
  const [disabledChanges, setDisabledChanges] = React.useState(0)
  const [quietLevel, setQuietLevel] = React.useState(50)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const [defaultAccent, setDefaultAccent] = React.useState(55)
  const [redAccent, setRedAccent] = React.useState(55)
  const [tealAccent, setTealAccent] = React.useState(55)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Slider bench</Heading>
        <Text variant="muted" data-testid="slider-telemetry">
          volume:{volume} changes:{volumeChanges} temp:{temperature} quiet:{quietLevel} disabled:{disabledChanges}
        </Text>
      </Column>

      {/* Primary controlled slider with 0..100 range, step=1, formatValue and external reset (zero solid buttons per R3). */}
      <Column gap="md">
        <Heading level={2}>Volume control</Heading>
        <Split>
          <Text>Output volume</Text>
          <Text variant="muted" data-testid="volume-readout">
            {volume}%
          </Text>
        </Split>
        <Slider
          aria-label="Output volume"
          valueBubble
          min={0}
          max={100}
          step={1}
          value={volume}
          onValueChange={(next) => {
            setVolume(next)
            setVolumeChanges((n) => n + 1)
          }}
          formatValue={(v) => `${v}%`}
        />
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" onClick={() => setVolume(INITIAL_VOLUME)}>
            Reset volume
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Stepped range slider with negative min, custom max, step=5 and formatted aria-valuetext. */}
      <Column gap="md">
        <Heading level={2}>Stepped range</Heading>
        <Split>
          <Text>Target temperature</Text>
          <Text variant="muted" data-testid="temp-readout">
            {temperature} °C
          </Text>
        </Split>
        <Slider
          aria-label="Target temperature"
          min={-20}
          max={40}
          step={5}
          value={temperature}
          onValueChange={setTemperature}
          formatValue={(v) => `${v} °C`}
        />
      </Column>

      <Separator decorative />

      {/* Disabled slider and feedback={false} silent slider. */}
      <Column gap="lg">
        <Heading level={2}>Disabled and silent feedback</Heading>
        <Column gap="md">
          <Split>
            <Text>Locked gain</Text>
            <Text variant="muted">60%</Text>
          </Split>
          <Slider
            aria-label="Locked gain"
            valueBubble
            min={0}
            max={100}
            step={5}
            value={60}
            disabled
            onValueChange={() => setDisabledChanges((n) => n + 1)}
            formatValue={(v) => `${v}%`}
          />
        </Column>
        <div className="relative overflow-hidden p-3">
          <PortalContainerProvider container={layer}>
            <Column gap="md">
              <Split>
                <Text>Silent slider</Text>
                <Text variant="muted" data-testid="quiet-readout">
                  {quietLevel}
                </Text>
              </Split>
              <Slider
                aria-label="Silent slider"
                min={0}
                max={100}
                step={10}
                value={quietLevel}
                valueBubble
                feedback={false}
                onValueChange={setQuietLevel}
              />
            </Column>
          </PortalContainerProvider>
          <div ref={setLayer} data-testid="slider-layer" className="pointer-events-none absolute inset-0 transform-gpu" />
        </div>
      </Column>

      <Separator decorative />

      {/* Custom accent colours (named hue and custom hex vs default accent). */}
      <Column gap="lg">
        <Heading level={2}>Custom accents</Heading>
        <Column gap="md">
          <Text>Default accent</Text>
          <Slider
            aria-label="Default accent slider"
            min={0}
            max={100}
            value={defaultAccent}
            onValueChange={setDefaultAccent}
          />
        </Column>
        <Column gap="md">
          <Text>Red accent</Text>
          <Slider
            aria-label="Red accent slider"
            min={0}
            max={100}
            color="red"
            value={redAccent}
            onValueChange={setRedAccent}
          />
        </Column>
        <Column gap="md">
          <Text>Teal hex accent</Text>
          <Slider
            aria-label="Teal hex accent slider"
            min={0}
            max={100}
            color="#0f766e"
            value={tealAccent}
            onValueChange={setTealAccent}
          />
        </Column>
      </Column>
    </Column>
  )
}
