// Popovers, modal dialogs, search bar, and paste banner for `RichTextEditor`. Composed exclusively from Sigrid's
// `Dialog`, `Popover`, `ColorPicker`, `Disclosure`, `FormField`, `Input`, `Select`, `Checkbox`, and `Button` parts so
// every surface obeys R3 (one primary action), R4 (monotonic elevation), R8 (focus rings), and English/Italian words.
import * as React from 'react'
import { COLORS, COLOR_NAMES } from '../colors'
import { Dialog } from '../components/Dialog'
import { Disclosure } from '../components/disclosure'
import { FormField } from '../components/form-field'
import { Icon } from '../icons'
import { ChevronDown } from '../internal/chrome-glyphs'
import { FOCUS_RING, FOCUS_RING_SWATCH } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button, buttonVariants } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import { ColorPicker } from '../primitives/color-picker'
import { Input } from '../primitives/input'
import { Column } from '../primitives/layout'
import { Popover, PopoverContent, PopoverTrigger } from '../primitives/popover'
import { Select } from '../primitives/select'
import { Tooltip } from '../primitives/tooltip'
import { useWords } from '../words'
import {
  isSafeEditorUrl,
  normalizeEditorUrl,
  sanitizeDimension,
  type RichTextEditorImageDisplay,
} from './rich-text-model'

const COLOR_NAME_MAP: Readonly<Record<string, string | undefined>> = COLOR_NAMES
const MAX_EMBEDDED_IMAGE_BYTES = 5 * 1024 * 1024

function isInvalidDimensionInput(raw: string): boolean {
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed || trimmed === 'auto') return false
  return sanitizeDimension(raw) === null
}

export type ColorSwatchPopoverProps = {
  label: string
  icon: React.ReactNode
  value: string | null
  onSelect: (hex: string | null) => void
  disabled?: boolean | undefined
  /** Keep editor selection intact while opening from inline/floating toolbars. */
  preserveFocus?: boolean | undefined
}

/** Toolbar colour picker popover backed by Sigrid's 18 `COLORS`, reset action, and disclosed custom `ColorPicker`. */
export function ColorSwatchPopover({
  label,
  icon,
  value,
  onSelect,
  disabled = false,
  preserveFocus = false,
}: ColorSwatchPopoverProps) {
  const words = useWords()
  const ed = words.richTextEditor
  const localizedNames: Readonly<Record<string, string | undefined>> = words.colors.names
  const [open, setOpen] = React.useState(false)
  const [customHex, setCustomHex] = React.useState<string>(value ?? COLORS[10])

  const pick = (hex: string | null) => {
    if (hex) setCustomHex(hex)
    onSelect(hex)
    setOpen(false)
  }

  return (
    <Popover
      open={disabled ? false : open}
      onOpenChange={(next) => {
        if (!disabled) setOpen(next)
      }}
    >
      <Tooltip label={label}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-slot="button"
            data-toolbar-nav=""
            data-disabled={disabled ? '' : undefined}
            aria-label={label}
            aria-disabled={disabled ? true : undefined}
            tabIndex={-1}
            onClick={disabled ? (e) => e.preventDefault() : undefined}
            onMouseDown={preserveFocus ? (e) => e.preventDefault() : undefined}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'xs' }),
              'relative gap-1 px-1.5 data-disabled:pointer-events-none data-disabled:opacity-50',
            )}
          >
            <span className="flex flex-col items-center gap-0.5">
              {icon}
              <span
                aria-hidden="true"
                data-slot="rich-text-editor-swatch"
                style={value ? { backgroundColor: value } : undefined}
                className={cn('h-0.5 w-3.5 rounded-full', value ? '' : 'bg-ink-mute')}
              />
            </span>
            <ChevronDown aria-hidden="true" className="size-3 text-ink-mute" />
          </button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent align="start" sideOffset={6} className="w-64 p-3">
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-6 justify-items-center gap-1.5">
            {COLORS.map((hex, index) => {
              const name = localizedNames[hex] ?? COLOR_NAME_MAP[hex] ?? words.colors.numbered(index + 1)
              const active = value?.toLowerCase() === hex.toLowerCase()
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={name}
                  title={name}
                  aria-pressed={active}
                  data-slot="rich-text-editor-swatch"
                  onClick={() => pick(hex)}
                  style={{ backgroundColor: hex }}
                  className={cn(
                    'size-6 rounded-full outline-1 -outline-offset-1 outline-(--image-outline) touch-area pointer-coarse:size-9',
                    active && 'ring-2 ring-ink ring-offset-2 ring-offset-popover',
                    FOCUS_RING_SWATCH,
                  )}
                />
              )
            })}
          </div>
          <Button variant="ghost" size="sm" onClick={() => pick(null)} className="w-full justify-start">
            <Icon name="clearFilter" />
            {ed.defaultColor}
          </Button>
          <Disclosure label={ed.moreColors}>
            <div className="pt-2">
              <ColorPicker
                inline
                value={customHex}
                swatches={[]}
                onValueChange={(hex) => {
                  setCustomHex(hex)
                  onSelect(hex)
                }}
              />
            </div>
          </Disclosure>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export type TableGridPopoverProps = {
  disabled?: boolean | undefined
  onInsert: (rows: number, cols: number) => void
  onOpenCustom: () => void
}

const GRID_ROWS = 6
const GRID_COLS = 8

/** Interactive table dimension picker popover with direct hover/keyboard insertion and Custom Table dialog trigger. */
export function TableGridPopover({ disabled = false, onInsert, onOpenCustom }: TableGridPopoverProps) {
  const ed = useWords().richTextEditor
  const [open, setOpen] = React.useState(false)
  const [hovered, setHovered] = React.useState<{ rows: number; cols: number }>({ rows: 2, cols: 3 })
  const gridRef = React.useRef<HTMLDivElement | null>(null)

  const commit = (rows: number, cols: number) => {
    setOpen(false)
    onInsert(rows, cols)
  }

  const moveCellFocus = (nextRows: number, nextCols: number) => {
    const r = Math.max(1, Math.min(GRID_ROWS, nextRows))
    const c = Math.max(1, Math.min(GRID_COLS, nextCols))
    setHovered({ rows: r, cols: c })
    const index = (r - 1) * GRID_COLS + (c - 1)
    const buttons = gridRef.current?.querySelectorAll<HTMLButtonElement>('button')
    buttons?.[index]?.focus()
  }

  const handleGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const el = gridRef.current
    if (!el) return
    const rtl = (el.ownerDocument.defaultView ?? window).getComputedStyle(el).direction === 'rtl'
    const stepForward = rtl ? -1 : 1
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveCellFocus(hovered.rows, hovered.cols + stepForward)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveCellFocus(hovered.rows, hovered.cols - stepForward)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveCellFocus(hovered.rows + 1, hovered.cols)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveCellFocus(hovered.rows - 1, hovered.cols)
    } else if (event.key === 'Home') {
      event.preventDefault()
      moveCellFocus(hovered.rows, 1)
    } else if (event.key === 'End') {
      event.preventDefault()
      moveCellFocus(hovered.rows, GRID_COLS)
    }
  }

  return (
    <Popover
      open={disabled ? false : open}
      onOpenChange={(next) => {
        if (!disabled) setOpen(next)
      }}
    >
      <Tooltip label={ed.table}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-slot="button"
            data-toolbar-nav=""
            data-disabled={disabled ? '' : undefined}
            aria-label={ed.table}
            aria-disabled={disabled ? true : undefined}
            tabIndex={-1}
            onClick={disabled ? (e) => e.preventDefault() : undefined}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
              'data-disabled:pointer-events-none data-disabled:opacity-50',
            )}
          >
            <Icon name="layout" />
          </button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent align="start" sideOffset={6} className="w-60 p-3">
        <div className="flex flex-col gap-2">
          <div className="text-xs font-medium text-ink-soft tabular-nums">
            {ed.tableGridDimension(hovered.cols, hovered.rows)}
          </div>
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 2D roving arrow navigation across dimension picker buttons */}
          <div
            ref={gridRef}
            role="group"
            aria-label={ed.table}
            onKeyDown={handleGridKeyDown}
            className="grid grid-cols-8 gap-1"
          >
            {Array.from({ length: GRID_ROWS * GRID_COLS }, (_, idx) => {
              const row = Math.floor(idx / GRID_COLS) + 1
              const col = (idx % GRID_COLS) + 1
              const active = row <= hovered.rows && col <= hovered.cols
              const current = row === hovered.rows && col === hovered.cols
              return (
                <button
                  key={`${row}x${col}`}
                  type="button"
                  tabIndex={current ? 0 : -1}
                  aria-label={ed.tableGridDimension(col, row)}
                  onMouseEnter={() => setHovered({ rows: row, cols: col })}
                  onFocus={() => setHovered({ rows: row, cols: col })}
                  onClick={() => commit(row, col)}
                  className={cn(
                    'size-5 rounded-xs border transition-colors',
                    active ? 'border-accent-mark bg-selected' : 'border-line bg-paper hover:border-input',
                    FOCUS_RING,
                  )}
                />
              )
            })}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => {
              setOpen(false)
              onOpenCustom()
            }}
          >
            {ed.customTable}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export type HyperlinkDialogValues = {
  href: string
  text: string
  title: string
  target: string
}

export type HyperlinkDialogProps = {
  open: boolean
  editing: boolean
  initial: HyperlinkDialogValues
  onOpenChange: (open: boolean) => void
  onSubmit: (values: HyperlinkDialogValues) => void
  onRemove?: (() => void) | undefined
}

export function HyperlinkDialog({ open, editing, initial, onOpenChange, onSubmit, onRemove }: HyperlinkDialogProps) {
  const ed = useWords().richTextEditor
  const [href, setHref] = React.useState(initial.href)
  const [text, setText] = React.useState(initial.text)
  const [title, setTitle] = React.useState(initial.title)
  const [target, setTarget] = React.useState(initial.target || '_blank')
  const [error, setError] = React.useState<string | undefined>(undefined)

  React.useEffect(() => {
    if (!open) return
    setHref(initial.href)
    setText(initial.text)
    setTitle(initial.title)
    setTarget(initial.target || '_blank')
    setError(undefined)
  }, [open, initial.href, initial.text, initial.title, initial.target])

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault()
    const normalized = normalizeEditorUrl(href)
    if (!normalized) {
      setError(ed.linkUrlInvalid)
      return
    }
    onSubmit({ href: normalized, text: text.trim() || normalized, title: title.trim(), target })
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={ed.linkDialogTitle}
      footer={
        <>
          {editing && onRemove ? (
            <Button
              variant="destructive"
              onClick={() => {
                onRemove()
                onOpenChange(false)
              }}
            >
              {ed.removeLink}
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ed.cancel}
          </Button>
          <Button variant="default" onClick={() => submit()}>
            {editing ? ed.apply : ed.insert}
          </Button>
        </>
      }
    >
      <form onSubmit={submit}>
        <Column gap="md">
          <FormField label={ed.linkUrl} error={error} required>
            <Input
              value={href}
              onChange={(e) => {
                setHref(e.target.value)
                if (error) setError(undefined)
              }}
              placeholder={ed.linkUrlPlaceholder}
              autoFocus
            />
          </FormField>
          <FormField label={ed.linkText}>
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={ed.linkTextPlaceholder} />
          </FormField>
          <FormField label={ed.linkTitle}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={ed.linkTitlePlaceholder} />
          </FormField>
          <FormField label={ed.linkTarget}>
            <Select
              value={target}
              onValueChange={setTarget}
              options={[
                { value: '_blank', label: ed.targetBlank },
                { value: '_self', label: ed.targetSelf },
                { value: '_parent', label: ed.targetParent },
                { value: '_top', label: ed.targetTop },
              ]}
            />
          </FormField>
        </Column>
      </form>
    </Dialog>
  )
}

export type TableDialogValues = {
  cols: number
  rows: number
  width: string
  height: string
  header: boolean
  altRows: boolean
  dashedBorders: boolean
  resizable: boolean
}

export type TableDialogProps = {
  open: boolean
  editing: boolean
  initial: TableDialogValues
  onOpenChange: (open: boolean) => void
  onSubmit: (values: TableDialogValues) => void
}

export function TableDialog({ open, editing, initial, onOpenChange, onSubmit }: TableDialogProps) {
  const ed = useWords().richTextEditor
  const [cols, setCols] = React.useState(String(initial.cols))
  const [rows, setRows] = React.useState(String(initial.rows))
  const [width, setWidth] = React.useState(initial.width)
  const [height, setHeight] = React.useState(initial.height)
  const [header, setHeader] = React.useState(initial.header)
  const [altRows, setAltRows] = React.useState(initial.altRows)
  const [dashedBorders, setDashedBorders] = React.useState(initial.dashedBorders)
  const [resizable, setResizable] = React.useState(initial.resizable)
  const [widthError, setWidthError] = React.useState<string | undefined>(undefined)
  const [heightError, setHeightError] = React.useState<string | undefined>(undefined)

  React.useEffect(() => {
    if (!open) return
    setCols(String(initial.cols))
    setRows(String(initial.rows))
    setWidth(initial.width)
    setHeight(initial.height)
    setHeader(initial.header)
    setAltRows(initial.altRows)
    setDashedBorders(initial.dashedBorders)
    setResizable(initial.resizable)
    setWidthError(undefined)
    setHeightError(undefined)
  }, [open, initial])

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault()
    const badW = isInvalidDimensionInput(width)
    const badH = isInvalidDimensionInput(height)
    if (badW || badH) {
      setWidthError(badW ? ed.invalidDimension : undefined)
      setHeightError(badH ? ed.invalidDimension : undefined)
      return
    }
    const parsedCols = Math.max(1, Math.min(20, Number.parseInt(cols, 10) || 3))
    const parsedRows = Math.max(1, Math.min(50, Number.parseInt(rows, 10) || 3))
    onSubmit({
      cols: parsedCols,
      rows: parsedRows,
      width: sanitizeDimension(width) ?? '',
      height: sanitizeDimension(height) ?? '',
      header,
      altRows,
      dashedBorders,
      resizable,
    })
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? ed.tableProperties : ed.tableDialogTitle}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ed.cancel}
          </Button>
          <Button variant="default" onClick={() => submit()}>
            {editing ? ed.apply : ed.insert}
          </Button>
        </>
      }
    >
      <form onSubmit={submit}>
        <Column gap="md">
          {!editing ? (
            <div className="grid grid-cols-2 gap-3">
              <FormField label={ed.tableColumns}>
                <Input type="number" min={1} max={20} value={cols} onChange={(e) => setCols(e.target.value)} autoFocus />
              </FormField>
              <FormField label={ed.tableRows}>
                <Input type="number" min={1} max={50} value={rows} onChange={(e) => setRows(e.target.value)} />
              </FormField>
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <FormField label={ed.tableWidth} error={widthError}>
              <Input
                value={width}
                onChange={(e) => {
                  setWidth(e.target.value)
                  if (widthError) setWidthError(undefined)
                }}
                placeholder="auto"
              />
            </FormField>
            <FormField label={ed.tableHeight} error={heightError}>
              <Input
                value={height}
                onChange={(e) => {
                  setHeight(e.target.value)
                  if (heightError) setHeightError(undefined)
                }}
                placeholder="auto"
              />
            </FormField>
          </div>
          <Column gap="sm">
            <Checkbox checked={header} onCheckedChange={(v) => setHeader(v === true)} label={ed.tableHeader} />
            <Checkbox checked={altRows} onCheckedChange={(v) => setAltRows(v === true)} label={ed.tableAltRows} />
            <Checkbox checked={dashedBorders} onCheckedChange={(v) => setDashedBorders(v === true)} label={ed.tableDashedBorders} />
            <Checkbox checked={resizable} onCheckedChange={(v) => setResizable(v === true)} label={ed.tableResizable} />
          </Column>
        </Column>
      </form>
    </Dialog>
  )
}

export type ImageDialogValues = {
  src: string
  width: string
  height: string
  alt: string
  title: string
  caption: string
  display: RichTextEditorImageDisplay
  align: 'left' | 'center' | 'right'
  resizable: boolean
}

export type ImageDialogProps = {
  open: boolean
  editing: boolean
  initial: ImageDialogValues
  onOpenChange: (open: boolean) => void
  onUploadImage?: ((file: File) => string | Promise<string>) | undefined
  onSubmit: (values: ImageDialogValues) => void
}

export function ImageDialog({ open, editing, initial, onOpenChange, onUploadImage, onSubmit }: ImageDialogProps) {
  const ed = useWords().richTextEditor
  const fileRef = React.useRef<HTMLInputElement | null>(null)
  const [src, setSrc] = React.useState(initial.src)
  const [width, setWidth] = React.useState(initial.width)
  const [height, setHeight] = React.useState(initial.height)
  const [alt, setAlt] = React.useState(initial.alt)
  const [title, setTitle] = React.useState(initial.title)
  const [caption, setCaption] = React.useState(initial.caption)
  const [display, setDisplay] = React.useState<RichTextEditorImageDisplay>(initial.display)
  const [align, setAlign] = React.useState<'left' | 'center' | 'right'>(initial.align)
  const [resizable, setResizable] = React.useState(initial.resizable)
  const [error, setError] = React.useState<string | undefined>(undefined)
  const [widthError, setWidthError] = React.useState<string | undefined>(undefined)
  const [heightError, setHeightError] = React.useState<string | undefined>(undefined)
  const uploadSessionRef = React.useRef(0)

  React.useEffect(() => {
    uploadSessionRef.current += 1
    if (!open) return
    setSrc(initial.src)
    setWidth(initial.width)
    setHeight(initial.height)
    setAlt(initial.alt)
    setTitle(initial.title)
    setCaption(initial.caption)
    setDisplay(initial.display)
    setAlign(initial.align)
    setResizable(initial.resizable)
    setError(undefined)
    setWidthError(undefined)
    setHeightError(undefined)
  }, [open, initial])

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const session = ++uploadSessionRef.current
    if (onUploadImage) {
      try {
        const uploaded = await onUploadImage(file)
        if (uploadSessionRef.current !== session) return
        if (isSafeEditorUrl(uploaded, true)) {
          setSrc(uploaded)
          setAlt((prev) => prev || file.name.replace(/\.[^.]+$/, ''))
          setError(undefined)
        } else {
          setError(ed.imageUrlInvalid)
        }
      } catch (err) {
        if (uploadSessionRef.current !== session) return
        setError(err instanceof Error && err.message ? err.message : ed.imageUploadFailed)
      }
      return
    }
    if (file.size > MAX_EMBEDDED_IMAGE_BYTES) {
      setError(ed.imageTooLarge)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (uploadSessionRef.current !== session) return
      const result = typeof reader.result === 'string' ? reader.result : ''
      if (isSafeEditorUrl(result, true)) {
        setSrc(result)
        setAlt((prev) => prev || file.name.replace(/\.[^.]+$/, ''))
        setError(undefined)
      } else {
        setError(ed.imageUrlInvalid)
      }
    }
    reader.onerror = () => {
      if (uploadSessionRef.current !== session) return
      setError(ed.imageUploadFailed)
    }
    reader.readAsDataURL(file)
  }

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault()
    const trimmed = src.trim()
    if (!isSafeEditorUrl(trimmed, true)) {
      setError(ed.imageUrlInvalid)
      return
    }
    const badW = isInvalidDimensionInput(width)
    const badH = isInvalidDimensionInput(height)
    if (badW || badH) {
      setWidthError(badW ? ed.invalidDimension : undefined)
      setHeightError(badH ? ed.invalidDimension : undefined)
      return
    }
    onSubmit({
      src: trimmed,
      width: sanitizeDimension(width) ?? '',
      height: sanitizeDimension(height) ?? '',
      alt: alt.trim(),
      title: title.trim(),
      caption: caption.trim(),
      display,
      align,
      resizable,
    })
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      width="lg"
      title={editing ? ed.imageProperties : ed.imageDialogTitle}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ed.cancel}
          </Button>
          <Button variant="default" onClick={() => submit()}>
            {editing ? ed.apply : ed.insert}
          </Button>
        </>
      }
    >
      <form onSubmit={submit}>
        <Column gap="md">
          <div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" onChange={handleFile} className="sr-only" />
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Icon name="upload" />
              {ed.imageUpload}
            </Button>
          </div>
          <FormField label={ed.imageUrl} error={error} required>
            <Input
              value={src}
              onChange={(e) => {
                setSrc(e.target.value)
                if (error) setError(undefined)
              }}
              placeholder={ed.imageUrlPlaceholder}
              autoFocus
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={ed.imageWidth} error={widthError}>
              <Input
                value={width}
                onChange={(e) => {
                  setWidth(e.target.value)
                  if (widthError) setWidthError(undefined)
                }}
                placeholder="auto"
              />
            </FormField>
            <FormField label={ed.imageHeight} error={heightError}>
              <Input
                value={height}
                onChange={(e) => {
                  setHeight(e.target.value)
                  if (heightError) setHeightError(undefined)
                }}
                placeholder="auto"
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={ed.imageAlt}>
              <Input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder={ed.imageAltPlaceholder} />
            </FormField>
            <FormField label={ed.imageTitle}>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={ed.linkTitlePlaceholder} />
            </FormField>
          </div>
          <FormField label={ed.imageCaption}>
            <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder={ed.imageCaptionPlaceholder} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={ed.imageDisplay}>
              <Select
                value={display}
                onValueChange={(v) => setDisplay(v === 'inline' ? 'inline' : 'block')}
                options={[
                  { value: 'block', label: ed.displayBlock },
                  { value: 'inline', label: ed.displayInline },
                ]}
              />
            </FormField>
            <FormField label={ed.alignment}>
              <Select
                value={align}
                onValueChange={(v) => setAlign(v === 'left' || v === 'right' ? v : 'center')}
                options={[
                  { value: 'left', label: ed.alignLeft },
                  { value: 'center', label: ed.alignCenter },
                  { value: 'right', label: ed.alignRight },
                ]}
              />
            </FormField>
          </div>
          <Checkbox checked={resizable} onCheckedChange={(v) => setResizable(v === true)} label={ed.imageResizable} />
        </Column>
      </form>
    </Dialog>
  )
}

export type SearchReplaceBarProps = {
  query: string
  replacement: string
  caseSensitive: boolean
  showReplace: boolean
  matchIndex: number
  matchTotal: number
  readOnly: boolean
  inputRef: React.RefObject<HTMLInputElement | null>
  onQueryChange: (next: string) => void
  onReplacementChange: (next: string) => void
  onToggleCase: () => void
  onToggleReplace: () => void
  onPrev: () => void
  onNext: () => void
  onReplace: () => void
  onReplaceAll: () => void
  onClose: () => void
}

/** Docked quick Search & Replace bar (`Ctrl+F` / `Ctrl+H`) inside the editor header. */
export function SearchReplaceBar({
  query,
  replacement,
  caseSensitive,
  showReplace,
  matchIndex,
  matchTotal,
  readOnly,
  inputRef,
  onQueryChange,
  onReplacementChange,
  onToggleCase,
  onToggleReplace,
  onPrev,
  onNext,
  onReplace,
  onReplaceAll,
  onClose,
}: SearchReplaceBarProps) {
  const ed = useWords().richTextEditor
  const countText = !query ? '' : matchTotal === 0 ? ed.noMatches : ed.matchCount(matchIndex + 1, matchTotal)

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape closes search bar from any child control
    <div
      data-slot="rich-text-editor-search"
      role="search"
      aria-label={ed.find}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          onClose()
        }
      }}
      className="flex flex-col gap-1.5 border-b border-line bg-paper-2 px-2 py-1.5"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {!readOnly ? (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={ed.showReplace}
            aria-pressed={showReplace}
            onClick={onToggleReplace}
          >
            <Icon name={showReplace ? 'chevronUp' : 'chevronDown'} />
          </Button>
        ) : null}
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={ed.searchPlaceholder}
          aria-label={ed.searchPlaceholder}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (e.shiftKey) onPrev()
              else onNext()
            }
          }}
          className="h-(--control-sm) min-w-40 flex-1"
        />
        <span aria-live="polite" className="min-w-14 text-end text-xs text-ink-mute tabular-nums">
          {countText}
        </span>
        <Button
          variant="ghost"
          size="xs"
          aria-label={ed.caseSensitive}
          aria-pressed={caseSensitive}
          onClick={onToggleCase}
          className={cn(caseSensitive && 'bg-selected text-selected-ink')}
        >
          Aa
        </Button>
        <Button variant="ghost" size="icon-xs" aria-label={ed.previousMatch} disabled={matchTotal === 0} onClick={onPrev}>
          <Icon name="chevronUp" />
        </Button>
        <Button variant="ghost" size="icon-xs" aria-label={ed.nextMatch} disabled={matchTotal === 0} onClick={onNext}>
          <Icon name="chevronDown" />
        </Button>
        <Button variant="ghost" size="icon-xs" aria-label={ed.closeSearch} onClick={onClose}>
          <Icon name="close" />
        </Button>
      </div>
      {showReplace && !readOnly ? (
        <div className="flex flex-wrap items-center gap-1.5 ps-7">
          <Input
            value={replacement}
            onChange={(e) => onReplacementChange(e.target.value)}
            placeholder={ed.replacePlaceholder}
            aria-label={ed.replacePlaceholder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onReplace()
              }
            }}
            className="h-(--control-sm) min-w-40 flex-1"
          />
          <Button variant="outline" size="xs" disabled={matchTotal === 0} onClick={onReplace}>
            {ed.replace}
          </Button>
          <Button variant="outline" size="xs" disabled={matchTotal === 0} onClick={onReplaceAll}>
            {ed.replaceAll}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

export type PasteFormatBannerProps = {
  onChoose: (choice: 'keepFormat' | 'cleanFormat' | 'plainText') => void
  onDismiss: () => void
}

/** Non-modal paste choice strip shown when `pasteFormat="prompt"` intercepts formatted clipboard HTML. */
export function PasteFormatBanner({ onChoose, onDismiss }: PasteFormatBannerProps) {
  const ed = useWords().richTextEditor
  return (
    <div
      data-slot="rich-text-editor-paste-banner"
      role="region"
      aria-label={ed.pastePrompt}
      className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper-2 px-3 py-1.5 text-xs text-ink-soft"
    >
      <span>{ed.pastePrompt}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button variant="outline" size="xs" onClick={() => onChoose('keepFormat')}>
          {ed.pasteKeep}
        </Button>
        <Button variant="outline" size="xs" onClick={() => onChoose('cleanFormat')}>
          {ed.pasteClean}
        </Button>
        <Button variant="outline" size="xs" onClick={() => onChoose('plainText')}>
          {ed.pastePlain}
        </Button>
        <Button variant="ghost" size="icon-xs" aria-label={ed.cancel} onClick={onDismiss}>
          <Icon name="close" />
        </Button>
      </div>
    </div>
  )
}
