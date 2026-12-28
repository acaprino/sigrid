// @vitest-environment node
// Geometry and data contracts for the notation, editor and Markdown. Browser rendering lives in diagram.spec.ts.
import { isValidElement } from 'react'
import { describe, expect, test } from 'vitest'
import { DIAGRAM_TYPES, validateDiagram, type DiagramModel } from '../src/assemblies/diagram-model'
import { createDiagramPlugin, diagramPlugin, parseDiagram } from '../src/assemblies/diagram-markdown'
import { editorLines } from '../src/assemblies/diagram-explorer'
import { rasterSize } from '../src/assemblies/diagram-export'
import { layoutDiagram } from '../src/assemblies/diagram-layout'
import { timingLayout } from '../src/assemblies/diagram-symbols'
import { samples } from '../showcase/diagram-examples'
import { exampleSource, walkthrough } from '../showcase/diagram-guide'

describe('Diagram', () => {
  test('the 21 samples are distinct, valid and can be sent as JSON by an agent', () => {
    expect(new Set(DIAGRAM_TYPES).size).toBe(21)
    expect([...walkthrough].sort()).toEqual([...DIAGRAM_TYPES].sort())
    for (const type of DIAGRAM_TYPES) {
      const { nodes, edges } = samples[type]
      const model = { type, nodes, edges }
      const code = JSON.stringify(model)
      expect(validateDiagram(model)).toBeNull()
      expect(parseDiagram(code)).toEqual(model)
      const { markdown, react, prompt } = exampleSource(type)
      const json = markdown.split('\n').slice(1, -1).join('\n')
      expect(parseDiagram(json)).toEqual(model)
      expect(react).toContain(`${json} satisfies DiagramModel`)
      expect(prompt).toContain(`type "${type}"`)
      if (type !== 'timing') {
        const drawing = layoutDiagram(model, 'right', true)
        expect(drawing.routes).toHaveLength(edges.length)
        for (const box of drawing.boxes) {
          expect(box.x).toBeGreaterThanOrEqual(drawing.x)
          expect(box.y + box.height).toBeLessThanOrEqual(drawing.y + drawing.height)
        }
        for (const { points } of drawing.routes) {
          for (const { x, y } of points) expect(Number.isFinite(x + y)).toBe(true)
        }
        expect(JSON.stringify(model)).toBe(code)
      }
    }
  })

  test('duplicate keys, missing endpoints and cycles in disconnected components', () => {
    const nodes = ['a', 'b', 'c', 'd'].map(id => ({ id, label: id }))
    const edges = [{ from: 'a', to: 'b' }, { from: 'c', to: 'd' }]
    const model: DiagramModel = { type: 'dag', nodes, edges }
    expect(validateDiagram({ ...model, nodes: [...nodes, nodes[0]!] })).toBe('duplicate')
    expect(validateDiagram({ ...model, edges: [{ from: 'a', to: 'x' }] })).toBe('endpoint')
    expect(validateDiagram({ ...model, edges: [...edges, ...edges] })).toBeNull()
    expect(validateDiagram({ ...model, edges: [{ from: 'a', to: 'b', directed: false }] })).toBe('undirected')
    for (const from of ['c', 'd']) {
      const cycle = { ...model, edges: [...edges, { from, to: 'c' }] }
      expect(validateDiagram(cycle)).toBe('cycle')
      expect(validateDiagram({ ...cycle, type: 'graph' })).toBeNull()
    }
    expect(validateDiagram(model, false)).toBe('position')
  })

  test('manual layout preserves positions, routes, unusual IDs and a negative origin', () => {
    const nodes = [{ id: '__proto__', label: 'A', x: -40, y: -50 }, { id: 'toString', label: 'B', x: 320, y: 120 }]
    const edges = [{ from: '__proto__', to: 'toString', points: [{ x: 190, y: -80 }] }]
    const model = { type: 'graph' as const, nodes, edges }
    expect(validateDiagram(model, false)).toBeNull()
    const drawing = layoutDiagram(model, 'right', false)
    expect(drawing.boxes[0]).toMatchObject({ x: -40, y: -50 })
    expect(drawing.routes[0]!.points[1]).toEqual(edges[0]!.points[0])
    expect(drawing.y).toBeLessThan(-80)
    expect(layoutDiagram(model, 'right', true).routes).toHaveLength(1)
  })

  test('a self message returns to its lifeline and time stays proportional across tracks', () => {
    const call = { from: 'ui', to: 'ui', label: 'retry()' }
    const model = { ...samples.sequence, edges: [call, ...samples.sequence.edges] }
    const { routes } = layoutDiagram({ ...model, type: 'sequence' }, 'right', true)
    expect(routes[0]!.points).toHaveLength(4)
    expect(routes[1]!.y).toBeGreaterThan(routes[0]!.y)
    const { x } = timingLayout(samples.timing.nodes)
    expect(x(30) - x(10)).toBeCloseTo((x(80) - x(0)) / 4)
    const state = { at: 1, label: 'x' }
    const node = { id: 'a', label: 'a', states: [state, state] }
    expect(validateDiagram({ type: 'timing', nodes: [node], edges: [] })).toBe('timing')
  })

  test('canvas edges keep their identity and return exactly the data supplied by the app', () => {
    const call = { from: 'a', to: 'b', label: 'get' }
    const reply = { ...call, id: 'line-0', relation: 'return' as const }
    const { lines, original } = editorLines('sequence', [call, call, reply])
    expect(new Set(lines.map(line => line.id)).size).toBe(3)
    expect(lines[2]).toMatchObject({ label: '3. get', style: 'dashed', directed: true })
    expect(lines.map(original)).toEqual([call, call, reply])
    expect(original(lines[2]!)).toBe(reply)
    const added = { from: 'c', to: 'b' }
    expect(original(added)).toBe(added)
  })

  test('a manually routed label follows the bends and a nonfinite route is invalid', () => {
    const nodes = [{ id: 'a', label: 'A', x: 20, y: 10 }, { id: 'b', label: 'B', x: 310, y: 10 }]
    const points = [{ x: 170, y: 100 }, { x: 280, y: 100 }]
    const model = { type: 'graph' as const, nodes, edges: [{ from: 'a', to: 'b', label: 'calls', points }] }
    const line = layoutDiagram(model, 'right', false).routes[0]!
    expect(line.y).toBe(100)
    expect(line.x).toBeGreaterThan(170)
    expect(line.x).toBeLessThan(280)
    points[0]!.x = NaN
    expect(validateDiagram(model, false)).toBe('position')
  })

  test('PNG raster limits hold after rounding for wide, tall and almost square views', () => {
    expect(rasterSize(144, 52)).toEqual({ width: 288, height: 104 })
    for (const [w, h] of [[6401, 4300], [10, 800000], [205000, 1], [4022, 5000]] as const) {
      const { width, height } = rasterSize(w, h)
      expect(width * height).toBeLessThanOrEqual(16_000_000)
      expect(Math.max(width, height)).toBeLessThanOrEqual(8192)
      expect(Math.min(width, height)).toBeGreaterThan(0)
    }
  })

  test('the Markdown boundary rejects invalid or active data', () => {
    const model = { type: 'class', ...samples.class }
    const rows = Array(512).fill('a')
    const crowded = (operations: string[]) => JSON.stringify({
      type: 'class', nodes: [{ id: 'a', label: 'A', members: rows }, { id: 'b', label: 'B', operations }], edges: [],
    })
    expect(parseDiagram(crowded(rows))).not.toBeNull()
    expect(parseDiagram(crowded([...rows, 'more']))).toBeNull()
    expect(parseDiagram('{')).toBeNull()
    expect(parseDiagram(JSON.stringify({ ...model, type: 'other' }))).toBeNull()
    expect(parseDiagram(JSON.stringify({ ...model, nodes: [{ id: 'a', label: 'a', image: 'https://example.com' }], edges: [] }))).toBeNull()
    expect(parseDiagram(JSON.stringify({ ...model, edges: [{ from: 'order', to: 'item', label: {} }] }))).toBeNull()
    expect(parseDiagram(JSON.stringify({ ...model, interactive: true }))).not.toHaveProperty('interactive')
  })

  test('createDiagramPlugin and diagramPlugin gate streaming, invalid, cyclic, and hostile fences', () => {
    const source = 'raw-source-fallback'
    const valid = JSON.stringify({ type: 'dag', nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], edges: [{ from: 'a', to: 'b' }] })
    const cyclic = JSON.stringify({ type: 'dag', nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }] })
    const duplicate = JSON.stringify({ type: 'graph', nodes: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }], edges: [] })
    const hostilePayloads = [
      '{"__proto__":{"polluted":true},"type":"dag","nodes":[{"id":"a","label":"A"}],"edges":[]}',
      '{"constructor":{"polluted":true},"type":"dag","nodes":[{"id":"a","label":"A"}],"edges":[]}',
      '{"type":"dag","nodes":[{"id":"a","label":"A","__proto__":{"polluted":true}}],"edges":[]}',
      '{"type":"dag","nodes":[{"id":"a","label":"A"},{"id":"b","label":"B"}],"edges":[{"from":"a","to":"b","__proto__":{"polluted":true}}]}',
      '{"type":"timing","nodes":[{"id":"a","label":"A","states":[{"at":0,"label":"Idle","__proto__":{"polluted":true}}]}],"edges":[]}',
    ]

    const configured = createDiagramPlugin({ controls: false, export: false })
    for (const plugin of [diagramPlugin, createDiagramPlugin(), configured]) {
      expect(plugin.languages).toEqual(['sigrid-diagram'])
      expect(plugin.render({ code: valid, lang: 'sigrid-diagram', open: true, source })).toBe(source)
      expect(plugin.render({ code: '{', lang: 'sigrid-diagram', open: false, source })).toBe(source)
      expect(plugin.render({ code: cyclic, lang: 'sigrid-diagram', open: false, source })).toBe(source)
      expect(plugin.render({ code: duplicate, lang: 'sigrid-diagram', open: false, source })).toBe(source)
      for (const hostile of hostilePayloads) {
        expect(parseDiagram(hostile)).toBeNull()
        expect(plugin.render({ code: hostile, lang: 'sigrid-diagram', open: false, source })).toBe(source)
      }
      const rendered = plugin.render({ code: valid, lang: 'sigrid-diagram', open: false, source })
      expect(rendered).not.toBe(source)
      expect(isValidElement(rendered)).toBe(true)
    }

    const withExport = createDiagramPlugin({ onExport: () => {} })
    const exported = withExport.render({ code: valid, lang: 'sigrid-diagram', open: false, source })
    expect(exported).not.toBe(source)
    expect(isValidElement(exported)).toBe(true)

    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })
})
