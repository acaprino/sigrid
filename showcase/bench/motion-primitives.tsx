// Isolated bench for the optional `@acaprino/sigrid/motion` subpath (all 33 Motion Primitives
// + `MotionEngineRoot` + `useMotionBridge` under Sigrid's `MotionProvider` configurability shell).
// Zero inline styles on resting bench elements, zero custom CSS classes, zero solid buttons (R3),
// zero nested raised cards (R4), and zero external network fetches (inline SVG data URIs only).
import * as React from 'react'
import {
  DEFAULT_MOTION_SETTINGS,
  MotionProvider,
  effectPlays,
  type MotionPresetName,
  type MotionSettings,
} from '../../src/index'
import {
  Badge,
  Button,
  Cluster,
  Column,
  Heading,
  Icon,
  Separator,
  Switch,
  Text,
} from '../../src/primitives'
import {
  AnimatedBackground,
  AnimatedGroup,
  AnimatedNumber,
  BorderTrail,
  Cursor,
  GlowEffect,
  ImageComparison,
  ImageComparisonImage,
  ImageComparisonSlider,
  InView,
  InfiniteSlider,
  Magnetic,
  MorphingDialog,
  MorphingDialogClose,
  MorphingDialogContainer,
  MorphingDialogContent,
  MorphingDialogDescription,
  MorphingDialogImage,
  MorphingDialogSubtitle,
  MorphingDialogTitle,
  MorphingDialogTrigger,
  MorphingPopover,
  MorphingPopoverContent,
  MorphingPopoverTrigger,
  MotionAccordion,
  MotionAccordionContent,
  MotionAccordionItem,
  MotionAccordionTrigger,
  MotionCarousel,
  MotionCarouselContent,
  MotionCarouselIndicator,
  MotionCarouselItem,
  MotionCarouselNavigation,
  MotionDialog,
  MotionDialogClose,
  MotionDialogContent,
  MotionDialogDescription,
  MotionDialogHeader,
  MotionDialogTitle,
  MotionDialogTrigger,
  MotionDisclosure,
  MotionDisclosureContent,
  MotionDisclosureTrigger,
  MotionDock,
  MotionDockIcon,
  MotionDockItem,
  MotionDockLabel,
  ProgressiveBlur,
  ScrollProgress,
  SlidingNumber,
  SpinningText,
  Spotlight,
  TextEffect,
  TextLoop,
  TextMorph,
  TextRoll,
  TextScramble,
  TextShimmer,
  TextShimmerWave,
  Tilt,
  ToolbarDynamic,
  ToolbarExpandable,
  TransitionPanel,
  useMotionBridge,
  type ToolbarExpandableItem,
} from '../../src/motion'

const svgDataUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

const BEFORE_SVG_URI = svgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">' +
    '<rect width="400" height="240" fill="#dbe4ee"/>' +
    '<rect x="28" y="28" width="144" height="184" rx="12" fill="#9fb3c8"/>' +
    '<circle cx="290" cy="120" r="64" fill="#627d98"/>' +
    '<line x1="28" y1="120" x2="372" y2="120" stroke="#334e68" stroke-width="4" stroke-dasharray="10 8"/>' +
    '</svg>',
)

const AFTER_SVG_URI = svgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">' +
    '<rect width="400" height="240" fill="#1e293b"/>' +
    '<rect x="28" y="28" width="144" height="184" rx="12" fill="#0ea5e9"/>' +
    '<circle cx="290" cy="120" r="64" fill="#f59e0b"/>' +
    '<path d="M54 176 L146 64 L290 120 L348 56" fill="none" stroke="#f8fafc" stroke-width="6" stroke-linecap="round"/>' +
    '</svg>',
)

const CARD_SVG_URI = svgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">' +
    '<rect width="160" height="120" fill="#0f172a"/>' +
    '<circle cx="52" cy="60" r="32" fill="#14b8a6"/>' +
    '<rect x="92" y="30" width="44" height="60" rx="8" fill="#38bdf8"/>' +
    '</svg>',
)

const PRESET_OPTIONS: readonly { readonly id: MotionPresetName; readonly label: string }[] = [
  { id: 'quiet', label: 'Minimal' },
  { id: 'calm', label: 'Calm' },
  { id: 'premium', label: 'Rich' },
]

const PACE_OPTIONS = [
  { value: 0.5, label: '0.5x' },
  { value: 1, label: '1x' },
  { value: 2, label: '2x' },
] as const

const BG_TABS = [
  { id: 'one', label: 'One' },
  { id: 'two', label: 'Two' },
  { id: 'three', label: 'Three' },
] as const

const DOCK_ITEMS = [
  { id: 'home', label: 'Home', icon: 'home' as const },
  { id: 'search', label: 'Search', icon: 'search' as const },
  { id: 'inbox', label: 'Inbox', icon: 'inbox' as const },
] as const

const SCROLL_LINES = [
  'Scroll entry 1: layout spring baseline',
  'Scroll entry 2: optical detent threshold',
  'Scroll entry 3: reduced-motion stillness check',
  'Scroll entry 4: container progress scale',
  'Scroll entry 5: keyboard accessibility pass',
  'Scroll entry 6: focus restoration guard',
  'Scroll entry 7: pointer tracking cleanup',
  'Scroll entry 8: final scroll marker',
] as const

function BridgeTelemetry({ preset }: { preset: MotionPresetName }) {
  const live = useMotionBridge()
  const rich = useMotionBridge(undefined, 'loop', 'layout')
  const spring = rich.spring({ stiffness: 400, damping: 20 })
  const transition = rich.transition({ duration: 0.25 })

  return (
    <Text variant="muted" data-testid="motion-bridge-telemetry">
      {`preset:${preset} enabled:${String(live.enabled)} rich:${String(live.rich)} blur:${String(live.blur)} stagger:${String(live.stagger)} bounce:${String(live.bounce)} pace:${live.pace} plays:${String(live.plays)} richPlays:${String(rich.plays)} dur1:${live.duration(1).toFixed(2)}`}
      {` loop:${rich.duration(1)} tween:${transition.duration} stiffness:${spring.stiffness ?? 0} damping:${spring.damping ?? 0}`}
    </Text>
  )
}

export default function MotionPrimitivesBench() {
  // MotionProvider configurability shell state
  const [animated, setAnimated] = React.useState(false)
  const [preset, setPreset] = React.useState<MotionPresetName>('premium')
  const [pace, setPace] = React.useState<number>(1)
  const [bounceOverride, setBounceOverride] = React.useState<boolean | undefined>(undefined)
  const [loop, setLoop] = React.useState<boolean | undefined>(undefined)
  const [slowLoop, setSlowLoop] = React.useState(false)

  const settings = React.useMemo<MotionSettings>(
    () => ({
      ...DEFAULT_MOTION_SETTINGS,
      preset,
      off: loop === false ? ['loop'] : [],
      on: loop === true ? ['loop'] : [],
      speed: slowLoop ? { loop: 2 } : {},
      effects: bounceOverride === undefined ? {} : { bounce: bounceOverride },
    }),
    [preset, bounceOverride, loop, slowLoop],
  )
  const effectiveBounce = effectPlays('bounce', settings)

  // Numbers & text state
  const [animValue, setAnimValue] = React.useState(42)
  const [slideValue, setSlideValue] = React.useState(128)
  const [effectText, setEffectText] = React.useState<'Hello world' | 'Motion ready'>('Hello world')
  const [effectTrigger, setEffectTrigger] = React.useState(true)
  const [morphText, setMorphText] = React.useState<'Saved' | 'Published'>('Saved')
  const [loopIndex, setLoopIndex] = React.useState(0)
  const [rollText, setRollText] = React.useState<'Roll' | 'Flip'>('Roll')
  const [scrambleText, setScrambleText] = React.useState<'Decoded' | 'Verified'>('Decoded')
  const [scrambleDone, setScrambleDone] = React.useState(0)

  // Surface pointer state
  const [magneticClicks, setMagneticClicks] = React.useState(0)
  const [cursorMoves, setCursorMoves] = React.useState(0)

  // Layout, group & scroll state
  const [activeBg, setActiveBg] = React.useState<string | null>('one')
  const [panelIdx, setPanelIdx] = React.useState(0)
  const [groupExpanded, setGroupExpanded] = React.useState(false)
  const scrollBoxRef = React.useRef<HTMLDivElement>(null)

  // Interactive containers state
  const [accValue, setAccValue] = React.useState<React.Key | null>(null)
  const [discOpen, setDiscOpen] = React.useState(false)
  const [carouselIdx, setCarouselIdx] = React.useState(0)
  const [dockPick, setDockPick] = React.useState('none')
  const [dynOpen, setDynOpen] = React.useState(false)
  const [expId, setExpId] = React.useState<string | null>(null)

  // Overlays state
  const [motionDlgOpen, setMotionDlgOpen] = React.useState(false)
  const [morphDlgOpen, setMorphDlgOpen] = React.useState(false)
  const [popOpen, setPopOpen] = React.useState(false)

  const expandableItems = React.useMemo<readonly ToolbarExpandableItem[]>(
    () => [
      {
        id: 'note',
        label: 'Note',
        icon: <Icon name="info" className="size-4" />,
        content: <Text>Note body</Text>,
      },
      {
        id: 'filter',
        label: 'Filter',
        icon: <Icon name="filter" className="size-4" />,
        content: <Text>Filter body</Text>,
      },
    ],
    [],
  )

  const groupItems = groupExpanded ? ['G1', 'G2', 'G3'] : ['G1', 'G2']

  return (
    <MotionProvider animated={animated} pace={pace} settings={settings}>
      <Column gap="lg">
        {/* Header & live MotionProvider shell controls */}
        <Column as="section" gap="md" data-testid="shell-controls-section">
          <Column gap="xs">
            <Heading level={1}>Motion primitives bench</Heading>
            <BridgeTelemetry preset={preset} />
            {/* Changing the loop counter must not wrap this line and move targets under the pointer. */}
            <Text variant="note" mono data-testid="primitives-telemetry">
              {`num:${animValue} slide:${slideValue} effect:${effectText} morph:${morphText} loop:${loopIndex} roll:${rollText} scramble:${scrambleText} scrambleDone:${scrambleDone} mag:${magneticClicks} cursor:${cursorMoves} bg:${activeBg ?? 'none'} panel:${panelIdx} group:${groupItems.length} acc:${String(accValue ?? 'none')} disc:${String(discOpen)} carousel:${carouselIdx} dock:${dockPick} dyn:${String(dynOpen)} exp:${expId ?? 'none'} mDlg:${String(motionDlgOpen)} morphDlg:${String(morphDlgOpen)} pop:${String(popOpen)}`}
            </Text>
          </Column>

          <Cluster gap="md" wrap align="center">
            <Switch checked={animated} onCheckedChange={setAnimated}>
              Enable motion
            </Switch>
            <Switch checked={effectiveBounce} onCheckedChange={(checked) => setBounceOverride(checked)}>
              Bounce effect
            </Switch>
            <Switch checked={loop ?? preset === 'premium'} onCheckedChange={setLoop} disabled={preset === 'quiet'}>
              Continuous motion
            </Switch>
            <Switch checked={slowLoop} onCheckedChange={setSlowLoop}>
              Slow continuous motion
            </Switch>
          </Cluster>

          <Cluster gap="md" wrap align="center">
            <Text variant="note">Preset:</Text>
            {PRESET_OPTIONS.map((option) => (
              <Button
                key={option.id}
                variant="outline"
                size="sm"
                aria-pressed={preset === option.id}
                onClick={() => {
                  setPreset(option.id)
                  setBounceOverride(undefined)
                  setLoop(undefined)
                }}
              >
                {option.label}
              </Button>
            ))}
          </Cluster>

          <Cluster gap="md" wrap align="center">
            <Text variant="note">Pace:</Text>
            {PACE_OPTIONS.map((option) => (
              <Button
                key={option.label}
                variant="outline"
                size="sm"
                aria-pressed={pace === option.value}
                onClick={() => setPace(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </Cluster>
        </Column>

        <Separator decorative />

        {/* 1. Numbers & Text Primitives (10 primitives) */}
        <Column as="section" gap="md" data-testid="numbers-text-section">
          <Heading level={2}>Numbers and text primitives</Heading>

          <Cluster gap="md" wrap align="center">
            <Button variant="outline" size="sm" onClick={() => setAnimValue((v) => v + 13)}>
              Add 13 to animated
            </Button>
            <AnimatedNumber value={animValue} className="text-lg font-semibold text-ink" />
            <Button variant="outline" size="sm" onClick={() => setSlideValue((v) => v + 13)}>
              Add 13 to sliding
            </Button>
            <SlidingNumber value={slideValue} className="text-lg font-semibold text-ink" />
          </Cluster>

          <Cluster gap="md" wrap align="center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEffectText((t) => (t === 'Hello world' ? 'Motion ready' : 'Hello world'))}
            >
              Toggle text effect
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={effectTrigger}
              onClick={() => setEffectTrigger((v) => !v)}
            >
              Toggle effect trigger
            </Button>
            <div data-testid="text-effect-host">
              <TextEffect trigger={effectTrigger} className="text-sm font-medium text-ink">
                {effectText}
              </TextEffect>
            </div>
          </Cluster>

          <Cluster gap="md" wrap align="center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMorphText((t) => (t === 'Saved' ? 'Published' : 'Saved'))}
            >
              Toggle text morph
            </Button>
            <TextMorph className="text-sm font-medium text-ink">{morphText}</TextMorph>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setRollText((t) => (t === 'Roll' ? 'Flip' : 'Roll'))}
            >
              Toggle text roll
            </Button>
            <TextRoll className="text-sm font-medium text-ink">{rollText}</TextRoll>
          </Cluster>

          <Cluster gap="md" wrap align="center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setScrambleText((t) => (t === 'Decoded' ? 'Verified' : 'Decoded'))}
            >
              Toggle text scramble
            </Button>
            <TextScramble
              duration={0.25}
              onScrambleComplete={() => setScrambleDone((n) => n + 1)}
              className="text-sm font-medium text-ink"
            >
              {scrambleText}
            </TextScramble>
          </Cluster>

          <Cluster gap="lg" wrap align="center">
            <TextLoop interval={0.35} onIndexChange={setLoopIndex} className="text-sm font-medium text-ink">
              <span key="first">First</span>
              <span key="second">Second</span>
              <span key="third">Third</span>
            </TextLoop>
            <TextShimmer animated={animated} className="text-sm font-medium">Shimmer</TextShimmer>
            <TextShimmerWave className="text-sm font-medium">Wave</TextShimmerWave>
            <SpinningText radius={4} className="size-24 shrink-0 text-ink">
              SIGRID
            </SpinningText>
          </Cluster>
        </Column>

        <Separator decorative />

        {/* 2. Surfaces & Pointer Primitives (7 primitives) */}
        <Column as="section" gap="md" data-testid="surfaces-section">
          <Heading level={2}>Surfaces and pointer primitives</Heading>

          <Cluster gap="md" wrap align="center">
            <div data-testid="magnetic-host">
              <Magnetic>
                <Button variant="outline" onClick={() => setMagneticClicks((n) => n + 1)}>
                  Magnetic pull
                </Button>
              </Magnetic>
            </div>
            <div data-testid="tilt-host">
              <Tilt className="rounded-lg border border-line bg-raised p-4">
                <Text>Tilted surface</Text>
              </Tilt>
            </div>
          </Cluster>

          <div
            data-testid="spotlight-trail-host"
            className="relative overflow-hidden rounded-lg border border-line bg-raised p-4"
          >
            <Spotlight />
            <BorderTrail />
            <Text>Spotlight and border trail</Text>
          </div>

          <div data-testid="glow-host" className="relative overflow-hidden rounded-lg p-3">
            <GlowEffect mode="rotate" />
            <div className="relative z-10 rounded-md border border-line bg-raised p-3">
              <Text>Glow surface</Text>
            </div>
          </div>

          <div
            data-testid="cursor-host"
            className="relative h-28 overflow-hidden rounded-lg border border-line bg-raised p-4"
          >
            <Cursor attachToParent onPositionChange={() => setCursorMoves((n) => n + 1)}>
              <Badge>Ptr</Badge>
            </Cursor>
            <Text>Hover custom cursor zone</Text>
          </div>

          <div
            data-testid="progressive-blur-host"
            className="relative h-24 overflow-hidden rounded-lg border border-line bg-paper-2"
          >
            <img src={BEFORE_SVG_URI} alt="Progressive blur backdrop" className="h-full w-full object-cover" />
            <ProgressiveBlur direction="bottom" className="pointer-events-none absolute inset-x-0 bottom-0 h-12" />
          </div>
        </Column>

        <Separator decorative />

        {/* 3. Layout, Group & Scroll Primitives (6 primitives) */}
        <Column as="section" gap="md" data-testid="layout-section">
          <Heading level={2}>Layout, group and scroll primitives</Heading>

          <Cluster gap="sm" wrap data-testid="animated-background-host">
            <AnimatedBackground defaultValue="one" onValueChange={setActiveBg}>
              {BG_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-id={tab.id}
                  className="min-h-11 min-w-11 items-center justify-center rounded-md px-3 py-2 text-sm font-medium text-ink"
                >
                  {tab.label}
                </button>
              ))}
            </AnimatedBackground>
          </Cluster>

          <Column gap="sm" data-testid="transition-panel-host">
            <Cluster gap="md" wrap>
              {['Panel 1', 'Panel 2', 'Panel 3'].map((label, idx) => (
                <Button
                  key={label}
                  variant="outline"
                  size="sm"
                  aria-pressed={panelIdx === idx}
                  onClick={() => setPanelIdx(idx)}
                >
                  {label}
                </Button>
              ))}
            </Cluster>
            <TransitionPanel activeIndex={panelIdx} className="rounded-lg border border-line bg-raised p-4">
              <Text key="a">Panel A</Text>
              <Text key="b">Panel B</Text>
              <Text key="c">Panel C</Text>
            </TransitionPanel>
          </Column>

          <Column gap="sm" data-testid="animated-group-host">
            <Cluster gap="md" wrap>
              <Button
                variant="outline"
                size="sm"
                aria-pressed={groupExpanded}
                onClick={() => setGroupExpanded((v) => !v)}
              >
                Toggle group items
              </Button>
            </Cluster>
            <AnimatedGroup preset="blur-slide" className="flex flex-wrap gap-2">
              {groupItems.map((item) => (
                <Badge key={item}>{item}</Badge>
              ))}
            </AnimatedGroup>
          </Column>

          <div data-testid="in-view-host">
            <InView once={false} className="rounded-lg border border-line bg-raised p-4">
              <Text>Visible in viewport</Text>
            </InView>
          </div>

          <div data-testid="infinite-slider-host" className="w-full min-w-0">
            <InfiniteSlider speed={48} speedOnHover={16}>
              <Badge>Item 1</Badge>
              <Badge>Item 2</Badge>
              <Badge>Item 3</Badge>
              <Badge>Item 4</Badge>
            </InfiniteSlider>
          </div>

          <div
            ref={scrollBoxRef}
            data-testid="scroll-progress-box"
            className="relative h-28 overflow-y-auto rounded-lg border border-line bg-paper"
          >
            <ScrollProgress containerRef={scrollBoxRef} className="sticky top-0 z-10" />
            <div className="flex flex-col gap-4 p-3">
              {SCROLL_LINES.map((line) => (
                <Text key={line}>{line}</Text>
              ))}
            </div>
          </div>
        </Column>

        <Separator decorative />

        {/* 4. Interactive Containers (7 primitives) */}
        <Column as="section" gap="md" data-testid="containers-section">
          <Heading level={2}>Interactive containers</Heading>

          <div data-testid="accordion-host" className="overflow-hidden rounded-lg border border-line bg-raised">
            <MotionAccordion expandedValue={accValue} onValueChange={setAccValue}>
              <MotionAccordionItem value="a" className="border-b border-line">
                <MotionAccordionTrigger className="flex min-h-11 w-full items-center justify-between px-3 py-2 text-start text-sm font-medium text-ink hover:bg-ink/4">
                  <span>Acc A</span>
                  <Icon name="chevronDown" className="size-4" />
                </MotionAccordionTrigger>
                <MotionAccordionContent className="px-3 pb-3">
                  <Text>Body A</Text>
                </MotionAccordionContent>
              </MotionAccordionItem>
              <MotionAccordionItem value="b">
                <MotionAccordionTrigger className="flex min-h-11 w-full items-center justify-between px-3 py-2 text-start text-sm font-medium text-ink hover:bg-ink/4">
                  <span>Acc B</span>
                  <Icon name="chevronDown" className="size-4" />
                </MotionAccordionTrigger>
                <MotionAccordionContent className="px-3 pb-3">
                  <Text>Body B</Text>
                </MotionAccordionContent>
              </MotionAccordionItem>
            </MotionAccordion>
          </div>

          <div data-testid="disclosure-host">
            <MotionDisclosure open={discOpen} onOpenChange={setDiscOpen}>
              <MotionDisclosureTrigger>
                <Button variant="outline">Show details</Button>
              </MotionDisclosureTrigger>
              <MotionDisclosureContent className="pt-2">
                <Text>Hidden details</Text>
              </MotionDisclosureContent>
            </MotionDisclosure>
          </div>

          <div data-testid="image-comparison-host" className="w-full min-w-0">
            <ImageComparison className="h-44 w-full rounded-lg border border-line">
              <ImageComparisonImage src={BEFORE_SVG_URI} alt="Before" position="left" />
              <ImageComparisonImage src={AFTER_SVG_URI} alt="After" position="right" />
              <ImageComparisonSlider aria-label="Compare">
                <span className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-raised text-ink shadow-xs">
                  <Icon name="split" className="size-4" />
                </span>
              </ImageComparisonSlider>
            </ImageComparison>
          </div>

          <div data-testid="carousel-host" className="w-full min-w-0">
            <MotionCarousel index={carouselIdx} onIndexChange={setCarouselIdx}>
              <MotionCarouselContent>
                <MotionCarouselItem>
                  <div className="rounded-lg border border-line bg-raised px-12 py-8 text-center">
                    <Text>Slide 1</Text>
                  </div>
                </MotionCarouselItem>
                <MotionCarouselItem>
                  <div className="rounded-lg border border-line bg-raised px-12 py-8 text-center">
                    <Text>Slide 2</Text>
                  </div>
                </MotionCarouselItem>
                <MotionCarouselItem>
                  <div className="rounded-lg border border-line bg-raised px-12 py-8 text-center">
                    <Text>Slide 3</Text>
                  </div>
                </MotionCarouselItem>
              </MotionCarouselContent>
              <MotionCarouselNavigation />
              <MotionCarouselIndicator />
            </MotionCarousel>
          </div>

          <div data-testid="dock-host" className="w-full min-w-0">
            <MotionDock aria-label="Workspace dock">
              {DOCK_ITEMS.map((item) => (
                <MotionDockItem key={item.id} aria-label={item.label} onClick={() => setDockPick(item.id)}>
                  <MotionDockLabel>{item.label}</MotionDockLabel>
                  <MotionDockIcon>
                    <Icon name={item.icon} className="size-4" />
                  </MotionDockIcon>
                </MotionDockItem>
              ))}
            </MotionDock>
          </div>

          <Cluster gap="md" wrap align="start">
            <div data-testid="toolbar-dynamic-host">
              <ToolbarDynamic
                open={dynOpen}
                onOpenChange={setDynOpen}
                collapsedWidth={112}
                expandedWidth={200}
                collapsed={
                  <Button variant="ghost" size="sm" onClick={() => setDynOpen(true)}>
                    Compact
                  </Button>
                }
                expanded={
                  <Cluster gap="sm" align="center" wrap={false}>
                    <Text variant="note">Expanded</Text>
                    <Button variant="ghost" size="sm" onClick={() => setDynOpen(false)}>
                      Collapse
                    </Button>
                  </Cluster>
                }
              />
            </div>

            <div data-testid="toolbar-expandable-host">
              <ToolbarExpandable items={expandableItems} activeId={expId} onActiveIdChange={setExpId} />
            </div>
          </Cluster>
        </Column>

        <Separator decorative />

        {/* 5. Overlays: MotionDialog, MorphingDialog & MorphingPopover (3 primitives) */}
        <Column as="section" gap="md" data-testid="overlays-section">
          <Heading level={2}>Overlays and morphing surfaces</Heading>

          <Cluster gap="md" wrap align="center">
            <div data-testid="motion-dialog-host">
              <MotionDialog open={motionDlgOpen} onOpenChange={setMotionDlgOpen}>
                <MotionDialogTrigger className="min-h-11 border border-line bg-raised px-3 py-2 text-ink hover:bg-ink/4">
                  Open native dialog
                </MotionDialogTrigger>
                <MotionDialogContent className="w-[min(24rem,calc(100vw-2rem))]">
                  <Column gap="sm">
                    <MotionDialogHeader>
                      <MotionDialogTitle>Native title</MotionDialogTitle>
                      <MotionDialogDescription>Native desc</MotionDialogDescription>
                    </MotionDialogHeader>
                    <Text>Native dialog body content.</Text>
                  </Column>
                  <MotionDialogClose />
                </MotionDialogContent>
              </MotionDialog>
            </div>

            <div data-testid="morphing-dialog-host" className="max-w-full">
              <MorphingDialog open={morphDlgOpen} onOpenChange={setMorphDlgOpen}>
                <MorphingDialogTrigger className="flex min-h-11 max-w-full items-center gap-3 rounded-lg border border-line bg-raised p-3 text-ink hover:bg-ink/4">
                  <MorphingDialogImage
                    src={CARD_SVG_URI}
                    alt="Morph preview"
                    className="size-12 shrink-0 rounded-md object-cover"
                  />
                  <Column gap="xs">
                    <MorphingDialogTitle className="text-sm font-medium text-ink">
                      Morph title
                    </MorphingDialogTitle>
                    <MorphingDialogSubtitle className="text-xs text-ink-soft">
                      Morph subtitle
                    </MorphingDialogSubtitle>
                  </Column>
                </MorphingDialogTrigger>
                <MorphingDialogContainer>
                  <MorphingDialogContent className="w-[min(24rem,calc(100vw-2rem))] p-4">
                    <Column gap="sm">
                      <MorphingDialogImage
                        src={CARD_SVG_URI}
                        alt="Morph preview expanded"
                        className="h-28 w-full rounded-md object-cover"
                      />
                      <MorphingDialogTitle className="type-card text-ink">Morph title</MorphingDialogTitle>
                      <MorphingDialogSubtitle className="text-xs text-ink-soft">
                        Morph subtitle
                      </MorphingDialogSubtitle>
                      <MorphingDialogDescription className="text-sm text-ink-soft">
                        Morph desc
                      </MorphingDialogDescription>
                    </Column>
                    <MorphingDialogClose />
                  </MorphingDialogContent>
                </MorphingDialogContainer>
              </MorphingDialog>
            </div>
          </Cluster>

          <div data-testid="morphing-popover-host">
            <MorphingPopover open={popOpen} onOpenChange={setPopOpen}>
              <MorphingPopoverTrigger>Quick note</MorphingPopoverTrigger>
              <MorphingPopoverContent className="top-0 start-0 w-52">
                <Column gap="sm">
                  <Text>Popover body</Text>
                  <Button variant="outline" size="sm" onClick={() => setPopOpen(false)}>
                    Close popover
                  </Button>
                </Column>
              </MorphingPopoverContent>
            </MorphingPopover>
          </div>
        </Column>
      </Column>
    </MotionProvider>
  )
}
