// @vitest-environment node
// Exercise the plugin's local C4 generator against Sigrid's actual renderer and source tree.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { parseDiagram } from '../src/assemblies/diagram-markdown'
import { layoutDiagram } from '../src/assemblies/diagram-layout'
import { root } from './helpers'

const skill = join(root, 'plugins/sigrid/skills/sigrid-diagrams')
const sample = readFileSync(join(skill, 'examples/catalog.json'), 'utf8')
const generate = (input: string) => spawnSync(process.execPath, [join(skill, 'scripts/c4.mjs')], {
  cwd: root, encoding: 'utf8', input, timeout: 5000,
})

test('the catalogue trace renders four C4 levels with source positions outside the fences', () => {
  const result = generate(sample)
  expect(result.status, result.stderr).toBe(0)
  const blocks = [...result.stdout.matchAll(/```sigrid-diagram\n([\s\S]*?)\n```/g)]
  const views = blocks.map(block => parseDiagram(block[1]!))
  expect(views.map(view => view?.type)).toEqual(['c4-context', 'c4-container', 'c4-component', 'c4-code'])
  for (const view of views) {
    const drawing = layoutDiagram(view!, 'right', true)
    expect(drawing.routes).toHaveLength(view!.edges.length)
    expect(drawing.boxes).toHaveLength(view!.nodes.length)
  }
  expect(result.stdout).not.toContain('const words = searchText')
  const locations = [...result.stdout.matchAll(/`([^`\n]+):(\d+)`/g)]
  expect(locations.length).toBeGreaterThan(0)
  const lines = locations.map(([, file, num]) => readFileSync(join(root, file!), 'utf8').split('\n')[Number(num) - 1])
  expect(lines.some(line => line?.includes('const words = searchText(query)'))).toBe(true)
})

test.each([
  ['missing evidence', 'const words = searchText(query).split(', 'function noSuchImplementation()', 'missing'],
  ['ambiguous evidence', 'const words = searchText(query).split(', 'export function', 'ambiguous'],
  ['invalid endpoint', '"to": "normalize"', '"to": "unknown"', 'endpoint'],
  ['invalid scope', '"parent": "cli"', '"parent": "index"', 'internal node'],
  ['parent outside the checkout', 'bin/discovery.mjs', '../discovery.mjs', 'invalid path'],
  ['credential path', 'bin/discovery.mjs', '.env.local', 'relative source path'],
])('rejects %s without emitting a partial report', (_title, before, after, issue) => {
  const result = generate(sample.replace(before, after))
  expect(result.status).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toContain(issue)
})

test('a parse error does not echo private input', () => {
  const result = generate('{"sample":"private-value",}')
  expect(result.status).toBe(1)
  expect(result.stderr).toBe('Invalid JSON input\n')
  expect(result.stdout).toBe('')
})
