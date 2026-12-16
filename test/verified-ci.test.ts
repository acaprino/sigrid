// @vitest-environment node
// Only a successful develop push can certify the contents of a release merge.
import { expect, test, vi } from 'vitest'
// @ts-expect-error the workflow helper is plain ESM JavaScript without declarations
import { verifiedRun } from '../.github/scripts/verified-ci.mjs'

const repo = 'owner/toolkit'
const sha = 'a'.repeat(40)
const head = 'b'.repeat(40)
const base = 'c'.repeat(40)
const tree = 'd'.repeat(40)
const push = { event: 'push', ref: 'refs/heads/main', repo, sha }
const pr = {
  ...push, event: 'pull_request', ref: 'refs/pull/42/merge',
  pull: { base: { ref: 'main' }, head: { ref: 'develop', repo: { full_name: repo }, sha: head } },
}
const success = {
  id: 123, event: 'push', path: '.github/workflows/ci.yml', head_branch: 'develop', head_sha: head,
  repository: { full_name: repo }, head_repository: { full_name: repo }, status: 'completed', conclusion: 'success',
}

function commands(runs: object[] = [success]) {
  return vi.fn()
    .mockReturnValueOnce([sha, base, head].join(' '))
    .mockReturnValueOnce([tree, tree].join('\n'))
    .mockReturnValue(JSON.stringify({ workflow_runs: runs }))
}

test.each([pr, push])('reuses the tested tree on $event', async (context) => {
  const command = commands()
  expect(await verifiedRun(context, command)).toBe(123)
  expect(command).toHaveBeenCalledWith('git', 'rev-parse', sha + '^{tree}', head + '^{tree}')
  expect(command).toHaveBeenCalledWith('gh', 'api',
    `repos/${repo}/actions/workflows/ci.yml/runs?event=push&branch=develop&head_sha=${head}&per_page=1`)
})

test('never reuses on develop, manual runs, fork PRs or other targets', async () => {
  const command = commands()
  for (const context of [
    { ...push, ref: 'refs/heads/develop' }, { ...push, event: 'workflow_dispatch' },
    { ...pr, pull: { ...pr.pull, head: { ...pr.pull.head, repo: { full_name: 'fork/toolkit' } } } },
    { ...pr, pull: { ...pr.pull, base: { ref: 'develop' } } },
  ]) expect(await verifiedRun(context, command)).toBeUndefined()
  expect(command).not.toHaveBeenCalled()
})

test('requires a two-parent merge, the PR head and identical files', async () => {
  for (const parents of [[sha, base], [sha, head, base], [sha, base, head, base]]) {
    expect(await verifiedRun(pr, vi.fn().mockReturnValueOnce(parents.join(' ')))).toBeUndefined()
  }
  const changed = vi.fn().mockReturnValueOnce([sha, base, head].join(' ')).mockReturnValueOnce(tree + '\n' + base)
  expect(await verifiedRun(push, changed)).toBeUndefined()
  expect(changed).toHaveBeenCalledTimes(2)
})

test('falls back to testing when evidence is missing, unsuccessful or unrelated', async () => {
  for (const wrong of [
    { event: 'pull_request' }, { head_branch: 'main' }, { head_sha: base }, { path: '.github/workflows/other.yml' },
    { repository: { full_name: 'fork/toolkit' } }, { head_repository: null }, { conclusion: 'failure' },
    { conclusion: 'cancelled' }, { status: 'completed', conclusion: null },
  ]) expect(await verifiedRun(push, commands([{ ...success, ...wrong }, success]))).toBeUndefined()
  expect(await verifiedRun(push, commands([]))).toBeUndefined()
  expect(await verifiedRun(push, commands().mockImplementation(() => { throw new Error('offline') }))).toBeUndefined()
})

test('shares an in-flight develop run only once it succeeds', async () => {
  const command = commands().mockReturnValueOnce(JSON.stringify({
    workflow_runs: [{ ...success, status: 'in_progress', conclusion: null }],
  }))
  const wait = vi.fn()
  expect(await verifiedRun(pr, command, wait)).toBe(123)
  expect(wait).toHaveBeenCalledTimes(1)
  const pending = commands([{ ...success, status: 'queued', conclusion: null }])
  expect(await verifiedRun(pr, pending, wait)).toBeUndefined()
})
