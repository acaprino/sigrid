// The sigrid-review-v1 file, in one place: its limits, its patterns and how each part is read. Sigrid Canvas writes the
// file and the MCP server reads it, answers in it and writes it back, so both take the rules from here. Runs in a browser
// and in Node: no import.
export const MAX_FILE = 4 * 1024 * 1024
export const MAX_FRAMES = 200
/** Notes on one frame, open and resolved, and answers in one file. */
export const MAX_NOTES = 200
/** Open notes named without their text, in one file. */
export const MAX_REFS = 2000
export const MAX_NOTE = 2000
export const MAX_REPLY = 500
export const MAX_CONTEXT = 6000
/** A location, a name or a text of an element. */
export const MAX_FIELD = 300

export const FRAME_ID = /^frame-\d{1,6}$/
export const NOTE_ID = /^note-\d{1,6}$/
export const THEME_ID = /^[a-z][a-z0-9-]{0,39}$/
export const REV = /^[0-9a-f]{8}$/
const ID = /^[\w.:/-]{1,120}$/
const FILE = /^(showcase|agents\/examples)\/[\w./-]{1,160}\.tsx?$/
const KINDS = ['example', 'app', 'flow']

const fail = message => { throw new Error(message) }
export const record = value => !!value && typeof value === 'object' && !Array.isArray(value)
const clip = (value, max) => typeof value === 'string' && value ? value.slice(0, max) : null

/** A value as a short token that changes when the value does (Antidraw's shared/utils/rev.ts). */
export function revOf(value) {
  const text = JSON.stringify(value)
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/** Which state of which note something read. Every board has a note-1, so the source and the frame are part of it. */
export const noteRev = (source, frame, note, text) => revOf([source, frame, note, text])

/** Names one answer of an agent for as long as Canvas and the server talk about it. */
export const answerKey = ({ source, note, at }) => `${source} ${note} ${at}`

/** The address of a frame's preview. `frame` is the id a preview inside a board reports under. */
export function previewAddress(source, { screen, theme, scheme }, frame) {
  const params = new URLSearchParams({ source, screen })
  if (theme) params.set('theme', theme)
  if (scheme) params.set('scheme', scheme)
  if (frame) params.set('frame', frame)
  return 'canvas.html?' + params
}

/** Where a note points, in CSS pixels of its frame. Null for anything else. */
export function readPin(value) {
  if (!record(value)) return null
  const { x, y } = value
  return [x, y].every(n => Number.isFinite(n) && Math.abs(n) <= 1000000) ? { x, y } : null
}

/** The element under a note as the file holds it. Long text is cut, and an element without a tag is none. */
export function readElement(value) {
  if (!record(value) || typeof value.tag !== 'string' || !value.tag) return null
  const context = clip(value.context, MAX_CONTEXT)
  return {
    name: clip(value.name, MAX_FIELD) ?? value.tag.slice(0, MAX_FIELD),
    loc: clip(value.loc, MAX_FIELD), callsite: clip(value.callsite, MAX_FIELD),
    tag: value.tag.slice(0, MAX_FIELD), text: clip(value.text, MAX_FIELD) ?? '',
    ...(context ? { context } : {}),
  }
}

function notes(list, where, ids, source, frame) {
  if (!Array.isArray(list) || list.length > MAX_NOTES) fail(`${where} must be a list of up to ${MAX_NOTES} comments.`)
  return list.map(item => {
    const { id, text, pin, element } = record(item) ? item : {}
    if (typeof id !== 'string' || !NOTE_ID.test(id)) fail(`${where} must each have an id like note-1.`)
    if (ids.has(id)) fail(`The comment ID ${id} appears twice.`)
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_NOTE) fail(`${where} must hold text of 1 to ${MAX_NOTE} characters.`)
    ids.add(id)
    const at = readPin(pin)
    const on = readElement(element)
    // The rev is worked out here and not taken from the file, so a file written before revs has them too.
    return { id, rev: noteRev(source, frame, id, text), text, ...(at ? { pin: at } : {}), ...(on ? { element: on } : {}) }
  })
}

/** The documented fields of a selection, each checked. Throws with the reason when the file is not one. */
export function readSelection(value) {
  if (!record(value) || value.format !== 'sigrid-review-v1') fail('The file is not a sigrid-review-v1 selection.')
  const { workspace, selection, comments, otherFrames, openNotes, exportedAt, toolkit } = value
  if (!record(workspace) || !record(selection)) fail('The selection has no workspace or no selected frame.')
  if (typeof workspace.name !== 'string' || !workspace.name.trim() || workspace.name.length > 200) fail('The workspace name must be text up to 200 characters.')
  if (!Array.isArray(workspace.frames) || !workspace.frames.length || workspace.frames.length > MAX_FRAMES) fail(`The workspace must list 1 to ${MAX_FRAMES} frames.`)

  // Only the documented fields come through, including when a hand-edited file contains extra data.
  const seen = new Set()
  const frames = workspace.frames.map(item => {
    if (!record(item)) fail('A frame is not an object.')
    const { id, screen, x, y, width, height, theme, scheme } = item
    if (typeof id !== 'string' || !FRAME_ID.test(id)) fail('A frame ID must look like frame-1.')
    if (seen.has(id)) fail(`The frame ID ${id} appears twice.`)
    if (typeof screen !== 'string' || !ID.test(screen)) fail(`The screen ID of ${id} is not valid.`)
    if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) fail(`The position or size of ${id} is not valid.`)
    seen.add(id)
    return {
      id, screen, x, y, width, height,
      ...(typeof theme === 'string' && THEME_ID.test(theme) ? { theme } : {}),
      ...(scheme === 'light' || scheme === 'dark' ? { scheme } : {}),
    }
  })
  const selected = frames.find(f => f.id === selection.frame && f.screen === selection.screen)
  if (!selected) fail('The selected frame and screen match no frame of the workspace.')

  let source
  if (workspace.source !== undefined) {
    const { kind, id, file } = record(workspace.source) ? workspace.source : {}
    if (!KINDS.includes(kind) || typeof id !== 'string' || !ID.test(id)) fail('The source of the workspace is not valid.')
    if (typeof file !== 'string' || !FILE.test(file) || file.includes('..')) fail('The source file of the workspace is not valid.')
    source = { kind, id, file }
  }
  const from = source?.id ?? ''
  const ids = new Set()
  if (otherFrames !== undefined && !Array.isArray(otherFrames)) fail('The comments of other frames must be a list.')
  const others = (otherFrames ?? []).map(item => {
    const target = record(item) && frames.find(f => f.id === item.frame && f.id !== selected.id)
    if (!target) fail('Comments of other frames name a frame the workspace does not have.')
    return { frame: target.id, screen: target.screen, comments: notes(item.comments, `The comments of ${target.id}`, ids, from, target.id) }
  })
  const own = notes(comments, 'The comments', ids, from, selected.id)
  const refs = (Array.isArray(openNotes) ? openNotes.slice(0, MAX_REFS) : []).filter(item => {
    if (!record(item) || !seen.has(item.frame) || typeof item.note !== 'string' || !NOTE_ID.test(item.note) || ids.has(item.note)) return false
    if (typeof item.rev !== 'string' || !REV.test(item.rev)) return false
    ids.add(item.note)
    return true
  }).map(({ frame, note, rev }) => ({ frame, note, rev }))

  return {
    exportedAt: typeof exportedAt === 'string' && !Number.isNaN(Date.parse(exportedAt)) ? new Date(exportedAt).toISOString() : undefined,
    toolkit: typeof toolkit === 'string' && /^\d+\.\d+\.\d+[\w.-]{0,40}$/.test(toolkit) ? toolkit : undefined,
    workspace: { name: workspace.name, source, frames },
    selected,
    // Built from checked fields. An address written in the file is never passed on.
    preview: source && previewAddress(source.id, selected),
    comments: own,
    others,
    openNotes: refs,
  }
}

/**
 * The answers of a selection file, read as data: nothing else of the file comes through. `source` names the board of
 * the file. An answer can belong to another one, when Canvas kept it for a board that was not open. Null when the file
 * is not a selection.
 */
export function readAnswers(value) {
  if (!record(value) || value.format !== 'sigrid-review-v1' || !record(value.workspace) || !record(value.workspace.source)) return null
  const board = value.workspace.source.id
  if (typeof board !== 'string') return null
  const answers = []
  for (const item of Array.isArray(value.resolutions) ? value.resolutions.slice(-MAX_NOTES) : []) {
    if (!record(item)) continue
    const { source = board, frame, note, text, rev, reply, state = 'done', resolvedAt } = item
    if (typeof source !== 'string' || !ID.test(source)) continue
    if (typeof frame !== 'string' || !FRAME_ID.test(frame) || typeof note !== 'string' || !NOTE_ID.test(note)) continue
    // A file from before revs names the state it answers by the text alone.
    const read = typeof rev === 'string' && REV.test(rev) ? { rev } : typeof text === 'string' && text.length <= MAX_NOTE ? { rev: noteRev(source, frame, note, text) } : null
    if (!read || typeof reply !== 'string' || !reply.trim() || reply.length > MAX_REPLY) continue
    if (state !== 'done' && state !== 'dismissed') continue
    if (typeof resolvedAt !== 'string' || !resolvedAt || resolvedAt.length > 40) continue
    answers.push({ source, frame, note, ...read, reply, state, at: resolvedAt })
  }
  return { source: board, answers }
}

/** An answer as the file holds it. */
export const answerEntry = ({ source, frame, note, rev, reply, state, at }) => ({ source, frame, note, rev, reply, state, resolvedAt: at })

/**
 * The text of the file. A board with many long comments leaves out the markup of their elements to stay readable by the
 * server, which takes up to 4 MiB: their names and locations stay. Throws when even that is too large.
 */
export function selectionText(selection) {
  const fits = text => new TextEncoder().encode(text).length <= MAX_FILE
  const text = JSON.stringify(selection, null, 2)
  if (fits(text)) return text
  const short = JSON.stringify(selection, (key, value) => key === 'context' ? undefined : value)
  return fits(short) ? short : fail('The selection is larger than 4 MiB. Resolve or shorten some comments.')
}
