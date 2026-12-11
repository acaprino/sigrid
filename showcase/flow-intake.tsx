// Local intake for ordered screen notes or the screen-by-screen Markdown table from a Stringers flow card.
import * as React from 'react'
import { Button, Column, Heading, Input, Select, Text, Textarea } from '../src/primitives'
import { FormField } from '../src/components'
import { Page, See } from './parts'
import { DEFAULT_IMPORTED_LOOK } from './flow-look'
import type { FlowStudy, StudyScreen } from './flow-studies'

const prefix = 'sigrid.ux-flows.v1.'
export type StudyStorage = Pick<Storage, 'getItem' | 'key' | 'length'> & {
  setItem: (key: string, value: string) => void | Promise<void>
}
export class StudySaveError extends Error {}
type Draft = { title: string; source: string; sequence: string }

function validSource(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      (url.hostname === 'stringers.io' || (url.hostname === 'github.com' && /^\/komako-workshop\/stringers(?:\/|$)/.test(url.pathname)))
  } catch {
    return false
  }
}

function plain(cell: string) {
  return cell.replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1').replace(/<br\s*\/?>/gi, '\n').replace(/\*\*|__|`/g, '').trim()
}

function cells(line: string) {
  return line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => plain(cell.replace(/\\\|/g, '|')))
}

type Sequence = { source: string; label: string; screens: StudyScreen[]; rank: number }

function screenSequences(source: string, legacy = false): Sequence[] {
  const lines = source.trim().split(/\r?\n/)
  const divider = (line: string) => line.includes('|') && cells(line).every(cell => /^:?-{3,}:?$/.test(cell))
  if (!lines.some(divider)) {
    const screens = lines.filter(line => line.trim()).map((line): StudyScreen => {
      const [title = '', ...body] = cells(line.replace(/^\s*(?:\d+[.)]|[-*])\s+/, ''))
      return { title, detail: body.join(' · '), layout: 'note' }
    }).filter(row => row.title)
    return screens.length ? [{ source, label: 'Screen notes', screens, rank: 0 }] : []
  }

  const candidates: Sequence[] = []
  const headings: string[] = []
  for (let i = 0; i + 1 < lines.length; i++) {
    const heading = lines[i]!.match(/^\s*(#{1,6})\s+(.+?)\s*$/)
    if (heading) {
      headings.length = heading[1]!.length - 1
      headings.push(heading[2]!)
    }
    if (!divider(lines[i + 1]!)) continue
    const header = cells(lines[i]!).map(cell => cell.toLowerCase())
    const nameCol = header.findIndex(cell => /^(?:screen (?:name|title|type|role)|step name|页面)$/.test(cell))
    const explicit = nameCol >= 0 ? nameCol : header.indexOf('screen')
    const named = header.findIndex(cell => /^(?:title|stage|type|purpose|role|类型)$/.test(cell))
    const titleCol = explicit >= 0 ? explicit : named
    const copyCol = header.findIndex(cell => /copy|text|description|headline|内容|文案/.test(cell))
    if (titleCol < 0 && copyCol < 0) continue
    const actionCol = header.findIndex(cell => /^(?:cta|action|button)(?: label| text)?$/.test(cell))
    const screenSection = headings.some(label => /\bscreens?\b|页面|屏幕/i.test(label))
    const start = i
    const screens: StudyScreen[] = []
    for (i += 2; i < lines.length && lines[i]!.includes('|'); i++) {
      const line = lines[i]!
      const original = line.match(/https:\/\/stringers\.io\/flows\/img\/[\w./%-]+/i)?.[0]
      const row = cells(line)
      const cell = row[titleCol] || ''
      const titleText = /^#?\d+$/.test(cell) && named >= 0 ? row[named] || cell : cell
      const copyText = row[copyCol] || ''
      const title = titleText && !/^#?\d+$/.test(titleText) ? titleText : copyText.split('\n')[0]
      if (!title) continue
      screens.push({ title, layout: 'note', ...(original ? { original } : {}), detail: copyText === title ? '' : copyText, ...(row[actionCol] ? { action: row[actionCol] } : {}) })
    }
    const table = lines.slice(start, i).join('\n')
    i--
    if (!screens.length) continue
    const identified = explicit >= 0 || screens.some(screen => screen.original)
    const plausible = identified || screenSection || actionCol >= 0 || header.includes('title') || header.includes('stage') || header.some(cell => /copy|文案/.test(cell))
    if (!plausible && !legacy) continue
    const rank = Number(identified) * 2 + Number(screenSection) * 4 + Number(plausible)
    const label = [headings[headings.length - 1], screens[0]!.title].filter(Boolean).join(' · ')
    // Keep the section heading with generic column names so the chosen table also parses on reload.
    candidates.push({ source: '## Screens\n' + table, label, screens, rank })
  }
  return candidates.sort((a, b) => b.rank - a.rank)
}

function toStudy(id: string, draft: Draft): FlowStudy | undefined {
  if (!draft || typeof draft.title !== 'string' || typeof draft.sequence !== 'string' || !validSource(draft.source) || !draft.title.trim()) return
  const screens = screenSequences(draft.sequence, true)[0]?.screens ?? []
  if (screens.length === 0) return
  return { id, origin: 'Imported sequence', platform: 'mobile', flowType: 'Browse & decide', look: DEFAULT_IMPORTED_LOOK, title: draft.title.trim(), source: draft.source.trim(), reference: 'Imported study', screens,
    note: 'Reconstructed from the screen order and wording you imported. Open the source to compare it with the original.' }
}

export function readImports(storage?: StudyStorage): FlowStudy[] {
  const studies: FlowStudy[] = []
  try {
    const store = storage ?? localStorage
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i)
      if (!key?.startsWith(prefix)) continue
      try {
        const flow = toStudy(key.slice(prefix.length), JSON.parse(store.getItem(key)!))
        if (flow) studies.push(flow)
      } catch (err) {
        if (import.meta.env.DEV) console.warn(`[sigrid/ux-flows] Skipping unreadable imported study "${key}".`, err)
      }
    }
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[sigrid/ux-flows] Local storage unavailable; showing built-in studies only.', err)
  }
  return studies.sort((a, b) => a.title.localeCompare(b.title))
}

export function FlowIntake({ storage, onSave }: { storage?: StudyStorage | undefined; onSave: (id: string) => void }) {
  const [title, setTitle] = React.useState('')
  const [source, setSource] = React.useState('')
  const [sequence, setSequence] = React.useState('')
  const [error, setError] = React.useState('')
  const [submitted, setSubmitted] = React.useState(false)
  const [table, setTable] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const pending = React.useRef(false)
  const candidates = React.useMemo(() => screenSequences(sequence), [sequence])
  const ambiguous = candidates.length > 1 && candidates[0]!.rank === candidates[1]!.rank
  const selection = table || (candidates.length && !ambiguous ? '0' : '')
  const selected = selection ? candidates[Number(selection)] : undefined
  const screens = selected?.screens ?? []
  return <Page title="Import a flow" lead="Paste a Stringers screen sequence and review its order before saving.">
    <Column gap="lg">
      <See back view="ux-flows">UX flow gallery</See>
      <form noValidate className="flex max-w-prose flex-col gap-4" onSubmit={async event => {
        event.preventDefault()
        setSubmitted(true)
        if (pending.current || !validSource(source) || !selected || !title.trim()) return
        pending.current = true
        setSaving(true)
        setError('')
        const id = 'flow-local-' + crypto.randomUUID()
        try {
          const store = storage ?? localStorage
          await store.setItem(prefix + id, JSON.stringify({ title, source, sequence: selected.source } satisfies Draft))
        } catch (reason) {
          setError(reason instanceof StudySaveError ? reason.message : 'Could not save this study. Your text is still here. Try again.')
          return
        } finally {
          pending.current = false
          setSaving(false)
        }
        onSave(id)
      }}>
        <FormField required label="Study title" error={submitted && !title.trim() ? 'Enter a study title.' : undefined}><Input value={title} onChange={event => setTitle(event.target.value)} /></FormField>
        <FormField required label="Stringers source" error={submitted && !validSource(source) ? 'Use a Stringers website or repository link.' : undefined}><Input type="url" placeholder="https://stringers.io/en/flows/…" value={source} onChange={event => setSource(event.target.value)} /></FormField>
        <FormField required label="Screen sequence" help="Paste the screen table from FLOW.md, or write one screen per line as Title | Description."
          error={submitted && !candidates.length ? 'Add a screen or paste a table with a Screen, Title or Copy column.' : undefined}>
          <Textarea value={sequence} rows={5} maxRows={12} placeholder={'Welcome | Choose a reading goal\nLibrary | Open your first book'} onChange={event => { setSequence(event.target.value); setTable(''); setError('') }} />
        </FormField>
        {candidates.length > 1 && <FormField required label="Screen table" error={submitted && !selected ? 'Choose the table to import.' : undefined}>
          <Select aria-label="Screen table" value={selection} placeholder="Choose a screen table" onValueChange={setTable}
            options={candidates.map((candidate, i) => ({ value: String(i), label: candidate.label + ' (' + candidate.screens.length + ' screens)' }))} />
        </FormField>}
        {screens.length > 0 && <Column gap="xs"><Heading size="small" level={2}>Intake preview</Heading><ol className="list-decimal space-y-1 ps-5 text-sm">{screens.map((screen, i) => <li key={i}>{screen.title}</li>)}</ol></Column>}
        {error && <Text as="p" role="alert">{error}</Text>}
        <div><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save to gallery'}</Button></div>
      </form>
    </Column>
  </Page>
}
