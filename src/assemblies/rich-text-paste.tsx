// ProseMirror paste transactions for both visual editors. The Markdown source editor stays independent of TipTap.
import * as React from 'react'
import type { Editor } from '@tiptap/react'
import { closeHistory } from '@tiptap/pm/history'
import { Fragment, Slice } from '@tiptap/pm/model'
import { clipboardText, PasteFormatMenu, usePasteChoice, type Choice } from './editor-paste'
import { cleanPastedHtml, sanitizeEditorHtml, type RichTextEditorPasteFormat } from './rich-text-model'

// Keep literal markup out of both the HTML parser and TipTap's Markdown paste rules.
function insertText(editor: Editor, text: string) {
  if (!text) return
  const { schema, selection, tr } = editor.state
  const normalized = text.replace(/\r\n?/g, '\n')
  if (selection.$from.parent.type.spec.code || !normalized.includes('\n')) {
    tr.insertText(normalized)
  } else {
    const marks = selection.$from.marks()
    const lines = normalized.split('\n').map(line => schema.node('paragraph', null, line ? schema.text(line, marks) : undefined))
    tr.replaceSelection(new Slice(Fragment.fromArray(lines), 1, 1))
  }
  editor.view.dispatch(closeHistory(tr).setMeta('preventAutolink', true).scrollIntoView())
}

export function useRichPaste(editor: Editor | null, editable: boolean, fixed?: RichTextEditorPasteFormat) {
  const [format, setFormat] = React.useState<RichTextEditorPasteFormat>('keepFormat')
  const mode = fixed ?? format
  const { ask, banner } = usePasteChoice(editable && editor)
  const menu = React.useMemo(() => editable && !fixed ? (
    <PasteFormatMenu value={format} onChange={(next) => {
      setFormat(next)
      editor?.commands.focus()
    }} />
  ) : null, [editable, fixed, format, editor])

  function insert({ html, text }: { html: string; text: string }) {
    if (!editor || !editable || editor.isDestroyed || !editor.isEditable) return
    const { view } = editor
    const { doc, selection } = view.state
    const apply = (choice?: Choice) => {
      if (view.isDestroyed || !view.editable || view.state.doc !== doc || !view.state.selection.eq(selection)) return
      view.focus()
      if (!choice) return
      if (choice === 'plainText' || !html) {
        insertText(editor, text || clipboardText(html))
      } else {
        const safe = choice === 'cleanFormat' ? cleanPastedHtml(html) : sanitizeEditorHtml(html)
        if (safe) {
          view.dispatch(closeHistory(view.state.tr))
          view.pasteHTML(safe)
        } else insertText(editor, text)
      }
      view.dispatch(closeHistory(view.state.tr))
    }
    if (mode === 'prompt' && html) ask(apply)
    else apply(mode === 'prompt' ? 'plainText' : mode)
  }

  function onPasteCapture(event: React.ClipboardEvent) {
    if (!editable || mode === 'keepFormat' || event.clipboardData.files.length) return
    const html = event.clipboardData.getData('text/html')
    const text = event.clipboardData.getData('text/plain')
    if (!html && (!text || mode !== 'plainText')) return
    event.preventDefault()
    event.stopPropagation()
    insert({ html, text })
  }

  return { menu, banner, insert, onPasteCapture }
}
