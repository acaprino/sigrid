// @acaprino/sigrid/assemblies coordinates a whole task, such as a chat, a review or a sequence of decisions.
// An assembly can use the other levels. Some features have dedicated entries to isolate their dependencies.
export { AgentHandoff, type AgentHandoffProps, type Handoff, type HandoffAgent, type HandoffItem, type HandoffItemKind, type HandoffTask, type HandoffTaskStatus } from './assemblies/agent-handoff'
export { AgentSteering, type AgentSteeringProps, type SteeringNote, type SteeringStep } from './assemblies/agent-steering'
export { ChatAttachmentButton, type ChatAttachmentButtonProps, type ChatDocumentOptions, type ChatDocumentAgent, type ChatDocumentStep } from './assemblies/chat-documents'
export { ArtCraftDocument, artCraftFileName, ARTCRAFT_ACCEPT, ARTCRAFT_MAX_BYTES, type ArtCraftAgent, type ArtCraftDocumentProps, type ArtCraftMode, type ArtCraftTool } from './assemblies/artcraft-document'
export { AttachmentsSection, stateText, typedUrl, type AttachmentState, type AttachmentView, type AttachmentsSectionProps } from './assemblies/Attachments'
export {
  AttachmentViewer,
  VIEWER_ZOOMS,
  type AttachmentViewerHandle,
  type AttachmentViewerPresentation,
  type AttachmentViewerProps,
  type AttachmentViewerStatus,
  type ViewerPage,
  type ViewerScrollPosition,
} from './assemblies/AttachmentViewer'
export { BOARD_COLUMN_TYPE, BOARD_ITEM_TYPE, Board, BoardCard, type BoardCardProps, type BoardColumn, type BoardItemState, type BoardProps } from './assemblies/board'
export { ColorMatch, type ColorMatchProps } from './assemblies/ColorMatch'
export { AUTH_PASSWORD_MIN, AuthForm, type AuthFormProps, type AuthMode, type AuthProvider, type AuthValues } from './assemblies/auth-form'
export { ContactForm, type ContactFormProps, type ContactValues } from './assemblies/contact-form'
export { TurntablePlayer, type TurntableLabelArt, type TurntablePlayerProps, type TurntableTrack } from './assemblies/turntable-player'
export { Dictation, type DictationFact, type DictationItem, type DictationLevels, type DictationProps } from './assemblies/dictation'
export { useDictation, type DictationState, type UseDictationOptions } from './assemblies/use-dictation'
export { VoiceRecorder, type VoiceRecorderLayout, type VoiceRecorderMode, type VoiceRecorderProps, type VoiceTake } from './assemblies/voice-recorder'
export { useVoiceRecorder, type RecordedVoiceTake, type UseVoiceRecorderOptions, type VoiceRecorderState } from './assemblies/use-voice-recorder'
export { Chat, type ChatHandle, type ChatProps } from './assemblies/chat'
export {
  defineChatCard,
  partsOf,
  pendingRequests,
  type ChatAttachment,
  type ChatCardDefinition,
  type ChatCardPart,
  type ChatCardProps,
  type ChatCards,
  type ChatInquiry,
  type ChatMessage,
  type ChatPart,
  type ChatPermission,
  type ChatSteerNote,
  type ChatTool,
  type PendingRequest,
} from './assemblies/chat-model'
export { ActionLauncher, type ActionLauncherProps, type ActionPreset } from './assemblies/action-launcher'
export { CommandPalette, filterCommands, fuzzyMatch, useCommandKey, type Command, type CommandPaletteOpenness, type CommandPaletteProps, type FuzzyMatch } from './assemblies/command-palette'
export { CommandMenubar, CommandToolbarItems, type CommandMenu, type CommandMenuNode, type CommandMenubarProps, type CommandToolbarItemsProps, type CommandToolbarNode } from './assemblies/command-menus'
export { CommandsProvider, KeyHints, PALETTE_COMMAND, UNDO_COMMAND, UNDO_STACK_MAX, formatKeys, useCommand, useCommandPalette, useCommands, useInteractionUndo, type CommandDeclaration, type CommandsProviderProps, type InteractionUndoOptions, type InteractionUndoState, type KeyHint, type KeyHintsProps, type KeyNames, type UndoEntry } from './assemblies/commands'
export { ActionDisplayChoice, BaseColorChoice, ChoiceCard, ChoiceCards, ChoiceGroup, ChoicePreview, DensityChoice, EaseCurveChoice, MOTION_SPEED_STEPS, MotionChoice, PaletteStrip, SoundChoice, ThemeCatalogChoice, TonePresetChoice, TonePreview, radioArrows, type ActionDisplayText, type BaseColorText, type ChoiceText, type DensityText, type EaseCurveChoiceProps, type MotionChoiceText, type MotionSpeedStep, type SoundChoiceText, type ThemeCatalogText, type TonePresetText } from './assemblies/LookSettings'
export { ACTION_DISPLAY_TEXT_BY_LANGUAGE, DEFAULT_ACTION_DISPLAY_TEXT, DEFAULT_MOTION_CHOICE_TEXT, ITALIAN_ACTION_DISPLAY_TEXT, ITALIAN_MOTION_CHOICE_TEXT, LOOK_TEXT_BY_LANGUAGE, MOTION_CHOICE_TEXT_BY_LANGUAGE, type LookText } from './assemblies/look-text'
export { applyKeptActionDisplay, useActionDisplayCommands, useKeptActionDisplay, type KeptActionDisplayOptions } from './assemblies/action-display-commands'
export { LinesComposer, type LinesComposerCommand, type LinesComposerProps } from './assemblies/lines-composer'
export { applyKeptMotion, useKeptMotion, useMotionCommands, type KeptMotion, type KeptMotionOptions } from './assemblies/motion-commands'
export { useKeptSound, type KeptSound, type KeptSoundOptions } from './assemblies/kept-sound'
export { DEFAULT_SOUND_SETTINGS_TEXT, ITALIAN_SOUND_SETTINGS_TEXT, SOUND_SETTINGS_TEXT_BY_LANGUAGE, SoundSettings, type SoundSettingsProps, type SoundSettingsText } from './assemblies/sound-settings'
export { applyKeptScheme, useSchemeCommands, type SchemeChoice, type SchemeCommandsOptions, type SchemeState } from './assemblies/scheme-commands'
export {
  addDays,
  addMonths,
  addYears,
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
  type ScheduleEventResponse,
  type ScheduleEventTone,
  type ScheduleJoinLink,
  type ScheduleMonthDayBucket,
  type ScheduleMonthWeekLayout,
  type ScheduleNormalizedEvent,
  type SchedulePerson,
  type ScheduleRow,
  type ScheduleRange,
  type ScheduleSpanPlacement,
  type ScheduleTimedPlacement,
  type ScheduleTimelinePlacement,
  type ScheduleTimelineRow,
  type ScheduleView,
  type ScheduleWeekDays,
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
export { SWIPE_DISTANCE_PX, SWIPE_FLICK } from './internal/card-swipe'
export { SwipeDeck, type SwipeDeckLayout, type SwipeDeckProps, type SwipeDirection } from './assemblies/swipe-deck'
export { ThemeGallery, type ThemeGalleryProps } from './assemblies/ThemeGallery'
export { TraceWaterfall, type TraceSpan, type TraceSpanKind, type TraceSpanStatus, type TraceWaterfallProps } from './assemblies/trace-waterfall'
export { RunTimeline, type RunTimelineProps, type RunTimelineState, type RunTimelineStatus, type RunTimelineStep } from './assemblies/run-timeline'
export { Wizard, type WizardProps, type WizardStep } from './assemblies/wizard'
export { searchPassages, DocumentAssistant, type DocumentQuestion, type DocumentResult, type DocumentAssistantProps } from './assemblies/document-assistant'
export { ExtractionReview, type ExtractionReviewProps } from './assemblies/extraction-review'
export { RevisionReview, type RevisionReviewProps } from './assemblies/revision-review'
export { RedactionReview, type RedactionDraft, type RedactionReviewProps } from './assemblies/redaction-review'
export { applyDocumentEdits, type DocumentEdit, type EditDecision } from './internal/document-edits'
export { AgentTrail, type AgentTrailLabels, type AgentTrailProps, type TrailAgent, type TrailStep, type TrailStepState, type TrailSubstep, type TrailSubstepState, type TrailTool } from './assemblies/agent-trail'
export { DecisionInbox, type DecisionAnswer, type DecisionInboxProps, type DecisionItem } from './assemblies/decision-inbox'
export { MatchReview, type MatchAssignment, type MatchItem, type MatchReviewProps, type MatchTarget, type MatchValues } from './assemblies/match-review'
export { ResponseStream, type ResponseAgent, type ResponseBend, type ResponseSteer, type ResponseSteerKind, type ResponseStreamMeta, type ResponseStreamProps, type ResponseStreamStatus } from './assemblies/response-stream'
export { PromptTemplate, type PromptTemplateProps } from './assemblies/prompt-template'

export * from './compat/assemblies'
