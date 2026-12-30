// Preview local Office and PDF files in an isolated ArtCraft worker. Opt into the same-origin editor
// and connect an app-authorised agent to the very document the person is editing.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Disclosure } from '../components/disclosure'
import { Note } from '../components/note'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Cluster, ScrollArea, Text } from '../primitives/layout'
import { ToggleGroup, ToggleGroupItem } from '../primitives/toggle-group'
import { useWords } from '../words'
import { AttachmentViewer, type ViewerPage } from './AttachmentViewer'

/** One document at a time, with the same size limit in preview and edit modes. */
export const ARTCRAFT_MAX_BYTES = 100 * 1024 * 1024
/** Accepted file types for FileDrop. Macro-enabled files are preview-only. */
export const ARTCRAFT_ACCEPT = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.ms-excel.sheet.macroEnabled.12': ['.xlsm'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'application/vnd.ms-powerpoint.presentation.macroEnabled.12': ['.pptm'],
}
const engines = { pdf: 'pdfcraft', docx: 'wordcraft', xlsx: 'gridcraft', xlsm: 'gridcraft', pptx: 'deckcraft', pptm: 'deckcraft' }

/** Choose the engine by extension, or by MIME for downloads with no extension. */
export function artCraftFileName({ name, type }: { name: string; type?: string }): string | undefined {
  if (name.includes('.')) return Object.prototype.hasOwnProperty.call(engines, name.split('.').pop()?.toLowerCase() ?? '') ? name : undefined
  const mime = type?.split(';')[0]?.toLowerCase()
  const suffix = Object.entries(ARTCRAFT_ACCEPT).find(([key]) => key.toLowerCase() === mime)?.[1][0]
  return suffix && name ? name + suffix : undefined
}

export type ArtCraftMode = 'preview' | 'editor' | 'agent'
export type ArtCraftTool = { name: string; description: string; inputSchema: Record<string, unknown> }
export type ArtCraftAgent = {
  readonly tools: readonly ArtCraftTool[]
  /** Authorise each call in your app. Await one result before starting the next. */
  call(name: string, args?: Record<string, unknown>): Promise<unknown>
}
export type ArtCraftDocumentProps = {
  /** A local file. Changing the File object closes the current session, even for the same name. */
  file: File
  /** Public same-origin directory prepared by sigrid-artcraft. Defaults to /artcraft/. */
  assets?: string
  /** Show the manual editor for PDF, DOCX, XLSX and PPTX. Defaults to read-only. */
  editable?: boolean
  /** With editable, offers live agent mode. Receives null on revocation, navigation or close. */
  onAgentChange?: (agent: ArtCraftAgent | null) => void
  /** Store the edited copy. By default the browser downloads it. Reject on a storage failure. */
  onSave?: (file: File) => void | Promise<void>
  /** Offer a separate action to attach a snapshot to a draft. */
  onAttach?: (file: File) => void | Promise<void>
  /** Guard file replacement and navigation while a copy has not been saved. */
  onDirtyChange?: (dirty: boolean) => void
  onModeChange?: (mode: ArtCraftMode) => void
  animated?: boolean
  /** Height of the document pane. Defaults to the bounded scroll height. */
  className?: string
}

type Session = {
  agent?: ArtCraftAgent
  close(): void
  save(): Promise<File>
  undo(): Promise<unknown>
  warnings: string[]
}
type Bridge = {
  openEditor(host: HTMLElement, file: File, options: {
    url: string; signal: AbortSignal; mode: 'editor' | 'agent'; onDirty(value: boolean): void
    onSave(file: File): void
  }): Promise<Session>
}
type Rendered = ViewerPage & { text?: string }
type Reply = { pages?: ViewerPage[]; warnings: string[]; page: number; png: Uint8Array<ArrayBuffer>; text: string; error?: string }

function assetsURL(path: string) {
  const base = new URL(path.endsWith('/') ? path : path + '/', location.href)
  if (base.origin !== location.origin || !/^https?:$/.test(base.protocol)) throw new Error('Expected same-origin ArtCraft assets')
  return base.href
}

function Preview({ file, assets, engine, animated }: ArtCraftDocumentProps & { assets: string; engine: string }) {
  const words = useWords()
  const [pages, setPages] = useState<Rendered[]>([])
  const [current, setCurrent] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [turns, setTurns] = useState(0)
  const [warnings, setWarnings] = useState<string[]>([])
  const [failed, setFailed] = useState(false)
  const request = useRef<(index: number) => void>(undefined)
  useEffect(() => {
    let worker: Worker | undefined
    let disposed = false
    const urls = new Set<string>()
    const requested = new Set<number>()
    function fail() {
      if (!disposed) setFailed(true)
      worker?.terminate()
    }
    try {
      worker = new Worker(assetsURL(assets) + 'worker.mjs', { type: 'module' })
      worker.onerror = fail
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (disposed) return
        if (data.error || data.pages?.length === 0) return fail()
        setWarnings(data.warnings)
        if (data.pages) return setPages(data.pages)
        const src = URL.createObjectURL(new Blob([data.png], { type: 'image/png' }))
        urls.add(src)
        setPages(list => list.map((item, index) => index === data.page ? { ...item, src, text: data.text } : item))
      }
      request.current = page => {
        if (requested.has(page)) return
        requested.add(page)
        worker?.postMessage({ page })
      }
      void file.arrayBuffer().then(buffer => {
        if (!disposed) worker?.postMessage({ engine, bytes: new Uint8Array(buffer) }, [buffer])
      }).catch(fail)
    } catch { fail() }
    return () => {
      disposed = true
      request.current = undefined
      worker?.terminate()
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [assets, engine, file])
  const text = pages[current]?.text
  return <>
    <div className="min-h-0 flex-1">
      <AttachmentViewer presentation="inline" title={file.name} pages={pages} animated={animated} bounded={false}
        status={failed ? { kind: 'error', message: words.artCraft.failed } : pages.length ? { kind: 'ready' } : { kind: 'loading', label: words.loading.label }}
        onNeedPage={index => request.current?.(index)} onCurrentPageChange={setCurrent}
        zoom={zoom} onZoomChange={setZoom} rotation={turns} onRotationChange={setTurns} />
    </div>
    {!failed && text && <Disclosure label={words.artCraft.text}>
      <div className="h-32"><ScrollArea aria-label={words.artCraft.text} fill><Text pre>{text}</Text></ScrollArea></div>
    </Disclosure>}
    <Warnings warnings={warnings} />
  </>
}

function Warnings({ warnings }: { warnings: string[] }) {
  const title = useWords().artCraft.warnings
  return warnings.length ? <Disclosure label={title} summary={warnings.length}>
    <div className="h-32"><ScrollArea aria-label={title} fill><Note tone="warning" title={title} items={warnings} /></ScrollArea></div>
  </Disclosure> : null
}

export function download(file: File) {
  const link = document.createElement('a')
  link.download = file.name
  link.href = URL.createObjectURL(file)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

/** A local document workspace. Preview uses AttachmentViewer and needs no editor or agent. */
export function ArtCraftDocument(props: ArtCraftDocumentProps) {
  const { file, assets = '/artcraft/', editable, onAgentChange } = props
  const words = useWords().artCraft
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const engine = Object.prototype.hasOwnProperty.call(engines, ext) ? engines[ext as keyof typeof engines] : undefined
  // A new File with the same name is a different document. Remount before displaying any old pixels or tools.
  const [identity, setIdentity] = useState({ file, assets, id: 0 })
  if (identity.file !== file || identity.assets !== assets) setIdentity({ file, assets, id: identity.id + 1 })
  if (!file.size || file.size > ARTCRAFT_MAX_BYTES || !engine || !file.name.includes('.')) {
    return <Note tone="error" title={words.unsupported} />
  }
  const macro = ext === 'xlsm' || ext === 'pptm'
  return <Workspace key={identity.id} {...props} assets={assets} engine={engine}
    editable={editable && !macro} onAgentChange={editable && !macro ? onAgentChange : undefined} macro={macro} />
}

function Workspace({ file, assets, engine, editable, macro, onAgentChange, onModeChange, onSave = download, onAttach,
  onDirtyChange, animated, className }: ArtCraftDocumentProps & { engine: string; assets: string; macro: boolean }) {
  const { artCraft: words, common, loading } = useWords()
  const [mode, setMode] = useState<ArtCraftMode>('preview')
  const [copy, setCopy] = useState(file)
  const saved = useRef(file)
  const editVersion = useRef(0)
  function changed() {
    setAttached(false)
    editVersion.current++
    setDirty(true)
  }
  const [session, setSession] = useState<Session>()
  const [failed, setFailed] = useState(false)
  const [actionFailed, setActionFailed] = useState(false)
  const [attached, setAttached] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onSave, onDirtyChange })
  const editing = mode !== 'preview' && editable
  const enableTools = useRef(false)
  const canConnect = Boolean(onAgentChange)
  useLayoutEffect(() => { callbacks.current = { onSave, onDirtyChange } })
  useEffect(() => {
    callbacks.current.onDirtyChange?.(dirty)
    if (!dirty) return
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [dirty])

  useEffect(() => {
    if (!editing) return
    const controller = new AbortController()
    const { signal } = controller
    let active: Session | undefined
    async function open() {
      const base = assetsURL(assets)
      const bridge: Bridge = await import(/* @vite-ignore */ base + 'editor.js')
      if (signal.aborted || !host.current) return
      active = await bridge.openEditor(host.current, copy, {
        signal, mode: enableTools.current ? 'agent' : 'editor', url: base + 'editors/' + engine + '/index.html',
        // Some editors clear their flag before the host has persisted the copy.
        onDirty: value => { if (!signal.aborted && value) changed() },
        onSave: file => {
          if (signal.aborted) return
          const revision = editVersion.current
          void Promise.resolve().then(() => callbacks.current.onSave(file)).then(() => {
            if (signal.aborted || revision !== editVersion.current || file.name !== copy.name) return
            saved.current = file
            setDirty(false)
          }).catch(() => {
            if (!signal.aborted) { changed(); setActionFailed(true) }
          })
        },
      })
      if (signal.aborted) active.close()
      else setSession(active)
    }
    void open().catch(() => { if (!signal.aborted) setFailed(true) })
    return () => {
      controller.abort()
      active?.close()
      setSession(undefined)
      setFailed(false)
    }
  }, [editing, assets, engine, copy])

  useLayoutEffect(() => {
    const agent = session?.agent
    if (mode !== 'agent' || !onAgentChange || !agent || !editing) return
    let connected = true
    onAgentChange({
      tools: agent.tools,
      async call(name, args) {
        if (!connected) throw new Error('ArtCraft agent disconnected')
        const result = await agent.call(name, args)
        if (!name.startsWith('read_') && !(name === 'replace_text' && (result as { replaced?: number })?.replaced === 0)) changed()
        if (!connected) throw new Error('ArtCraft agent disconnected')
        return result
      },
    })
    return () => { connected = false; onAgentChange(null) }
  }, [mode, onAgentChange, session, editing])

  async function run(action: () => Promise<void>) {
    if (busy) return false
    setBusy(true)
    setActionFailed(false)
    try { await action(); return true }
    catch { setActionFailed(true); return false }
    finally { setBusy(false) }
  }

  function change(next: ArtCraftMode) {
    if (next === mode || busy) return
    void run(async () => {
      // Manual and agent edits share the iframe. Snapshot before returning to the worker.
      if (mode === 'preview') enableTools.current = canConnect
      if (next === 'preview' && session) setCopy(dirty ? await session.save() : saved.current)
      setMode(next)
      onModeChange?.(next)
    })
  }
  const save = (attach = false) => run(async () => {
    const snapshot = session ? await session.save() : copy
    const revision = editVersion.current
    if (attach && onAttach) await onAttach(snapshot)
    else await onSave(snapshot)
    if (revision !== editVersion.current) return
    setAttached(attach)
    saved.current = snapshot
    setDirty(false)
  })
  return <div className="flex min-w-0 flex-col gap-2" data-slot="artcraft-document" data-mode={mode}>
    {editable && <Cluster wrap gap="sm">
      <ToggleGroup fill className="max-w-sm" aria-label={words.mode} value={mode} onValueChange={change} animated={animated}>
        <ToggleGroupItem value="preview" disabled={busy}>{words.preview}</ToggleGroupItem>
        <ToggleGroupItem value="editor" disabled={busy}>{words.editor}</ToggleGroupItem>
        {canConnect && (!session || session.agent) && <ToggleGroupItem value="agent" disabled={busy}>{words.agent}</ToggleGroupItem>}
      </ToggleGroup>
      {session && <Button variant="ghost" size="sm" disabled={busy} onAction={() => run(async () => { await session.undo(); changed() })}>{common.undo}</Button>}
      {(session || dirty) && <Button variant="outline" size="sm" disabled={busy || (editing && !session)} onAction={() => save()}>{words.save}</Button>}
      {onAttach && (session || dirty || attached) && <Button variant="outline" size="sm"
        disabled={attached || busy || (editing && !session)} onAction={() => save(true)}>{attached ? words.attached : words.attach}</Button>}
      {dirty && <Text variant="caption" role="status">{words.changed}</Text>}
    </Cluster>}
    {macro && <Text variant="caption">{words.readonly}</Text>}
    {actionFailed && <Note tone="error" title={words.failure} />}
    <div className={cn('flex h-(--scroll-bounded) min-w-0 flex-col overflow-hidden rounded-md border border-line bg-paper', className)}>
      {editing ? <>
        {failed ? <Note tone="error" title={words.failed} /> : !session && <Text role="status">{loading.label}</Text>}
        <div ref={host} className="min-h-0 flex-1" />
        {session && <Warnings warnings={session.warnings} />}
      </> : <Preview file={copy} assets={assets} engine={engine} animated={animated} />}
    </div>
  </div>
}
