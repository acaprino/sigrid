// @vitest-environment node
// The catalogue tracks the source, and the published examples pass the same check as an app.
import { execFileSync, spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { root } from './helpers'

test('the published agent catalogue matches the source', () => {
  execFileSync(process.execPath, [`${root}scripts/agents.mjs`, '--check'], { stdio: 'pipe' })
}, 60_000)

test('the published examples pass sigrid-check', () => {
  const run = spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`, 'agents/examples'], {
    cwd: root,
    encoding: 'utf8',
  })
  expect(run.status, run.stdout + run.stderr).toBe(0)
})
