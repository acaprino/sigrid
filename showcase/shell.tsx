// The main Sigrid showcase shell: URL look state, contextual breadcrumb toolbar, sidebar navigation,
// Look inspector, ErrorBoundary + lazy chapter views, and live demo routing.
import * as React from 'react'
import {
  DEFAULT_COLOR_HARMONY,
  DEFAULT_FONT,
  DEFAULT_MOTION_FEEL,
  DEFAULT_MOTION_SETTINGS,
  DREAMDIVER_ICONS,
  IconProvider,
  InteractionSound,
  THEME_PRESETS,
  WritingDirectionProvider,
  applyDensity,
  applyFont,
  applyTheme,
  applyThemePreset,
  colorPalette,
  isThemePresetId,
  presetTone,
  themePresetById,
  themeVariables,
  useInteraction,
  useInteractionEvents,
  type ColorHarmony,
  type DensityId,
  type MotionEase,
  type MotionSettings,
  type SidebarKind,
  type SigridLanguage,
  type ThemePresetId,
  type ThemeRadii,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
} from '../src/index'
import { Button, Column, ICON_NAMES, Icon, Select, Text, type SelectOption } from '../src/primitives'
import { CopyButton, Empty } from '../src/components'
import {
  APP_SHELL_STEPS,
  AppShell,
  AppShellContext,
  DrawerButton,
  Inspector,
  TitleBar,
  Toolbar,
  ToolbarBrand,
  ToolbarButton,
  ToolbarSpacer,
} from '../src/layout'
import { CommandPalette, useCommandPalette, useKeptSound, useSchemeCommands, type KeptMotion, type SchemeChoice } from '../src/assemblies'
import {
  CLEAN_SURFACES,
  DEFAULT_SHOWCASE_GLASS,
  DEFAULT_SHOWCASE_PALETTE,
  DEFAULT_SHOWCASE_SEED,
  DEFAULT_SHOWCASE_SHAPE,
  INITIAL_LOOK,
  PALETTE_PRESETS,
  PRESET_META,
  SCHEME_STORAGE_KEY,
  YOURS,
  buildLookSearch,
  initialParams,
  isLookCustomized,
  isOpenDemo,
  isPaletteId,
  lookConfigSnippet,
  paletteById,
  type PaletteId,
  type Spot,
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
import { DemoPager, DemoSiblingSelect, ShowcaseCommands, ShowcaseIndex, useShowcaseNav } from './navigation'
import { Go, LookSearch, Page, Section, SectionTools, See, Code, showcaseHref } from './parts'
import { CatalogGroups, ChapterIndex, Overview, type RecentVisit } from './overview'
import { LookPanel } from './look-panel'
import { DemoSound } from './demo-sound'
import { useLocalSoundPackSamples, useLocalSoundSamples } from './local-sound-samples'
import { SoundSetsSection } from './sound-sets'
import { FrameComposer } from './frame-composer'
import { DEMO_MOVEMENTS, DemoMotionSettings, MotionNavigation, MotionSettingsSection } from './motion-gallery'
import { GuidelinesView, PhilosophyView, PracticesView } from './guide'
import { AgentsView } from './agents-guide'
import { THEME_ICON_PACKS } from './hosts'
import { FlowGallery } from './flow-gallery'
import { PhoneLayouts } from './phone'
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
import { DataTables, Graphs, LongLists, Reorders, RichTexts, Tables } from './data'
import { RichTextEditors } from './rich-text-editor'
import { AvatarExample, SaveExample } from './editing-examples'
import { WidgetGridExample } from './widget-grid'
import { Kanban } from './kanban'
import { Voice } from './voice'
import { ResponseStreamShowcase } from './response-stream'
import {
  AgentHandoffShowcase,
  AgentTrailShowcase,
  ChangeSummaryShowcase,
  DecisionInboxShowcase,
  ToolCallCardShowcase,
  TraceWaterfallShowcase,
} from './agent-patterns'
import { LinesComposers } from './lines-composer'
import { Schedules } from './schedule'
import { CodeBoxes, CodeViews, Terminals } from './terminal-code'
import { LayoutParts } from './layout-parts'
import { HoverCardExample, MenubarExample, SearchableSelectExample } from './interaction-examples'
import { ArticleSample } from './reading'
import { Docks } from './dock'
import { Typography } from './typography'
import { ThemesAndColors } from './colors-generator'
import {
  HoverRows,
  HueScales,
  MotionChoices,
  MotionFeelSection,
  MotionOpens,
  MotionPieces,
  MotionSurfaces,
  Strip,
  ThemeHooks,
  LookSettingsDemo,
  Tokens,
} from './demos/foundations'
import {
  Avatars,
  Badges,
  Buttons,
  Checkboxes,
  ColorPickers,
  Composition,
  Fields,
  Keys,
  Logos,
  Menus,
  Popovers,
  ProgressSection,
  Radios,
  Selects,
  Sheets,
  SkeletonSection,
  Sliders,
  Switches,
  TabSets,
  Toggles,
} from './demos/primitives'
import {
  Confirms,
  Content,
  Dates,
  DescriptionRows,
  Dialogs,
  Empties,
  FileDrops,
  FilterBars,
  FormFields,
  FrameSurfaces,
  ItemRows,
  Notes,
  Notices,
  OtherFields,
  OverflowLists,
  Permissions,
  Pickers,
  StepsSection,
  SwatchPickers,
} from './demos/components'
import {
  AuthForms,
  CardCarousels,
  ChatParts,
  ContactForms,
  Deck,
  Files,
  Heatmaps,
  Lightboxes,
  StatisticalCharts,
  Steering,
  Treemaps,
  Trees,
  ViewerDemo,
  Wizards,
} from './demos/assemblies'
import {
  CompositionPanes,
  CoverLayouts,
  DocumentTabsSample,
  Navigation,
  Shells,
  SidebarControls,
  SidebarSample,
  ThemeShellSample,
  Toolbars,
} from './demos/layouts'

const IconNavigator = React.lazy(() => import('./icon-navigator'))
const TutorialView = React.lazy(() => import('./tutorial'))
const AdhdFlowsView = React.lazy(() => import('./adhd-flows'))
const ThemePage = React.lazy(() => import('./theme-page'))

type ThemeBarOption = SelectOption & { readonly swatch: string }

const THEME_BAR_OPTIONS: readonly ThemeBarOption[] = [
  {
    value: 'base',
    label: 'Base',
    description: 'Invariant neutral baseline',
    swatch: DEFAULT_SHOWCASE_SEED,
  },
  ...THEME_PRESETS.map((d) => ({
    value: d.id,
    label: d.label,
    description: d.description,
    swatch: d.color,
  })),
]

const TUTORIAL_STORAGE_KEY = 'sigrid.showcase.tutorial.v1'
const RECENT_STORAGE_KEY = 'sigrid.showcase.recent.v1'

const SOUND_DEMOS = new Set<DemoId>([
  'button', 'checkbox', 'switch', 'slider', 'progress', 'sheet',
  'form-field', 'pickers', 'auth-form', 'contact-form', 'rich-text', 'rich-text-editor', 'item-rows', 'description-rows',
  'composition', 'sidebar-controls', 'data-table', 'reorder', 'graph',
  'nav-pages', 'sheet-pile', 'swipe-deck', 'card-carousel', 'command-palette',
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

export function ShowcaseShell({
  animated,
  onAnimated: setAnimated,
  ease,
  onEase: setEase,
  pace,
  onPace: setPace,
  motionSettings,
  onMotionSettings: setMotionSettings,
  language,
  onLanguage,
}: {
  animated: boolean
  onAnimated: React.Dispatch<React.SetStateAction<boolean>>
  ease: MotionEase
  onEase: React.Dispatch<React.SetStateAction<MotionEase>>
  pace: number
  onPace: React.Dispatch<React.SetStateAction<number>>
  motionSettings: MotionSettings
  onMotionSettings: React.Dispatch<React.SetStateAction<MotionSettings>>
  language: SigridLanguage
  onLanguage: (language: SigridLanguage) => void
}) {
  const commandPalette = useCommandPalette()
  const [themePreset, setThemePreset] = React.useState<ThemePresetId | null>(INITIAL_LOOK.themePreset)
  const [paletteId, setPaletteId] = React.useState<PaletteId>(INITIAL_LOOK.palette)
  const [color, setColor] = React.useState(INITIAL_LOOK.color)
  const [harmony, setHarmony] = React.useState<ColorHarmony>(INITIAL_LOOK.harmony)
  const [spot, setSpot] = React.useState<Spot>(INITIAL_LOOK.spot)
  const [sidebar, setSidebar] = React.useState<SidebarKind | null>(INITIAL_LOOK.sidebar)
  const [ground, setGround] = React.useState<string | null>(INITIAL_LOOK.ground)
  // The scheme follows the system until the person chooses light, dark or the system's from Search (the toolkit's
  // three commands, kept under SCHEME_STORAGE_KEY). A link's `?scheme=` overrides it until that choice.
  const [linkScheme, setLinkScheme] = React.useState<ThemeScheme | null>(INITIAL_LOOK.scheme)
  const [density, setDensity] = React.useState<DensityId>(INITIAL_LOOK.density)
  const [densityCustom, setDensityCustom] = React.useState(INITIAL_LOOK.density !== 'normal')
  const [shape, setShape] = React.useState<ThemeShape>(INITIAL_LOOK.shape)
  const [radii, setRadii] = React.useState<ThemeRadii | null>(INITIAL_LOOK.radii)
  const [boxedKeys, setBoxedKeys] = React.useState(INITIAL_LOOK.boxedKeys)
  const [strongControls, setStrongControls] = React.useState(INITIAL_LOOK.strongControls)
  const [boldTabs, setBoldTabs] = React.useState(INITIAL_LOOK.boldTabs)
  const [tallStrip, setTallStrip] = React.useState(INITIAL_LOOK.tallStrip)
  const [systemFont, setSystemFont] = React.useState(INITIAL_LOOK.systemFont)
  const [glass, setGlass] = React.useState(INITIAL_LOOK.glass)
  const [tone, setTone] = React.useState<ThemeTone | null>(INITIAL_LOOK.tone)
  const [writingDir, setWritingDir] = React.useState<'ltr' | 'rtl'>('ltr')
  const [sound, setSound] = useKeptSound('sigrid.showcase.sound.global')
  const soundSamples = useLocalSoundSamples()

  const [menu, setMenu] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [look, setLook] = React.useState(false)
  const [completedLessons, setCompletedLessons] = React.useState<TutorialLessonId[]>(readCompletedLessons)
  const [recentVisits, setRecentVisits] = React.useState<RecentVisit[]>(readRecentVisits)

  const { view, id, revision, go: visit } = useShowcaseNav(initialParams)
  const activeThemeChapter = findThemeChapter(view)
  const rootThemePreset: ThemePresetId | null = activeThemeChapter ? null : themePreset
  const rootSoundPack = rootThemePreset ? themePresetById(rootThemePreset).soundPack : null
  const packSoundSamples = useLocalSoundPackSamples(rootSoundPack)
  const yours = paletteId === YOURS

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

  const go = React.useCallback((nextView: ViewTarget, section?: string, replace = false) => {
    setMenu(false)
    visit(nextView, section, replace)
  }, [visit])

  const changeMotion = React.useCallback(
    (next: Partial<KeptMotion>) => {
      if (next.enabled !== undefined) setAnimated(next.enabled)
      if (next.settings !== undefined) setMotionSettings(next.settings)
      if (next.ease !== undefined) setEase(next.ease)
      if (next.pace !== undefined) setPace(next.pace)
    },
    [setAnimated, setMotionSettings, setEase, setPace],
  )

  const openEditor = React.useCallback(() => {
    window.open('builder.html', '_blank', 'noopener,noreferrer')
  }, [])

  const lookSnapshot = {
    themePreset, palette: paletteId, scheme: linkScheme, tone, harmony, sidebar, ground, shape, radii, density,
    animated, boxedKeys, strongControls, boldTabs, tallStrip, systemFont, glass, color, spot, language,
  }
  const canResetLook = isLookCustomized({ ...lookSnapshot, ease, pace, motionSettings }) || writingDir !== 'ltr'

  const resetLook = React.useCallback(() => {
    setThemePreset(null)
    setPaletteId(DEFAULT_SHOWCASE_PALETTE)
    setColor(DEFAULT_SHOWCASE_SEED)
    setLinkScheme(null)
    setTone(presetTone('balanced'))
    setHarmony(DEFAULT_COLOR_HARMONY)
    setSpot(undefined)
    setSidebar(null)
    setGround(null)
    setDensity('normal')
    setDensityCustom(false)
    setShape(DEFAULT_SHOWCASE_SHAPE)
    setRadii(null)
    setAnimated(true)
    setEase(DEFAULT_MOTION_FEEL.ease)
    setPace(DEFAULT_MOTION_FEEL.pace)
    setMotionSettings(DEFAULT_MOTION_SETTINGS)
    setBoxedKeys(false)
    setStrongControls(false)
    setBoldTabs(false)
    setTallStrip(false)
    setSystemFont(false)
    setGlass(DEFAULT_SHOWCASE_GLASS)
    setWritingDir('ltr')
    onLanguage('en')
  }, [setAnimated, setEase, setPace, setMotionSettings, onLanguage])

  React.useLayoutEffect(() => {
    document.documentElement.dir = writingDir
  }, [writingDir])

  const yoursPalette = React.useMemo(
    () =>
      colorPalette({
        id: YOURS,
        label: 'Your colours',
        color,
        harmony,
        spot,
        sidebar: sidebar ?? undefined,
        ground: ground ?? undefined,
        ...(ground === null
          ? {
              elevation: 'hairline' as const,
              room: 'airy' as const,
              chrome: 'quiet' as const,
              surfaces: CLEAN_SURFACES,
            }
          : {}),
      }),
    [color, harmony, spot, sidebar, ground],
  )

  // The scheme commands keep the person's choice and put the palette on the root in it; the effect below runs after
  // theirs and puts the whole look (a preset, the asked shape and keys, a link's scheme) over it.
  const schemeTheme = React.useMemo(() => (yours ? yoursPalette : paletteById(paletteId)), [yours, yoursPalette, paletteId])
  const kept = useSchemeCommands({ storageKey: SCHEME_STORAGE_KEY, theme: schemeTheme, tone, harmony: yours ? undefined : harmony, sidebar, ground })
  const scheme = linkScheme ?? kept.scheme
  const { bridge } = useInteraction()
  const chooseScheme = React.useCallback((choice: SchemeChoice) => {
    bridge?.runCommand(`sigrid.scheme.${choice}`, 'program')
  }, [bridge])
  // A choice from Search ends a link's override.
  useInteractionEvents((event) => {
    if (event.kind === 'commit' && event.commandId?.startsWith('sigrid.scheme.')) setLinkScheme(null)
  })

  React.useLayoutEffect(() => {
    if (rootThemePreset) {
      const presetPaletteMeta = paletteId !== YOURS && paletteId !== DEFAULT_SHOWCASE_PALETTE ? PRESET_META.get(paletteId) : undefined
      const overrideColor = yours ? color : presetPaletteMeta?.seed
      const overrideHarmony = yours || presetPaletteMeta || harmony !== DEFAULT_COLOR_HARMONY
        ? (presetPaletteMeta && harmony === DEFAULT_COLOR_HARMONY ? presetPaletteMeta.harmony : harmony)
        : undefined
      const overrideSidebar = sidebar ?? presetPaletteMeta?.sidebar
      const overrideGround = ground !== null ? ground : presetPaletteMeta?.ground
      applyThemePreset(document.documentElement, rootThemePreset, {
        scheme,
        color: overrideColor,
        spot: yours ? spot : undefined,
        harmony: overrideHarmony,
        sidebar: overrideSidebar,
        ground: overrideGround,
        tone: tone !== null ? tone : undefined,
        density: densityCustom ? density : undefined,
      })
      return
    }
    applyThemePreset(document.documentElement, null)
    const asked = {
      shape,
      ...(radii ? { radii } : {}),
      keys: boxedKeys ? 'boxed' : 'plain',
      controls: strongControls ? 'strong' : 'divider',
      tabs: boldTabs ? 'bold' : 'plain',
      statusStrip: tallStrip ? 'tall' : 'slim',
      material: glass ? 'glass' : 'solid',
    } as const
    applyTheme(
      document.documentElement,
      yours
        ? { theme: { ...yoursPalette, ...asked }, scheme, tone, sidebar, ground }
        : { theme: { ...paletteById(paletteId), ...asked }, scheme, tone, harmony, sidebar, ground },
    )
    applyFont(document.documentElement, systemFont ? 'system' : DEFAULT_FONT)
    applyDensity(document.documentElement, density)
  }, [rootThemePreset, paletteId, scheme, kept.choice, tone, yours, yoursPalette, color, spot, harmony, sidebar, ground, shape, radii, boxedKeys, strongControls, boldTabs, tallStrip, glass, systemFont, density, densityCustom])

  const lookSearch = buildLookSearch(lookSnapshot)
  const demoOpen = new URLSearchParams(lookSearch).get('open') ?? ''
  React.useLayoutEffect(() => {
    if (lookSearch !== location.search) {
      history.replaceState(history.state, '', `${lookSearch || location.pathname}${location.hash}`)
    }
  }, [lookSearch])

  // Trigger `?open=` gestures once after mount for Playwright and deep links.
  React.useEffect(() => {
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

  const activeColor = React.useMemo(
    () =>
      rootThemePreset && paletteId === DEFAULT_SHOWCASE_PALETTE
        ? themePresetById(rootThemePreset).color
        : (yours ? color : (themeVariables({ theme: paletteById(paletteId), scheme })['--color-primary'] ?? color)),
    [rootThemePreset, yours, color, paletteId, scheme],
  )
  const activeSeedColor = React.useMemo(
    () =>
      rootThemePreset && paletteId === DEFAULT_SHOWCASE_PALETTE
        ? themePresetById(rootThemePreset).color
        : (yours ? color : paletteId === DEFAULT_SHOWCASE_PALETTE ? DEFAULT_SHOWCASE_SEED : (PRESET_META.get(paletteId)?.seed ?? activeColor)),
    [rootThemePreset, yours, color, paletteId, activeColor],
  )
  const configSnippet = React.useMemo(
    () => lookConfigSnippet({ themePreset: rootThemePreset, palette: paletteId, color: activeSeedColor, harmony, spot, sidebar, ground, tone, shape, density, glass }),
    [rootThemePreset, paletteId, activeSeedColor, harmony, spot, sidebar, ground, tone, shape, density, glass],
  )

  // Only the active demo mounts so heavy assemblies stay off the initial render path.
  const renderDemo = (demoId: DemoId, shareUrl: string): React.ReactNode => {
    switch (demoId) {
      case 'themes-colors': return (
        <ThemesAndColors
          themePreset={rootThemePreset}
          palette={paletteId}
          color={color}
          activeColor={activeColor}
          harmony={harmony}
          spot={spot}
          sidebar={sidebar}
          ground={ground}
          tone={tone}
          scheme={scheme}
          shape={shape}
          density={density}
          glass={glass}
          animated={animated}
          shareUrl={shareUrl}
          onPalette={setPaletteId}
          onColor={setColor}
          onHarmony={setHarmony}
          onSpot={setSpot}
          onSidebar={setSidebar}
          onGround={setGround}
          onTone={setTone}
          onGlass={(next) => {
            if (rootThemePreset) setThemePreset(null)
            setGlass(next)
          }}
        />
      )
      case 'palettes': return <Strip theme={paletteId} scheme={scheme} tone={tone} onTone={setTone} />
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
      case 'swatches': return <SwatchPickers />
      case 'avatar-picker': return <AvatarExample />
      case 'save-status': return <SaveExample />
      case 'avatar': return <Avatars />
      case 'logo': return <Logos />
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
      case 'pickers': return <Pickers />
      case 'searchable-select': return <SearchableSelectExample animated={animated} />
      case 'filter-bar': return <FilterBars animated={animated} />
      case 'file-drop': return <FileDrops />
      case 'hover-card': return <HoverCardExample animated={animated} />
      case 'date': return <Dates animated={animated} />
      case 'fields': return <OtherFields />
      case 'steps': return <StepsSection />
      case 'toasts': return <Notices animated={animated} />
      case 'empty': return <Empties />
      case 'note': return <Notes />
      case 'confirm': return <Confirms animated={animated} />
      case 'overflow-list': return <OverflowLists />
      case 'markdown': return <Content />
      case 'hub-grid': return <HubGridSample />
      case 'theme-shell': return <ThemeShellSample animated={animated} scheme={scheme} />
      case 'cover-layout': return <CoverLayouts animated={animated} />
      case 'nav-list': return <Navigation />
      case 'document-tabs': return <DocumentTabsSample animated={animated} />
      case 'sidebar': return <SidebarSample animated={animated} />
      case 'sidebar-controls': return <SidebarControls animated={animated} />
      case 'rail': return <RailSample animated={animated} />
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
      case 'command-palette': return <CommandPaletteSample animated={animated} />
      case 'toolbar-pager': return <ToolbarPagerSample />
      case 'chat': return <ChatParts />
      case 'agent-steering': return <Steering animated={animated} />
      case 'agent-handoff': return <AgentHandoffShowcase animated={animated} />
      case 'trace-waterfall': return <TraceWaterfallShowcase animated={animated} />
      case 'lines-composer': return <LinesComposers animated={animated} />
      case 'voice': return <Voice animated={animated} />
      case 'statistical-charts': return <StatisticalCharts />
      case 'treemap': return <Treemaps />
      case 'heatmap': return <Heatmaps />
      case 'permission-request': return <Permissions />
      case 'change-summary': return <ChangeSummaryShowcase animated={animated} />
      case 'decision-inbox': return <DecisionInboxShowcase animated={animated} />
      case 'tool-call-card': return <ToolCallCardShowcase animated={animated} />
      case 'agent-trail': return <AgentTrailShowcase animated={animated} />
      case 'response-stream': return <ResponseStreamShowcase animated={animated} />
      case 'wizard': return <Wizards animated={animated} />
      case 'auth-form': return <AuthForms animated={animated} />
      case 'contact-form': return <ContactForms animated={animated} />
      case 'lightbox': return <Lightboxes animated={animated} />
      case 'swipe-deck': return <Deck animated={animated} />
      case 'card-carousel': return <CardCarousels animated={animated} />
      case 'swipe-pager': return <SwipePagerSample animated={animated} />
      case 'tree': return <Trees animated={animated} />
      case 'attachments': return <Files />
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
      case 'graph': return <Graphs />
      case 'dock': return <Docks animated={animated} />
      case 'terminal': return <Terminals />
      case 'code': return <CodeViews />
      case 'code-box': return <CodeBoxes animated={animated} />
      case 'sound-sets': return <SoundSetsSection sound={sound} onSound={setSound} animated={animated} />
      case 'motion-navigation': return <MotionNavigation animated={animated} />
      case 'motion-settings': return <MotionSettingsSection kept={{ enabled: animated, settings: motionSettings, ease, pace }} onChange={changeMotion} />
      case 'motion-feel': return <MotionFeelSection animated={animated} ease={ease} onEase={setEase} pace={pace} onPace={setPace} />
      case 'motion-open': return <MotionOpens animated={animated} />
      case 'motion-surfaces': return <MotionSurfaces animated={animated} />
      case 'motion-choices': return <MotionChoices animated={animated} />
      case 'hover': return <HoverRows animated={animated} />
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
              color={activeSeedColor}
              harmony={harmony}
              tone={tone}
              scheme={scheme}
              sidebar={sidebar ?? 'tenue'}
              shape={shape}
              density={density}
              animated={animated}
              ease={ease}
              pace={pace}
              motionSettings={motionSettings}
              onApplyColorTheme={(next) => {
                setColor(next.color)
                setHarmony(next.harmony)
                setTone(next.tone)
                setSidebar(next.sidebar)
                chooseScheme(next.scheme)
                setPaletteId(YOURS)
              }}
              onChangeMotion={changeMotion}
              soundSamples={soundSamples}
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
              color={activeColor}
              harmony={harmony}
              scheme={scheme}
              animated={animated}
              soundSamples={soundSamples}
            />
          </React.Suspense>
        )
        break
      case 'ux-flows':
        content = <FlowGallery id={id} />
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
      case 'icons':
        content = (
          <Page title="Icons" lead={`8 official icon packs and ${ICON_NAMES.length} semantic React icons. Search by name or meaning in English or Italian, then click any icon to copy.`}>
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
            gallery={<><FrameComposer animated={animated} density={density} /><Shells animated={animated} choice={linkScheme ?? kept.choice} onChoose={chooseScheme} /></>}
            phones={<><NavPatterns animated={animated} /><PhoneLayouts animated={animated} density={density} /></>}
            parts={<CatalogGroups view="layouts" />}
          />
        )
        break
      default:
        content = activeThemeChapter ? (
          <React.Suspense fallback={<Column pad="xl"><Text role="status">Loading theme…</Text></Column>}>
            <ThemePage
              key={activeThemeChapter.theme}
              themeId={activeThemeChapter.theme}
              scheme={scheme}
              animated={animated}
              sound={sound}
              onScheme={chooseScheme}
            />
          </React.Suspense>
        ) : (
          <ChapterIndex view={view} animated={animated} />
        )
    }
  }

  const themeBarValue = activeThemeChapter ? activeThemeChapter.theme : (themePreset ?? 'base')
  const handleThemeBarChange = (raw: string) => {
    const next: ThemePresetId | null = isThemePresetId(raw) ? raw : null
    setDensityCustom(false)
    if (activeThemeChapter) {
      if (next) {
        go(themeViewOf(next))
      } else {
        setThemePreset(null)
        go('overview')
      }
      return
    }
    setThemePreset(next)
  }

  const activeIconPack = rootThemePreset ? (THEME_ICON_PACKS[themePresetById(rootThemePreset).iconPack] ?? DREAMDIVER_ICONS) : DREAMDIVER_ICONS

  return (
    <WritingDirectionProvider dir={writingDir}>
    <IconProvider pack={activeIconPack}>
    <Go.Provider value={go}>
      <LookSearch.Provider value={lookSearch}>
        <InteractionSound
          {...sound}
          pack={rootSoundPack ?? undefined}
          samples={rootSoundPack ? packSoundSamples : soundSamples}
        />
        <ShowcaseCommands
          route={{ view, id }}
          themePreset={themePreset}
          lookOpen={look}
          animated={animated}
          canResetLook={canResetLook}
          onGo={go}
          onThemePreset={(next) => {
            if (activeThemeChapter && next) go(themeViewOf(next))
            else setThemePreset(next)
          }}
          onToggleLook={() => setLook((prev) => !prev)}
          onToggleAnimated={() => setAnimated((prev) => !prev)}
          onResetLook={resetLook}
          onOpenEditor={openEditor}
        />
        <AppShell
          frame="line"
          className="text-ink"
          contentLabel={demo?.title ?? activeLesson?.title ?? activeFlow?.title ?? chapter.label}
          steps={{ rail: APP_SHELL_STEPS.sidebar }}
          titleBar={
            <TitleBar>
              <Toolbar aria-label="Showcase tools">
                <DrawerButton label="Open navigation" onOpen={() => setMenu(true)} />
                <ToolbarBrand name="Sigrid" page={breadcrumb} />
                <ToolbarSpacer />
                <div className="hidden sm:block">
                  <Select
                    size="sm"
                    variant="quiet"
                    aria-label="Theme"
                    options={THEME_BAR_OPTIONS}
                    value={themeBarValue}
                    animated={animated}
                    onValueChange={handleThemeBarChange}
                    renderMark={(opt) => (
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full ring-1 ring-line"
                        style={{ background: opt.swatch }}
                      />
                    )}
                  />
                </div>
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
                <ToolbarButton
                  label="Look"
                  icon={<Icon name="sliders" />}
                  pressed={look}
                  onClick={() => setLook((prev) => !prev)}
                  animated={animated}
                >
                  Look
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
          inspector={
            <Inspector
              title="Look"
              open={look}
              onOpenChange={setLook}
              animated={animated}
              footer={
                <div className="flex w-full items-center justify-between gap-2">
                  <CopyButton size="sm" label="Copy config" value={configSnippet} showLabel />
                  {canResetLook ? (
                    <Button variant="ghost" size="sm" onClick={resetLook}>
                      <Icon name="refresh" />
                      Reset
                    </Button>
                  ) : null}
                </div>
              }
            >
              <LookPanel
                themePreset={rootThemePreset}
                onThemePreset={(next) => {
                  setDensityCustom(false)
                  setThemePreset(next)
                }}
                palettes={PALETTE_PRESETS}
                yoursId={YOURS}
                yoursPalette={yoursPalette}
                palette={paletteId}
                onPalette={(v) => {
                  if (v === YOURS || isPaletteId(v)) {
                    setPaletteId(v)
                    if (v !== YOURS) setSidebar(null)
                  }
                }}
                color={color}
                onColor={setColor}
                spot={spot}
                onSpot={setSpot}
                scheme={scheme}
                tone={tone}
                onTone={setTone}
                harmony={harmony}
                onHarmony={setHarmony}
                sidebar={sidebar}
                onSidebar={setSidebar}
                ground={ground}
                onGround={setGround}
                density={density}
                onDensity={(next) => {
                  setDensityCustom(true)
                  setDensity(next)
                }}
                shape={shape}
                onShape={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setShape(next)
                }}
                radii={radii}
                onRadii={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setRadii(next)
                }}
                animated={animated}
                onAnimated={setAnimated}
                ease={ease}
                onEase={setEase}
                pace={pace}
                onPace={setPace}
                motionSettings={motionSettings}
                onMotionSettings={setMotionSettings}
                sound={sound}
                onSound={setSound}
                soundSamples={soundSamples}
                boxedKeys={boxedKeys}
                onBoxedKeys={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setBoxedKeys(next)
                }}
                strongControls={strongControls}
                onStrongControls={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setStrongControls(next)
                }}
                boldTabs={boldTabs}
                onBoldTabs={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setBoldTabs(next)
                }}
                tallStrip={tallStrip}
                onTallStrip={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setTallStrip(next)
                }}
                systemFont={systemFont}
                onSystemFont={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setSystemFont(next)
                }}
                glass={glass}
                onGlass={(next) => {
                  if (rootThemePreset) setThemePreset(null)
                  setGlass(next)
                }}
                language={language}
                onLanguage={onLanguage}
                writingDir={writingDir}
                onWritingDir={setWritingDir}
              />
            </Inspector>
          }
        >
          {/* Standalone gallery samples follow their own frames, not the outer showcase shell. */}
          <AppShellContext.Provider value={undefined}>
            <div id="showcase-content" className="@container/showcase relative mx-auto w-full max-w-6xl px-4 pb-16 @2xl/showcase:px-8">
              <ViewBoundary resetKey={`${view}:${id}`}>
                <div key={view} data-reveal={revision > 0 && animated ? 'page' : undefined}>
                  {content}
                </div>
              </ViewBoundary>
            </div>
          </AppShellContext.Provider>
        </AppShell>
        <CommandPalette animated={animated} />
      </LookSearch.Provider>
    </Go.Provider>
    </IconProvider>
    </WritingDirectionProvider>
  )
}
