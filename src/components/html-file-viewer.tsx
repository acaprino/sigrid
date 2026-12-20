// Read a local HTML file or a string in a sandboxed preview and inspect or copy its original source.
// Files and UTF-8 strings up to 5 MB. Only Preview renders markup. Scripts and external resources are blocked.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../icons'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Text } from '../primitives/layout'
import { Loading, Skeleton } from '../primitives/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../primitives/tabs'
import { useWords } from '../words'
import { CopyButton } from './copy-button'
import { Empty } from './empty'
import { Note } from './note'

/** 5 MB. Pass to FileDrop as maxFileBytes to keep the current file when a larger one is refused. */
export const HTML_FILE_MAX_BYTES = 5 * 1024 * 1024

export type HtmlFileViewerMode = 'preview' | 'source'

export type HtmlFileViewerProps = {
  /** A local HTML file, read as UTF-8. Takes precedence over `html`. */
  file?: File | null | undefined
  /** Raw HTML to show when there is no file. A string is never fetched as a URL. */
  html?: string | undefined
  /** Name shown above both views. Defaults to the file's name or the localised document label. */
  fileName?: string | undefined
  /** The active view when controlled by the app. */
  mode?: HtmlFileViewerMode | undefined
  /** The initial view when uncontrolled. Defaults to preview. */
  defaultMode?: HtmlFileViewerMode | undefined
  onModeChange?: ((mode: HtmlFileViewerMode) => void) | undefined
  /** Fill a pane with a defined height. Otherwise the viewer uses the theme's bounded scroll height. */
  fill?: boolean | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

// A UTF-16 code unit contributes at most three UTF-8 bytes. Only measure strings near the limit.
function tooLarge(text: string) {
  return text.length > HTML_FILE_MAX_BYTES ||
    (text.length * 3 > HTML_FILE_MAX_BYTES && new Blob([text]).size > HTML_FILE_MAX_BYTES)
}

// The result belongs to one File object, even when two consecutive choices share a name.
function useFileText(file: File | null | undefined, html: string) {
  const [read, setRead] = useState<{ file: File; text: string | null }>()
  const overLimit = useMemo(() => file ? file.size > HTML_FILE_MAX_BYTES : tooLarge(html), [file, html])
  useEffect(() => {
    if (!file || overLimit) {
      setRead(undefined)
      return
    }
    let current = true
    async function readFile(selected: File) {
      try {
        const text = await selected.text()
        if (current) setRead({ file: selected, text })
      } catch {
        if (current) setRead({ file: selected, text: null })
      }
    }
    void readFile(file)
    return () => { current = false }
  }, [file, overLimit])
  const text = file ? (read?.file === file ? read.text : undefined) : html
  return { text: overLimit ? null : text, overLimit }
}

// The empty sandbox isolates the origin and blocks scripts, forms, popups and top navigation.
// The CSP restricts fetches. Neither stops a link from replacing its own frame.
const POLICY = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:; font-src data:">`

function previewDocument(text: string) {
  // Even a small file can expand to hundreds of thousands of nodes. Bound the work before parsing.
  // This deliberately counts possible start tags, including those in comments. Source remains available.
  const start = /<[a-z]/gi
  let count = 0
  while (start.test(text)) {
    if (++count > 50_000) throw new RangeError('HTML preview too complex')
  }
  // Put the policy first in both parses. Never attach a parsed node to the host document.
  const doc = new DOMParser().parseFromString(POLICY + text, 'text/html')
  // Named forms and images can shadow properties on the parsed document in Firefox.
  const root = Document.prototype.querySelector.call(doc, 'html')!
  // SVG animations can change a link destination after parsing. Keep static SVG, including local <use>.
  for (const node of root.querySelectorAll(
    'script, noscript, iframe, frame, object, embed, base, link, meta[http-equiv], template, animate, animateMotion, animateTransform, set',
  )) node.remove()
  for (const node of root.querySelectorAll('a, area, math, math [*|href]')) {
    Element.prototype.removeAttribute.call(node, 'href')
    Element.prototype.removeAttribute.call(node, 'xlink:href')
  }
  for (const control of root.querySelectorAll('input, textarea, select, button')) control.setAttribute('disabled', '')
  for (const attr of ['autofocus', 'autoplay', 'contenteditable']) {
    root.removeAttribute(attr)
    for (const node of root.querySelectorAll(`[${attr}]`)) Element.prototype.removeAttribute.call(node, attr)
  }
  return POLICY + root.outerHTML
}

function HtmlPreview({ text, title }: { text: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [failed, setFailed] = useState(false)
  const words = useWords().htmlFileViewer
  useEffect(() => {
    const target = frame.current
    if (!target) return
    try {
      target.srcdoc = previewDocument(text)
      setFailed(false)
    } catch {
      // A host can forbid string HTML sinks through Trusted Types. Keep its policy and offer source.
      target.removeAttribute('srcdoc')
      setFailed(true)
    }
  }, [text])

  return (
    <>
      {failed && <Note tone="error" title={words.previewFailed} />}
      <iframe
        ref={frame}
        sandbox=""
        referrerPolicy="no-referrer"
        title={title}
        hidden={failed}
        className={cn('size-full border-0 bg-white scheme-light', FOCUS_RING_INSET)}
      />
    </>
  )
}

export function HtmlFileViewer({
  file, html = '', fileName, mode, defaultMode = 'preview', onModeChange, fill, animated, className,
}: HtmlFileViewerProps) {
  const words = useWords().htmlFileViewer
  const name = fileName?.trim() || file?.name || words.document
  const { text, overLimit } = useFileText(file, html)
  const [localMode, setLocalMode] = useState(defaultMode)
  const view = mode ?? localMode

  function select(next: HtmlFileViewerMode) {
    if (mode === undefined) setLocalMode(next)
    onModeChange?.(next)
  }

  return (
    <div
      data-slot="html-file-viewer"
      className={cn('min-h-0 min-w-0 overflow-hidden rounded-md border border-line bg-paper text-ink', fill ? 'h-full flex-1' : 'h-(--scroll-bounded)', className)}
    >
      <Tabs value={view} onValueChange={select} animated={animated} className="@container/html-viewer h-full gap-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 ps-2 @max-[26rem]/html-viewer:basis-full">
            <Icon name="code" className="shrink-0 text-ink-mute" />
            <Text variant="strong" dir="auto" truncate selectable>{name}</Text>
          </div>
          <TabsList aria-label={name} scroll className="min-w-0 max-w-full">
            <TabsTrigger value="preview" className="px-3">{words.preview}</TabsTrigger>
            <TabsTrigger value="source" className="px-3">{words.source}</TabsTrigger>
          </TabsList>
          <CopyButton label={words.copy} value={text ?? ''} disabled={!text} animated={animated} className="ms-auto" />
        </div>
        {text ? (
          <>
            <TabsContent value="preview" className="min-h-0 flex-1">
              {view === 'preview' && <HtmlPreview text={text} title={`${words.preview} · ${name}`} />}
            </TabsContent>
            <TabsContent value="source" className="min-h-0 flex-1 overflow-auto overscroll-contain bg-paper-2 p-4">
              {view === 'source' && <pre dir="ltr" className="select-text font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere"><code>{text}</code></pre>}
            </TabsContent>
          </>
        ) : (
          <TabsContent value={view} className="min-h-0 flex-1 overflow-auto p-4">
            {text === undefined ? (
              <Loading className="h-full"><Skeleton height="100%" /></Loading>
            ) : text === null ? (
              <Note tone="error" title={overLimit ? words.tooLarge : words.failed} />
            ) : (
              <Empty role="status" title={words.empty} fill />
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
