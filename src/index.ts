// @acaprino/sigrid, its main entry: the ground every level stands on, with nothing that draws. The theme engine and
// the colours, the density, the words the parts say by themselves, the switch for motion, and the helpers of
// behaviour (media queries, drops, overlays, Markdown as data). What draws is in the entries of the levels, each on
// the ones before it: `/primitives` (one control), `/components` (primitives put together for one need), `/layout`
// (the frame of an app and its regions) and `/assemblies` (components that do a whole function together); the
// assemblies that rest on a library an app may not need have entries of their own (`/table`, `/virtual`, `/reorder`, `/widget-grid`,
// `/avatar-picker`, `/rich-text`, `/graph`, `/terminal`, `/dock`, `/code`, `/chart`). No app concepts anywhere: each app composes its screens on top of this (the example
// applications are in `agents/examples`).
export { AMBIENTS, AMBIENT_IDS, FRAME_IDS, ambientById, ambientFrame, ambientSounds, ambientTheme, ambientTone, applyAmbient, isAmbientId, isFrameId, type AmbientDef, type AmbientIconPackId, type AmbientId, type AmbientThemePick, type ApplyAmbientOptions, type FrameDef, type FrameGround, type FrameId, type FrameMeasure, type FrameNav, type FrameShell, type FrameTop } from './ambients'
export { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, colorTheme, harmonyColors, isColorHarmony, spotFor, spotOf, type ColorHarmony, type ColorThemePick } from './color-theme'
export { COLORS, COLOR_NAMES, colorHue, markHueAttrs } from './colors'
export { ARCHETYPES, ARCHETYPE_ATTRIBUTE, ARCHETYPE_IDS, applyArchetype, archetypeById, archetypeFrame, archetypeProfile, archetypeSounds, archetypeTheme, archetypeThemes, archetypeTone, isArchetypeId, type ApplyArchetypeOptions, type ArchetypeDef, type ArchetypeIconPackId, type ArchetypeId, type ArchetypeLook, type ArchetypeThemePick, type ArchetypeThemePreset } from './archetypes'
export { DIRECTIONS, DIRECTION_ATTRIBUTE, DIRECTION_IDS, applyDirection, directionById, directionFrame, directionProfile, directionSounds, directionTheme, directionThemes, directionTone, isDirectionId, type ApplyDirectionOptions, type DirectionDef, type DirectionId, type DirectionThemePick } from './archetypes'
export { DEFAULT_DENSITY, DENSITIES, DENSITY_LIMITS, DENSITY_VARIABLES, TOUCH_TARGET, applyDensity, densityById, densityOf, densityVariables, densityWith, isDensityId, type Density, type DensityDef, type DensityId, type DensityOverride } from './density'
export { HUE_NAMES, grayScale, hueColor, hueScale, isHueName, namedTheme, type HueName, type HueScale, type NamedThemePick } from './hues'
export { HARMONIES, accentSuggestions, duoTheme, pageTint, type AccentSuggestion, type DuoPick, type Harmony } from './harmony'
export { APP_HEIGHT_VAR, APP_OFFSET_TOP_VAR, useAppHeight } from './internal/app-height'
export { guardDesktop, isBrowserKey, useDesktopGuard, type DesktopGuardOptions } from './internal/desktop-guard'
export { DirectionProvider, WritingDirectionProvider } from './internal/direction'
export { MAX_FILE_BYTES, limitLabel, overLimitNotice, payloadFromDataTransfer, useDropTarget, withinLimit, type AttachPayload, type DropPayload, type DropTarget } from './internal/drop'
export { useEdgeAutoScroll } from './internal/edge-scroll'
export { CUE_COOLDOWN_MS, INTERACTION_TRACE_LIMIT, InteractionProvider, createInteractionBridge, useInteraction, useInteractionBridge, useInteractionCue, useInteractionEvents, type InteractionBridge, type InteractionCommandSnapshot, type InteractionCommandsAdapter, type InteractionDebugHandle, type InteractionEvent, type InteractionEventInput, type InteractionKind, type InteractionListener, type InteractionOrphans, type InteractionProviderProps, type InteractionSource, type InteractionTone, type InteractionUndo, type SigridBuiltinCommandId, type SigridCommandId, type SigridCueId } from './internal/interaction'
export { DEFAULT_SOUND_VOLUME, INTERACTION_SOUND_CUES, InteractionSound, SOUND_COOLDOWN_MS, eventToSoundCue, playInteractionSound, useInteractionSound, type InteractionSoundCue, type InteractionSoundMap, type InteractionSoundOptions, type InteractionSoundProps, type InteractionSoundSamples, type PlayInteractionSoundOptions } from './internal/interaction-sound'
export { INTERACTION_SOUNDS, INTERACTION_SOUND_PACKS, INTERACTION_SOUND_PACK_IDS, interactionSoundFor, isInteractionSoundPackId, type InteractionSoundName, type InteractionSoundPackId } from './internal/interaction-sound-bank'
export { kindIcon, kindLabel, type AttachmentKind, type ItemKind } from './internal/kinds'
export { DREAMDIVER_ICONS, useIconPack } from './icons'
export { CHROME_GLYPH_NAMES, IconProvider, type ChromeGlyphName, type IconPack, type IconProviderProps } from './internal/icon-pack'
export type { Glyph, GlyphProps } from './internal/glyph'
export { splitLines } from './internal/lines'
export { hasMarkdown, markdownHeadings, parseBlocks, parseInline, plainText } from './internal/markdown'
export { COARSE, NARROW, SHORT, useMedia, usePhone } from './internal/media'
export { useSwipePages, type SwipePages, type SwipePagesOptions } from './internal/swipe-pages'
export { DEFAULT_MOTION_FEEL, MOTION_EASES, MOTION_EASE_NAMES, MOTION_PACE, MOTION_PRESET_EASES, MOTION_SPRING, MotionProvider, applyMotionFeel, applyMotionSettings, isMotionEase, loadMotion, motionFeel, motionSettings, motionVariables, moveMs, moves, onMotionChange, preloadMotion, presetEase, springEasing, useMotion, useMotionSettings, type MotionEase, type MotionFeel, type MotionImpl } from './internal/motion'
export { DEFAULT_MOTION_PRESET, DEFAULT_MOTION_SETTINGS, MOTION_EFFECTS, MOTION_PRESETS, MOTION_PRESET_NAMES, MOTION_RESIST, MOTION_SCALE, MOTION_SPEED, MOTION_SPRINGS, MOTION_TIMES, MOTION_TIMING, MOTION_TRAVEL, MOVEMENTS, MOVEMENT_GROUPS, MOVEMENT_NAMES, effectPlays, isMotionEffect, isMotionPreset, isMovementName, movementMs, movementPlays, movementsOf, readMotionSettings, registryVariables, rubberBand, type MotionEffect, type MotionFrequency, type MotionPreset, type MotionPresetName, type MotionSettings, type MotionSpringName, type MotionTime, type MovementGroup, type MovementName, type MovementSpec } from './internal/motion-registry'
export { BACKDROP, BOTTOM_BAR_ROOM_VAR, SHEET_TOASTS_ROOM, TOASTS_ATTR, TOASTS_LAYER, TOASTS_ROOM_VAR, ignoreToasts, restoreFocus } from './internal/overlay'
export { PortalContainerProvider, usePortalContainer } from './internal/portal-container'
export { TAG_COLOR, TAG_HUES, TAG_PILL, tagColorAttrs, tagHue } from './internal/tag-color'
export { PROFILES, PROFILE_IDS, isProfileId, profileById, profileMotion, profileTone, type ProfileDef, type ProfileId } from './profiles'
export { cn } from './lib/utils'
export { PALETTE_COMBOS, palettePick, paletteTheme, type PaletteCombo, type PalettePick } from './palette'
export { BUNDLED_FONT_IDS, DARK_DEPTHS, DARK_TINTS, DEFAULT_CHARTS, DEFAULT_CHROME, DEFAULT_DARK_DEPTH, DEFAULT_DARK_TINT, DEFAULT_ELEVATION, DEFAULT_FONT, DEFAULT_ROOM, DEFAULT_SHAPE, DEFAULT_TYPE_SCALE, DISPLAY_FONT, FONTS, SHAPE_RADII, SIDEBAR_KINDS, SYSTEM_FONT, THEME_CHARTS, THEME_CHROMES, THEME_ELEVATIONS, THEME_ROOMS, THEME_SHAPES, THEME_TYPE_SCALES, isSidebarKind, isThemeCharts, isThemeChrome, isThemeElevation, isThemeRadii, isThemeRoom, isThemeShape, isThemeTypeScale, themeDark, type DarkDepth, type DarkTint, type FontDef, type FontId, type GlassLevels, type PaletteProfile, type SidebarKind, type Surfaces, type ThemeCharts, type ThemeChrome, type ThemeDark, type ThemeDef, type ThemeElevation, type ThemeRadii, type ThemeRoom, type ThemeShape, type ThemeTypeScale } from './theme-catalog'
export { DARK_POLARITY_LC, FIXED, LABEL_LC, LABEL_WCAG, STATUS, activeOf, apca, contrast, fillLabel, fit, fromHex, hoverOf, labelReads, luminance, over, solveFill, solveMark, themeTokens, toHex, tokensFor, type Oklch, type ThemeScheme, type ThemeTokens } from './theme-engine'
export { DEFAULT_TONE_INTENSITY, DEFAULT_TONE_LIGHT, OWN_BACKGROUNDS, OWN_SECONDS, OWN_SIDEBARS, OWN_TINTS, TONE_INTENSITIES, TONE_LIGHTS, TONE_PRESETS, isAccentColor, ownTheme, presetTone, themeTone, tonePresetOf, type OwnTheme, type ThemeTone, type TonePreset } from './theme-engine'
export { BASE_THEME, FONT_VARIABLE, HEADING_FONT_VARIABLE, HEADING_STRETCH_VARIABLE, HEADING_WEIGHT_VARIABLE, MONO_FONT_VARIABLE, NUMERIC_FONT_VARIABLE, NUMERIC_STRETCH_VARIABLE, THEME_ATTRIBUTES, THEME_VARIABLES, applyFont, applyHeadingFont, applyNumericFont, applyTheme, copyTheme, fontById, isFontId, themeVariables, toneHasEffect, type FontOptions, type HeadingWeight, type NumericFontOptions, type ThemePick } from './themes'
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
