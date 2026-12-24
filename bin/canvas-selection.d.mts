// The types of bin/canvas-selection.mjs: the sigrid-review-v1 file as Sigrid Canvas writes it and its MCP server reads it.
export const MAX_FILE: number
export const MAX_FRAMES: number
export const MAX_NOTES: number
export const MAX_REFS: number
export const MAX_NOTE: number
export const MAX_REPLY: number
export const MAX_CONTEXT: number
export const MAX_FIELD: number
export const FRAME_ID: RegExp
export const NOTE_ID: RegExp
export const THEME_ID: RegExp
export const REV: RegExp

/** CSS pixels of the frame. */
export type SelectionPin = { x: number; y: number }
export type SelectionElement = { name: string; loc: string | null; callsite: string | null; tag: string; text: string; context?: string }
export type SelectionNote = { id: string; rev: string; text: string; pin?: SelectionPin; element?: SelectionElement }
export type SelectionFrame = {
  id: string; screen: string; x: number; y: number; width: number; height: number; theme?: string; scheme?: 'light' | 'dark'
}
export type SelectionSource = { kind: 'example' | 'app' | 'flow'; id: string; file: string }
/** What an agent answered: the note it closed, the rev it read and the board (`source`) they belong to. */
export type Answer = { source: string; frame: string; note: string; rev: string; reply: string; state: 'done' | 'dismissed'; at: string }
export type AnswerEntry = Omit<Answer, 'at'> & { resolvedAt: string }
export type Selection = {
  format: 'sigrid-review-v1'
  exportedAt: string
  toolkit?: string
  workspace: { name: string; source: SelectionSource; frames: SelectionFrame[] }
  selection: { frame: string; screen: string }
  comments: SelectionNote[]
  otherFrames?: { frame: string; screen: string; comments: SelectionNote[] }[]
  /** Open notes that are not in the file, by id and rev only, so an agent can still close one it read before. */
  openNotes?: { frame: string; note: string; rev: string }[]
  /** The answers Canvas has read (`answerKey`). One that is neither here nor in `resolutions` was overwritten. */
  taken?: string[]
  /** Answers Canvas has not used: the server's, and those Canvas keeps for a board that is not open. */
  resolutions?: AnswerEntry[]
}
export type ReadSelection = {
  exportedAt: string | undefined
  toolkit: string | undefined
  workspace: { name: string; source: SelectionSource | undefined; frames: SelectionFrame[] }
  selected: SelectionFrame
  preview: string | undefined
  comments: SelectionNote[]
  others: { frame: string; screen: string; comments: SelectionNote[] }[]
  openNotes: { frame: string; note: string; rev: string }[]
}

export function record(value: unknown): value is Record<string, unknown>
export function revOf(value: unknown): string
export function noteRev(source: string, frame: string, note: string, text: string): string
export function answerKey(answer: Pick<Answer, 'source' | 'note' | 'at'>): string
export function previewAddress(source: string, frame: { screen: string; theme?: string | undefined; scheme?: 'light' | 'dark' | undefined }, id?: string): string
export function readPin(value: unknown): SelectionPin | null
export function readElement(value: unknown): SelectionElement | null
export function readSelection(value: unknown): ReadSelection
export function readAnswers(value: unknown): { source: string; answers: Answer[] } | null
export function answerEntry(answer: Answer): AnswerEntry
export function selectionText(selection: object): string
