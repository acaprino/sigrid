// Isolated bench for media components (`MediaGrid`, `MediaCard`, `MediaShelf`, `MediaStage`, `ImageCompare`,
// `FlipCard`, `CardCarousel`, `AudioPlayer`, `AvatarGroup`, `GeneratedAvatar`, and `AvatarPicker`).
// Uses strictly inline SVG data URIs and a generated silent PCM WAV data URI (zero external network fetches),
// zero inline styles, zero custom classes, at most one solid button per region (R3), and zero nested raised cards (R4).
import * as React from 'react'
import {
  Badge,
  Button,
  Cluster,
  Column,
  Grid,
  Heading,
  Picture,
  Separator,
  Text,
} from '../../src/primitives'
import {
  AudioPlayer,
  AvatarGroup,
  CardCarousel,
  FlipCard,
  ImageCompare,
  MediaCard,
  MediaGrid,
  MediaShelf,
  MediaStage,
  type AvatarGroupItem,
  type MediaGridProps,
} from '../../src/components'
import { AvatarPicker, GeneratedAvatar } from '../../src/avatar-picker'

type CoverItem = {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly src: string
  readonly ratio: 'tall' | 'square' | 'photo' | 'wide'
}

type RouteCard = {
  readonly id: string
  readonly title: string
  readonly tag: string
  readonly detail: string
}

const drawLandscape = (sky: string, sun: string, hill: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="${sky}"/><circle cx="600" cy="140" r="56" fill="${sun}"/><path d="M0 390 Q200 240 400 370 T800 330 V500 H0Z" fill="${hill}"/></svg>`,
  )}`

const drawPortrait = (bg: string, head: string, coat: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/><circle cx="32" cy="24" r="12" fill="${head}"/><path d="M10 64c2-14 11-21 22-21s20 7 22 21z" fill="${coat}"/></svg>`,
  )}`

/** Builds a spec-compliant silent 16-bit mono PCM WAV data URI (`data:audio/wav;base64,...`) without network fetches. */
function makeSilentWavDataUrl(seconds: number, sampleRate = 8000): string {
  const dataBytes = seconds * sampleRate * 2
  // 44-byte RIFF/WAVE header + 1 leading zero byte = 45 bytes (exact multiple of 3 for clean Base64 concatenation).
  const head = new Uint8Array(45)
  const view = new DataView(head.buffer)
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i))
  }
  writeAscii(0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  writeAscii(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeAscii(36, 'data')
  view.setUint32(40, dataBytes, true)

  let binary = ''
  for (let i = 0; i < head.length; i += 1) binary += String.fromCharCode(head[i]!)
  const remaining = dataBytes - 1
  const triples = Math.floor(remaining / 3)
  const tail = remaining % 3
  const tailBase64 = tail === 1 ? 'AA==' : tail === 2 ? 'AAA=' : ''
  return `data:audio/wav;base64,${btoa(binary)}${'AAAA'.repeat(triples)}${tailBase64}`
}

const AUDIO_DURATION = 36
const SILENT_WAV_URL = makeSilentWavDataUrl(AUDIO_DURATION)
const AUDIO_PEAKS = [0.2, 0.48, 0.84, 0.62, 0.94, 0.54, 0.32, 0.78, 0.88, 0.42, 0.66, 0.9, 0.56, 0.28, 0.72, 0.5] as const

const COVERS: readonly CoverItem[] = [
  { id: 'c1', title: 'Hebrides', description: 'Walking guide', src: drawLandscape('#cfe3f3', '#f6d98a', '#5a856f'), ratio: 'tall' },
  { id: 'c2', title: 'Faroe', description: 'Sea cliffs', src: drawLandscape('#f3d9c4', '#e98b5b', '#8c6f5e'), ratio: 'square' },
  { id: 'c3', title: 'Lofoten', description: 'Arctic light', src: drawLandscape('#2c3550', '#e8e6da', '#1d2438'), ratio: 'photo' },
  { id: 'c4', title: 'Azores', description: 'Crater lakes', src: drawLandscape('#d6e8d5', '#f2cf66', '#426b5c'), ratio: 'tall' },
  { id: 'c5', title: 'Skye', description: 'Ridge trail', src: drawLandscape('#dde3f0', '#f5c26b', '#4d6078'), ratio: 'wide' },
  { id: 'c6', title: 'Shetland', description: 'North bay', src: drawLandscape('#e7e0d6', '#e3a857', '#6c756b'), ratio: 'square' },
  { id: 'c7', title: 'Orkney', description: 'Stone coast', src: drawLandscape('#d3e2e8', '#f0d27a', '#506d70'), ratio: 'tall' },
  { id: 'c8', title: 'Bornholm', description: 'Granite shore', src: drawLandscape('#e8dfd1', '#ec9a5f', '#736455'), ratio: 'tall' },
  { id: 'c9', title: 'Gotland', description: 'Limestone path', src: drawLandscape('#d5e6df', '#f4d57c', '#4c7563'), ratio: 'tall' },
  { id: 'c10', title: 'Senja', description: 'Fjord pass', src: drawLandscape('#33405c', '#e6e2d3', '#222b3e'), ratio: 'tall' },
]

const GRID_LAYOUTS = ['grid', 'list', 'mosaic', 'masonry'] as const

const FAN_CARDS: readonly RouteCard[] = [
  { id: 'f1', title: 'Nord', tag: 'Day 1', detail: 'Clear sky' },
  { id: 'f2', title: 'West', tag: 'Day 2', detail: 'Sea mist' },
  { id: 'f3', title: 'East', tag: 'Day 3', detail: 'High sun' },
  { id: 'f4', title: 'Peak', tag: 'Day 4', detail: 'Calm bay' },
]

const STACK_CARDS = [
  { id: 's1', title: 'Dawn', note: 'North view', src: COVERS[0]!.src },
  { id: 's2', title: 'Dusk', note: 'West cove', src: COVERS[1]!.src },
  { id: 's3', title: 'Night', note: 'Harbor bay', src: COVERS[2]!.src },
] as const

const AVATAR_MEMBERS: readonly AvatarGroupItem[] = [
  { name: 'Ada Lovelace', src: drawPortrait('#cfe3f3', '#8c5a3c', '#3e5c76') },
  { name: 'Grace Hopper', src: drawPortrait('#e6d9cc', '#704933', '#4e6357') },
  { name: 'Alan Turing' },
  { name: 'Katherine Johnson' },
  { name: 'Margaret Hamilton' },
  { name: 'Donald Knuth' },
]

export default function MediaBench() {
  const [gridLayout, setGridLayout] = React.useState<NonNullable<MediaGridProps['layout']>>('grid')
  const [selectedMediaId, setSelectedMediaId] = React.useState<string>('c1')
  const [mediaClicks, setMediaClicks] = React.useState(0)

  const [stageIndex, setStageIndex] = React.useState(0)
  const [stageInspects, setStageInspects] = React.useState(0)

  const [compareValue, setCompareValue] = React.useState(50)

  const [flipped, setFlipped] = React.useState(false)
  const [frontClicks, setFrontClicks] = React.useState(0)
  const [backClicks, setBackClicks] = React.useState(0)

  const [fanIndex, setFanIndex] = React.useState(0)
  const [stackIndex, setStackIndex] = React.useState(0)

  const [audioPlaying, setAudioPlaying] = React.useState(false)
  const [audioTime, setAudioTime] = React.useState(0)
  const [recordTime, setRecordTime] = React.useState(0)

  const [generatedSeed, setGeneratedSeed] = React.useState('ada:0')

  const [pickerSeed, setPickerSeed] = React.useState('ada:0')
  const [pickerVariant, setPickerVariant] = React.useState(0)
  const [committedAvatar, setCommittedAvatar] = React.useState('none')

  const selectedCover = COVERS.find((c) => c.id === selectedMediaId) ?? COVERS[0]!
  const stageCover = COVERS[stageIndex]!

  const gridItems = React.useMemo(
    () =>
      COVERS.slice(0, 6).map((cover) => ({
        id: cover.id,
        src: cover.src,
        alt: '',
        title: cover.title,
        description: cover.description,
        ratio: gridLayout === 'masonry' ? cover.ratio : ('tall' as const),
        onClick: () => {
          setSelectedMediaId(cover.id)
          setMediaClicks((n) => n + 1)
        },
      })),
    [gridLayout],
  )

  return (
    <Column gap="xl">
      <Column gap="xs">
        <Heading level={1}>Media bench</Heading>
        <Text variant="muted" data-testid="media-telemetry">
          media:{selectedMediaId} mediaClicks:{mediaClicks} layout:{gridLayout} stage:{stageCover.id} inspects:{stageInspects} compare:{compareValue} flipped:{String(flipped)} front:{frontClicks} back:{backClicks} fan:{fanIndex} stack:{stackIndex} play:{String(audioPlaying)} time:{audioTime} recTime:{recordTime} seed:{generatedSeed} picker:{pickerSeed} pv:{pickerVariant} committed:{committedAvatar}
        </Text>
      </Column>

      {/* 1. MediaGrid, MediaCard, MediaShelf & MediaStage */}
      <Column gap="md" data-testid="media-collection-section">
        <Heading level={2}>Media collection</Heading>
        <Cluster gap="sm" align="center" wrap>
          {GRID_LAYOUTS.map((layout) => (
            <Button
              key={layout}
              variant="outline"
              size="sm"
              aria-pressed={gridLayout === layout}
              onAction={() => setGridLayout(layout)}
            >
              {layout[0]!.toUpperCase() + layout.slice(1)}
            </Button>
          ))}
        </Cluster>
        <Cluster gap="sm" align="center" wrap>
          <Badge variant="secondary" data-testid="media-selected-badge">
            {selectedCover.title}
          </Badge>
          <Text variant="note" data-testid="media-selected-meta">
            {selectedCover.description}
          </Text>
        </Cluster>
        <MediaGrid aria-label="Island gallery" layout={gridLayout} maxColumns={4} items={gridItems} />

        <MediaShelf aria-label="Field shelf">
          {COVERS.map((cover) => (
            <MediaCard
              key={cover.id}
              src={cover.src}
              alt=""
              title={cover.title}
              description={cover.description}
              ratio="tall"
            />
          ))}
        </MediaShelf>

        <MediaStage
          src={stageCover.src}
          alt={stageCover.title}
          title={stageCover.title}
          tools={
            <Button
              variant="outline"
              glass="dark"
              size="sm"
              onAction={() => setStageInspects((n) => n + 1)}
            >
              Inspect
            </Button>
          }
        >
          <Cluster gap="sm" align="center" wrap>
            <Text data-testid="media-stage-caption">{stageCover.description}</Text>
            <Button
              variant="outline"
              glass="dark"
              size="sm"
              onAction={() => setStageIndex((i) => (i + 1) % 4)}
            >
              Next scene
            </Button>
          </Cluster>
        </MediaStage>
      </Column>

      <Separator decorative />

      {/* 2. ImageCompare */}
      <Column gap="md" data-testid="image-compare-section">
        <Heading level={2}>Image compare</Heading>
        <ImageCompare
          aria-label="Compare daylight"
          before={{ src: COVERS[0]!.src, alt: 'Morning' }}
          after={{ src: COVERS[1]!.src, alt: 'Sunset' }}
          value={compareValue}
          onValueChange={setCompareValue}
          step={5}
        />
      </Column>

      <Separator decorative />

      {/* 3. FlipCard */}
      <Column gap="md" data-testid="flip-card-section">
        <Heading level={2}>Flip card</Heading>
        <FlipCard
          label="Flip study card"
          flipped={flipped}
          onFlippedChange={setFlipped}
          front={
            <Column gap="sm">
              <Heading level={3}>Front question</Heading>
              <Text>Which islands sit in Norway?</Text>
              <Cluster gap="sm" wrap>
                <Button variant="outline" size="sm" onAction={() => setFrontClicks((n) => n + 1)}>
                  Hint ({frontClicks})
                </Button>
              </Cluster>
            </Column>
          }
          back={
            <Column gap="sm">
              <Heading level={3}>Back answer</Heading>
              <Text>Lofoten archipelago.</Text>
              <Cluster gap="sm" wrap>
                <Button variant="outline" size="sm" onAction={() => setBackClicks((n) => n + 1)}>
                  Remembered ({backClicks})
                </Button>
              </Cluster>
            </Column>
          }
        />
      </Column>

      <Separator decorative />

      {/* 4. CardCarousel (looping fan + non-looping stack) */}
      <Column gap="md" data-testid="carousel-section">
        <Heading level={2}>Card carousel</Heading>
        <Column gap="md" data-testid="carousel-fan-host">
          <CardCarousel
            aria-label="Route deck"
            items={FAN_CARDS}
            layout="fan"
            loop
            index={fanIndex}
            onIndexChange={setFanIndex}
            getKey={(item) => item.id}
            getLabel={(item) => item.title}
          >
            {(item) => (
              <>
                <Text variant="note">{item.tag}</Text>
                <Heading level={3}>{item.title}</Heading>
                <Text as="p">{item.detail}</Text>
              </>
            )}
          </CardCarousel>
        </Column>

        <Column gap="md" data-testid="carousel-stack-host">
          <CardCarousel
            aria-label="Site deck"
            items={STACK_CARDS}
            layout="stack"
            loop={false}
            defaultIndex={0}
            onIndexChange={setStackIndex}
            getKey={(item) => item.id}
            getLabel={(item) => item.title}
          >
            {(item) => (
              <>
                <Picture src={item.src} alt="" ratio="wide" />
                <Heading level={3}>{item.title}</Heading>
                <Text variant="note">{item.note}</Text>
              </>
            )}
          </CardCarousel>
        </Column>
      </Column>

      <Separator decorative />

      {/* 5. AudioPlayer (waveform + record variants) */}
      <Column gap="md" data-testid="audio-section">
        <Heading level={2}>Audio player</Heading>
        <Column gap="sm" data-testid="audio-waveform-host">
          <AudioPlayer
            src={SILENT_WAV_URL}
            label="Field recording"
            title="Harbor notes"
            subtitle="12 May"
            peaks={AUDIO_PEAKS}
            duration={AUDIO_DURATION}
            onTimeChange={(sec) => setAudioTime(Math.round(sec))}
            onPlayingChange={setAudioPlaying}
          />
        </Column>
        <Column gap="sm" data-testid="audio-record-host">
          <AudioPlayer
            variant="record"
            src={SILENT_WAV_URL}
            label="Studio session"
            title="Window seat"
            subtitle="Acoustic"
            artwork={COVERS[2]!.src}
            duration={AUDIO_DURATION}
            onTimeChange={(sec) => setRecordTime(Math.round(sec))}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 6. AvatarGroup, GeneratedAvatar & AvatarPicker (sole solid button in AvatarPicker satisfies R3) */}
      <Column gap="md" data-testid="avatar-section">
        <Heading level={2}>Avatars</Heading>

        <Cluster gap="lg" align="center" wrap data-testid="avatar-group-host">
          <AvatarGroup label="Core team" items={AVATAR_MEMBERS} max={3} size="md" />
          <AvatarGroup label="Small squad" items={AVATAR_MEMBERS.slice(0, 3)} max={4} size="sm" />
        </Cluster>

        <Column width="prose" gap="sm" data-testid="generated-avatar-host">
          <Cluster gap="sm" align="center" wrap>
            <Button
              variant="outline"
              size="sm"
              onAction={() => setGeneratedSeed((s) => (s === 'ada:0' ? 'linus:4' : 'ada:0'))}
            >
              Switch seed
            </Button>
            <Text variant="note">Seed: {generatedSeed}</Text>
          </Cluster>
          <Grid min="xs" maxColumns={3} gap="md">
            <Column gap="xs" data-testid="generated-avatar-primary">
              <div>
                <GeneratedAvatar seed={generatedSeed} label="Primary portrait" />
              </div>
              <Text variant="note">Primary</Text>
            </Column>
            <Column gap="xs" data-testid="generated-avatar-match">
              <div>
                <GeneratedAvatar seed={generatedSeed} label="Matching portrait" />
              </div>
              <Text variant="note">Match</Text>
            </Column>
            <Column gap="xs" data-testid="generated-avatar-other">
              <div>
                <GeneratedAvatar seed="grace:7" label="Grace portrait" />
              </div>
              <Text variant="note">Other</Text>
            </Column>
          </Grid>
        </Column>

        <Column gap="sm" data-testid="avatar-picker-host">
          <AvatarPicker
            name="profileAvatar"
            defaultValue={{ displayName: 'Ada', variant: 0 }}
            submitLabel="Save portrait"
            onChange={(val) => {
              setPickerSeed(val.seed)
              setPickerVariant(val.variant)
            }}
            onComplete={(val) => {
              setPickerSeed(val.seed)
              setPickerVariant(val.variant)
              setCommittedAvatar(`${val.displayName}|${val.seed}`)
            }}
          />
          <Text variant="note" data-testid="picker-committed">
            Committed: {committedAvatar}
          </Text>
        </Column>
      </Column>
    </Column>
  )
}
