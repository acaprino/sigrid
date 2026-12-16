// The editor's paste preference and the one-paste choice. Only a direct menu command reads the system clipboard.
import * as React from 'react'
import { Icon } from '../icons'
import { ToolbarButton } from '../layout/toolbar'
import { Button } from '../primitives/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from '../primitives/dropdown-menu'
import { useWords } from '../words'
import { cleanPastedHtml, htmlToMarkdown, sanitizeEditorHtml, type RichTextEditorPasteFormat } from './rich-text-model'

export type Choice = Exclude<RichTextEditorPasteFormat, 'prompt'>

export function PasteFormatMenu({ value, onChange, markdown = false }: {
  value: RichTextEditorPasteFormat
  onChange: (format: RichTextEditorPasteFormat) => void
  markdown?: boolean
}) {
  const ed = useWords().richTextEditor
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ToolbarButton label={ed.pasteFormat} icon={<Icon name="clipboardList" />} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => {
          if (next === 'keepFormat' || next === 'cleanFormat' || next === 'plainText' || next === 'prompt') onChange(next)
        }}>
          <DropdownMenuRadioItem value="keepFormat">{markdown ? ed.pasteMarkdown : ed.pasteKeep}</DropdownMenuRadioItem>
          {!markdown && <DropdownMenuRadioItem value="cleanFormat">{ed.pasteClean}</DropdownMenuRadioItem>}
          <DropdownMenuRadioItem value="plainText">{ed.pastePlain}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="prompt">{ed.pasteAsk}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function usePasteChoice(resetKey: unknown, markdown = false, docId?: string) {
  const ed = useWords().richTextEditor
  const [pending, setPending] = React.useState<{ apply: (choice?: Choice) => void } | null>(null)
  React.useLayoutEffect(() => setPending(null), [resetKey, docId])
  const choose = (choice?: Choice) => {
    setPending(null)
    pending?.apply(choice)
  }
  const ask = React.useCallback((apply: (choice?: Choice) => void) => setPending({ apply }), [])
  const banner = pending && (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The buttons take focus. The group handles Escape and focus leaving all choices.
    <div
      data-slot="rich-text-editor-paste-banner"
      role="group"
      aria-label={ed.pastePrompt}
      onKeyDownCapture={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        choose()
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setPending(null)
      }}
      className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper-2 px-3 py-2 text-xs text-ink-soft"
    >
      <span>{ed.pastePrompt}</span>
      <div className="flex flex-wrap items-center gap-2">
        <Button autoFocus variant="outline" size="xs" onClick={() => choose('keepFormat')}>
          {markdown ? ed.pasteMarkdown : ed.pasteKeep}
        </Button>
        {!markdown && <Button variant="outline" size="xs" onClick={() => choose('cleanFormat')}>{ed.pasteClean}</Button>}
        <Button variant="outline" size="xs" onClick={() => choose('plainText')}>{ed.pastePlain}</Button>
        <Button variant="ghost" size="icon-xs" aria-label={ed.cancel} onClick={() => choose()}>
          <Icon name="close" />
        </Button>
      </div>
    </div>
  )
  return { ask, banner }
}

// Clipboard producers may provide only HTML. Preserve the boundaries between lines when extracting text.
export function clipboardText(html: string) {
  const { body } = new DOMParser().parseFromString(sanitizeEditorHtml(html), 'text/html')
  for (const line of body.querySelectorAll('p, div, li, br, tr, h1, h2, h3, h4, h5, h6')) line.after('\n')
  return body.textContent?.trimEnd() ?? ''
}

// Source panes accept literal source by default, even when the clipboard also contains syntax-highlighted HTML.
export function useSourcePaste(markdown: boolean, enabled: boolean, focus: () => void, docId?: string) {
  const [preferred, setPreferred] = React.useState<RichTextEditorPasteFormat>('plainText')
  const format = markdown && preferred === 'cleanFormat' ? 'keepFormat' : preferred
  const { ask, banner } = usePasteChoice(enabled && (markdown ? 'markdown' : 'html'), markdown, docId)
  const menu = React.useMemo(() => enabled ? (
    <PasteFormatMenu markdown={markdown} value={format} onChange={(next) => {
      setPreferred(next)
      // The menu restores its trigger in a microtask. Put the caret back once that has finished.
      requestAnimationFrame(focus)
    }} />
  ) : null, [enabled, markdown, format, focus])
  function capture(event: React.ClipboardEvent, insert: (content: string) => void) {
    if (!enabled || event.clipboardData.files.length) return
    const plain = event.clipboardData.getData('text/plain')
    if (format === 'plainText' && plain) return
    const html = event.clipboardData.getData('text/html')
    if (!html) return
    const text = plain || clipboardText(html)
    const apply = (choice?: Choice) => {
      focus()
      if (!choice) return
      const content = choice === 'plainText' ? text : markdown ? htmlToMarkdown(html)
        : choice === 'cleanFormat' ? cleanPastedHtml(html) : sanitizeEditorHtml(html)
      if (content) insert(content)
    }
    event.preventDefault()
    event.stopPropagation()
    if (format === 'prompt') ask(apply)
    else apply(format)
  }
  return { menu, banner, capture }
}
