// @vitest-environment node
// The board is an editor view. It never multiplies app state, exports review notes in a ZIP or executes an agent response.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { duplicateFrame, handoff, intakeLayout, partsOf, proposedText, readBoard, replaceText } from '../showcase/editor/board-model'
import { appSource, exportFiles } from '../showcase/editor/codegen'
import { STARTERS, readApp } from '../showcase/editor/model'
import { project, revise } from '../showcase/editor/project'
import { root } from './helpers'

test('existing apps get one view per screen and a duplicate shares the same design', () => {
  const app = STARTERS[0]!.make()
  const original = readApp(app)!
  expect(original.board).toBeUndefined()
  const frames = readBoard(undefined, original.screens)
  expect(frames.map(f => f.screen)).toEqual(original.screens.map(s => s.id))
  const first = frames[0]!
  first.comments.push({ part: null, text: 'Private review note' })
  const copy = duplicateFrame(frames, first)
  expect(copy.screen).toBe(first.screen)
  expect(copy.comments).toEqual([])
  expect(copy.x).toBeGreaterThan(frames.at(-1)!.x)
  const saved = readApp({ ...original, board: [...frames, copy] })!
  expect(saved.board).toEqual([...frames, copy])
  expect(appSource(saved)).toEqual(appSource(original))
  const exported = exportFiles(saved, { bundled: true })
  expect(JSON.stringify(exported)).not.toContain('Private review note')
  expect(readApp(JSON.parse(exported.find(file => file.path === 'app.json')!.text))!.board).toHaveLength(frames.length + 1)
  expect(saved.board![0]!.comments).toHaveLength(1)
})

test('import drops foreign and duplicate frames, invalid URLs and stale screen references', () => {
  const { screens } = STARTERS[0]!.make()
  const raw = { id: 'frame-1', screen: screens[0]!.id, width: -1, height: Infinity, y: NaN, url: 'https://example.org', comments: [{ text: 1 }] }
  const frames = readBoard([raw, raw, { ...raw, id: 'another', screen: 'missing' }, { ...raw, id: '../path' }], screens)
  expect(frames).toHaveLength(screens.length)
  expect(frames[0]).toEqual({ id: 'frame-1', x: 0, y: 0, width: 320, height: 844, screen: screens[0]!.id, comments: [] })
  expect(new Set(frames.map(f => f.id)).size).toBe(frames.length)
  expect(readBoard(frames, screens.slice(1)).some(f => f.screen === raw.screen)).toBe(false)
})

test('MCP returns a scoped proposal for a nested part. Only the matching current selection can apply it', () => {
  const app = STARTERS[0]!.make()
  const frames = readBoard(undefined, app.screens)
  const frame = frames[0]!
  const parts = partsOf(app, app.screens[0]!)
  const part = parts.find(p => p.type === 'Button' && p.value === 'Complete')!
  frame.comments.push({ part: part.id, text: 'Use a shorter label' })
  frames[1]!.comments.push({ part: null, text: 'Another frame' })
  const snapshot = handoff(app, frames, frame, part)
  expect(JSON.stringify(snapshot)).not.toContain('Another frame')
  const dir = mkdtempSync(join(tmpdir(), 'sigrid-canvas-'))
  try {
    const file = join(dir, 'sigrid-canvas.json')
    writeFileSync(file, JSON.stringify({
      ...snapshot, workspace: { ...snapshot.workspace, extra: 'private' },
      selection: { ...snapshot.selection, extra: 'private' }, comments: snapshot.comments.map(note => ({ ...note, extra: 'private' })),
    }))
    const call = (name: string, args = {}) => ({ method: 'tools/call', params: { name, arguments: args } })
    const messages = [
      { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      { method: 'notifications/initialized' },
      { method: 'tools/list' },
      call('get_active_workspace'), call('get_selection'), call('get_comments'),
      call('propose_text_edit', { after: 'Done' }), call('propose_text_edit', { after: '   ' }),
      call('get_comments', { path: 'other' }), call('write_file'),
    ]
    const input = messages.map((m, i) => JSON.stringify({ jsonrpc: '2.0', id: i === 1 ? undefined : i, ...m })).join('\n') + '\n'
    const run = () => spawnSync(process.execPath, [join(root, 'bin/sigrid-canvas-mcp.mjs'), file], { input, encoding: 'utf8' })
    const response = run()
    expect(response.status, response.stderr).toBe(0)
    const replies = response.stdout.trim().split('\n').map(line => JSON.parse(line))
    expect(replies.map(r => r.id)).toEqual([0, 2, 3, 4, 5, 6, 7, 8, 9])
    const result = (id: number) => replies.find(r => r.id === id).result
    const content = (id: number) => result(id).content[0].text
    expect(result(0).protocolVersion).toBe('2025-06-18')
    expect(result(2).tools).toHaveLength(4)
    expect(JSON.parse(content(3))).toEqual(snapshot.workspace)
    expect(JSON.parse(content(4))).toEqual(snapshot.selection)
    expect(JSON.parse(content(5))).toEqual(snapshot.comments)
    expect(result(7).isError).toBe(true)
    expect(replies.slice(-2).every(r => r.error.code === -32602)).toBe(true)
    const raw = content(6)
    const next = proposedText(raw, app, frame, part)
    expect(next).toBe('Done')
    const edited = replaceText(app, frame.screen, part, next!)
    const changed = partsOf(edited, edited.screens[0]!).find(p => p.id === part.id)!
    expect(changed.value).toBe('Done')
    expect(partsOf(app, app.screens[0]!).find(p => p.id === part.id)!.value).toBe('Complete')
    expect(proposedText(raw, edited, frame, changed)).toBeNull()
    expect(proposedText(raw, app, frames[1]!, part)).toBeNull()
    expect(proposedText(raw, app, frame, undefined)).toBeNull()
    expect(proposedText('invalid', app, frame, part)).toBeNull()
    expect(proposedText(JSON.stringify({ ...JSON.parse(raw), field: 'action' }), app, frame, part)).toBeNull()
    expect(replaceText(app, frame.screen, { ...part, field: 'text' }, 'Unknown')).toBe(app)
    writeFileSync(file, JSON.stringify({ ...snapshot, workspace: { ...snapshot.workspace, frames: [...snapshot.workspace.frames, snapshot.workspace.frames[0]] } }))
    expect(run().status).toBe(1)
    writeFileSync(file, JSON.stringify(app))
    expect(run().status).toBe(1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Antidraw v1 applies geometry once per unique screen without accepting code or foreign previews', () => {
  const { screens } = STARTERS[0]!.make()
  const frames = readBoard(undefined, screens)
  frames.push(duplicateFrame(frames, frames[0]!))
  frames[0]!.comments.push({ part: null, text: 'Keep me' })
  const box = { componentName: 'Today', x: -40, y: 0.4, width: 768, height: 960, autoHeight: true, url: 'https://example.org' }
  const file = {
    version: 1, name: 'External project', components: [{ name: 'Today' }, { name: 'Missing' }, { name: 'Board' }],
    layouts: [box, { ...box, componentName: 'Missing' }, { ...box, componentName: 'Board', width: -1 }, { ...box, componentName: 'Settings' }],
  }
  const imported = intakeLayout(file, frames, screens)!
  expect(imported.matched).toBe(1)
  expect(imported.changes).toEqual(['Today → #1 · 768 × 960 at -40, 0'])
  expect(imported.skippedNames).toEqual(['Missing', 'Board', 'Settings'])
  expect(intakeLayout({ ...file, components: [...file.components, { name: 'Today' }] }, frames, screens)?.matched).toBe(0)
  expect(intakeLayout({ ...file, layouts: [box, { ...box, width: 0 }] }, frames, screens)?.matched).toBe(0)
  expect(imported.skipped).toBe(3)
  expect(imported.frames[0]).toEqual({ ...frames[0], x: -40, width: 768, height: 960 })
  expect(imported.frames.slice(1)).toEqual(frames.slice(1))
  expect(intakeLayout({ ...file, version: 2 }, frames, screens)).toBeNull()
  expect(intakeLayout({ ...file, layouts: [box, box] }, frames, screens)?.matched).toBe(0)
  expect(intakeLayout(file, frames, [...screens, { ...screens[1]!, name: 'Today' }])?.matched).toBe(0)
})

test('the project restores the selected frame with each undo and branches after new work', () => {
  const app = STARTERS[0]!.make()
  const start = project(app)
  const chosen = revise(start, { type: 'select', selection: { frameId: 'frame-1', partId: 'title' } })
  expect(chosen.past).toHaveLength(0)
  const replaced = revise(chosen, { type: 'change', update: STARTERS[1]!.make() })
  const undo = revise(replaced, { type: 'undo' })
  expect(undo.current).toEqual(chosen.current)
  expect(revise(undo, { type: 'redo' }).current).toEqual(replaced.current)
  let current = revise(undo, { type: 'change', update: old => ({ ...old, name: 'Edited' }) })
  expect(current.future).toHaveLength(0)
  for (let i = 0; i < 50; i++) current = revise(current, { type: 'change', update: { ...app, name: String(i) } })
  expect(current.past).toHaveLength(40)
})
