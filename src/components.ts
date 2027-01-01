// @acaprino/sigrid/components combines parts for one local task, such as composing a message or picking a colour.
// A component may use primitives and other components, never a part of the frame or an assembly.
export { ArticleHeader, FootnoteRef, Footnotes, Infobox, PageTurn, PullQuote, TextColumns, type ArticleHeaderProps, type Footnote, type FootnoteRefProps, type FootnotesProps, type InfoboxProps, type PageTurnProps, type PageTurnTarget, type PullQuoteProps, type TextColumnsProps } from './components/article'
export { CALENDAR_WORDS, Calendar, calendarWords, type CalendarProps } from './components/calendar'
export { BarList, type BarListItem, type BarListProps, type BarListSortOrder } from './components/bar-list'
export { CategoryBar, type CategoryBarProps, type CategoryMarker, type CategorySegment } from './components/category-bar'
export { ChangeSummary, type ChangeDirection, type ChangeSummaryProps, type ChangeTone, type MetricChange } from './components/change-summary'
export { ActionChecklist, type ActionChecklistProps, type ChecklistItem } from './components/action-checklist'
export { ArtifactCard, type ArtifactCardProps, type ArtifactKind, type ArtifactStatus } from './components/artifact-card'
export { ActionReceipt, type ActionReceiptProps, type ActionReceiptStatus } from './components/action-receipt'
export { ComparisonList, type ComparisonListProps, type ComparisonRow } from './components/comparison-list'
export { SnapshotCard, type SnapshotCardProps } from './components/snapshot-card'
export type { RangeUnit } from './internal/available-dates'
export { Tracker, type TrackerProps, type TrackerSlot, type TrackerStatus } from './components/tracker'
export { ChipStrip, type ChipStripItem, type ChipStripProps } from './components/chip-strip'
export { DayStrip, type DayStripItem, type DayStripProps } from './components/day-strip'
export { ChipsInput, type ChipsInputProps } from './components/ChipsInput'
export { ConfirmButton, type ConfirmButtonProps } from './components/confirm-button'
export { ConfirmDialog, type ConfirmDialogProps } from './components/confirm-dialog'
export { ContextMenu, type ContextMenuAction, type ContextMenuEntry, type ContextMenuHeading, type ContextMenuProps, type ContextMenuSubmenu } from './components/context-menu'
export { COPIED_MS, CopyButton, type CopyButtonProps } from './components/copy-button'
export { DateField, DateRangeField, DateTimeField, dayPicks, pastRangePicks, rangePicks, type DateFieldProps, type DatePick, type DateRange, type DateRangeFieldProps, type DateRangePick, type DateTimeFieldProps } from './components/DateField'
export { DescriptionList, type DescriptionItem, type DescriptionListProps } from './components/description-list'
export { Dialog, type DialogProps } from './components/Dialog'
export { Disclosure, type DisclosureProps, type DisclosureDetails } from './components/disclosure'
export { DurationField, type DurationFieldProps, type DurationParts } from './components/DurationField'
export { Empty, type EmptyProps } from './components/empty'
export { FieldDefaults, FieldGroup, FieldRow, type FieldDefaultsProps, type FieldGroupProps, type FieldRowProps } from './components/field-group'
export { FileDrop, type FileDropProps, type FileDropReason, type FileDropRefusal } from './components/file-drop'
export { HTML_FILE_MAX_BYTES, HtmlFileViewer, type HtmlFileViewerMode, type HtmlFileViewerProps } from './components/html-file-viewer'
export { FilterBar, FilterPopover, type FilterBarProps, type FilterBarSearch, type FilterField, type FilterOperator, type FilterPopoverProps, type FilterRule } from './components/filter-bar'
export { ActionKeys, type ActionKey, type ActionKeysProps } from './components/action-keys'
export { ActionMatrix, type ActionMatrixProps, type ActionPair, type ActionCell, type ActionRow } from './components/action-matrix'
export { HubGrid, type HubGridProps, type HubItem } from './components/hub-grid'
export { FocusCard, type FocusCardAction, type FocusCardProps, type FocusCardTone } from './components/focus-card'
export { FormField, type FormFieldProps } from './components/form-field'
export { HoverCard, type HoverCardProps } from './components/hover-card'
export { InputGroup, InputGroupButton, InputGroupPills, InputGroupText, type InputGroupButtonProps, type InputGroupPart, type InputGroupPillOption, type InputGroupPillsProps, type InputGroupProps, type InputGroupTextProps } from './components/input-group'
export { DEFAULT_EXIT_HOLD_MS, ItemGroup, ItemList, ItemRow, SWIPE_ROW_THRESHOLD_PX, SwipeRow, type ItemFact, type ItemFigure, type ItemLedger, type ItemGroupProps, type ItemListProps, type ItemRowData, type ItemRowDrag, type ItemRowProps, type ItemRowSwipe, type ItemSwipeAction, type SwipeRowProps } from './components/item-list'
export { Message, ResponseFeedback, type ResponseFeedbackProps, type MessageProps, type MessageVote } from './components/message'
export { Metric, type MetricDelta, type MetricDeltaDirection, type MetricDeltaTone, type MetricProps } from './components/metric'
export { Note, type NoteProps, type NoteTone } from './components/note'
export { OverflowList, type OverflowListProps } from './components/overflow-list'
export { PermissionRequest, type PermissionDecision, type PermissionItem, type PermissionRequestProps, type PermissionScope, type PermissionStatus } from './components/permission-request'
export type { RequestField, RequestValues } from './components/request-fields'
export type { AnswerHandler, AnswerResult } from './internal/use-decision'
export { Inquiry, formatInquiryAnswer, type InquiryAnswer, type InquiryDecision, type InquiryOption, type InquiryProps } from './components/inquiry'
export { PreviewCard, type PreviewCardProps } from './components/preview-card'
export { ChainOfThought, Reasoning, ToolCall, type ChainOfThoughtProps, type ReasoningProps, type ThoughtStep, type ToolCallProps, type ToolCallStatus } from './components/reasoning'
export { SearchField, type SearchFieldProps } from './components/search-field'
export { SearchableSelect, type SearchableSelectProps } from './components/searchable-select'
export { SettingRow, type SettingRowProps } from './components/setting-row'
export { SpeedDial, type SpeedDialItem, type SpeedDialProps } from './components/speed-dial'
export { Steps, type StepItem, type StepsProps } from './components/steps'
export { Suggestions, type Suggestion, type SuggestionsProps } from './components/suggestions'
export { Toasts, type ToastAction, type ToastDetail, type ToastItem, type ToastsProps } from './components/Toasts'
export { ToolCallCard, ToolCallGroup, type ToolCallCardProps, type ToolCallCardStatus, type ToolCallGroupProps } from './components/tool-call-card'
export { InlineMarkdown, markdownHeadings, type MarkdownPlugin } from './internal/markdown'
export { MarkdownBlocks, type MarkdownBlocksProps } from './components/markdown-blocks'
export { OnThisPage, type OnThisPageItem, type OnThisPageProps } from './components/on-this-page'
export { Prose, type ProseProps } from './components/prose'

export { SaveStatus, type SaveStatusProps } from './components/save-status'
export { ModelSelector, ContextMeter, type ModelOption, type ModelSelection, type ModelSelectorProps, type ContextSegment, type ContextMeterProps } from './components/model-selector'
export { ContextPicker, SourceExcerpt, Citation, SourceList, CitedAnswer, type DocumentSource, type AnswerPart, type SourceExcerptProps, type CitationProps, type SourceListProps, type CitedAnswerProps, type ContextPickerProps } from './components/cited-answer'
export { ResponseBranches, TokenAlternatives, type ResponseBranch, type ResponseBranchesProps, type TokenChoice, type TokenPiece, type TokenAlternativesProps } from './components/response-branches'
export { DocumentSearch, type DocumentSearchProps } from './components/document-search'
export { TextDiff, type TextDiffProps } from './components/text-diff'
export { ExtractionField, type ExtractedValue, type ExtractedField, type ExtractionFieldProps } from './components/extraction-field'
export { redactText, RedactionPreview, type RedactionOptions, type RedactionPreviewProps } from './components/redaction-preview'
export { MediaHero, type MediaHeroProps } from './components/media-hero'
export { MediaCard, type MediaCardProps, MediaGrid, type MediaGridProps, MediaShelf, type MediaShelfProps, MediaStage, type MediaStageProps } from './components/media'
export { ImageCompare, type ImageCompareProps } from './components/image-compare'
export { FlipCard, type FlipCardProps } from './components/flip-card'
export { AvatarGroup, type AvatarGroupItem, type AvatarGroupProps } from './components/avatar-group'
export { ColorFan, type ColorFanCard, type ColorFanProps } from './components/color-fan'
export { ColorPicker, type ColorPickerProps } from './components/color-picker'
export {
  EMOJI_PICKER_CATEGORIES,
  EmojiPicker,
  EmojiPickerCategories,
  EmojiPickerColor,
  EmojiPickerContent,
  EmojiPickerFooter,
  EmojiPickerHeader,
  EmojiPickerList,
  EmojiPickerPanel,
  EmojiPickerPreview,
  EmojiPickerSearch,
  EmojiPickerSets,
  EmojiPickerSkinTone,
  EmojiPickerTrigger,
  EmojiPickerValue,
  applySkinTone,
  createEmojiSet,
  createIconSet,
  findPickerItem,
  getPickerItemValue,
  isPickerValue,
  normalizeEmojibaseData,
  searchPickerItems,
  stripSkinTone,
  useEmojiPicker,
  type CreateEmojiSetOptions,
  type CreateIconSetOptions,
  type EmojiCategoryId,
  type EmojiPickerCategory,
  type EmojiPickerContentProps,
  type EmojiPickerContextValue,
  type EmojiPickerI18n,
  type EmojiPickerItem,
  type EmojiPickerMode,
  type EmojiPickerPanelProps,
  type EmojiPickerProps,
  type EmojiPickerSearchFn,
  type EmojiPickerSearchProps,
  type EmojiPickerSet,
  type EmojiPickerSize,
  type EmojiPickerStatus,
  type EmojiPickerTriggerProps,
  type EmojiPickerValueProps,
  type EmojiRecentMode,
  type EmojiSkinTone,
  type EmojibaseRawEntry,
  type PickerItemKind,
  type PickerSection,
  type SearchPickerItemsOptions,
} from './components/emoji-picker'
export { AttachmentMarks, summarize, type AttachmentMarksInput, type AttachmentSummary } from './components/attachment-marks'
export { CardCarousel, carouselVisibleCards, resolveCarouselIndex, type CardCarouselLayout, type CardCarouselProps } from './components/card-carousel'
export { AudioPlayer, type AudioPlayerHandle, type AudioPlayerProps } from './components/audio-player'
export { Transcript, type TranscriptProps, type TranscriptSegment, type TranscriptSpeaker } from './components/transcript'
export { CONVERSATION_NEAR_PX, Conversation, type ConversationHandle, type ConversationProps } from './components/conversation'
export { PromptInput, type PromptInputMark, type PromptInputProps, type TextMark } from './components/prompt-input'
export { SwipePager, type SwipePagerProps } from './components/swipe-pager'
export { Tree, type TreeNode, type TreeProps } from './components/tree'
export { Lightbox, type LightboxImage, type LightboxProps } from './components/lightbox'

export * from './compat/components'
