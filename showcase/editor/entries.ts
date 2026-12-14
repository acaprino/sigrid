// The entry of the package each part is imported from, by level: every name the main entry and the entries of the
// levels export. Written out, and not read from the modules, so the code export runs where the parts themselves
// cannot be loaded (scripts/agents.mjs, in Node); test/editor-export.test.ts holds it against what each entry really
// exports, so a part added to the toolkit is added here too.
export const ENTRY_NAMES: Readonly<Record<string, readonly string[]>> = {
  '@acaprino/sigrid': [
    'accentSuggestions', 'activeOf', 'apca', 'APP_HEIGHT_VAR', 'APP_OFFSET_TOP_VAR', 'applyDensity', 'applyDisplayType', 'applyFont', 'applyHeadingFont', 'applyMotionFeel', 'applyNumericFont', 'applyTheme', 'applyThemePreset', 'ASHFALL_THEME', 'BACKDROP',
    'BASE_THEME', 'BOTTOM_BAR_ROOM_VAR', 'BUNDLED_FONT_IDS', 'cn', 'COARSE', 'COLOR_HARMONIES', 'COLOR_NAMES', 'colorHue', 'COLORS', 'colorPalette',
    'contrast', 'copyTheme', 'createInteractionBridge', 'CHROME_GLYPH_NAMES', 'CUE_COOLDOWN_MS', 'DARK_DEPTHS', 'DARK_POLARITY_LC', 'DARK_TINTS', 'DEFAULT_COLOR_HARMONY', 'DEFAULT_DARK_DEPTH', 'DEFAULT_DARK_TINT',
    'DEFAULT_CHARTS', 'DEFAULT_CHROME', 'DEFAULT_DENSITY', 'DEFAULT_ELEVATION', 'DEFAULT_FONT', 'DEFAULT_MOTION_FEEL', 'DEFAULT_ROOM', 'DEFAULT_SHAPE', 'DEFAULT_SOUND_VOLUME', 'DEFAULT_TONE_INTENSITY', 'DEFAULT_TYPE_SCALE',
    'DEFAULT_TONE_LIGHT', 'DEFAULT_WORDS', 'defineTheme', 'DENSITIES', 'DENSITY_LIMITS', 'DENSITY_VARIABLES', 'densityById',
    'densityOf', 'densityVariables', 'densityWith', 'DirectionProvider', 'DISPLAY_FONT', 'DREAMDIVER_ICONS', 'DREAMDIVER_THEME', 'eventToSoundCue', 'extendFrame', 'extendTheme', 'fillLabel', 'fit', 'FIXED', 'focusContent', 'focusCurrent', 'focusInvalid', 'FONT_VARIABLE', 'fontById', 'FONTS', 'FRAME_IDS', 'FRAME_PRESETS', 'frameById', 'fromHex',
    'grayScale', 'guardDesktop', 'harmonyColors', 'hasMarkdown', 'HEADING_FONT_VARIABLE', 'HEADING_STRETCH_VARIABLE', 'HEADING_WEIGHT_VARIABLE', 'hoverOf', 'HUE_NAMES', 'hueColor', 'hueScale', 'IconProvider', 'ignoreToasts', 'INTERACTION_SOUND_CUES', 'INTERACTION_SOUND_PACK_IDS', 'INTERACTION_SOUND_PACKS', 'INTERACTION_SOUNDS', 'interactionSoundFor', 'INTERACTION_TRACE_LIMIT', 'InteractionProvider', 'InteractionSound', 'isAccentColor', 'isBrowserKey', 'isColorHarmony', 'isDensityId',
    'isFontId', 'isFrameId', 'isHueName', 'isInteractionSoundPackId', 'isMotionEase', 'isPalettePresetId', 'isProfileId', 'isSidebarKind', 'isThemeCharts', 'isThemeChrome', 'isThemeElevation', 'isThemePreset', 'isThemePresetId', 'isThemeRadii', 'isThemeRoom', 'isThemeShape', 'isThemeTypeScale', 'ITALIAN_WORDS', 'kindIcon', 'kindLabel', 'KINETIC_THEME', 'LABEL_LC', 'LABEL_WCAG', 'labelReads', 'limitLabel',
    'loadMotion', 'LOCALE_BY_LANGUAGE', 'luminance', 'MARGIN_THEME', 'MERIDIAN_THEME', 'BRERA_THEME', 'ANDANTE_THEME', 'VELINA_THEME', 'CORALLO_THEME', 'markdownHeadings', 'markHueAttrs', 'MAX_FILE_BYTES', 'MONO_FONT_VARIABLE', 'MOTION_EASE_NAMES', 'MOTION_EASES', 'MOTION_PACE', 'MOTION_PRESET_EASES', 'MOTION_SPRING',
    'motionFeel', 'MotionProvider', 'motionVariables', 'namedTheme', 'NARROW', 'NEOTOKYO_THEME', 'NUMERIC_FONT_VARIABLE', 'NUMERIC_STRETCH_VARIABLE', 'over', 'overLimitNotice', 'OWN_BACKGROUNDS',
    'OWN_SECONDS', 'OWN_SIDEBARS', 'OWN_TINTS', 'ownTheme', 'pageTint', 'PALETTE_PRESET_IDS', 'PALETTE_PRESETS', 'paletteDef', 'palettePresetById',
    'parseBlocks', 'parseInline', 'payloadFromDataTransfer', 'plainText', 'playInteractionSound', 'PortalContainerProvider',
    'preloadMotion', 'presetEase', 'presetTone', 'PROFILE_IDS', 'profileById', 'profileMotion', 'PROFILES', 'profileTone', 'restoreFocus', 'SHAPE_RADII', 'SHEET_TOASTS_ROOM', 'SHORT', 'SIDEBAR_KINDS', 'solveFill', 'solveMark', 'SOUND_COOLDOWN_MS', 'splitLines',
    'spotFor', 'spotOf', 'springEasing', 'STATUS', 'SYNTAX_ROLES', 'SYSTEM_FONT', 'TAG_COLOR', 'TAG_HUES', 'TAG_PILL', 'tagColorAttrs',
    'tagHue', 'THEME_ATTRIBUTES', 'THEME_CHARTS', 'THEME_CHROMES', 'THEME_ELEVATIONS', 'THEME_PRESET_IDS', 'THEME_PRESETS', 'THEME_ROOMS', 'THEME_SHAPES', 'THEME_TYPE_SCALES', 'THEME_VARIABLES', 'themeDark', 'themePalettes', 'themePresetById', 'themePresetTone', 'themeProfile', 'themeSounds', 'themeSpec', 'themeTokens', 'themeTone',
    'themeVariables', 'TOASTS_ATTR', 'TOASTS_LAYER', 'TOASTS_ROOM_VAR', 'toHex', 'tokensFor', 'TONE_GRADE_RANGE', 'TONE_INTENSITIES',
    'TONE_LIGHTS', 'TONE_PRESETS', 'TONE_SATURATION_RANGE', 'toneHasEffect', 'tonePresetOf', 'toneValues', 'TOUCH_TARGET', 'useAppHeight', 'useDesktopGuard',
    'useDropTarget', 'useEdgeAutoScroll', 'useIconPack', 'useInteraction', 'useInteractionBridge', 'useInteractionCue', 'useInteractionEvents', 'useInteractionSound', 'useLocale', 'useMedia', 'useMotion', 'usePhone', 'usePortalContainer', 'useSwipePages', 'useWords',
    'withinLimit', 'withWords', 'WORDS_BY_LANGUAGE', 'WordsProvider', 'WritingDirectionProvider',
    'applyThemeRegionTints', 'CANONICAL_TINT_SHADES', 'CONTROL_PALETTE_ROLES', 'DEFAULT_THEME_TINTS', 'isControlPaletteRole', 'isPaletteRole', 'isThemeTintRegion', 'isTintMaterial', 'isTintShade', 'normalizeTint', 'PALETTE_ROLES', 'THEME_REGION_TINT_ATTR', 'THEME_REGION_TINT_VARIABLES', 'THEME_TINT_REGIONS', 'themeTints', 'TINT_GRADE_RANGE', 'TINT_MATERIALS', 'TINT_SATURATION_RANGE', 'TINT_SHADES', 'tintAttrs',
    'applyMotionSettings', 'DEFAULT_MOTION_PRESET', 'DEFAULT_MOTION_SETTINGS', 'effectPlays', 'isMotionEffect', 'isMotionPreset', 'MOTION_EFFECTS', 'isMovementName', 'motionSettings', 'MOTION_PRESET_NAMES', 'MOTION_PRESETS', 'MOTION_RESIST', 'MOTION_SCALE', 'MOTION_SPEED', 'MOTION_SPRINGS', 'MOTION_TIMES', 'MOTION_TIMING', 'MOTION_TRAVEL', 'moveMs', 'moves', 'MOVEMENT_GROUPS', 'MOVEMENT_NAMES', 'movementMs', 'movementPlays', 'MOVEMENTS', 'movementsOf', 'onMotionChange', 'readMotionSettings', 'registryVariables', 'rubberBand', 'useMotionSettings',
  ],
  '@acaprino/sigrid/reorder': ['ReorderList', 'moveItem'],
  '@acaprino/sigrid/widget-grid': ['WidgetGrid', 'sizeForSpan'],
  '@acaprino/sigrid/icons-lucide': ['LUCIDE_ICONS'],
  '@acaprino/sigrid/icons-tabler': ['TABLER_ICONS'],
  '@acaprino/sigrid/icons-phosphor': ['PHOSPHOR_ICONS'],
  '@acaprino/sigrid/icons-hugeicons': ['HUGEICONS'],
  '@acaprino/sigrid/icons-remix': ['REMIX_ICONS'],
  '@acaprino/sigrid/icons-carbon': ['CARBON_ICONS'],
  '@acaprino/sigrid/icons-dreamdiver': ['DREAMDIVER_ICONS'],
  '@acaprino/sigrid/icons-neotokyo': ['NEOTOKYO_ICONS'],
  '@acaprino/sigrid/icons-xiox': ['XIOX_ICONS'],
  '@acaprino/sigrid/primitives': [
    'Attention', 'Avatar', 'AvatarGroup', 'Badge', 'badgeVariants', 'Button', 'buttonVariants', 'Card', 'Cell', 'Checkbox', 'Cluster', 'Collapsible', 'ColorPicker',
    'Column', 'Count', 'DialogClose', 'DialogContent', 'DialogDescription', 'DialogFooter', 'DialogHeader',
    'DialogOverlay', 'DialogPortal', 'DialogRoot', 'DialogTitle', 'DialogTrigger', 'Dot', 'DropdownMenu',
    'DropdownMenuCheckboxItem', 'DropdownMenuContent', 'DropdownMenuGroup', 'DropdownMenuHeader', 'DropdownMenuItem', 'DropdownMenuLabel',
    'DropdownMenuPortal', 'DropdownMenuRadioGroup', 'DropdownMenuRadioItem', 'DropdownMenuSeparator',
    'DropdownMenuShortcut', 'DropdownMenuSub', 'DropdownMenuSubContent', 'DropdownMenuSubTrigger',
    'DropdownMenuTrigger', 'Field', 'Grid', 'Heading', 'HoverFollow', 'Icon', 'ICON_CATEGORIES', 'ICON_CATEGORY_META', 'ICON_CATEGORY_OF', 'ICON_NAMES', 'iconsInCategory', 'initials', 'Input', 'isIconCategory', 'isIconName', 'Kbd', 'LevelMeter', 'Loading', 'Logo',
    'NeedThumbnail', 'MorphIcon', 'Page', 'Picture', 'Popover', 'PopoverAnchor', 'PopoverContent', 'PopoverDescription', 'PopoverHeader',
    'PopoverPrimitive', 'PopoverTitle', 'PopoverTrigger', 'Progress', 'ProgressRing', 'ProgressSegments',
    'QUIET_CHIP', 'RadioGroup', 'RadioGroupItem', 'safePicture', 'safeThumbnail', 'ScrollArea', 'Section', 'Select', 'Separator',
    'Sheet', 'SheetBar', 'SheetBody', 'SheetClose', 'SheetContent', 'SheetDescription', 'SheetFooter', 'SheetHeader', 'SheetTitle', 'Skeleton',
    'SheetTrigger', 'Shortcut', 'Slider', 'Spacer', 'Split', 'Switch', 'Table', 'TableBody', 'TableCaption',
    'TableCell', 'TableHead', 'TableHeader', 'TableRow', 'Tabs', 'TabsContent', 'TabsList', 'TabsTrigger', 'Text',
    'TextList', 'Textarea', 'Thumbnail', 'ToggleGroup', 'ToggleGroupItem', 'Tooltip', 'TOOLTIP_DELAY_MS', 'Waveform',
  ],
  '@acaprino/sigrid/avatar-picker': ['AvatarPicker', 'GeneratedAvatar', 'avatarSeed'],
  '@acaprino/sigrid/components': [
    'FlipCard', 'MotionText', 'DotMatrix', 'Milestone', 'MaterialSurface', 'VoiceOrb',
    'MediaCard', 'MediaGrid', 'MediaShelf', 'MediaStage', 'RotaryDial', 'RulerSlider', 'Rating', 'WheelPicker', 'ImageCompare',
    'Citation', 'CitedAnswer', 'ContextMeter', 'ContextPicker', 'DocumentSearch', 'ExtractionField', 'ModelSelector', 'PromptTemplate', 'RedactionPreview', 'ResponseBranches', 'ResponseFeedback', 'SourceExcerpt', 'SourceList', 'TextDiff', 'TokenAlternatives', 'redactText',
    'SaveStatus',
    'AgentTrail', 'ArticleHeader', 'FootnoteRef', 'Footnotes', 'Infobox', 'PageTurn', 'PullQuote', 'TextColumns',
    'Calendar', 'CALENDAR_WORDS', 'calendarWords', 'ChangeSummary', 'ChipStrip', 'ChipsInput', 'Combobox', 'ConfirmButton', 'ConfirmDialog', 'ContextMenu', 'COPIED_MS',
    'CopyButton', 'DayStrip', 'DEFAULT_EXIT_HOLD_MS', 'DateField', 'DateRangeField', 'DateTimeField', 'dayPicks', 'DecisionInbox', 'DescriptionList', 'Dialog',
    'Disclosure', 'DurationField', 'Empty', 'FieldDefaults', 'FieldGroup', 'FieldRow', 'FileDrop', 'FilterBar', 'FilterPopover', 'FocusCard', 'FormField', 'HoverCard', 'HubGrid', 'frameRect', 'FrameSurface', 'InlineMarkdown', 'InputGroup',
    'InputGroupButton', 'InputGroupPills', 'InputGroupText', 'ItemGroup', 'ItemList', 'ItemRow', 'MarkdownBlocks', 'markdownHeadings', 'Message', 'Metric', 'Note', 'OnThisPage', 'OverflowList',
    'pastRangePicks', 'PermissionRequest', 'PinInput', 'PreviewCard', 'Prose', 'rangePicks', 'Reasoning', 'ResponseStream', 'SWIPE_ROW_THRESHOLD_PX', 'SearchField', 'SearchableSelect', 'SettingRow', 'SlideToConfirm', 'Sparkline', 'SpeedDial', 'Steps', 'Suggestions', 'Swatches', 'SwipeRow', 'Toasts', 'ToolCall', 'ToolCallCard', 'ToolCallGroup',
  ],
  '@acaprino/sigrid/layout': [
    'AppMenu', 'Breadcrumbs', 'HistoryButtons', 'NavDock', 'NavStrip', 'PlaceSwitcher', 'Ribbon', 'SelectionToolbar', 'ToolbarMenu', 'ToolbarSplitButton', 'ToolRail',
    'APP_SHELL_STEPS', 'AppShell', 'AppShellContext', 'appShellLayout', 'BottomTab', 'BottomTabs', 'brandInitial', 'ContentSplit',
    'DocumentTab', 'DocumentTabs', 'Drawer', 'DrawerButton', 'FrameShell', 'Inspector', 'MENUBAR_FLUSH_POPUP', 'Menubar', 'MultiPane', 'NAV_PAGES_SWIPE', 'NavItem', 'NavList', 'NavPages', 'PageHead', 'Panel', 'CoverLayout', 'ReadingLayout', 'PillBar', 'Rail', 'SheetPile', 'Sidebar', 'SidebarAccount', 'SidebarGroup', 'SidebarRow', 'solveMultiPane', 'SplitPane', 'StatusBar', 'StatusCell', 'ThemeShell', 'TitleBar',
    'TitleBarDragContext', 'TitleBarSizeContext', 'Toolbar', 'ToolbarBrand', 'ToolbarButton', 'ToolbarGroup',
    'ToolbarPager', 'ToolbarSearch', 'ToolbarSeparator', 'ToolbarSpacer', 'ToolbarTab', 'ToolbarTabs', 'ToolbarTitle', 'useAppShell', 'useMenubarVariant',
    'WindowControls',
  ],
  '@acaprino/sigrid/assemblies': [
    'DocumentAssistant', 'ExtractionReview', 'RedactionReview', 'RevisionReview', 'applyDocumentEdits', 'searchPassages',
    'AgentHandoff', 'AgentSteering', 'applyKeptScheme', 'AudioPlayer', 'TurntablePlayer', 'Dictation', 'Transcript', 'useDictation', 'VoiceRecorder', 'useVoiceRecorder', 'AttachmentMarks', 'AttachmentsSection', 'AttachmentViewer', 'AUTH_PASSWORD_MIN', 'AuthForm',
    'Board', 'BOARD_COLUMN_TYPE', 'BOARD_ITEM_TYPE', 'BoardCard',
    'BaseColorChoice', 'CardCarousel', 'carouselVisibleCards', 'Chat', 'ChoiceCard', 'ChoiceCards', 'ChoiceGroup', 'ChoicePreview', 'ColorMatch',
    'CommandMenubar', 'CommandPalette', 'CommandsProvider', 'CommandToolbarItems', 'ContactForm', 'Conversation', 'CONVERSATION_NEAR_PX', 'DEFAULT_MOTION_CHOICE_TEXT', 'DEFAULT_SOUND_SETTINGS_TEXT', 'DensityChoice', 'EaseCurveChoice', 'filterCommands', 'fuzzyMatch',
    'formatKeys', 'ITALIAN_MOTION_CHOICE_TEXT', 'ITALIAN_SOUND_SETTINGS_TEXT', 'KeyHints', 'Lightbox', 'LinesComposer', 'LOOK_TEXT_BY_LANGUAGE', 'MOTION_CHOICE_TEXT_BY_LANGUAGE', 'PALETTE_COMMAND', 'PaletteStrip', 'PromptInput',
    'radioArrows', 'resolveCarouselIndex', 'SOUND_SETTINGS_TEXT_BY_LANGUAGE', 'SoundChoice', 'SoundSettings', 'stateText', 'summarize', 'SWIPE_DISTANCE_PX', 'SWIPE_FLICK', 'SwipeDeck', 'SwipePager', 'ThemeCatalogChoice',
    'ThemeGallery', 'TonePresetChoice', 'TonePreview', 'TraceWaterfall', 'Tree', 'typedUrl', 'UNDO_COMMAND', 'UNDO_STACK_MAX', 'useCommand', 'useCommandKey',
    'useCommandPalette', 'useCommands', 'useInteractionUndo', 'useSchemeCommands', 'VIEWER_ZOOMS', 'Wizard',
    'applyKeptMotion', 'MOTION_SPEED_STEPS', 'MotionChoice', 'useKeptMotion', 'useKeptSound', 'useMotionCommands',
    'SCHEDULE_EVENT_TYPE', 'Schedule', 'ScheduleEventItem', 'ScheduleSpanBar', 'ScheduleTimeBlock',
    'addDays', 'addMonths', 'buildAgendaDays', 'dayOfWeek', 'diffDays', 'formatISODate', 'formatMinutes',
    'isMultiDayEvent', 'isSpanEvent', 'layoutDayTimedEvents', 'layoutMonthWeek', 'layoutTimelineRows', 'layoutWeekSpans', 'monthWeeks',
    'normalizeScheduleEvent', 'parseScheduleDate', 'parseScheduleDateTime', 'resizeEventEnd', 'shiftDateByView',
    'shiftEventToDate', 'startOfWeek', 'timelineDates', 'todayISODate', 'weekDays',
  ],
}

/** The types the code export names, which no module holds when it runs, and the part each comes with. */
const TYPE_WITH: Readonly<Record<string, string>> = {
  AvatarValue: 'AvatarPicker',
  AvatarPickerProps: 'AvatarPicker',
  MorphIconName: 'MorphIcon',
  MorphIconProps: 'MorphIcon',
  EaseCurveChoiceProps: 'EaseCurveChoice',
  SaveStatusProps: 'SaveStatus',
  InputGroupPart: 'InputGroup',
  InputGroupPillOption: 'InputGroupPills',
  InputGroupPillsProps: 'InputGroupPills',
  WidgetSize: 'WidgetGrid',
  WidgetGridItem: 'WidgetGrid',
  WidgetGridProps: 'WidgetGrid',
  BoardCardProps: 'BoardCard',
  BoardColumn: 'Board',
  BoardItemState: 'Board',
  BoardProps: 'Board',
  ScheduleEvent: 'Schedule',
  ScheduleEventItemProps: 'ScheduleEventItem',
  ScheduleProps: 'Schedule',
  ScheduleRow: 'Schedule',
  ScheduleSlot: 'Schedule',
  ScheduleSpanBarProps: 'ScheduleSpanBar',
  ScheduleTimeBlockProps: 'ScheduleTimeBlock',
  ScheduleView: 'Schedule',
  ToastItem: 'Toasts',
  FrameBrand: 'FrameShell',
  FramePlace: 'FrameShell',
  FrameSearch: 'FrameShell',
  FrameShellProps: 'FrameShell',
  ThemeBrand: 'ThemeShell',
  ThemePlace: 'ThemeShell',
  ThemeSearch: 'ThemeShell',
  ThemeShellProps: 'ThemeShell',
  PalettePreset: 'PALETTE_PRESETS',
  PalettePresetGroup: 'PALETTE_PRESETS',
  PalettePresetId: 'PALETTE_PRESET_IDS',
  PinInputProps: 'PinInput',
  SlideToConfirmProps: 'SlideToConfirm',
  SpeedDialItem: 'SpeedDial',
  SpeedDialProps: 'SpeedDial',
  MultiPaneColumn: 'MultiPane',
  MultiPaneColumnForm: 'MultiPane',
  MultiPaneProps: 'MultiPane',
  MultiPaneSolution: 'MultiPane',
  MultiPaneSurface: 'MultiPane',
}

/**
 * The names sorted into the entries they are imported from, in the order of the levels. A name may be `type X`. A name
 * no entry lists is an error of the export, said at once: add it to `ENTRY_NAMES`.
 */
export function byEntry(names: readonly string[]): [entry: string, names: string[]][] {
  const groups = new Map<string, string[]>()
  for (const name of names) {
    const bare = name.replace(/^type /, '')
    const value = name === bare ? bare : (TYPE_WITH[bare] ?? bare)
    const entry = Object.keys(ENTRY_NAMES).find((key) => ENTRY_NAMES[key]!.includes(value))
    if (!entry) throw new Error(`No entry is listed for ${bare} (showcase/editor/entries.ts)`)
    groups.set(entry, [...(groups.get(entry) ?? []), name])
  }
  return Object.keys(ENTRY_NAMES).filter((entry) => groups.has(entry)).map((entry) => [entry, groups.get(entry)!])
}
