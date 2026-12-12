// @acaprino/sigrid/assemblies, the third level: components that do a whole function together, with a state of their
// own. The command palette and its commands, a whole chat with an assistant, a conversation and its field, a capture box written as lines, a deck decided one card at a time, a tree
// of rows, the attachments and their viewer, the look settings. An assembly may use every level before it. Those that
// rest on a library an app may not need are entries of their own: `/table`, `/virtual`, `/reorder`, `/widget-grid`, `/avatar-picker`,
// `/rich-text`, `/graph`, `/terminal`, `/dock`, `/code`, `/markdown`, `/mermaid`, `/chart`.
export { AgentHandoff, type AgentHandoffProps, type Handoff, type HandoffAgent, type HandoffItem, type HandoffItemKind, type HandoffTask, type HandoffTaskStatus } from './assemblies/agent-handoff'
export { AgentSteering, type AgentSteeringProps, type SteeringNote, type SteeringStep } from './assemblies/agent-steering'
export { AttachmentMarks, AttachmentsSection, stateText, summarize, typedUrl, type AttachmentMarksInput, type AttachmentState, type AttachmentSummary, type AttachmentView, type AttachmentsSectionProps } from './assemblies/Attachments'
export { AttachmentViewer, VIEWER_ZOOMS, type AttachmentViewerProps, type AttachmentViewerStatus, type ViewerPage } from './assemblies/AttachmentViewer'
export { BOARD_COLUMN_TYPE, BOARD_ITEM_TYPE, Board, BoardCard, type BoardCardProps, type BoardColumn, type BoardItemState, type BoardProps } from './assemblies/board'
export { CardCarousel, carouselVisibleCards, resolveCarouselIndex, type CardCarouselLayout, type CardCarouselProps } from './assemblies/card-carousel'
export { ColorMatch, type ColorMatchProps } from './assemblies/ColorMatch'
export { AUTH_PASSWORD_MIN, AuthForm, type AuthFormProps, type AuthMode, type AuthProvider, type AuthValues } from './assemblies/auth-form'
export { ContactForm, type ContactFormProps, type ContactValues } from './assemblies/contact-form'
export { AudioPlayer, type AudioPlayerHandle, type AudioPlayerProps } from './assemblies/audio-player'
export { TurntablePlayer, type TurntableLabelArt, type TurntablePlayerProps, type TurntableTrack } from './assemblies/turntable-player'
export { Dictation, type DictationProps } from './assemblies/dictation'
export { useDictation, type DictationState, type UseDictationOptions } from './assemblies/use-dictation'
export { VoiceRecorder, type VoiceRecorderLayout, type VoiceRecorderMode, type VoiceRecorderProps, type VoiceTake } from './assemblies/voice-recorder'
export { useVoiceRecorder, type RecordedVoiceTake, type UseVoiceRecorderOptions, type VoiceRecorderState } from './assemblies/use-voice-recorder'
export { Transcript, type TranscriptProps, type TranscriptSegment, type TranscriptSpeaker } from './assemblies/transcript'
export { Chat, type ChatMessage, type ChatProps, type ChatTool } from './assemblies/chat'
export { CommandPalette, filterCommands, fuzzyMatch, useCommandKey, type Command, type CommandPaletteOpenness, type CommandPaletteProps, type FuzzyMatch } from './assemblies/command-palette'
export { CommandMenubar, CommandToolbarItems, type CommandMenu, type CommandMenuNode, type CommandMenubarProps, type CommandToolbarItemsProps, type CommandToolbarNode } from './assemblies/command-menus'
export { CommandsProvider, KeyHints, PALETTE_COMMAND, UNDO_COMMAND, UNDO_STACK_MAX, formatKeys, useCommand, useCommandPalette, useCommands, useInteractionUndo, type CommandDeclaration, type CommandsProviderProps, type InteractionUndoOptions, type InteractionUndoState, type KeyHint, type KeyHintsProps, type KeyNames, type UndoEntry } from './assemblies/commands'
export { CONVERSATION_NEAR_PX, Conversation, type ConversationProps } from './assemblies/conversation'
export { BaseColorChoice, ChoiceCard, ChoiceCards, ChoiceGroup, ChoicePreview, DensityChoice, EaseCurveChoice, MOTION_SPEED_STEPS, MotionChoice, PaletteStrip, SoundChoice, ThemeCatalogChoice, TonePresetChoice, TonePreview, radioArrows, type BaseColorText, type ChoiceText, type DensityText, type EaseCurveChoiceProps, type MotionChoiceText, type MotionSpeedStep, type SoundChoiceText, type ThemeCatalogText, type TonePresetText } from './assemblies/LookSettings'
export { DEFAULT_MOTION_CHOICE_TEXT, ITALIAN_MOTION_CHOICE_TEXT, LOOK_TEXT_BY_LANGUAGE, MOTION_CHOICE_TEXT_BY_LANGUAGE, type LookText } from './assemblies/look-text'
export { PromptInput, type PromptInputMark, type PromptInputProps, type TextMark } from './assemblies/prompt-input'
export { LinesComposer, type LinesComposerCommand, type LinesComposerProps } from './assemblies/lines-composer'
export { applyKeptMotion, useKeptMotion, useMotionCommands, type KeptMotion, type KeptMotionOptions } from './assemblies/motion-commands'
export { useKeptSound, type KeptSound, type KeptSoundOptions } from './assemblies/kept-sound'
export { DEFAULT_SOUND_SETTINGS_TEXT, ITALIAN_SOUND_SETTINGS_TEXT, SOUND_SETTINGS_TEXT_BY_LANGUAGE, SoundSettings, type SoundSettingsProps, type SoundSettingsText } from './assemblies/sound-settings'
export { applyKeptScheme, useSchemeCommands, type SchemeChoice, type SchemeCommandsOptions, type SchemeState } from './assemblies/scheme-commands'
export {
  addDays,
  addMonths,
  buildAgendaDays,
  dayOfWeek,
  diffDays,
  formatISODate,
  formatMinutes,
  isMultiDayEvent,
  isSpanEvent,
  layoutDayTimedEvents,
  layoutMonthWeek,
  layoutTimelineRows,
  layoutWeekSpans,
  monthWeeks,
  normalizeScheduleEvent,
  parseScheduleDate,
  parseScheduleDateTime,
  resizeEventEnd,
  shiftDateByView,
  shiftEventToDate,
  startOfWeek,
  timelineDates,
  todayISODate,
  weekDays,
  type ScheduleAgendaDay,
  type ScheduleAgendaItem,
  type ScheduleDateParts,
  type ScheduleEvent,
  type ScheduleEventTone,
  type ScheduleMonthDayBucket,
  type ScheduleMonthWeekLayout,
  type ScheduleNormalizedEvent,
  type ScheduleRow,
  type ScheduleSpanPlacement,
  type ScheduleTimedPlacement,
  type ScheduleTimelinePlacement,
  type ScheduleTimelineRow,
  type ScheduleView,
} from './assemblies/schedule-model'
export {
  SCHEDULE_EVENT_TYPE,
  Schedule,
  ScheduleEventItem,
  ScheduleSpanBar,
  ScheduleTimeBlock,
  type ScheduleEventItemProps,
  type ScheduleProps,
  type ScheduleRenderContext,
  type ScheduleSlot,
  type ScheduleSpanBarProps,
  type ScheduleStep,
  type ScheduleTimeBlockProps,
} from './assemblies/schedule'
export { SWIPE_DISTANCE_PX, SWIPE_FLICK, SwipeDeck, type SwipeDeckLayout, type SwipeDeckProps, type SwipeDirection } from './assemblies/swipe-deck'
export { SwipePager, type SwipePagerProps } from './assemblies/swipe-pager'
export { ThemeGallery, type ThemeGalleryProps } from './assemblies/ThemeGallery'
export { TraceWaterfall, type TraceSpan, type TraceSpanKind, type TraceSpanStatus, type TraceWaterfallProps } from './assemblies/trace-waterfall'
export { Tree, type TreeNode, type TreeProps } from './assemblies/tree'
export { Lightbox, type LightboxImage, type LightboxProps } from './assemblies/lightbox'
export { Wizard, type WizardProps, type WizardStep } from './assemblies/wizard'
export { searchPassages, DocumentAssistant, type DocumentQuestion, type DocumentResult, type DocumentAssistantProps } from './assemblies/document-assistant'
export { ExtractionReview, type ExtractionReviewProps } from './assemblies/extraction-review'
export { RevisionReview, type RevisionReviewProps } from './assemblies/revision-review'
export { RedactionReview, type RedactionDraft, type RedactionReviewProps } from './assemblies/redaction-review'
export { applyDocumentEdits, type DocumentEdit, type EditDecision } from './internal/document-edits'
