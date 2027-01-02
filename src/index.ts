// @acaprino/sigrid, its main entry: the ground every level stands on, with nothing that draws. The theme engine and
// the colours, the density, the words the parts say by themselves, the switch for motion, and the helpers of
// behaviour (media queries, drops, overlays, Markdown as data). What draws is in the entries of the levels, each on
// the ones before it: `/primitives` (one control), `/components` (primitives put together for one need), `/layout`
// (the frame of an app and its regions) and `/assemblies` (components that do a whole function together); the
// assemblies that rest on a library an app may not need have entries of their own (`/table`, `/virtual`, `/reorder`, `/widget-grid`,
// `/avatar-picker`, `/rich-text`, `/graph`, `/terminal`, `/dock`, `/code`, `/markdown`, `/mermaid`, `/chart`, `/motion`, `/generative`). No app concepts anywhere: each app composes its screens on top of this (the example
// applications are in `agents/examples`).
export { FRAME_IDS, FRAME_PRESETS, extendFrame, frameById, isFrameId, type FrameBar, type FrameDef, type FrameFoot, type FrameGround, type FrameId, type FrameMeasure, type FrameNav, type FrameShell, type FrameTop, type FrameWindow, type IconPackId } from './frame'
export { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, PALETTE_PRESETS, PALETTE_PRESET_IDS, colorPalette, harmonyColors, isColorHarmony, isPalettePresetId, paletteDef, palettePresetById, spotFor, spotOf, type ColorHarmony, type ColorPalettePick, type PalettePreset, type PalettePresetGroup, type PalettePresetId } from './color-palette'
export { COLORS, COLOR_NAMES, colorHue, markHueAttrs } from './colors'
export { ANDANTE_THEME, ASHFALL_THEME, CORALLO_THEME, DREAMDIVER_THEME, KINETIC_THEME, MARGIN_THEME, MERIDIAN_THEME, NEOTOKYO_THEME, BRERA_THEME, VELINA_THEME, LUME_THEME, OFFICE_PRO_THEME, THEME_PRESETS, THEME_PRESET_IDS, applyThemePreset, defineTheme, extendTheme, isThemePreset, isThemePresetId, themePalettes, themePresetById, themePresetTone, themeProfile, themeSounds, themeSpec, themeTints, type ApplyThemePresetOptions, type ThemeLook, type ThemePalettePreset, type ThemePreset, type ThemePresetId, type ThemePresetOverride, type ThemeSpecPick } from './theme-presets'
export { DEFAULT_DENSITY, DENSITIES, DENSITY_LIMITS, DENSITY_VARIABLES, TOUCH_TARGET, applyDensity, densityById, densityOf, densityVariables, densityWith, isDensityId, type Density, type DensityDef, type DensityId, type DensityOverride } from './density'
export { HUE_NAMES, grayScale, hueColor, hueScale, isHueName, namedTheme, type HueName, type HueScale, type NamedThemePick } from './hues'
export { accentSuggestions, pageTint, type AccentSuggestion, type AccentSuggestionHarmony } from './harmony'
export { ACTION_DISPLAY_ATTR, ActionDisplayProvider, applyActionDisplay, resolveActionDisplay, useActionDisplay, type ActionDisplayProviderProps, type ResolveActionDisplayOptions } from './internal/action-display'
export { APP_HEIGHT_VAR, APP_OFFSET_TOP_VAR, useAppHeight } from './internal/app-height'
export { guardDesktop, isBrowserKey, useDesktopGuard, type DesktopGuardOptions } from './internal/desktop-guard'
export { DirectionProvider, WritingDirectionProvider } from './internal/direction'
export { MAX_FILE_BYTES, limitLabel, overLimitNotice, payloadFromDataTransfer, useDropTarget, withinLimit, type AttachPayload, type DropPayload, type DropTarget } from './internal/drop'
export { useEdgeAutoScroll } from './internal/edge-scroll'
export { CUE_COOLDOWN_MS, INTERACTION_TRACE_LIMIT, InteractionProvider, createInteractionBridge, useInteraction, useInteractionBridge, useInteractionCue, useInteractionEvents, type InteractionBridge, type InteractionCommandSnapshot, type InteractionCommandsAdapter, type InteractionDebugHandle, type InteractionEvent, type InteractionEventInput, type InteractionKind, type InteractionListener, type InteractionOrphans, type InteractionProviderProps, type InteractionSource, type InteractionTone, type InteractionUndo, type SigridBuiltinCommandId, type SigridCommandId, type SigridCueId } from './internal/interaction'
export { DEFAULT_SOUND_VOLUME, INTERACTION_SOUND_CUES, InteractionSound, SOUND_COOLDOWN_MS, eventToSoundCue, playInteractionSound, useInteractionSound, type InteractionSoundCue, type InteractionSoundMap, type InteractionSoundOptions, type InteractionSoundProps, type PlayInteractionSoundOptions } from './internal/interaction-sound'
export { INTERACTION_SOUNDS, INTERACTION_SOUND_PACKS, INTERACTION_SOUND_PACK_IDS, interactionSoundFor, isInteractionSoundPackId, type InteractionSoundName, type InteractionSoundPackId } from './internal/interaction-sound-bank'
export { kindIcon, kindLabel, type AttachmentKind, type ItemKind } from './internal/kinds'
export { DREAMDIVER_ICONS, useIconPack } from './icons'
export { CHROME_GLYPH_NAMES, ICON_SECONDARY_OPACITY_LIMITS, ICON_SECONDARY_TONES, ICON_SETTING_VARIABLES, ICON_STROKE_CAPS, ICON_STROKE_JOINS, ICON_STROKE_LIMITS, ICON_STROKE_PRESETS, IconProvider, applyIconSettings, isIconSecondaryTone, isIconStrokeCap, isIconStrokeJoin, readIconSettings, useIconSettings, type ChromeGlyphName, type IconPack, type IconProviderProps, type IconSecondaryTone, type IconSettings, type IconStrokeCap, type IconStrokeJoin } from './internal/icon-pack'
export { EMOJI_PACK_IDS, EmojiProvider, emojiToHexcode, isEmojiPackId, resolveEmojiAsset, useEmojiPack, type EmojiPack, type EmojiPackFormat, type EmojiPackId, type EmojiProviderProps } from './internal/emoji-pack'
export type { Glyph, GlyphProps } from './internal/glyph'
export { splitLines } from './internal/lines'
export { hasMarkdown, markdownHeadings, parseBlocks, parseInline, plainText } from './internal/markdown'
export { COARSE, NARROW, SHORT, useMedia, usePhone } from './internal/media'
export { useSwipePages, type SwipePages, type SwipePagesOptions } from './internal/swipe-pages'
export { DEFAULT_MOTION_FEEL, MOTION_EASES, MOTION_EASE_NAMES, MOTION_PACE, MOTION_PRESET_EASES, MOTION_SPRING, MotionProvider, applyMotionFeel, applyMotionSettings, isMotionEase, loadMotion, motionFeel, motionSettings, motionVariables, moveMs, moves, onMotionChange, preloadMotion, presetEase, springEasing, useMotion, useMotionSettings, type MotionEase, type MotionFeel, type MotionImpl } from './internal/motion'
export { DEFAULT_MOTION_PRESET, DEFAULT_MOTION_SETTINGS, MOTION_CAUSES, MOTION_EFFECTS, MOTION_PRESETS, MOTION_PRESET_NAMES, MOTION_RESIST, MOTION_SCALE, MOTION_SPEED, MOTION_SPRINGS, MOTION_TIMES, MOTION_TIMING, MOTION_TRAVEL, MOVEMENTS, MOVEMENTS_BY_CAUSE, MOVEMENT_GROUPS, MOVEMENT_NAMES, causePlays, effectPlays, isMotionEffect, isMotionPreset, isMovementName, movementMs, movementPlays, movementsOf, readMotionSettings, registryVariables, rubberBand, withCause, withMovement, type MotionCause, type MotionEffect, type MotionFrequency, type MotionPreset, type MotionPresetName, type MotionSettings, type MotionSpringName, type MotionTime, type MovementGroup, type MovementName, type MovementSpec } from './internal/motion-registry'
export { BACKDROP, BOTTOM_BAR_ROOM_VAR, SHEET_TOASTS_ROOM, TOASTS_ATTR, TOASTS_LAYER, TOASTS_ROOM_VAR, ignoreToasts, restoreFocus } from './internal/overlay'
export { PortalContainerProvider, usePortalContainer } from './internal/portal-container'
export { TAG_COLOR, TAG_HUES, TAG_PILL, tagColorAttrs, tagHue } from './internal/tag-color'
export { CANONICAL_TINT_SHADES, CONTROL_PALETTE_ROLES, DEFAULT_THEME_TINTS, PALETTE_ROLES, THEME_REGION_TINT_ATTR, THEME_REGION_TINT_VARIABLES, THEME_TINT_REGIONS, TINT_GRADE_RANGE, TINT_MATERIALS, TINT_SATURATION_RANGE, TINT_SHADES, applyThemeRegionTints, isControlPaletteRole, isPaletteRole, isThemeTintRegion, isTintMaterial, isTintShade, normalizeTint, tintAttrs, type BaseSurfaceSlot, type CanonicalTintShade, type ComponentTint, type ControlPaletteRole, type NormalizedTint, type PaletteRole, type ThemeRegionTints, type ThemeTintRegion, type TintAttrs, type TintAttrsOptions, type TintMaterial, type TintShade, type TintSpec } from './internal/tint'
export { PROFILES, PROFILE_IDS, isProfileId, profileById, profileMotion, profileTone, type ProfileDef, type ProfileId } from './profiles'
export { cn } from './lib/utils'
export { ACTION_DISPLAY_MODES, BUNDLED_FONT_IDS, DARK_DEPTHS, DARK_TINTS, DEFAULT_ACTION_DISPLAY, DEFAULT_CHARTS, DEFAULT_CHROME, DEFAULT_DARK_DEPTH, DEFAULT_DARK_TINT, DEFAULT_ELEVATION, DEFAULT_FONT, DEFAULT_NAV_COUNTS, DEFAULT_NAV_MARK, DEFAULT_ROW_ACTIONS, DEFAULT_SUMMARY_WHEN, DEFAULT_ROOM, DEFAULT_SHAPE, DEFAULT_TYPE_SCALE, DISPLAY_FONT, FONTS, SHAPE_RADII, SIDEBAR_KINDS, SYNTAX_ROLES, SYSTEM_FONT, THEME_CHARTS, THEME_CHROMES, THEME_ELEVATIONS, THEME_NAV_COUNTS, THEME_NAV_MARKS, THEME_ROW_ACTIONS, THEME_SUMMARY_MODES, THEME_ROOMS, THEME_SHAPES, THEME_TYPE_SCALES, isActionDisplay, isSidebarKind, isThemeCharts, isThemeChrome, isThemeElevation, isThemeNavCounts, isThemeNavMark, isThemeRowActions, isThemeSummaryWhen, isThemeRadii, isThemeRoom, isThemeShape, isThemeTypeScale, themeDark, type ActionDisplay, type DarkDepth, type DarkTint, type FontDef, type FontId, type GlassLevels, type PaletteProfile, type SidebarKind, type Surfaces, type SyntaxColors, type SyntaxRole, type ThemeCharts, type ThemeChrome, type ThemeDark, type ThemeDef, type ThemeElevation, type ThemeNavCounts, type ThemeNavMark, type ThemeRowActions, type ThemeSummaryWhen, type ThemeRadii, type ThemeRoom, type ThemeShape, type ThemeTypeScale } from './theme-catalog'
export { DARK_POLARITY_LC, FIXED, LABEL_LC, LABEL_WCAG, STATUS, activeOf, apca, contrast, fillLabel, fit, fromHex, hoverOf, labelReads, luminance, over, solveFill, solveMark, themeTokens, toHex, tokensFor, type Oklch, type ThemeScheme, type ThemeTokens } from './theme-engine'
export { DEFAULT_TONE_INTENSITY, DEFAULT_TONE_LIGHT, OWN_BACKGROUNDS, OWN_SECONDS, OWN_SIDEBARS, OWN_TINTS, TONE_GRADE_RANGE, TONE_INTENSITIES, TONE_LIGHTS, TONE_PRESETS, TONE_SATURATION_RANGE, isAccentColor, ownTheme, presetTone, themeTone, tonePresetOf, toneValues, type OwnTheme, type ThemeTone, type TonePreset } from './theme-engine'
export { BASE_THEME, FONT_VARIABLE, HEADING_FONT_VARIABLE, HEADING_STRETCH_VARIABLE, HEADING_WEIGHT_VARIABLE, MONO_FONT_VARIABLE, NUMERIC_FONT_VARIABLE, NUMERIC_STRETCH_VARIABLE, THEME_ATTRIBUTES, THEME_VARIABLES, applyDisplayType, applyFont, applyHeadingFont, applyNumericFont, applyTheme, copyTheme, fontById, isFontId, themeVariables, toneHasEffect, type DisplayType, type FontOptions, type HeadingFontOptions, type HeadingWeight, type NumericFontOptions, type ThemePick } from './themes'
export { DEFAULT_WORDS, WordsProvider, useLocale, useWords, withWords, type AvatarLook, type CalendarSpan, type ChoiceWords, type Words, type WordsOverride } from './words'
export { ITALIAN_WORDS } from './words-it'
export { LOCALE_BY_LANGUAGE, WORDS_BY_LANGUAGE, type SigridLanguage } from './languages'
export type { WeekDay } from './internal/week-start'

/**
 * Augment this interface in an app to restrict command ids (`useCommand`, `<Button command />`, `<KeyHints />`)
 * to a typed union with IDE autocomplete:
 * ```ts
 * declare module '@acaprino/sigrid' {
 *   interface SigridCommands {
 *     'item.archive': true
 *   }
 * }
 * ```
 * When left empty, `SigridCommandId` falls back to `string`.
 */
export interface SigridCommands {}

/**
 * Augment this interface in an app to restrict cue names (`useCommand({ cue })`, `<Button cue />`, `<Count cue />`,
 * `useInteractionCue`, `useInteraction().cue`) to a typed union with IDE autocomplete:
 * ```ts
 * declare module '@acaprino/sigrid' {
 *   interface SigridCues {
 *     'archive-count': true
 *   }
 * }
 * ```
 * When left empty, `SigridCueId` falls back to `string`.
 */
export interface SigridCues {}
// Where the focus goes back to: the content of the frame, or a list's current row.
export { focusContent, focusCurrent, focusInvalid } from './internal/focus-current'
