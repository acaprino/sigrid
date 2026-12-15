// Isolated bench for tactile and audio display primitives: `RotaryDial`, `RulerSlider`, `WheelPicker`,
// `Rating`, `LevelMeter`, and `Waveform` (zero inline styles, zero custom classes, zero solid buttons per R3,
// zero nested raised cards per R4, full keyboard/pointer/touch/RTL/disabled/motion/resize coverage).
import * as React from 'react'
import {
  Button,
  Cluster,
  Column,
  Heading,
  LevelMeter,
  Rating,
  RotaryDial,
  RulerSlider,
  Separator,
  Split,
  Text,
  Waveform,
  WheelPicker,
} from '../../src/primitives'

const INITIAL_DIAL = 40
const INITIAL_RULER = 80
const INITIAL_WHEEL = '50mm'
const INITIAL_RATING = 3.5

const LENS_OPTIONS = [
  { value: '14mm', label: '14 mm' },
  { value: '24mm', label: '24 mm' },
  { value: '35mm', label: '35 mm' },
  { value: '50mm', label: '50 mm' },
  { value: '85mm', label: '85 mm' },
  { value: '135mm', label: '135 mm' },
  { value: '200mm', label: '200 mm' },
] as const

const APERTURE_OPTIONS = [
  { value: 'f/1.4', label: 'f/1.4' },
  { value: 'f/2.0', label: 'f/2.0' },
  { value: 'f/2.8', label: 'f/2.8' },
  { value: 'f/4.0', label: 'f/4.0' },
  { value: 'f/5.6', label: 'f/5.6' },
] as const

type MeterPresetId = 'quiet' | 'nominal' | 'peak'

const METER_PRESET_ORDER: readonly MeterPresetId[] = ['quiet', 'nominal', 'peak']

const METER_PRESETS: Record<
  MeterPresetId,
  {
    readonly buttonLabel: string
    readonly levels: readonly number[]
    readonly color?: string
    readonly statusText: string
  }
> = {
  quiet: {
    buttonLabel: 'Quiet',
    levels: [0.05, 0.08, 0.12, 0.1, 0.08, 0.14],
    statusText: 'Quiet · 14%',
  },
  nominal: {
    buttonLabel: 'Nominal',
    levels: [0.22, 0.45, 0.62, 0.55, 0.78, 0.68],
    statusText: 'Nominal · 71%',
  },
  peak: {
    buttonLabel: 'Peak clipping',
    levels: [0.55, 0.78, 0.92, 0.98, 1, 1.25],
    color: 'red',
    statusText: 'Peak clipping · 100%',
  },
}

const STATIC_WAVE_PEAKS: readonly number[] = Array.from({ length: 96 }, (_, i) =>
  i % 24 > 19 ? 0 : Number((0.18 + 0.82 * Math.abs(Math.sin(i * 0.55))).toFixed(2)),
)

const INITIAL_LIVE_PEAKS: readonly number[] = Array.from({ length: 360 }, (_, i) =>
  i % 15 === 0 ? 0 : Number((0.2 + 0.75 * Math.abs(Math.sin(i * 0.4))).toFixed(2)),
)

const WAVE_PROGRESS_PRESETS = [
  { id: 'start', label: 'Start (0%)', value: 0 },
  { id: 'mid', label: 'Mid (40%)', value: 0.4 },
  { id: 'end', label: 'End (100%)', value: 1 },
] as const

export default function TactileControlsBench() {
  const [dialValue, setDialValue] = React.useState(INITIAL_DIAL)
  const [disabledDialChanges, setDisabledDialChanges] = React.useState(0)

  const [rulerValue, setRulerValue] = React.useState(INITIAL_RULER)
  const [disabledRulerChanges, setDisabledRulerChanges] = React.useState(0)

  const [wheelValue, setWheelValue] = React.useState(INITIAL_WHEEL)
  const [disabledWheelChanges, setDisabledWheelChanges] = React.useState(0)

  const [ratingValue, setRatingValue] = React.useState(INITIAL_RATING)
  const [disabledRatingChanges, setDisabledRatingChanges] = React.useState(0)

  const [meterPreset, setMeterPreset] = React.useState<MeterPresetId>('quiet')
  const [waveProgress, setWaveProgress] = React.useState(0.4)
  const [livePeaks, setLivePeaks] = React.useState<readonly number[]>(INITIAL_LIVE_PEAKS)

  const activeMeter = METER_PRESETS[meterPreset]

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Tactile controls bench</Heading>
        <Text variant="muted" data-testid="tactile-telemetry">
          dial:{dialValue} dialDis:{disabledDialChanges} ruler:{rulerValue} rulerDis:{disabledRulerChanges} wheel:{wheelValue} wheelDis:{disabledWheelChanges} rating:{ratingValue} ratingDis:{disabledRatingChanges} meter:{meterPreset} waveProg:{Math.round(waveProgress * 100)} liveLen:{livePeaks.length}
        </Text>
      </Column>

      {/* 1. RotaryDial: active 0..100 step=2 dial with formatted valuetext + disabled guard. */}
      <Column gap="md" data-testid="rotary-dial-section">
        <Heading level={2}>Rotary dial</Heading>
        <Split>
          <Text>Filter cutoff</Text>
          <Text variant="muted" data-testid="dial-readout">
            {dialValue}%
          </Text>
        </Split>
        <RotaryDial
          aria-label="Filter cutoff"
          min={0}
          max={100}
          step={2}
          value={dialValue}
          onValueChange={setDialValue}
          formatValue={(v) => `${v}%`}
        />
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setDialValue(INITIAL_DIAL)}>
            Reset dial
          </Button>
        </Cluster>
        <Column gap="sm">
          <Text variant="muted">Locked drive (disabled)</Text>
          <RotaryDial
            aria-label="Locked drive"
            min={0}
            max={100}
            step={5}
            value={65}
            disabled
            onValueChange={() => setDisabledDialChanges((n) => n + 1)}
            formatValue={(v) => `${v}%`}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 2. RulerSlider: active 0..200 step=5 divisions=20 scale + disabled guard. */}
      <Column gap="md" data-testid="ruler-slider-section">
        <Heading level={2}>Ruler slider</Heading>
        <RulerSlider
          aria-label="Focal length"
          min={0}
          max={200}
          step={5}
          divisions={20}
          value={rulerValue}
          onValueChange={setRulerValue}
          formatValue={(v) => `${v} mm`}
        />
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setRulerValue(INITIAL_RULER)}>
            Reset ruler
          </Button>
        </Cluster>
        <RulerSlider
          aria-label="Locked exposure"
          min={0}
          max={100}
          step={5}
          divisions={10}
          value={60}
          disabled
          onValueChange={() => setDisabledRulerChanges((n) => n + 1)}
          formatValue={(v) => `${v} ms`}
        />
      </Column>

      <Separator decorative />

      {/* 3. WheelPicker: 7-option active wheel + 5-option disabled wheel. */}
      <Column gap="md" data-testid="wheel-picker-section">
        <Heading level={2}>Wheel picker</Heading>
        <Split>
          <Text>Lens preset</Text>
          <Text variant="muted" data-testid="wheel-readout">
            {wheelValue}
          </Text>
        </Split>
        <WheelPicker
          aria-label="Lens preset"
          options={LENS_OPTIONS}
          value={wheelValue}
          onValueChange={setWheelValue}
        />
        <Column gap="sm">
          <Text variant="muted">Locked aperture (disabled)</Text>
          <WheelPicker
            aria-label="Locked aperture"
            options={APERTURE_OPTIONS}
            value="f/2.8"
            disabled
            onValueChange={() => setDisabledWheelChanges((n) => n + 1)}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 4. Rating: half-step 0..5 star slider + disabled guard. */}
      <Column gap="md" data-testid="rating-section">
        <Heading level={2}>Rating</Heading>
        <Column gap="sm" data-testid="active-rating-wrap">
          <Split>
            <Text>Guide rating</Text>
            <Text variant="muted" data-testid="rating-readout">
              {ratingValue}
            </Text>
          </Split>
          <Rating
            aria-label="Guide rating"
            max={5}
            step={0.5}
            value={ratingValue}
            onValueChange={setRatingValue}
          />
        </Column>
        <Column gap="sm" data-testid="disabled-rating-wrap">
          <Text variant="muted">Locked rating (disabled)</Text>
          <Rating
            aria-label="Locked rating"
            max={5}
            step={1}
            value={4}
            disabled
            onValueChange={() => setDisabledRatingChanges((n) => n + 1)}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 5. LevelMeter & Waveform: reactive levels/clipping, static/neutral/live waves, resize bar count. */}
      <Column gap="md" data-testid="meter-waveform-section">
        <Heading level={2}>Level meter and waveform</Heading>

        <Column gap="sm" data-testid="level-meter-wrap">
          <Split>
            <Cluster gap="sm" align="center" wrap>
              <Text>Microphone level</Text>
              <LevelMeter
                levels={activeMeter.levels}
                label="Microphone level"
                animated
                color={activeMeter.color}
              />
            </Cluster>
            <Text variant="muted" data-testid="meter-status">
              {activeMeter.statusText}
            </Text>
          </Split>
          <Cluster gap="sm" align="center" wrap>
            <Text variant="muted">Monitor bus</Text>
            <LevelMeter
              levels={[0.2, 0.4, 0.6, 0.8, 0.5, 0.3]}
              label="Monitor bus level"
              color="emerald"
            />
          </Cluster>
          <Cluster gap="sm" wrap>
            {METER_PRESET_ORDER.map((id) => (
              <Button
                key={id}
                variant="outline"
                size="sm"
                aria-pressed={meterPreset === id}
                onClick={() => setMeterPreset(id)}
              >
                {METER_PRESETS[id].buttonLabel}
              </Button>
            ))}
          </Cluster>
        </Column>

        <Column gap="sm" data-testid="waveform-wrap">
          <Split>
            <Text>Session recording</Text>
            <Text variant="muted" data-testid="wave-progress-readout">
              {Math.round(waveProgress * 100)}%
            </Text>
          </Split>
          <Waveform
            peaks={STATIC_WAVE_PEAKS}
            label="Session recording"
            progress={waveProgress}
            size="md"
          />
          <Cluster gap="sm" wrap>
            {WAVE_PROGRESS_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                aria-pressed={waveProgress === preset.value}
                onClick={() => setWaveProgress(preset.value)}
              >
                {preset.label}
              </Button>
            ))}
          </Cluster>

          <Text variant="muted">Reference tone (neutral, large)</Text>
          <Waveform
            peaks={STATIC_WAVE_PEAKS}
            label="Reference tone"
            tone="neutral"
            size="lg"
          />

          <Text variant="muted">Live input stream (live, violet)</Text>
          <Waveform
            peaks={livePeaks}
            label="Live input stream"
            live
            animated
            size="sm"
            color="violet"
          />
          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLivePeaks((prev) => [...prev, 0.96, 0.88, 0.76, 0.94])}
            >
              Push live sample
            </Button>
          </Cluster>
        </Column>
      </Column>
    </Column>
  )
}
