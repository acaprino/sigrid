// @vitest-environment node
// `docs/tokens.css` is the list of the tokens that DESIGN.md and llms.txt send a reader to: it is written from the
// source (scripts/tokens.mjs), so a token added, removed or changed shows there too, and this test fails until it is
// written again (`node scripts/tokens.mjs`).
import { execFileSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { root } from './helpers'

test('docs/tokens.css is what scripts/tokens.mjs writes from the source as it is now', () => {
  expect(() => execFileSync(process.execPath, [`${root}scripts/tokens.mjs`, '--check'], { stdio: 'pipe' })).not.toThrow()
}, 60_000)
