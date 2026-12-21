// @vitest-environment node
// An imported layout can affect geometry only. Review snapshots contain notes on one frame.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { defaultFrames, duplicateFrame, handoff, intakeLayout } from '../showcase/canvas/layout'
import { root } from './helpers'

const screens = [{ id: 'today', name: 'Today' }, { id: 'board', name: 'Board' }, { id: 'settings', name: 'Settings' }]

test('a duplicate opens another size of the same example screen without copying comments', () => {
  const frames = defaultFrames(screens)
  const first = frames[0]!
  first.comments.push('Private review note')
  const copy = duplicateFrame(frames, first)
  expect(copy.screen).toBe(first.screen)
  expect(copy.comments).toEqual([])
  expect(copy.x).toBeGreaterThan(frames[frames.length - 1]!.x)
  expect(frames.some(f => f.id === copy.id)).toBe(false)
})

test('MCP exposes three read-only tools and only notes on the selected frame', () => {
  const frames = defaultFrames(screens)
  const frame = frames[0]!
  frame.comments.push('Check the labels on a phone')
  frames[1]!.comments.push('Another frame')
  const snapshot = handoff('Tasks', frames, frame)
  expect(JSON.stringify(snapshot)).not.toContain('Another frame')
  const dir = mkdtempSync(join(tmpdir(), 'sigrid-canvas-'))
  try {
    const file = join(dir, 'sigrid-canvas.json')
    writeFileSync(file, JSON.stringify({
      ...snapshot, workspace: { ...snapshot.workspace, extra: 'private' },
      selection: { ...snapshot.selection, extra: 'private' },
    }))
    const call = (name: string, args = {}) => ({ method: 'tools/call', params: { name, arguments: args } })
    const messages = [
      { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      { method: 'notifications/initialized' },
      { method: 'tools/list' },
      call('get_active_workspace'), call('get_selection'), call('get_comments'),
      call('get_comments', { path: 'other' }), call('write_file'),
    ]
    const input = messages.map((m, i) => JSON.stringify({ jsonrpc: '2.0', id: i === 1 ? undefined : i, ...m })).join('\n') + '\n'
    const run = () => spawnSync(process.execPath, [join(root, 'bin/sigrid-canvas-mcp.mjs'), file], { input, encoding: 'utf8' })
    const response = run()
    expect(response.status, response.stderr).toBe(0)
    const replies = response.stdout.trim().split('\n').map(line => JSON.parse(line))
    expect(replies.map(r => r.id)).toEqual([0, 2, 3, 4, 5, 6, 7])
    const result = (id: number) => replies.find(r => r.id === id).result
    const content = (id: number) => result(id).content[0].text
    expect(result(0).protocolVersion).toBe('2025-06-18')
    expect(result(2).tools).toHaveLength(3)
    expect(response.stdout).not.toContain('private')
    expect(JSON.parse(content(3))).toEqual(snapshot.workspace)
    expect(JSON.parse(content(4))).toEqual(snapshot.selection)
    expect(JSON.parse(content(5))).toEqual(snapshot.comments)
    expect(replies.slice(-2).every(r => r.error.code === -32602)).toBe(true)
    writeFileSync(file, JSON.stringify({ ...snapshot, workspace: { ...snapshot.workspace, frames: [...snapshot.workspace.frames, snapshot.workspace.frames[0]] } }))
    expect(run().status).toBe(1)
    writeFileSync(file, JSON.stringify({ ...snapshot, format: 'other' }))
    expect(run().status).toBe(1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Antidraw v1 applies geometry once per unique screen without accepting code or foreign previews', () => {
  const frames = defaultFrames(screens)
  frames.push(duplicateFrame(frames, frames[0]!))
  frames[0]!.comments.push('Keep me')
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
