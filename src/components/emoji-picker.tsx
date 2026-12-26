// Flexible Emoji, Sigrid Icon, and custom symbol picker inspired by ReUI's emoji-picker. Supports emojis, Sigrid's
// active `IconProvider` icon set, multi-set switching, custom workspace sets, virtualized sticky-header browsing,
// Fitzpatrick skin tones, optional icon colour swatches, recents persistence, keyboard navigation, and inline or
// popover composition.
import * as React from 'react'
import { Popover as PopoverPrimitive } from '@ark-ui/react/popover'
import { COLORS, COLOR_NAMES } from '../colors'
import { Icon, isIconName, type IconName } from '../icons'
import type { IconCategory } from '../icon-categories'
import { ChevronDown, Search } from '../internal/chrome-glyphs'
import { warnDevOnce } from '../internal/dev-warn'
import { resolveEmojiAsset, useEmojiPack, type EmojiPack } from '../internal/emoji-pack'
import { resolveFieldVariant, useFieldRow, usePickerWords } from '../internal/field-group'
import { useInteraction } from '../internal/interaction'
import { useMotionAllowed } from '../internal/motion'
import { inFloatingOverlay, inToasts } from '../internal/overlay'
import { PresentOverlayPortal } from '../internal/portal'
import { FrameTintsContext } from '../internal/frame'
import { tintAttrs, type ComponentTint } from '../internal/tint'
import { EASE_COLOURS } from '../lib/ease'
import { FIELD_HEIGHT, FIELD_HEIGHT_SM, FIELD_HOVER, FIELD_OFF_NOW, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_PRESS, PICKER_QUIET, type FieldVariant } from '../lib/field'
import { FOCUS_FIELD, FOCUS_RING_INSET, FOCUS_WITHIN_FIELD } from '../lib/focus'
import { useMergedRef } from '../lib/refs'
import { PHONE_SHEET_POSITIONER, PHONE_SHEET_SURFACE } from '../lib/rows'
import { cn } from '../lib/utils'
import { Button, QUIET_ICON } from '../primitives/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../primitives/dropdown-menu'
import { Loading, Skeleton } from '../primitives/skeleton'
import { Tooltip } from '../primitives/tooltip'
import { useLocale, useWords, type Words } from '../words'
import {
  EMOJI_PICKER_CATEGORIES,
  SKIN_TONE_PREVIEW_EMOJI,
  applySkinTone,
  createEmojiSet,
  createIconSet,
  getPickerItemValue,
  normalizeEmojibaseData,
  stripSkinTone,
  type EmojiCategoryId,
  type EmojiPickerCategory,
  type EmojiPickerItem,
  type EmojiPickerSet,
  type EmojiSkinTone,
  type EmojibaseRawEntry,
} from './emoji-picker-data'
import {
  activeSectionAtScroll,
  buildGridLayout,
  buildPickerSections,
  findPickerItem,
  isSafeImageUrl,
  nextGridIndex,
  readRecentStorage,
  readSkinToneStorage,
  recentIdsFromRecords,
  recordRecentPick,
  writeRecentStorage,
  writeSkinToneStorage,
  type EmojiRecentMode,
  type PickerGridLayout,
  type VirtualRow,
  type PickerSection,
  type RecentRecord,
} from './emoji-picker-model'

/** Preset mode for `EmojiPicker` when custom `sets` are not passed directly. */
export type EmojiPickerMode = 'emoji' | 'icon' | 'both'

/** Density/sizing preset for grid cells and glyphs. */
export type EmojiPickerSize = 'sm' | 'default' | 'lg'

/** Async dataset loading status (when `loadData` or `dataUrl` is supplied). */
export type EmojiPickerStatus = 'ready' | 'loading' | 'error'

/** Customizable UI copy for `EmojiPicker` (defaults automatically from `WordsProvider`). */
export type EmojiPickerI18n = Words['emojiPicker']

/**
 * Custom synchronous or asynchronous search ranker passed to `EmojiPicker` `search`
 * (for example, local Model2Vec embeddings, Fuse.js, or a native backend index).
 */
export type EmojiPickerSearchFn = (
  items: readonly EmojiPickerItem[],
  query: string,
  context: { readonly setId: string; readonly signal: AbortSignal },
) => readonly EmojiPickerItem[] | Promise<readonly EmojiPickerItem[]>

/** Value returned by `useEmojiPicker()`. */
export interface EmojiPickerContextValue {
  readonly id: string
  readonly listId: string
  readonly mode: EmojiPickerMode
  readonly size: EmojiPickerSize
  readonly columns: number | 'auto'
  readonly resolvedColumns: number
  readonly sets: readonly EmojiPickerSet[]
  readonly activeSet: EmojiPickerSet
  readonly setActiveSet: (setId: string) => void
  readonly allItems: readonly EmojiPickerItem[]
  readonly items: readonly EmojiPickerItem[]
  readonly sections: readonly PickerSection[]
  readonly layout: PickerGridLayout
  readonly query: string
  readonly setQuery: (query: string) => void
  readonly skinTone: EmojiSkinTone
  readonly setSkinTone: (tone: EmojiSkinTone) => void
  readonly emojiPack: EmojiPack | null
  readonly iconColor: string | null
  readonly setIconColor: (color: string | null) => void
  readonly iconColors: readonly string[] | undefined
  readonly activeIndex: number
  readonly setActiveIndex: (index: number) => void
  readonly activeItem: EmojiPickerItem | null
  readonly keyboardMode: boolean
  readonly setKeyboardMode: (on: boolean) => void
  readonly activeCategory: string | undefined
  readonly jumpToCategory: (categoryId: string) => void
  readonly value: string | null
  readonly values: readonly string[]
  readonly multiple: boolean
  readonly max: number | undefined
  readonly recent: readonly string[]
  readonly recentLimit: number
  readonly select: (item: EmojiPickerItem, options?: { shiftKey?: boolean; source?: 'pointer' | 'keyboard' | 'program' }) => void
  readonly clear: () => void
  readonly pickRandom: () => EmojiPickerItem | null
  readonly open: boolean
  readonly setOpen: (open: boolean) => void
  readonly inline: boolean
  readonly disabled: boolean
  readonly invalid: boolean
  readonly status: EmojiPickerStatus
  readonly retry: () => void
  readonly prefetch: () => void
  readonly i18n: EmojiPickerI18n
  readonly renderItem?: ((item: EmojiPickerItem, ctx: { skinTone: EmojiSkinTone; iconColor: string | null }) => React.ReactNode) | undefined
  readonly searchInputRef: React.RefObject<HTMLInputElement | null>
  readonly listRef: React.RefObject<HTMLDivElement | null>
  readonly triggerRef: React.RefObject<HTMLButtonElement | null>
  readonly setResolvedColumns: (columns: number) => void
  readonly setActiveCategoryFromScroll: (categoryId: string | undefined) => void
  readonly setPopoverConfig: (next: {
    side: 'top' | 'right' | 'bottom' | 'left'
    align: 'start' | 'center' | 'end'
    sideOffset: number
    returnFocus?: React.RefObject<HTMLElement | null> | undefined
  }) => void
  readonly announcement: string
}

const EmojiPickerContext = React.createContext<EmojiPickerContextValue | null>(null)

/** Reads the active `EmojiPicker` state and actions for composing custom headers, quick reactions, or toolbars. */
export function useEmojiPicker(): EmojiPickerContextValue {
  const ctx = React.useContext(EmojiPickerContext)
  if (!ctx) throw new Error('useEmojiPicker must be used inside <EmojiPicker>')
  return ctx
}

const REMOTE_DATA_CACHE = new Map<string, Promise<readonly EmojiPickerItem[]>>()
const SAFE_DATA_URL = /^(?:https?:\/\/|\/(?!\/))/i

function isNormalizedItems(raw: unknown): raw is readonly EmojiPickerItem[] {
  return (
    Array.isArray(raw) &&
    (raw.length === 0 || (typeof raw[0] === 'object' && raw[0] !== null && 'kind' in raw[0] && 'value' in raw[0]))
  )
}

function normalizeLoadedData(raw: readonly EmojiPickerItem[] | readonly EmojibaseRawEntry[]): readonly EmojiPickerItem[] {
  if (!Array.isArray(raw)) {
    throw new TypeError('EmojiPicker data must be an array of items or emojibase entries.')
  }
  if (isNormalizedItems(raw)) return raw
  return normalizeEmojibaseData(raw)
}

function fetchDataUrl(url: string): Promise<readonly EmojiPickerItem[]> {
  if (!SAFE_DATA_URL.test(url.trim())) {
    return Promise.reject(new Error('EmojiPicker dataUrl must be an http(s) or relative path URL.'))
  }
  const existing = REMOTE_DATA_CACHE.get(url)
  if (existing) return existing
  const pending = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.json() as Promise<readonly EmojiPickerItem[] | readonly EmojibaseRawEntry[]>
    })
    .then(normalizeLoadedData)
    .catch((err) => {
      REMOTE_DATA_CACHE.delete(url)
      throw err
    })
  REMOTE_DATA_CACHE.set(url, pending)
  return pending
}

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia('(pointer: coarse)').matches
  } catch {
    return false
  }
}

function rowHeightFor(size: EmojiPickerSize, coarse: boolean): number {
  if (coarse) return 40
  if (size === 'sm') return 28
  if (size === 'lg') return 40
  return 32
}

const HEADER_HEIGHT_PX = 28

function scrollPickerRowIntoView(
  container: HTMLDivElement | null,
  rows: readonly VirtualRow[],
  flatIndex: number,
  size: EmojiPickerSize,
): void {
  if (!container) return
  const targetRow = rows.find(
    (row) => flatIndex >= row.items[0]!.flatIndex && flatIndex <= row.items[row.items.length - 1]!.flatIndex,
  )
  if (!targetRow) return
  const cellH = rowHeightFor(size, isCoarsePointer())
  const topLimit = container.scrollTop + HEADER_HEIGHT_PX
  const bottomLimit = container.scrollTop + container.clientHeight
  if (targetRow.top < topLimit) {
    container.scrollTo({ top: Math.max(0, targetRow.top - HEADER_HEIGHT_PX) })
  } else if (targetRow.top + cellH > bottomLimit) {
    container.scrollTo({ top: targetRow.top + cellH - container.clientHeight })
  }
}

function SafeCustomImage({
  src,
  alt,
  label,
  decorative,
  className,
}: {
  readonly src: string
  readonly alt: string
  readonly label: string
  readonly decorative: boolean
  readonly className: string
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  if (failedSrc === src) {
    const initial = label.trim().slice(0, 2).toUpperCase() || '?'
    return (
      <span
        data-slot="emoji-picker-custom-fallback"
        aria-hidden={decorative ? 'true' : undefined}
        className="inline-flex size-5 items-center justify-center rounded-sm bg-ink/8 font-mono text-2xs font-medium text-ink-soft"
      >
        {initial}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt={decorative ? '' : alt}
      aria-hidden={decorative ? 'true' : undefined}
      decoding="async"
      draggable={false}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  )
}
const DEFAULT_RECENT_KEY = 'sigrid-emoji-picker-recent'
const DEFAULT_SKIN_KEY = 'sigrid-emoji-picker-skin-tone'
const SKIN_TONES: readonly EmojiSkinTone[] = [0, 1, 2, 3, 4, 5]

/** Props of `EmojiPicker` root provider and default popover/inline widget. */
export interface EmojiPickerProps {
  /** Built-in set configuration when `sets` is omitted: `'emoji'`, `'icon'`, or `'both'`. Default `'emoji'`. */
  readonly mode?: EmojiPickerMode | undefined
  /** Custom collection of sets (emojis, Sigrid icons, or custom symbols). Overrides `mode` when provided. */
  readonly sets?: readonly EmojiPickerSet[] | undefined
  /** Controlled active set id when multiple sets exist. */
  readonly activeSet?: string | undefined
  /** Initial active set id when uncontrolled. */
  readonly defaultActiveSet?: string | undefined
  /** Called when the active set changes. */
  readonly onActiveSetChange?: ((setId: string) => void) | undefined
  /** Controlled selected value (emoji string, Sigrid `IconName`, or custom value). Pass `null` for insert-only pickers. */
  readonly value?: string | null | undefined
  /** Initial selected value when uncontrolled. */
  readonly defaultValue?: string | null | undefined
  /** Called when the single selected value changes or clears. */
  readonly onValueChange?: ((value: string | null, item: EmojiPickerItem | null) => void) | undefined
  /** Enable multi-selection toggle behaviour. */
  readonly multiple?: boolean | undefined
  /** Controlled selected values when `multiple` is `true`. */
  readonly values?: readonly string[] | undefined
  /** Initial selected values when `multiple` is `true` and uncontrolled. */
  readonly defaultValues?: readonly string[] | undefined
  /** Called when multi-selection values change or clear (`item` is `null` on `clear()`). */
  readonly onValuesChange?: ((values: string[], item: EmojiPickerItem | null) => void) | undefined
  /** Maximum number of selections in `multiple` mode. */
  readonly max?: number | undefined
  /** Fires on every item pick, even in insert-only mode (`value={null}`). */
  readonly onItemSelect?: ((item: EmojiPickerItem, meta: { shiftKey: boolean }) => void) | undefined
  /** Close popover automatically on pick (Shift+Click / Shift+Enter still keeps open). Default `!multiple`. */
  readonly closeOnSelect?: boolean | undefined
  /** Render the picker panel inline instead of a trigger + popover when no custom children are provided. */
  readonly inline?: boolean | undefined
  /** Controlled popover open state. */
  readonly open?: boolean | undefined
  /** Initial popover open state when uncontrolled. */
  readonly defaultOpen?: boolean | undefined
  /** Called when popover opens or closes. */
  readonly onOpenChange?: ((open: boolean) => void) | undefined
  /** Controlled search query. */
  readonly query?: string | undefined
  /** Initial search query when uncontrolled. */
  readonly defaultQuery?: string | undefined
  /** Called when search query changes. */
  readonly onQueryChange?: ((query: string) => void) | undefined
  /** When `true` in multi-set mode, search queries match items across all sets at once. Default `false`. */
  readonly searchAllSets?: boolean | undefined
  /**
   * Optional custom search ranker overriding the built-in bilingual semantic search.
   * Supports both synchronous arrays and Promises (auto-aborted on new input; built-in results stay visible
   * immediately while an async ranker resolves or if it rejects).
   */
  readonly search?: EmojiPickerSearchFn | undefined
  /** Restrict built-in emoji categories to this ordered subset. */
  readonly categories?: readonly EmojiCategoryId[] | undefined
  /** Restrict built-in Sigrid icon categories to this ordered subset. */
  readonly iconCategories?: readonly IconCategory[] | undefined
  /** Restrict built-in Sigrid icon set to specific `IconName` values. */
  readonly iconNames?: readonly IconName[] | undefined
  /** Hide built-in emojis newer than this Unicode version (e.g. `14`). */
  readonly emojiVersion?: number | undefined
  /** Filter predicate applied to built-in and custom items. */
  readonly filter?: ((item: EmojiPickerItem) => boolean) | undefined
  /** Extra custom items (such as workspace emojis or custom symbols) prepended into the first set. */
  readonly customItems?: readonly EmojiPickerItem[] | undefined
  /** Extra custom categories placed ahead of standard categories in the first set. */
  readonly customCategories?: readonly EmojiPickerCategory[] | undefined
  /** Optional custom or emojibase-normalized dataset replacing the built-in emoji list. */
  readonly data?: readonly EmojiPickerItem[] | undefined
  /** Optional async loader returning normalized items or emojibase JSON (prefetched on trigger hover/focus). */
  readonly loadData?: (() => Promise<readonly EmojiPickerItem[] | readonly EmojibaseRawEntry[]>) | undefined
  /** Optional URL to an emojibase-data JSON file (cached per URL; prefetched on trigger hover/focus). */
  readonly dataUrl?: string | undefined
  /** Ranking mode for the recent section: `'frequent'` (default) or `'recent'`. */
  readonly recentMode?: EmojiRecentMode | undefined
  /** Maximum recent items shown (`0` hides recents). Default `16`. */
  readonly recentLimit?: number | undefined
  /** Controlled recent item ids. */
  readonly recent?: readonly string[] | undefined
  /** Initial recent item ids when uncontrolled. */
  readonly defaultRecent?: readonly string[] | undefined
  /** Called when recent ids update. */
  readonly onRecentChange?: ((ids: string[]) => void) | undefined
  /** `localStorage` key for persisting recents (`null` disables persistence). Default `'sigrid-emoji-picker-recent'`. */
  readonly recentStorageKey?: string | null | undefined
  /** Controlled Fitzpatrick skin tone (`0`–`5`). */
  readonly skinTone?: EmojiSkinTone | undefined
  /** Initial Fitzpatrick skin tone when uncontrolled. */
  readonly defaultSkinTone?: EmojiSkinTone | undefined
  /** Called when Fitzpatrick skin tone changes. */
  readonly onSkinToneChange?: ((tone: EmojiSkinTone) => void) | undefined
  /** `localStorage` key for persisting skin tone (`null` disables persistence). Default `'sigrid-emoji-picker-skin-tone'`. */
  readonly skinToneStorageKey?: string | null | undefined
  /** Optional offline `EmojiPack` overriding `EmojiProvider` (`null` forces native system emojis). */
  readonly emojiPack?: EmojiPack | null | undefined
  /** Optional swatch palette (`#rrggbb`) enabling an icon/monochrome-emoji colour picker in the footer. */
  readonly iconColors?: readonly string[] | undefined
  /** Controlled icon tint colour (`#rrggbb` or `null` for default ink). */
  readonly iconColor?: string | null | undefined
  /** Initial icon tint colour when uncontrolled. */
  readonly defaultIconColor?: string | null | undefined
  /** Called when icon tint colour changes. */
  readonly onIconColorChange?: ((color: string | null) => void) | undefined
  /** Grid cell sizing preset (`'sm'`, `'default'`, `'lg'`). */
  readonly size?: EmojiPickerSize | undefined
  /** Fixed column count or `'auto'` to fill container width. Default `8`. */
  readonly columns?: number | 'auto' | undefined
  /** Trigger field weight when using the default trigger (`'outline'`, `'soft'`, `'quiet'`). */
  readonly variant?: FieldVariant | undefined
  /** Trigger height when using the default trigger (`'sm'` or `'default'`). */
  readonly triggerSize?: 'sm' | 'default' | undefined
  /** Placeholder text shown on the default trigger before a value is chosen. */
  readonly placeholder?: string | undefined
  /** Custom cell glyph renderer overriding default emoji/icon/image rendering. */
  readonly renderItem?: ((item: EmojiPickerItem, ctx: { skinTone: EmojiSkinTone; iconColor: string | null }) => React.ReactNode) | undefined
  /** Partial copy overrides merged over `WordsProvider`'s `emojiPicker` words. */
  readonly i18n?: Partial<EmojiPickerI18n> | undefined
  /** Native form input name for submitting the selected value. */
  readonly name?: string | undefined
  /** Mark the hidden form input as required. */
  readonly required?: boolean | undefined
  /** Disable the picker trigger and interactions. */
  readonly disabled?: boolean | undefined
  /** Mark the picker invalid (`aria-invalid`). */
  readonly invalid?: boolean | undefined
  /** Enable popup entrance animation (inherits `MotionProvider` when omitted). */
  readonly animated?: boolean | undefined
  readonly id?: string | undefined
  readonly 'aria-label'?: string | undefined
  readonly 'aria-labelledby'?: string | undefined
  readonly 'aria-describedby'?: string | undefined
  readonly className?: string | undefined
  readonly children?: React.ReactNode
}

/** Renders an emoji, Sigrid semantic `Icon`, or custom item inline at surrounding typography size. */
export interface EmojiPickerValueProps extends Omit<React.ComponentProps<'span'>, 'color'> {
  /** Selected string value (emoji, `IconName`, or custom item value). */
  readonly value?: string | null | undefined
  /** Optional full `EmojiPickerItem` if already resolved. */
  readonly item?: EmojiPickerItem | null | undefined
  /** Optional tint colour (`#rrggbb`) applied when rendering a Sigrid icon or tintable monochrome emoji pack. */
  readonly color?: string | null | undefined
  /** Optional offline `EmojiPack` overriding `EmojiProvider` (`null` forces native system emojis). */
  readonly emojiPack?: EmojiPack | null | undefined
  /** Fallback node rendered when `value` is empty. */
  readonly fallback?: React.ReactNode | undefined
  /** Optional icon pixel class (defaults to `size-[1.15em]`). */
  readonly iconClassName?: string | undefined
}

function escapeCssUrl(url: string): string {
  return url.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, '')
}

function renderEmojiVisual(
  glyph: string,
  pack: EmojiPack | null,
  tintColor: string | null,
  slot: 'cell' | 'inline',
): React.ReactNode {
  const asset = resolveEmojiAsset(pack, glyph)
  if (asset && pack) {
    if (pack.format === 'svg-monochrome') {
      return (
        <span
          data-slot="emoji-picker-mask"
          data-emoji-pack={pack.id}
          aria-hidden="true"
          style={
            {
              '--sigrid-emoji-mask': `url("${escapeCssUrl(asset)}")`,
              ...(tintColor ? { '--emoji-picker-tint': tintColor } : {}),
            } as React.CSSProperties
          }
        />
      )
    }
    return (
      <img
        data-slot="emoji-picker-asset"
        data-emoji-pack={pack.id}
        src={asset}
        alt=""
        aria-hidden="true"
        decoding="async"
        draggable={false}
      />
    )
  }
  return (
    <span
      data-slot={slot === 'cell' ? 'emoji-picker-glyph' : 'emoji-picker-value-emoji'}
      aria-hidden={slot === 'cell' ? 'true' : undefined}
    >
      {glyph}
    </span>
  )
}

function EmojiPickerValue({
  value,
  item: itemProp,
  color,
  emojiPack: emojiPackProp,
  fallback = null,
  iconClassName,
  className,
  style,
  ...props
}: EmojiPickerValueProps) {
  const ctx = React.useContext(EmojiPickerContext)
  const inheritedPack = useEmojiPack()
  const resolvedPack = emojiPackProp !== undefined ? emojiPackProp : ctx ? ctx.emojiPack : inheritedPack
  const resolvedItem = React.useMemo(() => {
    if (itemProp) return itemProp
    if (!value || !ctx) return undefined
    return findPickerItem(ctx.allItems, value)
  }, [itemProp, value, ctx])

  const effectiveColor = color !== undefined ? color : ctx?.iconColor ?? null

  if (resolvedItem?.kind === 'custom') {
    if (resolvedItem.render) {
      return (
        <span data-slot="emoji-picker-value" className={cn('inline-flex shrink-0 items-center justify-center', className)} style={style} {...props}>
          {resolvedItem.render()}
        </span>
      )
    }
    if (isSafeImageUrl(resolvedItem.src)) {
      return (
        <span data-slot="emoji-picker-value" className={cn('inline-flex shrink-0 items-center justify-center', className)} style={style} {...props}>
          <SafeCustomImage
            src={resolvedItem.src}
            alt={resolvedItem.label}
            label={resolvedItem.label}
            decorative={false}
            className={cn('size-[1.15em] object-contain', iconClassName)}
          />
        </span>
      )
    }
  }

  const iconName = resolvedItem?.kind === 'icon' ? resolvedItem.iconName : value && isIconName(value) ? value : undefined
  if (iconName) {
    return (
      <span
        data-slot="emoji-picker-value"
        data-kind="icon"
        data-emoji-tinted={effectiveColor ? '' : undefined}
        className={cn('inline-flex shrink-0 items-center justify-center', className)}
        style={effectiveColor ? ({ '--emoji-picker-tint': effectiveColor, ...style } as React.CSSProperties) : style}
        {...props}
      >
        <Icon name={iconName} className={cn('size-[1.15em]', iconClassName)} />
      </span>
    )
  }

  const glyph = resolvedItem ? getPickerItemValue(resolvedItem, ctx?.skinTone ?? 0) : value
  if (!glyph) {
    return fallback ? <span data-slot="emoji-picker-value" className={cn('inline-flex shrink-0 items-center justify-center', className)} {...props}>{fallback}</span> : null
  }
  return (
    <span
      data-slot="emoji-picker-value"
      data-kind="emoji"
      className={cn('inline-flex shrink-0 items-center justify-center', className)}
      style={style}
      {...props}
    >
      {renderEmojiVisual(glyph, resolvedPack, resolvedPack?.tintable ? effectiveColor : null, 'inline')}
    </span>
  )
}

function renderCellGlyph(
  item: EmojiPickerItem,
  skinTone: EmojiSkinTone,
  iconColor: string | null,
  emojiPack: EmojiPack | null,
  renderItem?: EmojiPickerProps['renderItem'],
): React.ReactNode {
  if (renderItem) return renderItem(item, { skinTone, iconColor })
  if (item.kind === 'custom') {
    if (item.render) return item.render()
    if (isSafeImageUrl(item.src)) {
      return (
        <SafeCustomImage
          src={item.src}
          alt={item.label}
          label={item.label}
          decorative
          className="size-5 object-contain"
        />
      )
    }
  }
  if (item.kind === 'icon' && item.iconName) {
    return (
      <span
        data-emoji-tinted={iconColor ? '' : undefined}
        className="inline-flex items-center justify-center"
        style={iconColor ? ({ '--emoji-picker-tint': iconColor } as React.CSSProperties) : undefined}
      >
        <Icon name={item.iconName} className="size-5" />
      </span>
    )
  }
  return renderEmojiVisual(
    getPickerItemValue(item, skinTone),
    emojiPack,
    emojiPack?.tintable ? iconColor : null,
    'cell',
  )
}

/** Root provider coordinating state, sets, recents, skin tones, async data, and optional popover. */
function EmojiPicker({
  mode = 'emoji',
  sets: setsProp,
  activeSet: activeSetProp,
  defaultActiveSet,
  onActiveSetChange,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  multiple = false,
  values: valuesProp,
  defaultValues = [],
  onValuesChange,
  max: maxProp,
  onItemSelect,
  closeOnSelect,
  inline = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  searchAllSets = false,
  search,
  categories,
  iconCategories,
  iconNames,
  emojiVersion,
  filter,
  customItems,
  customCategories,
  data,
  loadData,
  dataUrl,
  recentMode = 'frequent',
  recentLimit: recentLimitProp = 16,
  recent: recentProp,
  defaultRecent,
  onRecentChange,
  recentStorageKey = DEFAULT_RECENT_KEY,
  skinTone: skinToneProp,
  defaultSkinTone = 0,
  onSkinToneChange,
  skinToneStorageKey = DEFAULT_SKIN_KEY,
  emojiPack: emojiPackProp,
  iconColors,
  iconColor: iconColorProp,
  defaultIconColor = null,
  onIconColorChange,
  size = 'default',
  columns: columnsProp = 8,
  variant,
  triggerSize = 'default',
  placeholder,
  renderItem,
  i18n: i18nOverride,
  name,
  required = false,
  disabled = false,
  invalid = false,
  animated,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  className,
  children,
}: EmojiPickerProps) {
  const words = useWords()
  const locale = useLocale()
  const interaction = useInteraction()
  const inheritedEmojiPack = useEmojiPack()
  const resolvedEmojiPack = emojiPackProp !== undefined ? emojiPackProp : inheritedEmojiPack
  const generatedId = React.useId()
  const rootId = id ?? generatedId
  const listId = `${rootId}-list`
  const triggerId = `${rootId}-trigger`

  const i18n = React.useMemo<EmojiPickerI18n>(
    () => ({
      ...words.emojiPicker,
      ...i18nOverride,
      categories: {
        ...words.emojiPicker.categories,
        ...i18nOverride?.categories,
      },
    }),
    [words.emojiPicker, i18nOverride],
  )

  const [asyncItems, setAsyncItems] = React.useState<readonly EmojiPickerItem[] | null>(null)
  const [status, setStatus] = React.useState<EmojiPickerStatus>(loadData || dataUrl ? 'loading' : 'ready')
  const [loadAttempt, setLoadAttempt] = React.useState(0)
  const [shouldLoad, setShouldLoad] = React.useState(inline || openProp === true || defaultOpen)

  const prefetch = React.useCallback(() => {
    if (loadData || dataUrl) setShouldLoad(true)
  }, [loadData, dataUrl])

  const retry = React.useCallback(() => {
    setStatus('loading')
    setShouldLoad(true)
    setLoadAttempt((n) => n + 1)
  }, [])

  React.useEffect(() => {
    if (!loadData && !dataUrl) {
      setAsyncItems(null)
      setStatus('ready')
      return
    }
    if (!shouldLoad) return
    let active = true
    setStatus('loading')
    const promise = loadData
      ? Promise.resolve().then(() => loadData()).then(normalizeLoadedData)
      : fetchDataUrl(dataUrl!)
    promise.then(
      (loaded) => {
        if (!active) return
        setAsyncItems(loaded)
        setStatus('ready')
      },
      () => {
        if (!active) return
        setStatus('error')
      },
    )
    return () => {
      active = false
    }
  }, [loadData, dataUrl, shouldLoad, loadAttempt])

  const resolvedEmojiData = asyncItems ?? data

  const builtSets = React.useMemo<readonly EmojiPickerSet[]>(() => {
    if (setsProp && setsProp.length > 0) return setsProp
    const emojiSet = () =>
      createEmojiSet({
        id: 'emoji',
        label: i18n.emojiSet,
        icon: 'smile',
        items: resolvedEmojiData,
        categories,
        categoryLabels: i18n.categories,
        emojiVersion,
        filter,
        customItems,
        customCategories,
        searchPlaceholder: i18n.searchEmoji,
        emptyPreview: i18n.pickPromptEmoji,
      })
    const iconSet = () =>
      createIconSet({
        id: 'icon',
        label: i18n.iconSet,
        icon: 'changeIcon',
        names: iconNames,
        categories: iconCategories,
        locale,
        filter,
        customItems: mode === 'icon' ? customItems : undefined,
        customCategories: mode === 'icon' ? customCategories : undefined,
        searchPlaceholder: i18n.searchIcon,
        emptyPreview: i18n.pickPromptIcon,
      })
    if (mode === 'icon') return [iconSet()]
    if (mode === 'both') return [emojiSet(), iconSet()]
    return [emojiSet()]
  }, [
    setsProp,
    mode,
    i18n.emojiSet,
    i18n.iconSet,
    i18n.categories,
    i18n.searchEmoji,
    i18n.searchIcon,
    i18n.pickPromptEmoji,
    i18n.pickPromptIcon,
    resolvedEmojiData,
    categories,
    iconNames,
    iconCategories,
    locale,
    emojiVersion,
    filter,
    customItems,
    customCategories,
  ])

  const [innerSetId, setInnerSetId] = React.useState<string>(() => defaultActiveSet ?? builtSets[0]?.id ?? 'emoji')
  const rawSetId = activeSetProp ?? innerSetId
  const activeSet = React.useMemo(
    () => builtSets.find((s) => s.id === rawSetId) ?? builtSets[0]!,
    [builtSets, rawSetId],
  )

  const [innerOpen, setInnerOpen] = React.useState(defaultOpen)
  const open = inline ? true : (openProp ?? innerOpen) && !disabled

  React.useEffect(() => {
    if (open && (loadData || dataUrl)) setShouldLoad(true)
  }, [open, loadData, dataUrl])

  const [innerQuery, setInnerQuery] = React.useState(defaultQuery)
  const query = queryProp ?? innerQuery

  const [innerValue, setInnerValue] = React.useState<string | null>(defaultValue)
  const value = valueProp !== undefined ? valueProp : innerValue

  const [innerValues, setInnerValues] = React.useState<readonly string[]>(defaultValues)
  const values = valuesProp ?? innerValues

  const columns: number | 'auto' =
    columnsProp === 'auto' ? 'auto' : Number.isFinite(columnsProp) ? Math.max(1, Math.floor(columnsProp)) : 8
  const recentLimit = Number.isFinite(recentLimitProp) ? Math.max(0, Math.floor(recentLimitProp)) : 0
  const max = maxProp !== undefined && Number.isFinite(maxProp) ? Math.max(0, Math.floor(maxProp)) : undefined

  const [innerSkinTone, setInnerSkinTone] = React.useState<EmojiSkinTone>(defaultSkinTone)
  const rawSkinTone = skinToneProp ?? innerSkinTone
  const skinTone: EmojiSkinTone =
    Number.isInteger(rawSkinTone) && rawSkinTone >= 0 && rawSkinTone <= 5 ? rawSkinTone : 0

  const [innerIconColor, setInnerIconColor] = React.useState<string | null>(defaultIconColor)
  const iconColor = iconColorProp !== undefined ? iconColorProp : innerIconColor

  const [recentRecords, setRecentRecords] = React.useState<readonly RecentRecord[]>(() =>
    defaultRecent ? defaultRecent.map((rid, idx) => ({ id: rid, count: 1, lastUsed: defaultRecent.length - idx })) : [],
  )

  // Client-only hydration-safe load & cross-tab sync for persisted recents and skin tone.
  React.useEffect(() => {
    if (recentProp === undefined && recentStorageKey) {
      const stored = readRecentStorage(recentStorageKey)
      if (stored.length > 0) setRecentRecords(stored)
    }
    if (skinToneProp === undefined && skinToneStorageKey) {
      setInnerSkinTone(readSkinToneStorage(skinToneStorageKey))
    }
    const onStorage = (event: StorageEvent) => {
      if (recentProp === undefined && recentStorageKey && event.key === recentStorageKey) {
        setRecentRecords(readRecentStorage(recentStorageKey))
      }
      if (skinToneProp === undefined && skinToneStorageKey && event.key === skinToneStorageKey) {
        setInnerSkinTone(readSkinToneStorage(skinToneStorageKey))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [recentProp, recentStorageKey, skinToneProp, skinToneStorageKey])

  const recent = React.useMemo(
    () => (recentProp !== undefined ? recentProp : recentIdsFromRecords(recentRecords, recentMode)),
    [recentProp, recentRecords, recentMode],
  )

  const allItems = React.useMemo(() => builtSets.flatMap((set) => set.items), [builtSets])
  const searchPool = React.useMemo(
    () => (searchAllSets && builtSets.length > 1 ? allItems : activeSet.items),
    [searchAllSets, builtSets.length, allItems, activeSet.items],
  )

  const [customSearch, setCustomSearch] = React.useState<{
    readonly pool: readonly EmojiPickerItem[]
    readonly setId: string
    readonly query: string
    readonly items: readonly EmojiPickerItem[]
  } | null>(null)

  React.useLayoutEffect(() => {
    if (!search || query.trim() === '') {
      setCustomSearch(null)
      return
    }
    const controller = new AbortController()
    let result: readonly EmojiPickerItem[] | Promise<readonly EmojiPickerItem[]>
    try {
      result = search(searchPool, query, { setId: activeSet.id, signal: controller.signal })
    } catch (err) {
      warnDevOnce('emoji-picker-search-throw', 'Sigrid EmojiPicker: custom search threw; falling back to built-in search.', err)
      setCustomSearch(null)
      return
    }
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      Promise.resolve(result).then(
        (resolved) => {
          if (!controller.signal.aborted && Array.isArray(resolved)) {
            setCustomSearch({ pool: searchPool, setId: activeSet.id, query, items: resolved })
          }
        },
        (err) => {
          if (!controller.signal.aborted) {
            warnDevOnce('emoji-picker-search-reject', 'Sigrid EmojiPicker: async search rejected; falling back to built-in search.', err)
            setCustomSearch(null)
          }
        },
      )
    } else if (Array.isArray(result)) {
      setCustomSearch({ pool: searchPool, setId: activeSet.id, query, items: result })
    } else {
      setCustomSearch(null)
    }
    return () => controller.abort()
  }, [search, searchPool, activeSet.id, query])

  const customMatches =
    customSearch &&
    customSearch.pool === searchPool &&
    customSearch.setId === activeSet.id &&
    customSearch.query === query
      ? customSearch.items
      : null

  const sections = React.useMemo(
    () =>
      buildPickerSections({
        items: query.trim() !== '' ? searchPool : activeSet.items,
        categories: activeSet.categories,
        query,
        recentIds: recent,
        recentLimit,
        recentLabel: i18n.recent,
        resultsLabel: i18n.results,
        precomputedMatches: customMatches,
      }),
    [searchPool, activeSet.items, activeSet.categories, query, recent, recentLimit, i18n.recent, i18n.results, customMatches],
  )

  const [measuredCols, setMeasuredCols] = React.useState<number>(typeof columns === 'number' ? Math.max(1, columns) : 8)
  const resolvedColumns = columns === 'auto' ? measuredCols : Math.max(1, Math.min(columns, measuredCols))
  const [popoverConfig, setPopoverConfigState] = React.useState<{
    side: 'top' | 'right' | 'bottom' | 'left'
    align: 'start' | 'center' | 'end'
    sideOffset: number
    returnFocus?: React.RefObject<HTMLElement | null> | undefined
  }>({ side: 'bottom', align: 'start', sideOffset: 6 })
  const setPopoverConfig = React.useCallback(
    (next: {
      side: 'top' | 'right' | 'bottom' | 'left'
      align: 'start' | 'center' | 'end'
      sideOffset: number
      returnFocus?: React.RefObject<HTMLElement | null> | undefined
    }) => {
      setPopoverConfigState((prev) =>
        prev.side === next.side &&
        prev.align === next.align &&
        prev.sideOffset === next.sideOffset &&
        prev.returnFocus === next.returnFocus
          ? prev
          : next,
      )
    },
    [],
  )
  const [coarse, setCoarse] = React.useState(false)
  React.useEffect(() => {
    setCoarse(isCoarsePointer())
  }, [])
  const rowHeight = rowHeightFor(size, coarse)

  const layout = React.useMemo(
    () => buildGridLayout(sections, resolvedColumns, HEADER_HEIGHT_PX, rowHeight),
    [sections, resolvedColumns, rowHeight],
  )

  const [activeIndex, setActiveIndex] = React.useState<number>(-1)
  const [keyboardMode, setKeyboardMode] = React.useState(false)
  const [activeCategory, setActiveCategory] = React.useState<string | undefined>(() => sections[0]?.id)
  const [announcement, setAnnouncement] = React.useState('')

  const searchInputRef = React.useRef<HTMLInputElement | null>(null)
  const listRef = React.useRef<HTMLDivElement | null>(null)
  const triggerRef = React.useRef<HTMLButtonElement | null>(null)
  const pendingCategoryJumpRef = React.useRef<string | null>(null)

  React.useLayoutEffect(() => {
    const pendingId = pendingCategoryJumpRef.current
    if (!pendingId || query.trim() !== '') return
    const target = layout.sections.find((sec) => sec.id === pendingId)
    if (target) {
      pendingCategoryJumpRef.current = null
      setActiveCategory(pendingId)
      listRef.current?.scrollTo({ top: target.top, behavior: 'auto' })
    }
  }, [layout.sections, query])

  React.useEffect(() => {
    setActiveCategory((prev) => (prev && sections.some((s) => s.id === prev) ? prev : sections[0]?.id))
  }, [sections])

  const resultsCountRef = React.useRef(i18n.resultsCount)
  resultsCountRef.current = i18n.resultsCount

  React.useEffect(() => {
    if (query.trim() === '') return
    setActiveIndex(layout.flatItems.length > 0 ? 0 : -1)
    setAnnouncement(resultsCountRef.current(layout.flatItems.length))
    listRef.current?.scrollTo({ top: 0 })
  }, [query, layout.flatItems.length, customMatches])

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (inline) return
      if (next && disabled) return
      if (next) prefetch()
      if (openProp === undefined) setInnerOpen(next)
      onOpenChange?.(next)
      if (!next) {
        setKeyboardMode(false)
        setActiveIndex(-1)
        if (queryProp === undefined) setInnerQuery('')
      }
    },
    [inline, disabled, prefetch, openProp, onOpenChange, queryProp],
  )

  const setQuery = React.useCallback(
    (next: string) => {
      if (queryProp === undefined) setInnerQuery(next)
      onQueryChange?.(next)
    },
    [queryProp, onQueryChange],
  )

  const setActiveSet = React.useCallback(
    (nextId: string) => {
      if (!builtSets.some((s) => s.id === nextId)) return
      if (activeSetProp === undefined) setInnerSetId(nextId)
      onActiveSetChange?.(nextId)
      setActiveIndex(-1)
      setKeyboardMode(false)
      listRef.current?.scrollTo({ top: 0 })
      interaction.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: nextId })
    },
    [builtSets, activeSetProp, onActiveSetChange, interaction],
  )

  const setSkinTone = React.useCallback(
    (next: EmojiSkinTone) => {
      if (skinToneProp === undefined) setInnerSkinTone(next)
      writeSkinToneStorage(skinToneStorageKey, next)
      onSkinToneChange?.(next)
      interaction.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: i18n.skinTones[next] ?? i18n.skinTones[0] })
    },
    [skinToneProp, skinToneStorageKey, onSkinToneChange, interaction, i18n.skinTones],
  )

  const setIconColor = React.useCallback(
    (next: string | null) => {
      if (iconColorProp === undefined) setInnerIconColor(next)
      onIconColorChange?.(next)
      interaction.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: next ?? i18n.iconColorDefault })
    },
    [iconColorProp, onIconColorChange, interaction, i18n.iconColorDefault],
  )

  const jumpToCategory = React.useCallback(
    (categoryId: string) => {
      if (query.trim() !== '') {
        pendingCategoryJumpRef.current = categoryId
        setQuery('')
        setActiveCategory(categoryId)
        interaction.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: categoryId })
        return
      }
      pendingCategoryJumpRef.current = null
      setActiveCategory(categoryId)
      const target = layout.sections.find((sec) => sec.id === categoryId)
      if (target && listRef.current) {
        listRef.current.scrollTo({ top: target.top, behavior: 'auto' })
      }
      interaction.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: categoryId })
    },
    [query, setQuery, layout.sections, interaction],
  )

  const select = React.useCallback(
    (item: EmojiPickerItem, options?: { shiftKey?: boolean; source?: 'pointer' | 'keyboard' | 'program' }) => {
      if (disabled || item.disabled) return
      const resolvedVal = getPickerItemValue(item, skinTone)
      const emittedItem: EmojiPickerItem = resolvedVal === item.value ? item : { ...item, value: resolvedVal }

      if (multiple) {
        const baseEmoji = item.kind === 'emoji' ? stripSkinTone(item.value) : null
        const matchesItem = (v: string) =>
          v === resolvedVal ||
          v === item.value ||
          v === item.id ||
          (baseEmoji !== null && stripSkinTone(v) === baseEmoji)
        const exists = values.some(matchesItem)
        if (!exists && max !== undefined && values.length >= max) return
        const nextValues = exists ? values.filter((v) => !matchesItem(v)) : [...values, resolvedVal]
        if (valuesProp === undefined) setInnerValues(nextValues)
        onValuesChange?.(nextValues, emittedItem)
      } else {
        if (valueProp === undefined) setInnerValue(resolvedVal)
        onValueChange?.(resolvedVal, emittedItem)
      }

      if (recentProp !== undefined) {
        const nextControlledRecent = [item.id, ...recentProp.filter((id) => id !== item.id)].slice(
          0,
          Math.max(32, recentLimit),
        )
        onRecentChange?.(nextControlledRecent)
      } else {
        const nextRecords = recordRecentPick(recentRecords, item.id, recentMode)
        setRecentRecords(nextRecords)
        writeRecentStorage(recentStorageKey, nextRecords)
        onRecentChange?.(recentIdsFromRecords(nextRecords, recentMode))
      }

      onItemSelect?.(emittedItem, { shiftKey: Boolean(options?.shiftKey) })
      interaction.emit({
        kind: 'commit',
        source: options?.source ?? 'pointer',
        tone: 'commit',
        label: emittedItem.label,
      })

      const shouldClose = !inline && (closeOnSelect ?? !multiple) && !options?.shiftKey
      if (shouldClose) {
        setOpen(false)
      } else {
        setAnnouncement(i18n.selectedAnnouncement(emittedItem.label))
      }
    },
    [
      disabled,
      skinTone,
      multiple,
      values,
      max,
      valuesProp,
      onValuesChange,
      valueProp,
      onValueChange,
      recentRecords,
      recentMode,
      recentProp,
      recentLimit,
      recentStorageKey,
      onRecentChange,
      onItemSelect,
      interaction,
      inline,
      closeOnSelect,
      setOpen,
      i18n,
    ],
  )

  const clear = React.useCallback(() => {
    if (disabled) return
    if (multiple) {
      if (valuesProp === undefined) setInnerValues([])
      onValuesChange?.([], null)
    } else {
      if (valueProp === undefined) setInnerValue(null)
      onValueChange?.(null, null)
    }
    interaction.emit({ kind: 'commit', source: 'pointer', tone: 'delete', label: i18n.clearSearch })
  }, [disabled, multiple, valuesProp, onValuesChange, valueProp, onValueChange, interaction, i18n.clearSearch])

  const pickRandom = React.useCallback((): EmojiPickerItem | null => {
    const candidates = activeSet.items.filter((item) => !item.disabled)
    if (candidates.length === 0) return null
    const chosen = candidates[Math.floor(Math.random() * candidates.length)]!
    select(chosen, { source: 'program' })
    return chosen
  }, [activeSet.items, select])

  const activeItem = activeIndex >= 0 && activeIndex < layout.flatItems.length ? layout.flatItems[activeIndex]! : null

  const ctx = React.useMemo<EmojiPickerContextValue>(
    () => ({
      id: rootId,
      listId,
      mode,
      size,
      columns,
      resolvedColumns,
      sets: builtSets,
      activeSet,
      setActiveSet,
      allItems,
      items: activeSet.items,
      sections,
      layout,
      query,
      setQuery,
      skinTone,
      setSkinTone,
      emojiPack: resolvedEmojiPack,
      iconColor,
      setIconColor,
      iconColors,
      activeIndex,
      setActiveIndex,
      activeItem,
      keyboardMode,
      setKeyboardMode,
      activeCategory,
      jumpToCategory,
      value,
      values,
      multiple,
      max,
      recent,
      recentLimit,
      select,
      clear,
      pickRandom,
      open,
      setOpen,
      inline,
      disabled,
      invalid,
      status,
      retry,
      prefetch,
      i18n,
      renderItem,
      searchInputRef,
      listRef,
      triggerRef,
      setResolvedColumns: setMeasuredCols,
      setActiveCategoryFromScroll: setActiveCategory,
      setPopoverConfig,
      announcement,
    }),
    [
      rootId,
      listId,
      mode,
      size,
      columns,
      resolvedColumns,
      builtSets,
      activeSet,
      setActiveSet,
      allItems,
      sections,
      layout,
      query,
      setQuery,
      skinTone,
      setSkinTone,
      resolvedEmojiPack,
      iconColor,
      setIconColor,
      iconColors,
      activeIndex,
      activeItem,
      keyboardMode,
      activeCategory,
      jumpToCategory,
      value,
      values,
      multiple,
      max,
      recent,
      recentLimit,
      select,
      clear,
      pickRandom,
      open,
      setOpen,
      inline,
      disabled,
      invalid,
      status,
      retry,
      prefetch,
      i18n,
      renderItem,
      setPopoverConfig,
      announcement,
    ],
  )

  const hiddenValue = multiple ? values.join(',') : (value ?? '')
  const hasChildren = React.Children.count(children) > 0
  const fallbackAriaLabel =
    ariaLabel ??
    (mode === 'icon' ? i18n.chooseIcon : mode === 'both' ? i18n.chooseAny : i18n.choose)
  // The `<label>` of a field names the button: the picker's own words would replace it.
  const { labelId } = usePickerWords(triggerRef, { id, named: true })

  const defaultBody = inline ? (
    <EmojiPickerPanel aria-label={ariaLabelledBy ? undefined : fallbackAriaLabel} aria-labelledby={ariaLabelledBy} className={className} />
  ) : (
    <>
      <EmojiPickerTrigger
        id={id}
        size={triggerSize}
        variant={variant}
        placeholder={placeholder}
        aria-label={ariaLabelledBy || (labelId && !ariaLabel) ? undefined : fallbackAriaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        className={className}
      />
      <EmojiPickerContent animated={animated} aria-label={fallbackAriaLabel} />
    </>
  )

  const rendered = hasChildren ? children : defaultBody

  const wasOpenRef = React.useRef(false)
  React.useEffect(() => {
    if (!inline && wasOpenRef.current && !open && popoverConfig.returnFocus?.current) {
      const target = popoverConfig.returnFocus.current
      window.requestAnimationFrame(() => target.focus({ preventScroll: true }))
    }
    wasOpenRef.current = !inline && open
  }, [inline, open, popoverConfig.returnFocus])

  if (inline) {
    return (
      <EmojiPickerContext.Provider value={ctx}>
        <div data-slot="emoji-picker" data-inline="" className="inline-flex max-w-full flex-col">
          {name ? <input type="hidden" name={name} value={hiddenValue} required={required} disabled={disabled} /> : null}
          {rendered}
        </div>
      </EmojiPickerContext.Provider>
    )
  }

  const placement =
    popoverConfig.align === 'center'
      ? popoverConfig.side
      : (`${popoverConfig.side}-${popoverConfig.align}` as const)

  return (
    <EmojiPickerContext.Provider value={ctx}>
      <PopoverPrimitive.Root
        ids={{ trigger: triggerId }}
        open={open}
        modal={false}
        autoFocus={false}
        restoreFocus={!popoverConfig.returnFocus}
        lazyMount
        unmountOnExit
        positioning={{ placement, gutter: popoverConfig.sideOffset, overflowPadding: 8, strategy: 'fixed' }}
        onInteractOutside={(event) => {
          const target = event.detail.originalEvent.target
          if (inFloatingOverlay(target) || inToasts(target)) event.preventDefault()
        }}
        onOpenChange={(details) => setOpen(details.open)}
      >
        {name ? <input type="hidden" name={name} value={hiddenValue} required={required} disabled={disabled} /> : null}
        {rendered}
      </PopoverPrimitive.Root>
    </EmojiPickerContext.Provider>
  )
}

/** Props of `EmojiPickerTrigger`. */
export interface EmojiPickerTriggerProps extends Omit<React.ComponentProps<'button'>, 'value'> {
  /** Render the caller's custom element as the trigger (e.g. a toolbar button or large Notion-style page mark). */
  readonly asChild?: boolean | undefined
  /** Field trigger height (`'sm'` or `'default'`). Ignored when `asChild` is set. */
  readonly size?: 'sm' | 'default' | undefined
  /** Field visual weight (`'outline'`, `'soft'`, `'quiet'`). Ignored when `asChild` is set. */
  readonly variant?: FieldVariant | undefined
  /** Placeholder text shown when no value is currently selected. */
  readonly placeholder?: string | undefined
}

/** Button that opens `EmojiPickerContent`, prefetches async datasets on hover/focus, and shows the stored value. */
function EmojiPickerTrigger({
  asChild = false,
  size = 'default',
  variant,
  placeholder,
  className,
  children,
  ref,
  onPointerEnter,
  onFocus,
  ...props
}: EmojiPickerTriggerProps) {
  const ctx = useEmojiPicker()
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const surface = resolvedVariant === 'quiet' ? PICKER_QUIET : resolvedVariant === 'soft' ? FIELD_SOFT : FIELD_SURFACE
  const mergedRef = useMergedRef(ctx.triggerRef, ref)
  const chosenItem = ctx.value ? findPickerItem(ctx.allItems, ctx.value) : undefined
  const emptyPrompt =
    placeholder ??
    (ctx.mode === 'icon' ? ctx.i18n.chooseIcon : ctx.mode === 'both' ? ctx.i18n.chooseAny : ctx.i18n.choose)
  const text = chosenItem?.label ?? ctx.value ?? emptyPrompt
  const spoken = usePickerWords(ctx.triggerRef, {
    id: props.id,
    // Empty, a picker without a label is named by the very words it shows.
    named: Boolean(props['aria-labelledby'] || (props['aria-label'] && props['aria-label'] !== text)),
    notes: [props['aria-describedby']],
  })

  const handleEnter: React.PointerEventHandler<HTMLButtonElement> = (event) => {
    ctx.prefetch()
    onPointerEnter?.(event)
  }
  const handleFocus: React.FocusEventHandler<HTMLButtonElement> = (event) => {
    ctx.prefetch()
    onFocus?.(event)
  }

  if (asChild) {
    return (
      <PopoverPrimitive.Trigger
        ref={mergedRef}
        asChild
        disabled={ctx.disabled}
        onPointerEnter={handleEnter}
        onFocus={handleFocus}
        {...props}
      >
        {children}
      </PopoverPrimitive.Trigger>
    )
  }

  return (
    <PopoverPrimitive.Trigger
      ref={mergedRef}
      type="button"
      data-slot="emoji-picker-trigger"
      data-variant={resolvedVariant !== 'outline' ? resolvedVariant : undefined}
      disabled={ctx.disabled}
      aria-invalid={ctx.invalid || undefined}
      onPointerEnter={handleEnter}
      onFocus={handleFocus}
      className={cn(
        'inline-flex min-w-0 items-center justify-between gap-2 touch-area outline-hidden',
        surface,
        PICKER_PRESS[resolvedVariant],
        FIELD_TEXT,
        resolvedVariant === 'outline' && FIELD_HOVER,
        'not-aria-invalid:data-[state=open]:border-ring',
        ctx.disabled && FIELD_OFF_NOW,
        FOCUS_FIELD,
        size === 'sm' ? cn(FIELD_HEIGHT_SM, 'px-2') : cn(FIELD_HEIGHT, 'w-full ps-3 pe-2'),
        className,
      )}
      {...props}
      aria-describedby={children == null ? spoken.describedBy : props['aria-describedby']}
    >
      {children ?? (
        <>
          <span className="flex min-w-0 items-center gap-2">
            {ctx.value ? (
              <EmojiPickerValue value={ctx.value} item={chosenItem} className="size-5 text-base" />
            ) : (
              <Icon name={ctx.mode === 'icon' ? 'changeIcon' : 'smile'} className="size-4 text-ink-mute" />
            )}
            <span id={spoken.valueId} className={cn('truncate text-sm', ctx.value ? 'font-medium text-ink' : 'text-ink-mute')}>
              {text}
            </span>
          </span>
          {size === 'default' ? <ChevronDown className="size-4 shrink-0 text-ink-mute" /> : null}
        </>
      )}
    </PopoverPrimitive.Trigger>
  )
}

/** Props of `EmojiPickerContent`. */
export interface EmojiPickerContentProps extends React.ComponentProps<'div'> {
  /** Preferred side relative to the trigger (`'bottom'` by default). */
  readonly side?: 'top' | 'right' | 'bottom' | 'left' | undefined
  /** Preferred alignment along the trigger (`'start'` by default). */
  readonly align?: 'start' | 'center' | 'end' | undefined
  /** Gap in pixels between trigger and popover. Default `6`. */
  readonly sideOffset?: number | undefined
  /** Custom element ref receiving focus when the popover closes (for example a chat composer input). */
  readonly returnFocus?: React.RefObject<HTMLElement | null> | undefined
  /** Animate popup entrance (inherits `MotionProvider` when omitted). */
  readonly animated?: boolean | undefined
  /** Optional Sigrid surface tint override. */
  readonly tint?: ComponentTint | undefined
}

/** Floating popover container for `EmojiPicker` (anchored on desktop, bottom sheet on coarse narrow phones). */
function EmojiPickerContent({
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  returnFocus,
  animated,
  tint,
  className,
  style,
  children,
  ref,
  onKeyDown,
  ...props
}: EmojiPickerContentProps) {
  const ctx = useEmojiPicker()
  const frameTints = React.useContext(FrameTintsContext)
  const motion = useMotionAllowed(animated)

  const { setPopoverConfig } = ctx
  React.useLayoutEffect(() => {
    setPopoverConfig({ side, align, sideOffset, returnFocus })
  }, [setPopoverConfig, side, align, sideOffset, returnFocus])

  // Touch-aware opening focus: desktop focuses search, coarse touch focuses list so the virtual keyboard stays closed.
  React.useEffect(() => {
    if (!ctx.open) return
    const frame = window.requestAnimationFrame(() => {
      if (isCoarsePointer()) ctx.listRef.current?.focus({ preventScroll: true })
      else ctx.searchInputRef.current?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [ctx.open, ctx.listRef, ctx.searchInputRef])

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (event) => {
    onKeyDown?.(event)
  }

  return (
    <PresentOverlayPortal>
      <PopoverPrimitive.Positioner data-slot="emoji-picker-positioner" className={cn('outline-none', PHONE_SHEET_POSITIONER)}>
        <PopoverPrimitive.Content
          ref={ref}
          data-slot="emoji-picker-content"
          data-picker-surface=""
          data-anchor-side={side}
          data-surface-motion={motion ? 'popup' : undefined}
          onKeyDown={handleKeyDown}
          className={cn(
            'relative max-w-[var(--available-width,calc(100%-1rem))] max-h-(--available-height) origin-(--transform-origin) overflow-hidden rounded-lg bg-popover p-0 text-sm text-popover-foreground shadow-lg outline-hidden',
            PHONE_SHEET_SURFACE,
            className,
          )}
          {...props}
          {...tintAttrs(tint ?? frameTints?.menu, { region: 'menu', style })}
        >
          {React.Children.count(children) > 0 ? (
            <EmojiPickerPanel flush>{children}</EmojiPickerPanel>
          ) : (
            <EmojiPickerPanel flush />
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Positioner>
    </PresentOverlayPortal>
  )
}

/** Props of `EmojiPickerPanel`. */
export interface EmojiPickerPanelProps extends React.ComponentProps<'div'> {
  /** Omit outer shadow/border framing when mounted inside `EmojiPickerContent` or a caller `Card`. */
  readonly flush?: boolean | undefined
}

/** Main picker surface composing header, set switcher, categories, virtualized grid, and preview footer. */
function EmojiPickerPanel({ flush = false, className, style, children, ref, ...props }: EmojiPickerPanelProps) {
  const ctx = useEmojiPicker()
  const panelRef = React.useRef<HTMLDivElement | null>(null)
  const mergedRef = useMergedRef(panelRef, ref)

  // Measure container width so `columns="auto"` fills available space and fixed columns step down cleanly when constrained.
  const { columns: ctxColumns, size: ctxSize, setResolvedColumns } = ctx
  React.useLayoutEffect(() => {
    const el = panelRef.current
    if (!el) return
    const measure = () => {
      if (el.clientWidth <= 0) return
      const cellPx = rowHeightFor(ctxSize, isCoarsePointer())
      const usable = Math.max(cellPx, el.clientWidth - 8)
      const fitting = Math.max(4, Math.floor(usable / cellPx))
      if (ctxColumns === 'auto') {
        setResolvedColumns(fitting)
      } else {
        setResolvedColumns(Math.min(Math.max(1, ctxColumns), fitting))
      }
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ctxColumns, ctxSize, setResolvedColumns])

  const cssVars = React.useMemo(
    () =>
      ({
        ...(typeof ctx.columns === 'number' ? { '--emoji-picker-target-columns': String(Math.max(1, ctx.columns)) } : {}),
        '--emoji-picker-columns': String(ctx.resolvedColumns),
        ...style,
      }) as React.CSSProperties,
    [ctx.columns, ctx.resolvedColumns, style],
  )

  const hasCustomChildren = React.Children.count(children) > 0

  return (
    <div
      ref={mergedRef}
      data-slot="emoji-picker-panel"
      data-flush={flush ? '' : undefined}
      data-size={ctx.size !== 'default' ? ctx.size : undefined}
      data-auto-columns={ctx.columns === 'auto' ? '' : undefined}
      data-disabled={ctx.disabled ? '' : undefined}
      style={cssVars}
      className={cn(
        'flex flex-col overflow-hidden text-ink',
        flush ? 'rounded-[inherit]' : 'rounded-lg border border-(--line-subtle) shadow-xs',
        ctx.disabled && 'pointer-events-none opacity-50',
        className,
      )}
      {...props}
    >
      {hasCustomChildren ? (
        children
      ) : (
        <>
          <EmojiPickerHeader>
            {ctx.sets.length > 1 ? <EmojiPickerSets /> : null}
            <EmojiPickerSearch />
          </EmojiPickerHeader>
          <EmojiPickerCategories />
          <EmojiPickerList />
          <EmojiPickerFooter>
            <EmojiPickerPreview />
            {ctx.activeSet.supportsSkinTone && !ctx.emojiPack?.tintable ? <EmojiPickerSkinTone /> : null}
            {(ctx.activeSet.supportsColor || (ctx.activeSet.supportsSkinTone && ctx.emojiPack?.tintable)) &&
            ctx.iconColors &&
            ctx.iconColors.length > 0 ? (
              <EmojiPickerColor />
            ) : null}
          </EmojiPickerFooter>
        </>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {ctx.announcement}
      </span>
    </div>
  )
}

/** Header region holding the search input and optional set switcher or extra controls. */
function EmojiPickerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="emoji-picker-header"
      className={cn('flex flex-col gap-2 p-2 pb-1', className)}
      {...props}
    />
  )
}

/** Compact segmented switcher for moving between multiple sets (e.g. Emojis, Sigrid Icons, Team). */
function EmojiPickerSets({ className, ...props }: React.ComponentProps<'div'>) {
  const ctx = useEmojiPicker()
  const tabRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map())
  if (ctx.sets.length <= 1) return null

  const handleSetKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    let nextIndex = -1
    if (event.key === 'ArrowRight') nextIndex = (index + (rtl ? -1 : 1) + ctx.sets.length) % ctx.sets.length
    else if (event.key === 'ArrowLeft') nextIndex = (index + (rtl ? 1 : -1) + ctx.sets.length) % ctx.sets.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = ctx.sets.length - 1
    if (nextIndex >= 0) {
      event.preventDefault()
      const nextSet = ctx.sets[nextIndex]!
      ctx.setActiveSet(nextSet.id)
      tabRefs.current.get(nextSet.id)?.focus()
    }
  }

  return (
    <div
      data-slot="emoji-picker-sets"
      role="tablist"
      aria-label={ctx.i18n.setsLabel}
      className={cn('grid grid-flow-col auto-cols-fr gap-1 rounded-md bg-ink/6 p-1', className)}
      {...props}
    >
      {ctx.sets.map((set, index) => {
        const selected = set.id === ctx.activeSet.id
        return (
          <button
            key={set.id}
            ref={(node) => {
              if (node) tabRefs.current.set(set.id, node)
              else tabRefs.current.delete(set.id)
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            data-slot="emoji-picker-set-tab"
            data-state={selected ? 'active' : 'inactive'}
            onClick={() => ctx.setActiveSet(set.id)}
            onKeyDown={(event) => handleSetKeyDown(index, event)}
            className={cn(
              'inline-flex h-7 min-w-0 items-center justify-center gap-1 rounded-sm px-2 text-xs font-medium outline-hidden pointer-coarse:min-h-9',
              EASE_COLOURS,
              FOCUS_RING_INSET,
              selected
                ? 'bg-raised text-ink shadow-xs'
                : 'text-ink-mute hover:text-ink',
            )}
          >
            {set.icon ? <Icon name={set.icon} className="size-3.5 shrink-0" /> : null}
            <span className="truncate">{set.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Props of `EmojiPickerSearch`. */
export type EmojiPickerSearchProps = Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'>

/** Accessible combobox search input wired to the virtualized grid with keyboard pass-through and clear button. */
function EmojiPickerSearch({ placeholder, className, onKeyDown, ref, ...props }: EmojiPickerSearchProps) {
  const ctx = useEmojiPicker()
  const mergedRef = useMergedRef(ctx.searchInputRef, ref)

  const resolvedPlaceholder =
    placeholder ??
    ctx.activeSet.searchPlaceholder ??
    (ctx.sets.length > 1
      ? ctx.i18n.searchAny
      : ctx.activeSet.id === 'icon'
        ? ctx.i18n.searchIcon
        : ctx.i18n.searchEmoji)

  const activeDescendant =
    ctx.keyboardMode && ctx.activeIndex >= 0 && ctx.activeItem
      ? `${ctx.listId}-opt-${ctx.activeIndex}`
      : undefined

  const scrollRowIntoView = React.useCallback(
    (flatIndex: number) => scrollPickerRowIntoView(ctx.listRef.current, ctx.layout.rows, flatIndex, ctx.size),
    [ctx.listRef, ctx.layout.rows, ctx.size],
  )

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (event) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return

    const total = ctx.layout.flatItems.length
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'

    if (event.key === 'Escape') {
      if (ctx.inline && ctx.query !== '') {
        event.preventDefault()
        ctx.setQuery('')
      }
      return
    }

    if (event.key === 'Enter') {
      const idx = ctx.activeIndex >= 0 ? ctx.activeIndex : ctx.query.trim() !== '' && total > 0 ? 0 : -1
      if (idx >= 0 && idx < total) {
        event.preventDefault()
        ctx.select(ctx.layout.flatItems[idx]!, { shiftKey: event.shiftKey, source: 'keyboard' })
      }
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'PageDown' || event.key === 'PageUp') {
      if (total === 0) return
      if (event.key === 'ArrowUp' && !ctx.keyboardMode) return
      event.preventDefault()
      const startIndex = ctx.keyboardMode ? ctx.activeIndex : -1
      const next = nextGridIndex({
        currentIndex: startIndex,
        key: event.key,
        rows: ctx.layout.rows,
        totalItems: total,
        rtl,
      })
      if (next === 'search') {
        ctx.setKeyboardMode(false)
        ctx.setActiveIndex(-1)
      } else {
        ctx.setKeyboardMode(true)
        ctx.setActiveIndex(next)
        scrollRowIntoView(next)
      }
      return
    }

    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && ctx.keyboardMode && total > 0) {
      event.preventDefault()
      const next = nextGridIndex({
        currentIndex: ctx.activeIndex,
        key: event.key,
        rows: ctx.layout.rows,
        totalItems: total,
        rtl,
      })
      if (typeof next === 'number') {
        ctx.setActiveIndex(next)
        scrollRowIntoView(next)
      }
    }
  }

  return (
    <div
      data-slot="emoji-picker-search"
      className={cn(
        'flex h-(--control-sm) min-w-0 items-center gap-1 rounded-md border border-transparent bg-ink/6 ps-2 pe-1 hover:bg-ink/9 focus-within:bg-raised pointer-coarse:min-h-11',
        FOCUS_WITHIN_FIELD,
        className,
      )}
    >
      <Search aria-hidden="true" className="size-4 shrink-0 text-ink-mute" />
      <input
        ref={mergedRef}
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-autocomplete="list"
        aria-controls={ctx.listId}
        aria-activedescendant={activeDescendant}
        aria-label={props['aria-label'] ?? resolvedPlaceholder}
        placeholder={resolvedPlaceholder}
        value={ctx.query}
        disabled={ctx.disabled}
        onChange={(event) => {
          ctx.setKeyboardMode(false)
          ctx.setQuery(event.target.value)
        }}
        onKeyDown={handleKeyDown}
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-mute outline-hidden pointer-coarse:text-base"
        {...props}
      />
      {ctx.query !== '' && !ctx.disabled ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          data-slot="emoji-picker-search-clear"
          aria-label={ctx.i18n.clearSearch}
          onClick={() => {
            ctx.setQuery('')
            ctx.searchInputRef.current?.focus()
          }}
          className={cn('size-6 shrink-0 pointer-coarse:size-9', QUIET_ICON)}
        >
          <Icon name="close" className="size-3.5" />
        </Button>
      ) : null}
    </div>
  )
}

/** Horizontal category tab bar synchronized with grid scroll position and supporting roving keyboard arrows. */
function EmojiPickerCategories({ className, ...props }: React.ComponentProps<'div'>) {
  const ctx = useEmojiPicker()
  const tabRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map())

  const tabs = React.useMemo<readonly EmojiPickerCategory[]>(() => {
    const hasRecent =
      ctx.recentLimit > 0 &&
      ctx.recent.length > 0 &&
      ctx.sections.some((section) => section.id === 'recent')
    const populatedCategories = new Set<string>()
    for (const item of ctx.activeSet.items) populatedCategories.add(item.category)
    const baseCategories = ctx.activeSet.categories.filter((cat) => populatedCategories.has(cat.id))
    return hasRecent
      ? [{ id: 'recent', label: ctx.i18n.recent, icon: 'clock' }, ...baseCategories]
      : baseCategories
  }, [ctx.recentLimit, ctx.recent.length, ctx.sections, ctx.activeSet.categories, ctx.activeSet.items, ctx.i18n.recent])

  if (tabs.length <= 1) return null

  const currentTabId =
    ctx.query.trim() === ''
      ? (tabs.find((t) => t.id === ctx.activeCategory)?.id ?? tabs[0]!.id)
      : undefined
  const focusableTabId = currentTabId ?? tabs[0]!.id

  const handleTabKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    let nextIndex = -1
    if (event.key === 'ArrowRight') nextIndex = (index + (rtl ? -1 : 1) + tabs.length) % tabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (index + (rtl ? 1 : -1) + tabs.length) % tabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = tabs.length - 1
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      ctx.jumpToCategory(tabs[index]!.id)
      return
    }
    if (nextIndex >= 0) {
      event.preventDefault()
      const target = tabRefs.current.get(tabs[nextIndex]!.id)
      target?.focus()
    }
  }

  return (
    <div
      data-slot="emoji-picker-categories"
      className={cn('border-b border-(--line-subtle) px-2 py-1', className)}
      {...props}
    >
      <div
        data-slot="emoji-picker-categories-track"
        role="tablist"
        aria-label={ctx.i18n.categoriesLabel}
        className="flex flex-wrap items-center justify-between gap-1"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === currentTabId
          return (
            <Tooltip key={tab.id} label={tab.label}>
              <button
                ref={(node) => {
                  if (node) tabRefs.current.set(tab.id, node)
                  else tabRefs.current.delete(tab.id)
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={tab.label}
                tabIndex={tab.id === focusableTabId ? 0 : -1}
                data-slot="emoji-picker-category"
                data-state={isActive ? 'active' : 'inactive'}
                onClick={() => ctx.jumpToCategory(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(index, event)}
                className={cn(
                  'inline-flex h-7 min-w-6 flex-1 items-center justify-center rounded-sm outline-hidden pointer-coarse:h-9 pointer-coarse:min-w-9',
                  EASE_COLOURS,
                  FOCUS_RING_INSET,
                  isActive
                    ? 'bg-selected text-selected-ink'
                    : 'text-ink-mute hover:bg-selected/60 hover:text-ink',
                )}
              >
                {tab.iconNode ?? <Icon name={tab.icon ?? 'favorite'} className="size-4" />}
              </button>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}

interface EmojiVirtualRowProps {
  readonly sectionId: string
  readonly listId: string
  readonly row: VirtualRow
  readonly activeFlatIndex: number
  readonly keyboardMode: boolean
  readonly selectedSet: ReadonlySet<string>
  readonly selectedBaseEmojiSet: ReadonlySet<string>
  readonly atLimit: boolean
  readonly skinTone: EmojiSkinTone
  readonly iconColor: string | null
  readonly emojiPack: EmojiPack | null
  readonly renderItem?: EmojiPickerProps['renderItem']
  readonly onCellHover: (flatIndex: number) => void
  readonly onCellSelect: (item: EmojiPickerItem, shiftKey: boolean, source: 'pointer' | 'keyboard') => void
}

const EmojiVirtualRow = React.memo(function EmojiVirtualRow({
  sectionId,
  listId,
  row,
  activeFlatIndex,
  keyboardMode,
  selectedSet,
  selectedBaseEmojiSet,
  atLimit,
  skinTone,
  iconColor,
  emojiPack,
  renderItem,
  onCellHover,
  onCellSelect,
}: EmojiVirtualRowProps) {
  return (
    <div
      data-slot="emoji-picker-row"
      className="absolute"
      style={{ top: `${row.topInSection}px` }}
    >
      {row.items.map(({ item, flatIndex }) => {
        const itemVal = getPickerItemValue(item, skinTone)
        const isSelected =
          selectedSet.has(itemVal) ||
          selectedSet.has(item.value) ||
          selectedSet.has(item.id) ||
          (item.kind === 'emoji' && selectedBaseEmojiSet.has(stripSkinTone(item.value)))
        const isActive = flatIndex === activeFlatIndex
        const isDisabled = Boolean(item.disabled) || (atLimit && !isSelected)
        return (
          <div
            key={`${sectionId}-${item.id}-${flatIndex}`}
            id={`${listId}-opt-${flatIndex}`}
            role="option"
            aria-selected={isSelected}
            aria-disabled={isDisabled || undefined}
            aria-label={item.label}
            title={item.shortcode ? `${item.label} (:${item.shortcode}:)` : item.label}
            data-slot="emoji-picker-emoji"
            data-kind={item.kind}
            data-value={itemVal}
            data-active={isActive ? 'true' : undefined}
            data-selected={isSelected ? 'true' : undefined}
            data-keyboard={isActive && keyboardMode ? 'true' : undefined}
            onPointerEnter={() => onCellHover(flatIndex)}
            onMouseDown={(event) => {
              // Keep focus stable so combobox or list does not flicker before click commits.
              event.preventDefault()
            }}
            onKeyDown={(event) => {
              if (isDisabled) return
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onCellSelect(item, event.shiftKey, 'keyboard')
              }
            }}
            onClick={(event) => {
              if (isDisabled) return
              onCellSelect(item, event.shiftKey, 'pointer')
            }}
            className={cn(
              'relative flex cursor-default items-center justify-center rounded-sm text-ink select-none',
              EASE_COLOURS,
              isDisabled && 'opacity-40',
            )}
          >
            {renderCellGlyph(item, skinTone, iconColor, emojiPack, renderItem)}
          </div>
        )
      })}
    </div>
  )
})

/** Virtualized scrollable grid of emoji, icon, or custom cells with native sticky category headers and scroll fade. */
function EmojiPickerList({ className, onKeyDown, ...props }: React.ComponentProps<'div'>) {
  const ctx = useEmojiPicker()
  const [scrollTop, setScrollTop] = React.useState(0)
  const [viewportHeight, setViewportHeight] = React.useState(252)
  const [overflowStart, setOverflowStart] = React.useState(false)
  const [overflowEnd, setOverflowEnd] = React.useState(false)

  const {
    query: listQuery,
    layout: listLayout,
    setActiveCategoryFromScroll,
    listRef,
    size: listSize,
    setKeyboardMode,
    setActiveIndex,
    select: selectItem,
  } = ctx
  const keyboardModeRef = React.useRef(ctx.keyboardMode)
  keyboardModeRef.current = ctx.keyboardMode

  const onCellHover = React.useCallback(
    (flatIndex: number) => {
      if (keyboardModeRef.current) setKeyboardMode(false)
      setActiveIndex(flatIndex)
    },
    [setKeyboardMode, setActiveIndex],
  )

  const onCellSelect = React.useCallback(
    (item: EmojiPickerItem, shiftKey: boolean, source: 'pointer' | 'keyboard') => {
      selectItem(item, { shiftKey, source })
    },
    [selectItem],
  )

  const syncScrollMetrics = React.useCallback(
    (el: HTMLDivElement) => {
      const top = el.scrollTop
      const vh = el.clientHeight || 252
      setScrollTop(top)
      setViewportHeight(vh)
      setOverflowStart(top > 2)
      setOverflowEnd(top + vh < el.scrollHeight - 2)
      if (listQuery.trim() === '') {
        setActiveCategoryFromScroll(activeSectionAtScroll(listLayout.sections, top))
      }
    },
    [listQuery, listLayout.sections, setActiveCategoryFromScroll],
  )

  const isListEmpty = listLayout.sections.length === 0
  React.useLayoutEffect(() => {
    const el = listRef.current
    if (!el) return
    syncScrollMetrics(el)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => syncScrollMetrics(el))
    ro.observe(el)
    return () => ro.disconnect()
  }, [listRef, syncScrollMetrics, listLayout.totalHeight, ctx.status, isListEmpty])

  const scrollRowIntoView = React.useCallback(
    (flatIndex: number) => scrollPickerRowIntoView(listRef.current, listLayout.rows, flatIndex, listSize),
    [listRef, listLayout.rows, listSize],
  )

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (event) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return

    const total = ctx.layout.flatItems.length
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'

    if (event.key === 'Enter' || event.key === ' ') {
      if (ctx.activeIndex >= 0 && ctx.activeIndex < total) {
        event.preventDefault()
        ctx.select(ctx.layout.flatItems[ctx.activeIndex]!, { shiftKey: event.shiftKey, source: 'keyboard' })
      }
      return
    }

    if (
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'Home' ||
      event.key === 'End' ||
      event.key === 'PageUp' ||
      event.key === 'PageDown'
    ) {
      if (total === 0) return
      event.preventDefault()
      const next = nextGridIndex({
        currentIndex: ctx.activeIndex,
        key: event.key,
        rows: ctx.layout.rows,
        totalItems: total,
        rtl,
      })
      if (next === 'search') {
        ctx.setKeyboardMode(false)
        ctx.setActiveIndex(-1)
        ctx.searchInputRef.current?.focus()
      } else {
        ctx.setKeyboardMode(true)
        ctx.setActiveIndex(next)
        scrollRowIntoView(next)
      }
      return
    }

    // Typing a printable character while the grid has focus redirects straight to search.
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const input = ctx.searchInputRef.current
      if (input) {
        event.preventDefault()
        ctx.setKeyboardMode(false)
        ctx.setQuery(ctx.query + event.key)
        input.focus()
      }
    }
  }

  const overscan = 160
  const windowStart = Math.max(0, scrollTop - overscan)
  const windowEnd = scrollTop + viewportHeight + overscan
  const selectedSet = React.useMemo(
    () => new Set(ctx.multiple ? ctx.values : ctx.value ? [ctx.value] : []),
    [ctx.multiple, ctx.values, ctx.value],
  )
  const selectedBaseEmojiSet = React.useMemo(() => {
    const next = new Set<string>()
    for (const v of selectedSet) next.add(stripSkinTone(v))
    return next
  }, [selectedSet])
  const atLimit = ctx.multiple && ctx.max !== undefined && ctx.values.length >= ctx.max

  if (ctx.status === 'loading') {
    return (
      <div
        ref={ctx.listRef}
        id={ctx.listId}
        data-slot="emoji-picker-list"
        className={cn('flex flex-col gap-2 overflow-hidden p-2', className)}
        {...props}
      >
        <Loading label={ctx.i18n.loading} className="flex flex-col gap-2">
          <Skeleton width={96} height={14} />
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: 'repeat(var(--emoji-picker-columns), minmax(0, 1fr))' }}
          >
            {Array.from({ length: 32 }, (_, idx) => (
              <Skeleton key={idx} width={28} height={28} />
            ))}
          </div>
        </Loading>
      </div>
    )
  }

  if (ctx.status === 'error') {
    return (
      <div
        ref={ctx.listRef}
        id={ctx.listId}
        data-slot="emoji-picker-list"
        data-slot-empty=""
        role="status"
        className={cn('flex flex-col items-center justify-center gap-2 p-4 text-center', className)}
        {...props}
      >
        <Icon name="alert" className="size-5 text-ink-mute" />
        <span className="text-sm font-medium text-ink">{ctx.i18n.errorTitle}</span>
        <Button type="button" variant="outline" size="sm" onClick={ctx.retry}>
          {ctx.i18n.retry}
        </Button>
      </div>
    )
  }

  if (ctx.layout.sections.length === 0) {
    return (
      <div
        ref={ctx.listRef}
        id={ctx.listId}
        data-slot="emoji-picker-list"
        data-slot-empty=""
        role="listbox"
        aria-label={ctx.i18n.results}
        className={cn('flex flex-col items-center justify-center gap-2 p-4 text-center', className)}
        {...props}
      >
        <span className="inline-flex size-8 items-center justify-center rounded-md bg-ink/6 text-ink-mute">
          <Icon name="search" className="size-4" />
        </span>
        <span className="text-sm font-medium text-ink">{ctx.i18n.emptyTitle}</span>
        <span className="text-xs text-ink-mute">{ctx.i18n.emptyDescription}</span>
      </div>
    )
  }

  return (
    <div
      ref={ctx.listRef}
      id={ctx.listId}
      role="listbox"
      tabIndex={0}
      aria-label={ctx.activeSet.label}
      aria-multiselectable={ctx.multiple || undefined}
      aria-activedescendant={ctx.activeIndex >= 0 ? `${ctx.listId}-opt-${ctx.activeIndex}` : undefined}
      data-slot="emoji-picker-list"
      data-overflow-start={overflowStart ? 'true' : 'false'}
      data-overflow-end={overflowEnd ? 'true' : 'false'}
      data-keyboard={ctx.keyboardMode ? 'true' : undefined}
      onScroll={(event) => syncScrollMetrics(event.currentTarget)}
      onFocus={() => {
        if (ctx.activeIndex < 0 && ctx.layout.flatItems.length > 0) {
          ctx.setKeyboardMode(true)
          ctx.setActiveIndex(0)
        }
      }}
      onBlur={() => ctx.setKeyboardMode(false)}
      onPointerLeave={() => {
        if (!ctx.keyboardMode) ctx.setActiveIndex(-1)
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        'relative overflow-y-auto overscroll-contain outline-hidden',
        FOCUS_RING_INSET,
        className,
      )}
      {...props}
    >
      <div className="relative w-full" style={{ height: `${ctx.layout.totalHeight}px` }}>
        {ctx.layout.sections.map((section) => {
          const sectionEnd = section.top + section.height
          if (sectionEnd < windowStart || section.top > windowEnd) return null
          const headerId = `${ctx.listId}-sec-${section.id}`
          return (
            <div
              key={section.id}
              role="group"
              aria-labelledby={headerId}
              data-slot="emoji-picker-section"
              className="absolute inset-x-0"
              style={{ top: `${section.top}px`, height: `${section.height}px` }}
            >
              <div
                id={headerId}
                data-slot="emoji-picker-section-header"
                className="sticky top-0 z-1 flex items-center text-2xs font-medium text-ink-mute"
              >
                <span className="truncate">{section.label}</span>
              </div>
              {section.rows.map((row) => {
                if (row.top + 48 < windowStart || row.top > windowEnd) return null
                const rowFirst = row.items[0]?.flatIndex ?? -1
                const rowLast = row.items[row.items.length - 1]?.flatIndex ?? -1
                const rowHasActive = ctx.activeIndex >= rowFirst && ctx.activeIndex <= rowLast
                return (
                  <EmojiVirtualRow
                    key={row.rowIndex}
                    sectionId={section.id}
                    listId={ctx.listId}
                    row={row}
                    activeFlatIndex={rowHasActive ? ctx.activeIndex : -1}
                    keyboardMode={rowHasActive ? ctx.keyboardMode : false}
                    selectedSet={selectedSet}
                    selectedBaseEmojiSet={selectedBaseEmojiSet}
                    atLimit={atLimit}
                    skinTone={ctx.skinTone}
                    iconColor={ctx.iconColor}
                    emojiPack={ctx.emojiPack}
                    renderItem={ctx.renderItem}
                    onCellHover={onCellHover}
                    onCellSelect={onCellSelect}
                  />
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Footer bar aligning the hovered/selected item preview with the skin-tone or icon-colour control. */
function EmojiPickerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="emoji-picker-footer"
      className={cn('flex min-h-10 items-center justify-between gap-2 border-t border-(--line-subtle) px-2 py-1', className)}
      {...props}
    />
  )
}

/** Displays the hovered/keyboard-focused item (or stored value / idle prompt) with name and shortcode. */
function EmojiPickerPreview({ className, ...props }: React.ComponentProps<'div'>) {
  const ctx = useEmojiPicker()
  const selectedItem = React.useMemo(
    () => (ctx.value ? findPickerItem(ctx.allItems, ctx.value) ?? null : null),
    [ctx.allItems, ctx.value],
  )
  const previewItem = ctx.activeItem ?? selectedItem
  const idlePrompt =
    ctx.activeSet.emptyPreview ??
    (ctx.activeSet.id === 'icon'
      ? ctx.i18n.pickPromptIcon
      : ctx.sets.length > 1
        ? ctx.i18n.pickPromptAny
        : ctx.i18n.pickPromptEmoji)

  return (
    <div
      data-slot="emoji-picker-preview"
      className={cn('flex min-w-0 flex-1 items-center gap-2', className)}
      {...props}
    >
      {previewItem ? (
        <>
          <span className="inline-flex size-6 shrink-0 items-center justify-center">
            {renderCellGlyph(previewItem, ctx.skinTone, ctx.iconColor, ctx.emojiPack, ctx.renderItem)}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
            {previewItem.label}
          </span>
          {previewItem.shortcode ? (
            <span
              data-slot="emoji-picker-preview-code"
              className="max-w-28 shrink-0 truncate font-mono text-2xs text-ink-mute"
            >
              {previewItem.kind === 'icon' ? previewItem.value : `:${previewItem.shortcode}:`}
            </span>
          ) : null}
        </>
      ) : (
        <>
          <span className="inline-flex size-6 shrink-0 items-center justify-center text-ink-mute">
            <Icon name={ctx.activeSet.id === 'icon' ? 'changeIcon' : 'smile'} className="size-4" />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm text-ink-mute">{idlePrompt}</span>
        </>
      )}
    </div>
  )
}

/** Fitzpatrick skin-tone dropdown (`0`–`5`) for emoji sets. */
function EmojiPickerSkinTone({ className }: { readonly className?: string | undefined }) {
  const ctx = useEmojiPicker()
  const toneLabel = ctx.i18n.skinTones[ctx.skinTone] ?? ctx.i18n.skinTones[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          data-slot="emoji-picker-skin-tone"
          aria-label={ctx.i18n.skinToneLabel(toneLabel)}
          title={ctx.i18n.skinToneLabel(toneLabel)}
          className={cn('shrink-0', className)}
        >
          <span className="inline-flex items-center justify-center text-base">
            {renderEmojiVisual(
              applySkinTone(SKIN_TONE_PREVIEW_EMOJI, ctx.skinTone),
              ctx.emojiPack,
              ctx.emojiPack?.tintable ? ctx.iconColor : null,
              'inline',
            )}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="min-w-40">
        <DropdownMenuLabel>{ctx.i18n.skinTone}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={String(ctx.skinTone)}
          onValueChange={(next) => {
            const parsed = Number.parseInt(next, 10)
            if (parsed >= 0 && parsed <= 5) ctx.setSkinTone(parsed as EmojiSkinTone)
          }}
        >
          {SKIN_TONES.map((tone) => (
            <DropdownMenuRadioItem key={tone} value={String(tone)}>
              <span data-slot="emoji-picker-tone-item" className="inline-flex items-center gap-2">
                <span className="inline-flex items-center justify-center text-base">
                  {renderEmojiVisual(
                    applySkinTone(SKIN_TONE_PREVIEW_EMOJI, tone),
                    ctx.emojiPack,
                    ctx.emojiPack?.tintable ? ctx.iconColor : null,
                    'inline',
                  )}
                </span>
                <span>{ctx.i18n.skinTones[tone]}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Icon tint-colour selector dropdown for Sigrid icon sets when `iconColors` is configured. */
function EmojiPickerColor({
  colors,
  className,
}: {
  readonly colors?: readonly string[] | undefined
  readonly className?: string | undefined
}) {
  const ctx = useEmojiPicker()
  const words = useWords()
  const swatches = React.useMemo(() => {
    const raw = colors ?? ctx.iconColors ?? COLORS.slice(0, 8)
    const seen = new Set<string>()
    const out: string[] = []
    for (const hex of raw) {
      const normalized = hex.toLowerCase()
      if (!seen.has(normalized)) {
        seen.add(normalized)
        out.push(normalized)
      }
    }
    return out
  }, [colors, ctx.iconColors])
  const localizedNames: Readonly<Record<string, string | undefined>> = words.colors.names
  const colorMap: Readonly<Record<string, string | undefined>> = COLOR_NAMES
  const activeColorValue = ctx.iconColor ? ctx.iconColor.toLowerCase() : 'default'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          data-slot="emoji-picker-color"
          aria-label={ctx.i18n.iconColor}
          title={ctx.i18n.iconColor}
          className={cn('shrink-0', className)}
        >
          <span
            aria-hidden="true"
            data-color-sample=""
            className="size-4 rounded-full border border-(--line-subtle)"
            style={{ backgroundColor: ctx.iconColor ?? 'var(--color-ink)' }}
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="min-w-44">
        <DropdownMenuLabel>{ctx.i18n.iconColor}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={activeColorValue}
          onValueChange={(next) => ctx.setIconColor(next === 'default' ? null : next)}
        >
          <DropdownMenuRadioItem value="default">
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" data-color-sample="" className="size-3.5 rounded-full bg-ink" />
              <span>{ctx.i18n.iconColorDefault}</span>
            </span>
          </DropdownMenuRadioItem>
          {swatches.map((normalized, index) => {
            const label = localizedNames[normalized] ?? colorMap[normalized] ?? words.colors.numbered(index + 1)
            return (
              <DropdownMenuRadioItem key={normalized} value={normalized}>
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    data-color-sample=""
                    className="size-3.5 rounded-full outline-1 -outline-offset-1 outline-(--image-outline)"
                    style={{ backgroundColor: normalized }}
                  />
                  <span>{label}</span>
                </span>
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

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
  normalizeEmojibaseData,
  stripSkinTone,
  type EmojiCategoryId,
  type EmojiPickerCategory,
  type EmojiPickerItem,
  type EmojiPickerSet,
  type EmojiRecentMode,
  type EmojiSkinTone,
  type EmojibaseRawEntry,
  type PickerSection,
}
export {
  type CreateEmojiSetOptions,
  type CreateIconSetOptions,
  type PickerItemKind,
} from './emoji-picker-data'
export { searchPickerItems, isPickerValue, type SearchPickerItemsOptions } from './emoji-picker-model'
