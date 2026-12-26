// What the editors hand out as HTML. HTML squeezes a run of spaces into one, when the text is opened again and when
// somebody else reads it, so the spaces it would drop are written as non-breaking ones.
import { getHTMLFromFragment, type Editor } from '@tiptap/react'
import { Fragment, type Node as ProseMirrorNode } from '@tiptap/pm/model'
import type { RichTextEditorMode } from './rich-text-model'

export function editorHtml(editor: Editor, mode: RichTextEditorMode = 'html'): string {
  // Markdown is made from this HTML and has no use for non-breaking spaces.
  return mode === 'markdown' ? editor.getHTML() : getHTMLFromFragment(keepSpaces(editor.state.doc).content, editor.schema)
}

function keepSpaces(node: ProseMirrorNode): ProseMirrorNode {
  if (node.type.spec.code) return node
  const children: ProseMirrorNode[] = []
  // Whether a plain space here would be dropped: the line starts, or the text before ends with a space.
  let dropped = true
  node.forEach((child) => {
    if (!child.isText) {
      children.push(keepSpaces(child))
      dropped = child.type.name === 'hardBreak'
      return
    }
    // Every other space, counted from the last: that one stays plain, so the line can still break there.
    const text = child.text!.replace(/ +/g, (run, at: number) =>
      Array.from(run, (_, i) => ((run.length - 1 - i) % 2 === 1 || (i === 0 && at === 0 && dropped) ? '\u00a0' : ' ')).join(''),
    )
    dropped = child.text!.endsWith(' ')
    children.push(child.type.schema.text(text, child.marks))
  })
  return node.copy(Fragment.from(children))
}
