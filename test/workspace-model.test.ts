// @vitest-environment node
// The tree of a workspace and what is done to it: pure functions that give a new tree, or the same one when nothing changes.
import { describe, expect, test } from 'vitest'
import {
  activateWorkspaceTab,
  findWorkspaceGroup,
  layoutWorkspace,
  moveWorkspaceTab,
  normalizeWorkspace,
  shiftWorkspaceWeights,
  workspaceGroups,
  type WorkspaceNode,
  type WorkspaceSplit,
  type WorkspaceTab,
  type WorkspaceTabs,
} from '../src/assemblies'

const tab = (id: string): WorkspaceTab => ({ id, title: id.toUpperCase() })
const group = (id: string, ids: string[], activeId: string | null | undefined = ids[0] ?? null): WorkspaceTabs => ({ kind: 'tabs', id, tabs: ids.map(tab), activeId })
/** A node known to be a split. */
const split = (node: WorkspaceNode): WorkspaceSplit => {
  if (node.kind !== 'split') throw new Error('not a split')
  return node
}
const ids = (tree: WorkspaceNode) => workspaceGroups(tree).map((g) => `${g.id}:${g.tabs.map((t) => t.id).join('')}`)
const row = (...children: WorkspaceNode[]): WorkspaceNode => ({ kind: 'split', direction: 'horizontal', weights: children.map(() => 1), children })

describe('normalizeWorkspace', () => {
  test('a group names a tab it has; a tab that is twice stays where it is met first; weights that cannot be used are the mean of the others', () => {
    const tree: WorkspaceNode = {
      kind: 'split',
      direction: 'vertical',
      weights: [2, -1, Number.NaN, 4],
      children: [group('g1', ['a', 'b'], 'zz'), group('g2', ['b', 'c'], 'c'), group('g3', ['d'], null), group('g4', ['e'])],
    }
    const fixed = normalizeWorkspace(tree)
    expect(ids(fixed)).toEqual(['g1:ab', 'g2:c', 'g3:d', 'g4:e'])
    expect(workspaceGroups(fixed).map((g) => g.activeId)).toEqual(['a', 'c', 'd', 'e'])
    expect(split(fixed).weights).toEqual([2, 3, 3, 4])
    // Weights that do not match the children are all alike.
    expect(split(normalizeWorkspace({ ...split(row(group('g1', ['a']), group('g2', ['b']))), weights: [5] })).weights).toEqual([1, 1])
  })
})

describe('moving a tab', () => {
  const tree = row(group('g1', ['a', 'b', 'c']), group('g2', ['d']))
  test('into another group at a slot: it leaves its group, is chosen in the new one, and an emptied group goes', () => {
    const moved = moveWorkspaceTab(tree, 'b', { groupId: 'g2', index: 0 })
    expect(ids(moved)).toEqual(['g1:ac', 'g2:bd'])
    expect(findWorkspaceGroup(moved, 'g2')!.activeId).toBe('b')
    // The tab it was showing is replaced in the group it left.
    expect(findWorkspaceGroup(moveWorkspaceTab(activateWorkspaceTab(tree, 'b'), 'b', { groupId: 'g2' }), 'g1')!.activeId).toBe('c')
    expect(moveWorkspaceTab(tree, 'd', { groupId: 'g1', index: 1 })).toEqual(group('g1', ['a', 'd', 'b', 'c'], 'd'))
  })
  test('to an edge of a group: the group is divided and the tab is alone in the new one; not when it is the only tab of that group', () => {
    const split = moveWorkspaceTab(tree, 'c', { groupId: 'g1', edge: 'bottom', newId: 'g9' })
    expect(ids(split)).toEqual(['g1:ab', 'g9:c', 'g2:d'])
    expect(findWorkspaceGroup(split, 'g1')!.activeId).toBe('a')
    expect(layoutWorkspace(split).groups.get('g9')!.y).toBeGreaterThan(0)
    expect(moveWorkspaceTab(tree, 'd', { groupId: 'g2', edge: 'end', newId: 'g9' })).toBe(tree)
    // From another group's only tab: that group goes.
    expect(ids(moveWorkspaceTab(tree, 'd', { groupId: 'g1', edge: 'start', newId: 'g9' }))).toEqual(['g9:d', 'g1:abc'])
    // A new id that is taken, a tab or a group that is not there.
    expect(moveWorkspaceTab(tree, 'c', { groupId: 'g1', edge: 'end', newId: 'g2' })).toBe(tree)
    expect(moveWorkspaceTab(tree, 'zz', { groupId: 'g1', index: 0 })).toBe(tree)
    expect(moveWorkspaceTab(tree, 'a', { groupId: 'nope', index: 0 })).toBe(tree)
  })
})

describe('resizing', () => {
  test('a line moved by px takes from one side and gives to the other, keeps the sum, and stops at the minimums', () => {
    expect(shiftWorkspaceWeights([1, 1], 0, 100, 1000)).toEqual([1.2, 0.8])
    expect(shiftWorkspaceWeights([1, 1, 2], 1, -100, 1000)).toEqual([1, 0.6, 2.4])
    // Never under a minimum: the second keeps 300 of 500 and the first 100.
    const clamped = shiftWorkspaceWeights([1, 1], 0, 900, 1000, [100, 300])
    expect(clamped[0]! / (clamped[0]! + clamped[1]!)).toBeCloseTo(0.7)
    const low = shiftWorkspaceWeights([1, 1], 0, -900, 1000, [100, 300])
    expect(low[0]! / (low[0]! + low[1]!)).toBeCloseTo(0.1)
    expect(clamped[0]! + clamped[1]!).toBeCloseTo(2)
    // Both minimums do not fit, nothing to measure, or a boundary that is not there: the weights stay.
    expect(shiftWorkspaceWeights([1, 1], 0, 50, 1000, [600, 600])).toEqual([1, 1])
    expect(shiftWorkspaceWeights([1, 1], 0, 50, 0)).toEqual([1, 1])
    expect(shiftWorkspaceWeights([1, 1], 1, 50, 1000)).toEqual([1, 1])
    expect(shiftWorkspaceWeights([1, 1], 0, Number.NaN, 1000)).toEqual([1, 1])
  })
})
