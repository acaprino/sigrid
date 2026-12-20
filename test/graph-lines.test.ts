// A flow has a still mark of its own even where the line already has an arrow and the same weight.
import { expect, test } from 'vitest'
import { linesOf, type GraphEdge } from '../src/assemblies/GraphCanvas'

const places = new Map([['a', { x: 0, y: 0 }], ['b', { x: 280, y: 0 }]])
const request: GraphEdge = { from: 'a', to: 'b', flow: true, directed: true }
const lines = (edges: GraphEdge[], flows: boolean) =>
  linesOf(edges, places, { direction: 'right', chosen: null, marked: null, dimmed: null, editable: false, routes: true, flows }).lines

test('parallel requests keep their flow state and stay apart when motion changes', () => {
  const edges = [request, { ...request, flow: false }]
  const [active, idle] = lines(edges, true)
  expect(active?.data?.flow).toBe('moving')
  expect(idle?.data?.flow).toBeUndefined()
  expect(active?.data?.offset).not.toBe(idle?.data?.offset)
  expect(lines(edges, false)[0]?.data).toEqual({ offset: active?.data?.offset, flow: 'still' })
})

test('a running line stays distinct on a styled or routed path and stops moving off the path', () => {
  const points = [{ x: 208, y: 22 }, { x: 280, y: 22 }]
  const routed = { ...request, points, path: true }
  const cases: GraphEdge[] = [{ ...request, style: 'dotted' }, { ...request, tone: 'accent' }, routed]
  for (const edge of cases) {
    expect(lines([edge], false)[0]?.data?.flow).toBe('still')
    expect(lines([{ ...edge, flow: false }], false)[0]?.data?.flow).toBeUndefined()
  }
  const [on, off] = lines([routed, request], true)
  expect(on?.data).toEqual({ points, flow: 'moving' })
  expect(off?.data?.flow).toBe('still')
})
