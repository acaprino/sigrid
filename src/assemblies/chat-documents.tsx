import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Note } from '../components/note'
import { PromptInput } from '../components/prompt-input'
import { Icon } from '../icons'
import { Button } from '../primitives/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../primitives/dialog'
import { Text } from '../primitives/layout'
import { useWords } from '../words'
import { ArtCraftDocument, artCraftFileName, download, type ArtCraftAgent } from './artcraft-document'
import type { ChatAttachment } from './chat-model'

type Call = { tool: string; args: Record<string, unknown> }
export type ChatDocumentStep = Call & { result: unknown }
/** Pick one action at a time. Only the live editor executes it. Never send the File or a capability to the model. */
export type ChatDocumentAgent = (request: {
  prompt: string
  format: string
  tools: ArtCraftAgent['tools']
  steps: readonly ChatDocumentStep[]
  signal: AbortSignal
}) => Promise<Call | { message: string }>

export type ChatDocumentOptions = {
  /** Directory prepared by sigrid-artcraft. Defaults to /artcraft/. */
  assets?: string
  /** Set false for a read-only chat. */
  editable?: boolean
  /** Enables the live prompt in editable documents. */
  agent?: ChatDocumentAgent
  /** Store a copy without changing the original. Defaults to a browser download. */
  onSave?: (copy: File, original: ChatAttachment) => void | Promise<void>
  /** Offer Attach a copy beside Save. Return after adding the snapshot to the composer. */
  onAttach?: (copy: File, original: ChatAttachment) => void | Promise<void>
  /** Change on thread or account switch to revoke the workspace. */
  sessionKey?: string
}

type Selection = { attachment: ChatAttachment; trigger: HTMLElement }
const OpenDocument = createContext<((selection: Selection) => void) | null>(null)

export type ChatAttachmentButtonProps = { attachment: ChatAttachment; disabled?: boolean; children?: ReactNode }

/** The same document action in an app card, the composer and either side of the thread. */
export function ChatAttachmentButton({ attachment, disabled, children }: ChatAttachmentButtonProps) {
  const open = useContext(OpenDocument)
  const supported = artCraftFileName(attachment)
  const [failed, setFailed] = useState(false)
  const words = useWords().artCraft
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  async function save() {
    const request = new AbortController()
    controller.current = request
    setFailed(false)
    try {
      const file = await resolveFile(attachment, request.signal)
      if (!request.signal.aborted) download(file)
    } catch { if (!request.signal.aborted) setFailed(true) }
  }
  return <>
    <Button variant="outline" size="sm" className="max-w-full" disabled={disabled}
      onClick={open && supported ? event => open({ attachment, trigger: event.currentTarget }) : undefined}
      onAction={open && supported ? undefined : save}>
      <Icon name={open && supported ? 'fileText' : 'download'} />
      <span className="truncate">{children ?? attachment.name}</span>
    </Button>
    {failed && <Note tone="error" title={words.failure} />}
  </>
}

async function resolveFile(attachment: ChatAttachment, signal: AbortSignal) {
  const blob = 'load' in attachment ? await attachment.load(signal) : attachment
  const name = artCraftFileName(attachment) ?? attachment.name
  return blob instanceof File && name === blob.name ? blob : new File([blob], name, { type: blob.type })
}

export function ChatDocuments({ options, children }: { options?: ChatDocumentOptions; children: ReactNode }) {
  const [selection, select] = useState<Selection & { key?: string }>()
  const key = options?.sessionKey
  const open = useCallback((item: Selection) => select({ ...item, key }), [key])
  if (selection && selection.key !== key) select(undefined)
  return <OpenDocument.Provider value={open}>
    {children}
    {selection && selection.key === key && <Workspace {...selection} options={options} close={() => select(undefined)} />}
  </OpenDocument.Provider>
}

function Workspace({ attachment, trigger, options, close }: Selection & { options?: ChatDocumentOptions; close: () => void }) {
  const { artCraft: words, common, loading } = useWords()
  const [file, setFile] = useState<File>()
  const [failed, setFailed] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [agent, connect] = useState<ArtCraftAgent | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const request = new AbortController()
    void resolveFile(attachment, request.signal).then(result => {
      if (!request.signal.aborted) setFile(result)
    }).catch(() => { if (!request.signal.aborted) setFailed(true) })
    return () => request.abort()
  }, [attachment])
  const dismiss = () => dirty || busy ? setConfirm(true) : close()
  return <Dialog open onOpenChange={open => { if (!open) dismiss() }}>
    <DialogContent width="xl" className="flex max-w-screen-xl flex-col gap-3" finalFocus={() => trigger}>
      <DialogHeader><DialogTitle className="truncate">{attachment.name}</DialogTitle></DialogHeader>
      {confirm && <Note tone="warning" title={dirty ? words.changed : words.tool} actions={<>
        <Button size="sm" variant="outline" onClick={() => setConfirm(false)}>{common.cancel}</Button>
        <Button size="sm" variant="outline" onClick={close}>{words.discard}</Button>
      </>} />}
      {failed ? <Note tone="error" title={words.failed} /> : !file ? <Text role="status">{loading.label}</Text> : <>
        <ArtCraftDocument file={file} editable={options?.editable !== false} assets={options?.assets}
          className={agent ? 'h-[50dvh]' : 'h-[65dvh]'} onDirtyChange={setDirty}
          onAgentChange={options?.agent ? connect : undefined}
          onAttach={options?.onAttach ? copy => options.onAttach?.(copy, attachment) : undefined}
          onSave={options?.onSave ? copy => options.onSave?.(copy, attachment) : undefined} />
        {agent && options?.agent && <LiveEditing editor={agent} next={options.agent} setBusy={setBusy}
          format={file.name.split('.').pop()!.toLowerCase()} />}
      </>}
    </DialogContent>
  </Dialog>
}

function LiveEditing({ editor, next, format, setBusy }: {
  editor: ArtCraftAgent; next: ChatDocumentAgent; format: string; setBusy: (busy: boolean) => void
}) {
  const words = useWords().artCraft
  const active = useRef<AbortController | null>(null)
  const [busy, setRunning] = useState(false)
  const [status, report] = useState('')
  const [failed, setFailed] = useState(false)
  const [count, setCount] = useState(0)
  useLayoutEffect(() => () => {
    active.current?.abort()
    active.current = null
    setBusy(false)
  }, [editor, setBusy])

  async function submit(prompt: string) {
    if (active.current) return
    const request = new AbortController()
    active.current = request
    const { signal } = request
    setRunning(true)
    setBusy(true)
    setFailed(false)
    setCount(0)
    const steps: ChatDocumentStep[] = []
    try {
      while (true) {
        report(words.thinking)
        const action = await next({ prompt, format, tools: editor.tools, steps: [...steps], signal })
        if (signal.aborted) return
        if ('message' in action && typeof action.message === 'string' && action.message.trim()) {
          report(action.message)
          return
        }
        if (!('tool' in action) || steps.length >= 12 || !editor.tools.some(tool => tool.name === action.tool)) {
          throw new Error('Invalid document action or tool limit reached')
        }
        report(words.tool + ' · ' + action.tool)
        const result = await editor.call(action.tool, action.args)
        if (signal.aborted) return
        steps.push({ ...action, result })
        setCount(steps.length)
      }
    } catch {
      if (!signal.aborted) { setFailed(true); report('') }
    } finally {
      if (active.current === request) {
        active.current = null
        setRunning(false)
        setBusy(false)
      }
    }
  }

  return <>
    <Text variant="caption">{words[format as 'docx' | 'xlsx' | 'pptx' | 'pdf']} {words.scope}</Text>
    {failed && <Note tone="error" title={words.failure} />}
    {status && <Text role="status" pre>{count > 0 && words.steps + ' ' + count + ' · '}{status}</Text>}
    <PromptInput label={words.instruction} placeholder={words.instruction} maxLength={2000}
      busy={busy} onSubmit={submit} onStop={() => { active.current?.abort(); report(words.stopped) }} />
  </>
}
