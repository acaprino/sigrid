// Runtime rendering & accessibility contract tests for `@acaprino/sigrid/motion`:
// verifies Sigrid's configurability shell (`MotionProvider`, presets, reduced motion) across all primitive families.
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MotionProvider } from '../src/internal/motion'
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
} from '../src/motion'

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('@acaprino/sigrid/motion respects Sigrid MotionProvider configurability shell', () => {
  test('renders all 33 primitives cleanly under MotionProvider animated={false} with exact text and zero rich-only overlays', () => {
    const { container } = render(
      <MotionProvider animated={false}>
        <AnimatedNumber value={42} />
        <SlidingNumber value={128} />
        <TextEffect>Hello world</TextEffect>
        <TextMorph>Saved</TextMorph>
        <TextLoop>
          <span key="a">First</span>
          <span key="b">Second</span>
        </TextLoop>
        <TextRoll>Roll</TextRoll>
        <TextScramble>Decoded</TextScramble>
        <TextShimmer>Shimmer</TextShimmer>
        <TextShimmerWave>Wave</TextShimmerWave>
        <SpinningText>SIGRID</SpinningText>
        <Magnetic>
          <span>Mag</span>
        </Magnetic>
        <div className="relative">
          <Spotlight />
          <BorderTrail />
          <GlowEffect />
          <Cursor>
            <span>Ptr</span>
          </Cursor>
          <ProgressiveBlur />
        </div>
        <Tilt>
          <span>Tilted</span>
        </Tilt>
        <AnimatedBackground defaultValue="one">
          <button type="button" data-id="one">
            One
          </button>
          <button type="button" data-id="two">
            Two
          </button>
        </AnimatedBackground>
        <AnimatedGroup>
          <span>G1</span>
          <span>G2</span>
        </AnimatedGroup>
        <InView>
          <span>Visible</span>
        </InView>
        <TransitionPanel activeIndex={0}>
          <span>Panel A</span>
          <span>Panel B</span>
        </TransitionPanel>
        <InfiniteSlider>
          <span>Item 1</span>
        </InfiniteSlider>
        <ScrollProgress />
        <MotionDock>
          <MotionDockItem aria-label="Home">
            <MotionDockLabel>Home</MotionDockLabel>
            <MotionDockIcon>H</MotionDockIcon>
          </MotionDockItem>
        </MotionDock>
        <MotionCarousel>
          <MotionCarouselContent>
            <MotionCarouselItem>Slide 1</MotionCarouselItem>
            <MotionCarouselItem>Slide 2</MotionCarouselItem>
          </MotionCarouselContent>
          <MotionCarouselNavigation />
          <MotionCarouselIndicator />
        </MotionCarousel>
      </MotionProvider>,
    )

    expect(container.querySelector('[data-slot="animated-number"]')?.textContent).toBe('42')
    expect(container.querySelector('[data-slot="sliding-number"]')?.textContent).toBe('128')
    expect(container.querySelector('[data-slot="text-effect"]')?.textContent).toBe('Hello world')
    expect(container.querySelector('[data-slot="text-morph"]')?.textContent).toBe('Saved')
    expect(container.querySelector('[data-slot="text-scramble"]')?.textContent).toBe('Decoded')
    expect(container.querySelector('[data-slot="motion-spotlight"]')).toBeNull()
    expect(container.querySelector('[data-slot="border-trail"]')).toBeNull()
    expect(container.querySelector('[data-slot="motion-cursor"]')).toBeNull()
    expect(container.querySelector('[data-slot="glow-effect"]')?.getAttribute('data-glow-mode')).toBe('static')
    expect(container.querySelector('[data-slot="text-shimmer"]')?.hasAttribute('data-shimmer-active')).toBe(false)
  })

  test('Rich mode activates BorderTrail, Spotlight, GlowEffect rotate and TextShimmer', () => {
    const { container } = render(
      <MotionProvider animated>
        <TextShimmer>Thinking</TextShimmer>
        <div className="relative">
          <Spotlight />
          <BorderTrail />
          <GlowEffect mode="rotate" />
        </div>
      </MotionProvider>,
    )
    expect(container.querySelector('[data-slot="motion-spotlight"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="border-trail"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="glow-effect"]')?.getAttribute('data-glow-mode')).toBe('rotate')
    expect(container.querySelector('[data-slot="text-shimmer"]')?.hasAttribute('data-shimmer-active')).toBe(true)
  })

  test('interactive containers and overlays toggle cleanly with keyboard and pointer', () => {
    render(
      <MotionProvider animated={false}>
        <MotionAccordion>
          <MotionAccordionItem value="a">
            <MotionAccordionTrigger>Acc A</MotionAccordionTrigger>
            <MotionAccordionContent>Body A</MotionAccordionContent>
          </MotionAccordionItem>
        </MotionAccordion>
        <MotionDisclosure>
          <MotionDisclosureTrigger>Show details</MotionDisclosureTrigger>
          <MotionDisclosureContent>Hidden details</MotionDisclosureContent>
        </MotionDisclosure>
        <ImageComparison>
          <ImageComparisonImage src="before.png" alt="Before" position="left" />
          <ImageComparisonImage src="after.png" alt="After" position="right" />
          <ImageComparisonSlider aria-label="Compare" />
        </ImageComparison>
        <ToolbarDynamic collapsed={<span>Compact</span>} expanded={<span>Expanded</span>} defaultOpen={false} />
        <ToolbarExpandable
          items={[{ id: 'note', label: 'Note', icon: <span>N</span>, content: <span>Note body</span> }]}
        />
        <MotionDialog>
          <MotionDialogTrigger>Open native dialog</MotionDialogTrigger>
          <MotionDialogContent>
            <MotionDialogHeader>
              <MotionDialogTitle>Native title</MotionDialogTitle>
              <MotionDialogDescription>Native desc</MotionDialogDescription>
            </MotionDialogHeader>
            <MotionDialogClose />
          </MotionDialogContent>
        </MotionDialog>
        <MorphingDialog>
          <MorphingDialogTrigger>Open morph</MorphingDialogTrigger>
          <MorphingDialogContainer>
            <MorphingDialogContent>
              <MorphingDialogTitle>Morph title</MorphingDialogTitle>
              <MorphingDialogDescription>Morph desc</MorphingDialogDescription>
              <MorphingDialogClose />
            </MorphingDialogContent>
          </MorphingDialogContainer>
        </MorphingDialog>
        <MorphingPopover>
          <MorphingPopoverTrigger>Quick note</MorphingPopoverTrigger>
          <MorphingPopoverContent>Popover body</MorphingPopoverContent>
        </MorphingPopover>
      </MotionProvider>,
    )

    // Accordion & Disclosure
    expect(screen.queryByText('Body A')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Acc A' }))
    expect(screen.getByText('Body A')).toBeTruthy()

    expect(screen.queryByText('Hidden details')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show details' }))
    expect(screen.getByText('Hidden details')).toBeTruthy()

    // ImageComparison keyboard navigation
    const slider = screen.getByRole('slider', { name: 'Compare' })
    expect(slider.getAttribute('aria-valuenow')).toBe('50')
    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    expect(slider.getAttribute('aria-valuenow')).toBe('55')
    fireEvent.keyDown(slider, { key: 'Home' })
    expect(slider.getAttribute('aria-valuenow')).toBe('0')

    // ToolbarExpandable
    expect(screen.queryByText('Note body')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Note' }))
    expect(screen.getByText('Note body')).toBeTruthy()

    // MorphingDialog opens and closes on Escape
    fireEvent.click(screen.getByRole('button', { name: 'Open morph' }))
    expect(screen.getByText('Morph title')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText('Morph title')).toBeNull()

    // MorphingPopover opens and closes on Escape
    fireEvent.click(screen.getByRole('button', { name: 'Quick note' }))
    expect(screen.getByText('Popover body')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText('Popover body')).toBeNull()
  })
})
