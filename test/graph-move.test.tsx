// React Flow can omit its drag-end callback when the platform cancels a pointer.
import { act, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { NodeChangeset, type ReactFlowProps } from '@xyflow/react'
import { GraphCanvas, type GraphCanvasProps, type GraphEdge, type GraphNode } from '../src/graph'

const handed = vi.hoisted(() => ({ props: null as ReactFlowProps | null }))
vi.mock('@xyflow/react', async (importOriginal) => {
  const flow = await importOriginal<typeof import('@xyflow/react')>()
  const { createElement } = await import('react')
  return {
    ...flow,
    ReactFlow: (props: ReactFlowProps) => {
      handed.props = props
      return createElement(flow.ReactFlow, props)
    },
  }
})

beforeAll(() => {
  // React Flow uses DOMMatrixReadOnly for node measurement.
  if (!('DOMMatrixReadOnly' in globalThis)) {
    class Matrix {
      m22 = 1
      constructor(_transform?: string) {}
    }
    Object.defineProperty(globalThis, 'DOMMatrixReadOnly', { value: Matrix, configurable: true })
  }
})

// Laid out by the app, with a route on one line; the orders are an open group that holds the cart.
const NODES: GraphNode[] = [
  { id: 'gateway', label: 'Gateway', x: 28, y: 100 },
  { id: 'orders', label: 'Orders', open: true, x: 332, y: 28, width: 260, height: 180 },
  { id: 'cart', label: 'Cart', group: 'orders', x: 16, y: 60 },
  { id: 'store', label: 'Store', x: 700, y: 172 },
]
const EDGES: GraphEdge[] = [
  { from: 'gateway', to: 'store', points: [{ x: 236, y: 122 }, { x: 700, y: 194 }] },
  { from: 'gateway', to: 'orders' },
]

function Chart(props: Partial<GraphCanvasProps>) {
  return <GraphCanvas aria-label="Map" model="graph" nodes={NODES} edges={EDGES} layoutKey="a" {...props} />
}
const node = (id: string) => handed.props!.nodes!.find((it) => it.id === id)!
const line = (id: string) => handed.props!.edges!.find((it) => it.id === id)!
const reset = () => screen.queryByRole('button', { name: 'Reset the layout' })

test('a running line and both ends announce activity even with its label hidden and motion off', () => {
  const edge: GraphEdge = { from: 'gateway', to: 'store', label: 'Save', labelShown: 'chosen', directed: true }
  const choose = vi.fn()
  const { rerender } = render(<Chart edges={[{ ...edge, flow: true }]} onSelectEdge={choose} animated={false} />)
  expect(line('gateway→store').label).toBeUndefined()
  expect(line('gateway→store').ariaLabel).toBe('Gateway to Store, Save, Running')
  expect(node('gateway').data.about).toContain('Save, Running, to Store')
  expect(node('store').data.about).toContain('Save, Running, from Gateway')
  rerender(<Chart edges={[edge]} onSelectEdge={choose} animated={false} />)
  expect(line('gateway→store').ariaLabel).toBe('Gateway to Store, Save')
  expect(node('gateway').data.about).not.toContain('Running')
  expect(node('store').data.about).not.toContain('Running')
})

describe('things that move', () => {
  test('while a thing is dragged a new draw keeps it where it is and draws the rest; its line follows it; a drag that is cancelled puts it back', async () => {
    const { rerender } = render(<Chart movable />)
    act(() => handed.props!.onNodeDragStart!({} as never, node('store') as never, [node('store')] as never))
    // React Flow moves it as the pointer goes.
    act(() => handed.props!.onNodesChange!(new NodeChangeset([{ id: 'store', type: 'position', position: { x: 650, y: 200 }, dragging: true }])))
    // The line leaves the app's route at once, so it follows the thing.
    expect(line('gateway→store').type).not.toBe('route')
    // The app draws again meanwhile (a choice): it is drawn, and the thing is not put back.
    rerender(<Chart movable selected="gateway" />)
    expect((node('gateway').data as { chosen: boolean }).chosen).toBe(true)
    expect(node('store').position).toEqual({ x: 650, y: 200 })
    // A second finger, or a pointer the system takes: React Flow says nothing, and the drag is over all the same.
    act(() => void window.dispatchEvent(new Event('pointercancel')))
    await act(async () => {
      await new Promise((done) => setTimeout(done, 5))
    })
    expect(node('store').position).toEqual({ x: 700, y: 172 })
    expect(line('gateway→store').type).toBe('route')
    expect(reset()).toBeNull()
    // And the canvas draws what comes next as ever.
    rerender(<Chart movable selected="store" />)
    expect((node('store').data as { chosen: boolean }).chosen).toBe(true)
  })
})
