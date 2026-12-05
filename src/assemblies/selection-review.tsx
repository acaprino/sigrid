// Review a proposed replacement against the exact document and range it was made for.
import { closeHistory } from '@tiptap/pm/history'
import { useEditorState, type Editor } from '@tiptap/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../primitives/button'
import { useWords } from '../words'

type Review = {
  from: number
  to: number
  original: string
  doc: Editor['state']['doc']
} & ({ state: 'pending' | 'failed' } | { state: 'ready'; suggestion: string })

export function SelectionReview({ editor, suggest }: {
  editor: Editor
  suggest: (text: string, signal: AbortSignal) => string | Promise<string>
}) {
  const words = useWords().reviewText
  const [review, setReview] = useState<Review | null>(null)
  const request = useRef<AbortController | null>(null)
  const available = useEditorState({ editor, selector: ({ editor: current }) => {
    const { empty, $from, $to } = current.state.selection
    return !empty && $from.sameParent($to) && $from.parent.isTextblock
  } })
  function clear() {
    request.current?.abort()
    request.current = null
    setReview(null)
  }
  useEffect(() => {
    const invalidate = ({ transaction }: { transaction: Editor['state']['tr'] }) => {
      if (transaction.docChanged) clear()
    }
    editor.on('transaction', invalidate)
    return () => { editor.off('transaction', invalidate); request.current?.abort() }
  }, [editor])
  async function propose() {
    const { doc, selection } = editor.state
    const { from, to } = review ?? selection
    if (from === to || (review && review.doc !== doc)) return
    const original = doc.textBetween(from, to)
    const snapshot = { from, to, original, doc }
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setReview({ ...snapshot, state: 'pending' })
    try {
      const suggestion = await suggest(original, controller.signal)
      if (!controller.signal.aborted && doc === editor.state.doc) setReview({ ...snapshot, state: 'ready', suggestion })
    } catch {
      if (!controller.signal.aborted) setReview({ ...snapshot, state: 'failed' })
    }
  }
  function accept() {
    if (review?.state !== 'ready' || editor.state.doc !== review.doc || !editor.isEditable) return
    editor.view.dispatch(closeHistory(editor.state.tr).insertText(review.suggestion, review.from, review.to))
    editor.view.dispatch(closeHistory(editor.state.tr))
    clear()
    editor.view.focus()
  }
  return (
    <div data-slot="selection-review" className="flex flex-col items-start gap-2 border-t border-line p-2 text-sm text-ink">
      {!review && <Button variant="ghost" size="sm" disabled={!available} onClick={propose}>{words.review}</Button>}
      {review && <>
        <div role="status" aria-atomic="true" className="max-w-full break-words">
          {review.state === 'ready' ? <>
            <p><span className="text-ink-mute">{words.original} </span><del>{review.original}</del></p>
            <p><span className="text-ink-mute">{words.suggestion} </span><ins>{review.suggestion}</ins></p>
          </> : review.state === 'pending' ? words.working : words.failed}
        </div>
        <div className="flex flex-wrap gap-2">
          {review.state === 'ready' && <Button size="sm" variant="outline" onClick={accept}>{words.accept}</Button>}
          {review.state !== 'pending' && <Button size="sm" variant="ghost" onClick={propose}>{words.retry}</Button>}
          <Button size="sm" variant="ghost" onClick={() => { clear(); editor.view.focus() }}>{words.dismiss}</Button>
        </div>
      </>}
    </div>
  )
}
