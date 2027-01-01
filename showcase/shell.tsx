// The main Sigrid showcase shell: invariant neutral gray (light) and anthracite (dark) outer frame with zero Look
// inspector column; every theme, palette, brand colour, harmony, sound pack, and layout demo runs in an isolated stage.
import { Offers } from './demos/offers'
import * as React from 'react'
import { flushSync } from 'react-dom'
import {
  DEFAULT_COLOR_HARMONY,
  DEFAULT_FONT,
  DREAMDIVER_ICONS,
  IconProvider,
  InteractionSound,
  applyDensity,
  applyFont,
  applyTheme,
  applyThemePreset,
  presetTone,
  useInteraction,
  useInteractionEvents,
  type ColorHarmony,
  type MotionEase,
  type MotionSettings,
  type SigridLanguage,
  type ThemePresetId,
  type ThemeScheme,
  type ThemeTone,
} from '../src/index'
import { Button, Column, ICON_NAMES, Icon, Text } from '../src/primitives'
import { Empty } from '../src/components'
import {
  APP_SHELL_STEPS,
  AppShell,
  AppShellContext,
  DrawerButton,
  TitleBar,
  Toolbar,
  ToolbarBrand,
  ToolbarButton,
  ToolbarSpacer,
} from '../src/layout'
import { KeysExample, MatrixExample, LauncherExample } from './launch-examples'
import { Section as LaunchSection } from './parts'
import { CommandPalette, useActionDisplayCommands, useCommandPalette, useKeptSound, useSchemeCommands, type KeptMotion, type SchemeChoice } from '../src/assemblies'
import {
  DEFAULT_SHOWCASE_SEED,
  DEFAULT_SHOWCASE_SHAPE,
  INITIAL_LOOK,
  SCHEME_STORAGE_KEY,
  SHOWCASE_BASE_THEME,
  buildShowcaseSearch,
  initialParams,
  isOpenDemo,
} from './look-state'
import {
  VIEWS,
  demoCount,
  findAdhdFlow,
  findDemo,
  findThemeChapter,
  findTutorialLesson,
  themeViewOf,
  type DemoId,
  type TutorialLessonId,
  type ViewTarget,
} from './catalog'
import { DemoPager, DemoSiblingSelect, RelatedStudies, ShowcaseCommands, ShowcaseIndex, useShowcaseNav } from './navigation'
import { Code, Go, LookSearch, Page, Section, SectionTools, See, showcaseHref } from './parts'
import { CatalogGroups, ChapterIndex, Overview, type RecentVisit } from './overview'
import { DemoSound } from './demo-sound'
import { SoundSetsSection } from './sound-sets'
import { FormatSample, MenuSample, PlacesSample, SelectionSample, TrailSample } from './demos/navigation'
import { FrameComposer } from './frame-composer'
import { DEMO_MOVEMENTS, DemoMotionSettings, MotionNavigation, MotionSettingsSection } from './motion-gallery'
import { GuidelinesView, PhilosophyView, PracticesView } from './guide'
import { AgentsView } from './agents-guide'
import { FlowGallery } from './flow-gallery'
import { PhoneLayouts } from './phone'
import { FullscreenMenuSample } from './fullscreen-menu'
import { NavPatterns } from './nav-patterns'
import {
  BottomTabsSample,
  CommandPaletteSample,
  DrawerSample,
  HubGridSample,
  NavPagesSample,
  OnThisPageSample,
  PageHeadSample,
  PillBarSample,
  RailSample,
  SheetPileSample,
  SwipePagerSample,
  ToolbarPagerSample,
  ToolbarTabsSample,
} from './nav-components'
import { Diagrams } from './diagrams'
import { DataTables, Graphs, LongLists, Reorders, RichTexts, Tables } from './data'
import { ArtCraftDemo } from './demos/artcraft'
import { RichTextEditors } from './rich-text-editor'
import { AvatarExample, SaveExample } from './editing-examples'
import { MediaExample } from './demos/media'
import { WidgetGridExample } from './widget-grid'
import { Kanban } from './kanban'
import { DictationShowcase } from './dictation'
import { AudioPlayback, Voice } from './voice'
import { ModelDemo, TemplateDemo, BranchDemo, AlternativeDemo, CitedDemo, SearchDemo, DiffDemo, FieldDemo, MaskDemo, AssistantDemo, RevisionDemo, ExtractionDemo, RedactionDemo } from './demos/ai-documents'
import { ActionChecklistShowcase, ActionReceiptShowcase, ArtifactCardShowcase, MatchReviewShowcase } from './demos/chat-widgets'
import { ResponseStreamShowcase } from './response-stream'
import { GenerativeUIShowcase } from './generative-ui'
import {
  AgentHandoffShowcase,
  AgentTrailShowcase,
  ChangeSummaryShowcase,
  DecisionInboxShowcase,
  ToolCallCardShowcase,
  TraceWaterfallShowcase,
} from './agent-patterns'
import { LinesComposers } from './lines-composer'
import { RunTimelineShowcase } from './run-timeline'
import { Schedules } from './schedule'
import { CodeBoxes, CodeViews, FileChanges, Terminals } from './terminal-code'
import { MarkdownDocuments, MermaidDiagrams } from './markdown-document'
import { GeoMapDemo } from './geo-map-demo'
import { LayoutParts } from './layout-parts'
import { HoverCardExample, MenubarExample, SearchableSelectExample } from './interaction-examples'
import { ArticleSample } from './reading'
import { Docks } from './dock'
import { Typography } from './typography'
import { ThemesAndColors } from './colors-generator'
import {
  AttentionDemo,
  HoverRows,
  HueScales,
  LookSettingsDemo,
  MotionChoices,
  MotionFeelSection,
  MotionOpens,
  MotionPieces,
  MotionSurfaces,
  Strip,
  ThemeHooks,
  Tokens,
} from './demos/foundations'
import {
  Avatars,
  Badges,
  Buttons,
  Checkboxes,
  Comboboxes,
  Composition,
  Fields,
  FrameSurfaces,
  Keys,
  Logos,
  Menus,
  NumberFields,
  PinInputs,
  Popovers,
  ProgressSection,
  Radios,
  Selects,
  Sheets,
  SkeletonSection,
  SlideToConfirms,
  Sliders,
  Sparklines,
  SwatchPickers,
  Switches,
  TabSets,
  Toggles,
} from './demos/primitives'
import {
  AttachmentIndicators,
  AvatarGroups,
  BarLists,
  CardCarousels,
  CategoryBars,
  ChainOfThoughtParts,
  ColorFans,
  ColorPickers,
  Confirms,
  Content,
  ConversationParts,
  Dates,
  DescriptionRows,
  Dialogs,
  EmojiPickers,
  Empties,
  FileDrops,
  FilterBars,
  FormFields,
  Heatmaps,
  HtmlFiles,
  InquiryParts,
  ItemRows,
  Lightboxes,
  Notes,
  Notices,
  OtherFields,
  OverflowLists,
  Permissions,
  AdaptiveDetails,
  Pickers,
  SpeedDials,
  StatisticalCharts,
  StepsSection,
  Trackers,
  Treemaps,
  Trees,
} from './demos/components'
import {
  AuthForms,
  ChatParts,
  ContactForms,
  Deck,
  Files,
  Steering,
  ViewerDemo,
  Wizards,
} from './demos/assemblies'
import {
  CompositionPanes,
  CoverLayouts,
  KeptPlaces,
  DocumentTabsSample,
  Navigation,
  Shells,
  SidebarControls,
  SidebarSample,
  ThemeShellSample,
  Toolbars,
} from './demos/layouts'
import type { PalettePick } from './theme-address'
import type { StagedThemeLook, ThemeExample } from './theme-page'

// A direct link needs its first poster as soon as the chunk resolves. Suspense can hold the
// loading page for an extra 300 ms. Preserve keyboard focus if the navigation focused that page.
type ShaderModule = typeof import('./shaders')
function ShaderGallery(props: React.ComponentProps<ShaderModule['default']>) {
  const [chapter, setChapter] = React.useState<ShaderModule>()
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => {
    let current = true
    void import('./shaders').then((module) => {
      if (!current) return
      // Navigation can focus the loading title on the next frame. Read and replace it in the same turn.
      const focused = document.activeElement?.id === 'showcase-title'
      flushSync(() => setChapter(module))
      if (focused) document.getElementById('showcase-title')?.focus({ preventScroll: true })
    }, () => { if (current) setFailed(true) })
    return () => { current = false }
  }, [])
  if (!chapter) return <Page title="Shaders"><Text role="status">{failed ? 'Could not load shaders. Reload the page to retry.' : 'Loading shaders…'}</Text></Page>
  return <chapter.default {...props} />
}

const IconNavigator = React.lazy(() => import('./icon-navigator'))
const TutorialView = React.lazy(() => import('./tutorial'))
const AdhdFlowsView = React.lazy(() => import('./adhd-flows'))
const ThemePage = React.lazy(() => import('./theme-page'))

const TUTORIAL_STORAGE_KEY = 'sigrid.showcase.tutorial.v1'
const RECENT_STORAGE_KEY = 'sigrid.showcase.recent.v1'

const SOUND_DEMOS = new Set<DemoId>([
  'adaptive-details', 'action-keys', 'action-matrix', 'action-launcher',
  'button', 'checkbox', 'switch', 'slider', 'progress', 'sheet',
  'form-field', 'pickers', 'emoji-picker', 'number-field', 'pin-input', 'slide-to-confirm', 'speed-dial', 'auth-form', 'contact-form', 'rich-text', 'rich-text-editor', 'item-rows', 'description-rows',
  'composition', 'sidebar-controls', 'data-table', 'reorder', 'graph',
  'nav-pages', 'sheet-pile', 'swipe-deck', 'card-carousel', 'color-fan', 'command-palette',
])

function readCompletedLessons(): TutorialLessonId[] {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((item): item is TutorialLessonId => typeof item === 'string') : []
  } catch {
    return []
  }
}

function readRecentVisits(): RecentVisit[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is RecentVisit =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as RecentVisit).view === 'string' &&
        typeof (item as RecentVisit).id === 'string' &&
        typeof (item as RecentVisit).label === 'string' &&
        typeof (item as RecentVisit).icon === 'string' &&
        VIEWS.some((v) => v.id === (item as RecentVisit).view),
    ).slice(0, 4)
  } catch {
    return []
  }
}

class ViewBoundary extends React.Component<
  { resetKey: string; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <Column pad="xl" align="center">
          <Empty
            icon={<Icon name="alert" />}
            title="Could not display this view"
            description="Reload the view or choose another page from navigation."
            action={
              <Button variant="outline" onClick={() => this.setState({ hasError: false })}>
                Try again
              </Button>
            }
          />
        </Column>
      )
    }
    return this.props.children
  }
}

export type ShowcaseFrameParts = {
  contentLabel: string
  breadcrumb: string | readonly string[] | undefined
  sidebar: (state: {
    open: boolean
    onOpenChange: (open: boolean) => void
    collapsed: boolean
    onCollapsedChange: (collapsed: boolean) => void
  }) => React.ReactNode
  children: React.ReactNode
}

export type ShowcaseShellHost = {
  scheme: ThemeScheme
  renderFrame: (parts: ShowcaseFrameParts) => React.ReactNode
}

type ShowcaseShellProps = {
  animated: boolean
  onAnimated: React.Dispatch<React.SetStateAction<boolean>>
  ease: MotionEase
  onEase: React.Dispatch<React.SetStateAction<MotionEase>>
  pace: number
  onPace: React.Dispatch<React.SetStateAction<number>>
  motionSettings: MotionSettings
  onMotionSettings: React.Dispatch<React.SetStateAction<MotionSettings>>
  language: SigridLanguage
  onLanguage?: (language: SigridLanguage) => void
  shellHost?: ShowcaseShellHost
}

/**
 * The look of the page, after the chapters. A command stands where it was declared last, so the browser
 * shell's scheme, which it reads before anything is drawn, is declared again here only for its place in the list.
 */
function LookCommands() {
  useSchemeCommands({ storageKey: SCHEME_STORAGE_KEY, theme: SHOWCASE_BASE_THEME })
  return null
}
function DisplayCommands() {
  useActionDisplayCommands({ storageKey: 'sigrid.showcase.action-display' })
  return null
}

function BrowserShowcaseShell(props: Omit<ShowcaseShellProps, 'shellHost'>) {
  const kept = useSchemeCommands({ storageKey: SCHEME_STORAGE_KEY, theme: SHOWCASE_BASE_THEME })
  // A link's `?scheme=` overrides the kept choice until a choice from Search.
  const [linkScheme, setLinkScheme] = React.useState<ThemeScheme | null>(INITIAL_LOOK.scheme)
  useInteractionEvents((event) => {
    if (event.kind === 'commit' && event.commandId?.startsWith('sigrid.scheme.')) setLinkScheme(null)
  })
  const scheme = linkScheme ?? kept.scheme
  // The outer showcase shell stays strictly on the invariant neutral gray (light) and anthracite (dark) baseline. It is
  // here, after `useSchemeCommands`, so it runs after that hook's own effect and a link's scheme wins.
  React.useLayoutEffect(() => {
    applyThemePreset(document.documentElement, null)
    applyTheme(document.documentElement, { theme: SHOWCASE_BASE_THEME, scheme })
    applyFont(document.documentElement, DEFAULT_FONT)
    applyDensity(document.documentElement, 'normal')
  }, [scheme, kept.choice])
  return <ShowcaseShellBody {...props} scheme={scheme} linkScheme={linkScheme} schemeChoice={linkScheme ?? kept.choice} />
}

export function ShowcaseShell({ shellHost, ...props }: ShowcaseShellProps) {
  if (shellHost) {
    return <ShowcaseShellBody {...props} shellHost={shellHost} scheme={shellHost.scheme} linkScheme={null} schemeChoice={shellHost.scheme} />
  }
  return <BrowserShowcaseShell {...props} />
}

function ShowcaseShellBody({
  animated,
  onAnimated: setAnimated,
  ease,
  onEase: setEase,
  pace,
  onPace: setPace,
  motionSettings,
  onMotionSettings: setMotionSettings,
  language,
  shellHost,
  scheme,
  linkScheme,
  schemeChoice,
}: ShowcaseShellProps & { scheme: ThemeScheme; linkScheme: ThemeScheme | null; schemeChoice: SchemeChoice }) {
  const commandPalette = useCommandPalette()
  // The scheme follows the system until the person chooses light, dark or the system's from Search (the toolkit's
  // three commands, kept under SCHEME_STORAGE_KEY).
  const { bridge } = useInteraction()
  const chooseScheme = React.useCallback((choice: SchemeChoice) => {
    bridge?.runCommand(`sigrid.scheme.${choice}`, 'program')
  }, [bridge])
  const [sound, setSound] = useKeptSound('sigrid.showcase.sound.global')

  // Local isolated state for Guided Tour lessons and cross-page Theme stage jumps (never applied to the outer shell).
  const [tutorialLook, setTutorialLook] = React.useState<{
    color: string
    harmony: ColorHarmony
    tone: ThemeTone | null
  }>({
    color: DEFAULT_SHOWCASE_SEED,
    harmony: DEFAULT_COLOR_HARMONY,
    tone: presetTone('balanced'),
  })
  const [stagedThemeLook, setStagedThemeLook] = React.useState<StagedThemeLook | null>(null)

  const [menu, setMenu] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [completedLessons, setCompletedLessons] = React.useState<TutorialLessonId[]>(readCompletedLessons)
  const [recentVisits, setRecentVisits] = React.useState<RecentVisit[]>(readRecentVisits)

  const { view, id, revision, go: visit, themeExample, keepExample } = useShowcaseNav(initialParams)
  const activeThemeChapter = findThemeChapter(view)

  const clearRecentVisits = React.useCallback(() => {
    setRecentVisits([])
    try {
      localStorage.removeItem(RECENT_STORAGE_KEY)
    } catch {
      // Storage may be unavailable in private browsing modes.
    }
  }, [])

  const markLessonDone = React.useCallback((lesson: TutorialLessonId) => {
    setCompletedLessons((prev) => {
      if (prev.includes(lesson)) return prev
      const next = [...prev, lesson]
      try {
        localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Storage may be unavailable in private browsing modes.
      }
      return next
    })
  }, [])

  const go = React.useCallback((nextView: ViewTarget, section?: string, replace = false, example?: ThemeExample) => {
    setMenu(false)
    visit(nextView, section, replace, example)
  }, [visit])

  const handleTryOnTheme = React.useCallback(
    (targetTheme: ThemePresetId, pick: PalettePick) => {
      setStagedThemeLook({ themeId: targetTheme, ...pick, nonce: Date.now() })
      go(themeViewOf(targetTheme))
    },
    [go],
  )

  const changeMotion = React.useCallback(
    (next: Partial<KeptMotion>) => {
      if (next.enabled !== undefined) setAnimated(next.enabled)
      if (next.settings !== undefined) setMotionSettings(next.settings)
      if (next.ease !== undefined) setEase(next.ease)
      if (next.pace !== undefined) setPace(next.pace)
    },
    [setAnimated, setMotionSettings, setEase, setPace],
  )

  const openCanvas = React.useCallback(() => {
    window.open('canvas.html', '_blank', 'noopener,noreferrer')
  }, [])

  const lookSearch = buildShowcaseSearch({ scheme: linkScheme, animated, language })
  const demoOpen = new URLSearchParams(lookSearch).get('open') ?? ''
  React.useLayoutEffect(() => {
    if (lookSearch !== location.search) {
      history.replaceState(history.state, '', `${lookSearch || location.pathname}${location.hash}`)
    }
  }, [lookSearch])

  // Trigger `?open=` gestures once after mount for Playwright and deep links. Once for each page and link: the trigger
  // of a card toggles it, so a second press (React's strict mode runs an effect twice in development) would shut it.
  const openedFor = React.useRef('')
  React.useEffect(() => {
    const key = `${id}|${demoOpen}`
    if (!demoOpen || openedFor.current === key) return
    openedFor.current = key
    const press = (target: string) =>
      document.querySelector<HTMLElement>(`[data-open-target="${target}"] button, button[data-open-target="${target}"]`)
    for (const name of ['select', 'date', 'datetime', 'range', 'date-picks']) {
      if (isOpenDemo(name)) press(name)?.click()
    }
    if (isOpenDemo('tooltip')) press('tooltip')?.focus()
  }, [id, demoOpen])

  const demo = findDemo(id)
  const chapter = VIEWS.find((entry) => entry.id === view)!
  const activeLesson = view === 'tutorial' ? findTutorialLesson(id) : undefined
  const activeFlow = view === 'adhd-flows' ? findAdhdFlow(id) : undefined
  const stepped = view === 'tutorial' || view === 'adhd-flows' || view === 'philosophy'

  // Track recent destinations for instant ADHD continuity ("Where you left off") on Overview.
  React.useEffect(() => {
    if (view === 'overview') return
    const next: RecentVisit = demo
      ? { view: demo.view, id: demo.id, label: demo.title, icon: demo.icon }
      : activeLesson
        ? { view: 'tutorial', id: activeLesson.id, label: activeLesson.shortLabel, icon: activeLesson.icon }
        : activeFlow
          ? { view: 'adhd-flows', id: activeFlow.id, label: activeFlow.shortLabel, icon: activeFlow.icon }
          : activeThemeChapter
            ? { view: activeThemeChapter.id, id: '', label: `${activeThemeChapter.label} · ${activeThemeChapter.appName}`, icon: activeThemeChapter.icon }
            : { view, id: '', label: chapter.label, icon: chapter.icon }
    setRecentVisits((prev) => {
      if (prev[0]?.view === next.view && prev[0]?.id === next.id) return prev
      const merged = [next, ...prev.filter((item) => !(item.view === next.view && item.id === next.id))].slice(0, 4)
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(merged))
      } catch {
        // Storage may be unavailable in private browsing modes.
      }
      return merged
    })
  }, [view, demo, activeLesson, activeFlow, activeThemeChapter, chapter.label, chapter.icon])

  const singleDemoChapter = Boolean(demo && demoCount(view) === 1)
  const breadcrumb: readonly string[] | undefined = demo
    ? (singleDemoChapter ? [chapter.label] : [chapter.label, demo.title])
    : activeLesson
      ? ['Guided tour', activeLesson.shortLabel]
      : activeFlow
        ? [chapter.label, activeFlow.shortLabel]
        : activeThemeChapter
          ? ['Themes', activeThemeChapter.label]
          : undefined
  // The tab names the page in sight, the most particular first, so the browser's history and its tabs tell them apart.
  const pageTitle = [...(breadcrumb ?? (view === 'overview' ? [] : [chapter.label]))].reverse().join(' · ')
  React.useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · Sigrid UI showcase` : 'Sigrid UI showcase'
  }, [pageTitle])

  // Only the active demo mounts so heavy assemblies stay off the initial render path.
  const renderDemo = (demoId: DemoId, shareUrl: string): React.ReactNode => {
    switch (demoId) {
      case 'themes-colors': return (
        <ThemesAndColors
          scheme={scheme}
          animated={animated}
          shareUrl={shareUrl}
          onTryOnTheme={handleTryOnTheme}
        />
      )
      case 'palettes': return <Strip scheme={scheme} />
      case 'tokens': return <Tokens />
      case 'typography': return <Typography />
      case 'hue-scales': return <HueScales scheme={scheme} animated={animated} />
      case 'theme-hooks': return <ThemeHooks scheme={scheme} animated={animated} />
      case 'look-settings': return <LookSettingsDemo scheme={scheme} />
      case 'layout': return <LayoutParts />
      case 'button': return <Buttons animated={animated} />
      case 'toggle-group': return <Toggles animated={animated} />
      case 'badge': return <Badges />
      case 'kbd': return <Keys />
      case 'input': return <Fields />
      case 'select': return <Selects />
      case 'checkbox': return <Checkboxes animated={animated} />
      case 'radio': return <Radios />
      case 'color-picker': return <ColorPickers animated={animated} />
      case 'color-fan': return <ColorFans animated={animated} />
      case 'emoji-picker': return <EmojiPickers animated={animated} />
      case 'swatches': return <SwatchPickers />
      case 'avatar-picker': return <AvatarExample />
      case 'save-status': return <SaveExample />
      case 'avatar-group': return <AvatarGroups />
      case 'sparkline': return <Sparklines />
      case 'avatar': return <Avatars />
      case 'logo': return <Logos />
      case 'media-grid': return <MediaExample id="media-grid" title="MediaGrid" animated={animated} />
      case 'media-card': return <MediaExample id="media-card" title="MediaCard" animated={animated} />
      case 'media-shelf': return <MediaExample id="media-shelf" title="MediaShelf" animated={animated} />
      case 'media-hero': return <MediaExample id="media-hero" title="MediaHero" animated={animated} />
      case 'media-stage': return <MediaExample id="media-stage" title="MediaStage" animated={animated} />
      case 'image-compare': return <MediaExample id="image-compare" title="ImageCompare" animated={animated} />
      case 'rotary-dial': return <MediaExample id="rotary-dial" title="RotaryDial" animated={animated} />
      case 'ruler-slider': return <MediaExample id="ruler-slider" title="RulerSlider" animated={animated} />
      case 'wheel-picker': return <MediaExample id="wheel-picker" title="WheelPicker" animated={animated} />
      case 'rating': return <MediaExample id="rating" title="Rating" animated={animated} />
      case 'flip-card': return <MediaExample id="flip-card" title="FlipCard" animated={animated} />
      case 'motion-text': return <MediaExample id="motion-text" title="MotionText" animated={animated} />
      case 'dot-matrix': return <MediaExample id="dot-matrix" title="DotMatrix" animated={animated} />
      case 'milestone': return <MediaExample id="milestone" title="Milestone" animated={animated} />
      case 'material-surface': return <MediaExample id="material-surface" title="MaterialSurface" animated={animated} />
      case 'voice-orb': return <MediaExample id="voice-orb" title="VoiceOrb" animated={animated} />
      case 'silk-stage': return <MediaExample id="silk-stage" title="SilkStage" animated={animated} />
      case 'slider': return <Sliders />
      case 'switch': return <Switches animated={animated} />
      case 'tabs': return <TabSets animated={animated} />
      case 'menu': return <Menus animated={animated} />
      case 'popover': return <Popovers animated={animated} />
      case 'overlays': return <Dialogs />
      case 'sheet': return <Sheets animated={animated} />
      case 'progress': return <ProgressSection />
      case 'skeleton': return <SkeletonSection />
      case 'table': return <Tables />
      case 'data-table': return <DataTables />
      case 'composition': return <Composition animated={animated} />
      case 'description-rows': return <DescriptionRows animated={animated} />
      case 'item-rows': return <ItemRows animated={animated} />
      case 'composition-panes': return <CompositionPanes animated={animated} />
      case 'frame-surface': return <FrameSurfaces />
      case 'form-field': return <FormFields />
      case 'combobox': return <Comboboxes />
      case 'pickers': return <Pickers />
      case 'adaptive-details': return <AdaptiveDetails scheme={scheme} />
      case 'searchable-select': return <SearchableSelectExample animated={animated} />
      case 'filter-bar': return <FilterBars animated={animated} />
      case 'file-drop': return <FileDrops />
      case 'hover-card': return <HoverCardExample animated={animated} />
      case 'date': return <Dates animated={animated} />
      case 'fields': return <OtherFields />
      case 'number-field': return <NumberFields />
      case 'pin-input': return <PinInputs animated={animated} />
      case 'slide-to-confirm': return <SlideToConfirms animated={animated} />
      case 'speed-dial': return <SpeedDials animated={animated} />
      case 'steps': return <StepsSection />
      case 'toasts': return <Notices animated={animated} />
      case 'empty': return <Empties />
      case 'note': return <Notes />
      case 'confirm': return <Confirms animated={animated} />
      case 'overflow-list': return <OverflowLists />
      case 'markdown': return <Content />
      case 'html-file-viewer': return <HtmlFiles animated={animated} />
      case 'action-keys': return <LaunchSection id="action-keys" title="ActionKeys" note="Choose one target with stable shortcut hints, arrows and an overflow menu"><KeysExample /></LaunchSection>
      case 'action-matrix': return <LaunchSection id="action-matrix" title="ActionMatrix" note="Pick an intersection by row and column, then open its details"><MatrixExample /></LaunchSection>
      case 'hub-grid': return <HubGridSample />
      case 'nav-dock': return <PlacesSample id="nav-dock" />
      case 'nav-strip': return <PlacesSample id="nav-strip" />
      case 'place-switcher': return <PlacesSample id="place-switcher" />
      case 'breadcrumbs': return <TrailSample />
      case 'app-menu': return <MenuSample application />
      case 'toolbar-menu': return <MenuSample application={false} />
      case 'tool-rail': return <FormatSample vertical animated={animated} />
      case 'ribbon': return <FormatSample vertical={false} animated={animated} />
      case 'selection-toolbar': return <SelectionSample />
      case 'theme-shell': return <ThemeShellSample animated={animated} scheme={scheme} />
      case 'places': return <KeptPlaces />
      case 'cover-layout': return <CoverLayouts animated={animated} />
      case 'nav-list': return <Navigation />
      case 'document-tabs': return <DocumentTabsSample animated={animated} />
      case 'sidebar': return <SidebarSample animated={animated} />
      case 'sidebar-controls': return <SidebarControls animated={animated} />
      case 'rail': return <RailSample animated={animated} />
      case 'fullscreen-menu': return <FullscreenMenuSample animated={animated} />
      case 'drawer': return <DrawerSample animated={animated} />
      case 'toolbar': return <Toolbars animated={animated} />
      case 'menubar': return <MenubarExample animated={animated} />
      case 'toolbar-tabs': return <ToolbarTabsSample />
      case 'bottom-tabs': return <BottomTabsSample />
      case 'page-head': return <PageHeadSample />
      case 'nav-pages': return <NavPagesSample animated={animated} />
      case 'pill-bar': return <PillBarSample animated={animated} />
      case 'sheet-pile': return <SheetPileSample animated={animated} />
      case 'on-this-page': return <OnThisPageSample />
      case 'article': return <ArticleSample />
      case 'action-launcher': return <LaunchSection id="action-launcher" title="ActionLauncher" note="Find a project, choose a build target and run explicitly. Hold Alt in search to see Matrix. Use Ctrl+M to keep it open and F2 to recall a preset."><LauncherExample /></LaunchSection>
      case 'command-palette': return <CommandPaletteSample animated={animated} />
      case 'toolbar-pager': return <ToolbarPagerSample />
      case 'conversation': return <ConversationParts animated={animated} />
      case 'inquiry': return <InquiryParts animated={animated} />
      case 'chain-of-thought': return <ChainOfThoughtParts animated={animated} />
      case 'action-checklist': return <ActionChecklistShowcase animated={animated} />
      case 'artifact-card': return <ArtifactCardShowcase animated={animated} />
      case 'action-receipt': return <ActionReceiptShowcase animated={animated} />
      case 'chat': return <ChatParts animated={animated} />
      case 'match-review': return <MatchReviewShowcase animated={animated} />
      case 'agent-steering': return <Steering animated={animated} />
      case 'agent-handoff': return <AgentHandoffShowcase animated={animated} />
      case 'trace-waterfall': return <TraceWaterfallShowcase animated={animated} />
      case 'run-timeline': return <RunTimelineShowcase animated={animated} />
      case 'lines-composer': return <LinesComposers animated={animated} />
      case 'audio-player': return <AudioPlayback animated={animated} />
      case 'dictation': return <DictationShowcase animated={animated} />
      case 'voice': return <Voice animated={animated} />
      case 'statistical-charts': return <StatisticalCharts />
      case 'bar-list': return <BarLists />
      case 'category-bar': return <CategoryBars />
      case 'tracker': return <Trackers />
      case 'treemap': return <Treemaps />
      case 'heatmap': return <Heatmaps />
      case 'permission-request': return <Permissions />
      case 'snapshot-card': return <Offers snapshot />
      case 'comparison-list': return <Offers />
      case 'change-summary': return <ChangeSummaryShowcase animated={animated} />
      case 'decision-inbox': return <DecisionInboxShowcase animated={animated} />
      case 'tool-call-card': return <ToolCallCardShowcase animated={animated} />
      case 'agent-trail': return <AgentTrailShowcase animated={animated} />
      case 'model-selector': return <ModelDemo />
      case 'prompt-template': return <TemplateDemo />
      case 'response-branches': return <BranchDemo />
      case 'token-alternatives': return <AlternativeDemo />
      case 'cited-answer': return <CitedDemo />
      case 'document-search': return <SearchDemo />
      case 'text-diff': return <DiffDemo />
      case 'extraction-field': return <FieldDemo />
      case 'redaction-preview': return <MaskDemo />
      case 'document-assistant': return <AssistantDemo />
      case 'revision-review': return <RevisionDemo />
      case 'extraction-review': return <ExtractionDemo />
      case 'redaction-review': return <RedactionDemo />
      case 'response-stream': return <ResponseStreamShowcase animated={animated} />
      case 'generative-ui': return <GenerativeUIShowcase animated={animated} />
      case 'wizard': return <Wizards animated={animated} />
      case 'auth-form': return <AuthForms animated={animated} />
      case 'contact-form': return <ContactForms animated={animated} />
      case 'lightbox': return <Lightboxes animated={animated} />
      case 'swipe-deck': return <Deck animated={animated} />
      case 'card-carousel': return <CardCarousels animated={animated} />
      case 'swipe-pager': return <SwipePagerSample animated={animated} />
      case 'tree': return <Trees animated={animated} />
      case 'attachment-marks': return <AttachmentIndicators />
      case 'attachments': return <Files />
      case 'artcraft-document': return <ArtCraftDemo animated={animated} />
      case 'attachment-viewer': return <ViewerDemo animated={animated} />
      case 'virtual-list': return <LongLists />
      case 'reorder': return <Reorders animated={animated} />
      case 'widget-grid': return (
        <Section id="widget-grid" title="Widget Grid" icon="structure" unframed note={<>Import <Code>WidgetGrid</Code> from <Code>@acaprino/sigrid/widget-grid</Code>. Drag a card’s handle or press and hold to reorder, drag its bottom-right corner to resize across 2 to 6 columns, or use Space and the arrow keys.</>}>
          <WidgetGridExample animated={animated} />
        </Section>
      )
      case 'kanban': return <Kanban animated={animated} />
      case 'schedule': return <Schedules animated={animated} />
      case 'rich-text': return <RichTexts />
      case 'rich-text-editor': return <RichTextEditors />
      case 'diagram': return <Diagrams />
      case 'graph': return <Graphs />
      case 'dock': return <Docks animated={animated} />
      case 'overview-strip': return <Terminals overview />
      case 'terminal': return <Terminals />
      case 'code': return <CodeViews />
      case 'file-changes-review': return <FileChanges animated={animated} />
      case 'code-box': return <CodeBoxes animated={animated} />
      case 'markdown-document': return <MarkdownDocuments />
      case 'mermaid-diagram': return <MermaidDiagrams />
      case 'geo-map': return <GeoMapDemo />
      case 'sound-sets': return <SoundSetsSection sound={sound} onSound={setSound} animated={animated} />
      case 'motion-navigation': return <MotionNavigation animated={animated} />
      case 'motion-settings': return <MotionSettingsSection kept={{ enabled: animated, settings: motionSettings, ease, pace }} onChange={changeMotion} />
      case 'motion-feel': return <MotionFeelSection animated={animated} ease={ease} onEase={setEase} pace={pace} onPace={setPace} />
      case 'motion-open': return <MotionOpens animated={animated} />
      case 'motion-surfaces': return <MotionSurfaces animated={animated} />
      case 'motion-choices': return <MotionChoices animated={animated} />
      case 'hover': return <HoverRows animated={animated} />
      case 'attention': return <AttentionDemo animated={animated} />
      case 'motion-pieces': return <MotionPieces animated={animated} />
    }
  }

  let content: React.ReactNode
  if (demo) {
    const motion = DEMO_MOVEMENTS[demo.id] && (
      <DemoMotionSettings demo={demo.id} kept={{ enabled: animated, settings: motionSettings, ease, pace }} onChange={changeMotion} />
    )
    const shareUrl = new URL(showcaseHref({ view, id }, lookSearch), location.href).href
    const preview = (demoSound: React.ReactNode) => (
      <SectionTools.Provider value={{
        id: demo.id,
        chapter: singleDemoChapter ? null : <See back view={view}>{chapter.label}</See>,
        switcher: <DemoSiblingSelect demo={demo} animated={animated} onSelect={(nextId) => go(demo.view, nextId)} />,
        href: shareUrl,
        importSnippet: demo.importSnippet,
        content: (motion || demoSound) && <>{motion}{demoSound}</>,
      }}>
        <div key={`${id}:${demoOpen}`} data-reveal={revision > 0 && animated ? 'page' : undefined}>
          {renderDemo(demo.id, shareUrl)}
        </div>
      </SectionTools.Provider>
    )
    content = (
      <>
        {SOUND_DEMOS.has(demo.id) ? <DemoSound key={demo.id} id={demo.id}>{preview}</DemoSound> : preview(null)}
        <RelatedStudies demo={demo} />
        <DemoPager demo={demo} />
      </>
    )
  } else {
    switch (view) {
      case 'overview':
        content = (
          <Overview
            completedLessons={completedLessons}
            recentVisits={recentVisits}
            onClearRecent={clearRecentVisits}
            scheme={scheme}
            onScheme={chooseScheme}
            animated={animated}
          />
        )
        break
      case 'tutorial':
        content = (
          <React.Suspense fallback={<Column pad="xl"><Text role="status">Loading tutorial…</Text></Column>}>
            <TutorialView
              lessonId={id}
              completed={completedLessons}
              onComplete={markLessonDone}
              onSelectLesson={(lesson) => go('tutorial', lesson)}
              color={tutorialLook.color}
              harmony={tutorialLook.harmony}
              tone={tutorialLook.tone}
              scheme={scheme}
              shape={DEFAULT_SHOWCASE_SHAPE}
              density="normal"
              animated={animated}
              ease={ease}
              pace={pace}
              motionSettings={motionSettings}
              onApplyColorTheme={(next) => {
                setTutorialLook({
                  color: next.color,
                  harmony: next.harmony,
                  tone: next.tone,
                })
                chooseScheme(next.scheme)
              }}
              onChangeMotion={changeMotion}
            />
          </React.Suspense>
        )
        break
      case 'adhd-flows':
        content = (
          <React.Suspense fallback={<Column pad="xl"><Text role="status">Loading ADHD flows…</Text></Column>}>
            <AdhdFlowsView
              activeId={id}
              onSelectFlow={(flow) => go('adhd-flows', flow)}
              color={DEFAULT_SHOWCASE_SEED}
              harmony={DEFAULT_COLOR_HARMONY}
              scheme={scheme}
              animated={animated}
            />
          </React.Suspense>
        )
        break
      case 'ux-flows':
        content = <FlowGallery id={id} animated={animated} />
        break
      case 'philosophy':
        content = (
          <PhilosophyView
            activeHash={id}
            onSelectStep={(stepId) => go('philosophy', stepId)}
            animated={animated}
          />
        )
        break
      case 'guidelines':
        content = <GuidelinesView activeHash={id} />
        break
      case 'agents':
        content = <AgentsView activeHash={id} />
        break
      case 'shaders':
        content = <ShaderGallery id={id} onSelect={(next) => go('shaders', next, true)} />
        break
      case 'icons':
        content = (
          <Page title="Icons" lead={`15 official icon packs and ${ICON_NAMES.length} semantic React icons. Tune native styles, corners, drawings, stroke weight and secondary layers, or click any icon to copy.`}>
            <React.Suspense fallback={<Text role="status">Loading icons…</Text>}>
              <IconNavigator />
            </React.Suspense>
          </Page>
        )
        break
      case 'layouts':
        content = (
          <PracticesView
            activeHash={id}
            gallery={<Shells animated={animated} choice={schemeChoice} onChoose={chooseScheme} />}
            compose={<FrameComposer animated={animated} density="normal" />}
            phones={<><NavPatterns animated={animated} /><PhoneLayouts animated={animated} density="normal" /></>}
            parts={<CatalogGroups view="layouts" />}
          />
        )
        break
      default:
        content = activeThemeChapter ? (
          <React.Suspense fallback={<Column pad="xl"><Text role="status">Loading theme…</Text></Column>}>
            <ThemePage
              themeId={activeThemeChapter.theme}
              scheme={scheme}
              animated={animated}
              sound={sound}
              onScheme={chooseScheme}
              stagedLook={stagedThemeLook?.themeId === activeThemeChapter.theme ? stagedThemeLook : null}
              onTheme={(theme, example) => visit(themeViewOf(theme), undefined, false, example)}
              example={themeExample}
              onExample={keepExample}
            />
          </React.Suspense>
        ) : (
          <ChapterIndex view={view} animated={animated} />
        )
    }
  }

  const stage = (
    <AppShellContext.Provider value={undefined}>
      <div id="showcase-content" className={`@container/showcase relative mx-auto w-full px-4 ${activeThemeChapter ? '' : 'max-w-6xl @2xl/showcase:px-8'} ${stepped ? 'h-full' : 'pb-16'}`}>
        <ViewBoundary resetKey={`${view}:${id}`}>
          <div key={activeThemeChapter ? 'themes' : view} className={stepped ? 'h-full' : undefined} data-reveal={revision > 0 && animated ? 'page' : undefined}>
            {content}
          </div>
        </ViewBoundary>
      </div>
    </AppShellContext.Provider>
  )
  const contentLabel = demo?.title ?? activeLesson?.title ?? activeFlow?.title ?? chapter.label

  if (shellHost) {
    return (
      <Go.Provider value={go}>
        <LookSearch.Provider value={lookSearch}>
          <ShowcaseCommands
            route={{ view, id }}
            animated={animated}
            onGo={go}
            onToggleAnimated={() => setAnimated((prev) => !prev)}
            onOpenCanvas={openCanvas}
          >
            <DisplayCommands />
          </ShowcaseCommands>
          {shellHost.renderFrame({
            contentLabel,
            breadcrumb,
            sidebar: ({ open, onOpenChange, collapsed, onCollapsedChange }) => (
              <ShowcaseIndex
                route={{ view, id }}
                tutorialDoneCount={completedLessons.length}
                collapsed={collapsed}
                onCollapsedChange={onCollapsedChange}
                animated={animated}
                open={open}
                onOpenChange={onOpenChange}
              />
            ),
            children: stage,
          })}
        </LookSearch.Provider>
      </Go.Provider>
    )
  }

  return (
    <IconProvider pack={DREAMDIVER_ICONS}>
      <Go.Provider value={go}>
        <LookSearch.Provider value={lookSearch}>
          <InteractionSound {...sound} />
          <ShowcaseCommands
            route={{ view, id }}
            animated={animated}
            onGo={go}
            onToggleAnimated={() => setAnimated((prev) => !prev)}
            onOpenCanvas={openCanvas}
          >
            <LookCommands />
            <DisplayCommands />
          </ShowcaseCommands>
          <AppShell
            frame="line"
            className="text-ink"
            contentLabel={contentLabel}
            steps={{ rail: APP_SHELL_STEPS.sidebar }}
            titleBar={
              <TitleBar>
                <Toolbar aria-label="Showcase tools">
                  <DrawerButton label="Open navigation" onOpen={() => setMenu(true)} />
                  <ToolbarBrand name="Sigrid" page={breadcrumb} />
                  <ToolbarSpacer />
                  <ToolbarButton
                    variant="quiet"
                    label="Search showcase"
                    shortcut="Ctrl K"
                    icon={<Icon name="search" />}
                    onClick={() => commandPalette.setOpen(true)}
                    animated={animated}
                  >
                    Search
                  </ToolbarButton>
                </Toolbar>
              </TitleBar>
            }
            sidebar={
              <ShowcaseIndex
                route={{ view, id }}
                tutorialDoneCount={completedLessons.length}
                collapsed={sidebarCollapsed}
                onCollapsedChange={setSidebarCollapsed}
                animated={animated}
                open={menu}
                onOpenChange={setMenu}
              />
            }
          >
            {/* Standalone gallery samples follow their own frames, not the outer showcase shell. */}
            {stage}
          </AppShell>
          <CommandPalette animated={animated} label="Search patterns, UX flows, apps or commands" />
        </LookSearch.Provider>
      </Go.Provider>
    </IconProvider>
  )
}
