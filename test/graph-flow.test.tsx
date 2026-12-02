// A flow that runs on the canvas (`GraphCanvas`): a thing says where it is with its `state`, in its name; in the graph
// mode a thing with an `actionLabel` has a button of that name that asks the app (`onAction`); the things that wait for
// the person and the ones that failed are counted at the head of the canvas, each count a button that goes to the next.
import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { WordsProvider } from '../src'
import { GraphCanvas, type GraphCanvasProps, type GraphEdge, type GraphNode } from '../src/graph'

// What the canvas asks of the view: the rest of React Flow is its own.
// The canvas fits its view itself (`setViewport`), from the size of its box.
const view = vi.hoisted(() => ({ zoomIn: vi.fn(), zoomOut: vi.fn(), setViewport: vi.fn() }))
vi.mock('@xyflow/react', async (importOriginal) => {
  const flow = await importOriginal<typeof import('@xyflow/react')>()
  return {
    ...flow,
    useReactFlow: () => ({
      ...flow.useReactFlow(),
      viewportInitialized: true,
      zoomIn: (options?: unknown) => {
        view.zoomIn(options)
        return Promise.resolve(true)
      },
      zoomOut: (options?: unknown) => {
        view.zoomOut(options)
        return Promise.resolve(true)
      },
      setViewport: (viewport?: unknown, options?: unknown) => {
        view.setViewport(viewport, options)
        return Promise.resolve(true)
      },
    }),
  }
})

beforeAll(() => {
  // React Flow reads the page's matrix; jsdom has none (as in test/graph.test.tsx).
  if (!('DOMMatrixReadOnly' in globalThis)) {
    class Matrix {
      m22 = 1
      constructor(_transform?: string) {}
    }
    Object.defineProperty(globalThis, 'DOMMatrixReadOnly', { value: Matrix, configurable: true })
  }
})

beforeEach(() => {
  for (const fn of Object.values(view)) fn.mockClear()
})

// The steps of a release: two done, one that failed, two that wait for a person, one at rest.
const NODES: GraphNode[] = [
  { id: 'build', label: 'Build', state: 'done' },
  { id: 'lint', label: 'Lint', state: 'failed', actionLabel: 'Run Lint again', actionIcon: 'refresh' },
  { id: 'review', label: 'Review', state: 'waiting', actionLabel: 'Approve the review' },
  { id: 'sign', label: 'Sign-off', state: 'waiting' },
  { id: 'deploy', label: 'Deploy' },
]
const EDGES: GraphEdge[] = [
  { from: 'build', to: 'lint' },
  { from: 'lint', to: 'review' },
  { from: 'review', to: 'sign' },
  { from: 'sign', to: 'deploy' },
]

function Flow(props: Partial<GraphCanvasProps>) {
  const [selected, setSelected] = React.useState<string | null>(null)
  return <GraphCanvas aria-label="Release" model="graph" nodes={NODES} edges={EDGES} selected={selected} onSelect={setSelected} {...props} />
}
const thing = (name: string) => screen.getByRole('button', { name })
const actions = () => Array.from(document.querySelectorAll('[data-slot="graph-action"]')).map((el) => el.getAttribute('aria-label'))

describe('the state of a thing', () => {
  test('is said in its name, and a thing at rest says none', () => {
    render(<Flow />)
    expect(thing('Build, Done')).toBeTruthy()
    expect(thing('Lint, Failed')).toBeTruthy()
    expect(thing('Review, Needs you')).toBeTruthy()
    expect(thing('Deploy')).toBeTruthy()
  })

  test('is said in the words of the app', () => {
    render(
      <WordsProvider words={{ graph: { state: { running: 'In corso', waiting: 'Serve te', failed: 'Fallito', done: 'Fatto' } } }}>
        <Flow />
      </WordsProvider>,
    )
    expect(thing('Lint, Fallito')).toBeTruthy()
  })

  test('a state the canvas does not know is no state', () => {
    render(<Flow nodes={[{ id: 'a', label: 'Alone', state: 'odd' as never }]} edges={[]} />)
    expect(thing('Alone')).toBeTruthy()
  })
})

describe('the action of a thing', () => {
  test('only a thing with an actionLabel has the button, and only when the app does actions', () => {
    const { unmount } = render(<Flow />)
    expect(actions()).toEqual([])
    unmount()
    render(<Flow onAction={() => {}} />)
    expect(actions()).toEqual(['Run Lint again', 'Approve the review'])
  })

  test('a press asks the app once, with the id, and chooses nothing', () => {
    const onAction = vi.fn()
    const onSelect = vi.fn()
    render(<Flow onAction={onAction} onSelect={onSelect} />)
    fireEvent.click(screen.getByRole('button', { name: 'Approve the review' }), { detail: 1 })
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onAction).toHaveBeenCalledWith('review')
    // The second click of a double press does it no second time.
    fireEvent.click(screen.getByRole('button', { name: 'Approve the review' }), { detail: 2 })
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onSelect).not.toHaveBeenCalled()
  })

  test('the tree mode does not read it', () => {
    render(<Flow model="tree" onAction={() => {}} />)
    expect(actions()).toEqual([])
  })
})

describe('what asks for the person', () => {
  test('the things that wait and the ones that failed are counted, each count a button; nothing asks, no row', () => {
    const { unmount } = render(<Flow />)
    expect(screen.getByRole('button', { name: 'Needs you, 2: go to the next' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Failed, 1: go to the next' })).toBeTruthy()
    unmount()
    render(<Flow nodes={NODES.map((node) => ({ ...node, state: 'done' as const }))} />)
    expect(document.querySelector('[data-slot="graph-asking"]')).toBeNull()
  })

  test('a press goes to the next of them, and round to the first', () => {
    render(<Flow />)
    const next = screen.getByRole('button', { name: 'Needs you, 2: go to the next' })
    fireEvent.click(next)
    expect(thing('Review, Needs you').getAttribute('aria-current')).toBe('true')
    fireEvent.click(next)
    expect(thing('Sign-off, Needs you').getAttribute('aria-current')).toBe('true')
    fireEvent.click(next)
    expect(thing('Review, Needs you').getAttribute('aria-current')).toBe('true')
  })
})
