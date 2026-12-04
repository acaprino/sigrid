// @vitest-environment node
// The catalogue tracks the source, and the published examples and the starter (agents/starter, what `sigrid-new`
// writes) pass the same check as an app.
import { execFileSync, spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { root } from './helpers'

test('the published agent catalogue matches the source', () => {
  execFileSync(process.execPath, [`${root}scripts/agents.mjs`, '--check'], { stdio: 'pipe' })
}, 60_000)

test('the published examples and the starter pass sigrid-check, the starter with every class of its own forbidden', () => {
  const run = spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`, 'agents/examples'], {
    cwd: root,
    encoding: 'utf8',
  })
  expect(run.status, run.stdout + run.stderr).toBe(0)
  // From its own folder, as an app runs it: its `sigrid-check.config.json` turns `own-class` on.
  const starter = spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`, '--json'], { cwd: `${root}agents/starter`, encoding: 'utf8' })
  expect(starter.status, starter.stdout + starter.stderr).toBe(0)
  expect(JSON.parse(starter.stdout).coverage.checked.join(' ')).toContain('own-class')
})
