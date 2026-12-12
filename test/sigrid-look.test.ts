// @vitest-environment node
// `sigrid-look` refuses what it cannot act on before it opens a browser: no page, an unknown rule, and an exception
// with no reason (as `sigrid-check` refuses one). What it measures is test/browser/page-audit.spec.ts.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { root } from './helpers'
import { RULES } from '../bin/page-audit.mjs'

test('no page, an unknown rule, an ignore without its reason and a `serve` that is not a command are refused with exit code 2', () => {
  const app = mkdtempSync(join(tmpdir(), 'sigrid-look-'))
  try {
    const look = (...args: string[]) => spawnSync(process.execPath, [`${root}bin/sigrid-look.mjs`, ...args], { cwd: app, encoding: 'utf8' })
    const config = (value: unknown) => writeFileSync(join(app, 'sigrid-look.config.json'), JSON.stringify(value))
    expect(look()).toMatchObject({ status: 2, stderr: expect.stringContaining('no page to look at') })
    expect(look('http://localhost:5173/', '--serve', 'npm run dev', '--no-serve')).toMatchObject({
      status: 2, stderr: expect.stringContaining('choose --serve or --no-serve'),
    })
    expect(look('settings')).toMatchObject({ status: 2, stderr: expect.stringContaining('not a URL') })
    config({ pages: ['http://127.0.0.1:9/'], rules: Object.fromEntries(Object.keys(RULES).map((key) => [key, 'off'])) })
    expect(look()).toMatchObject({ status: 2, stderr: expect.stringContaining('no browser rules enabled') })
    config({ pages: ['http://127.0.0.1:9/'], rules: { colour: 'off' } })
    expect(look()).toMatchObject({ status: 2, stderr: expect.stringContaining('no rule "colour"') })
    config({ pages: ['http://127.0.0.1:9/'], ignore: [{ selector: '.map', rule: 'contrast' }] })
    expect(look()).toMatchObject({ status: 2, stderr: expect.stringContaining('has no reason') })
    config({ pages: ['http://127.0.0.1:9/'], serve: ['npm', 'run', 'dev'] })
    expect(look()).toMatchObject({ status: 2, stderr: expect.stringContaining('the command that starts the app') })
  } finally {
    rmSync(app, { recursive: true, force: true })
  }
})
