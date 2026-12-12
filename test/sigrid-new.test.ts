// @vitest-environment node
// `sigrid-new` writes the starter (agents/starter) as a new app: named, in the colour asked, depending on the toolkit
// it is told, with the files a coding agent and the checks read. It writes over nothing.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { root } from './helpers'

test('a new app is written with its name, its colour and what an agent and the checks read, and never over a folder that holds something', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sigrid-new-'))
  try {
    const make = (...args: string[]) => spawnSync(process.execPath, [`${root}bin/sigrid-new.mjs`, ...args], { cwd: dir, encoding: 'utf8' })
    const made = make('My Shop', '--name', "Anna's shop", '--color', '#00857A', '--toolkit', 'file:../sigrid')
    expect(made.status, made.stdout + made.stderr).toBe(0)
    const app = join(dir, 'My Shop')
    expect(made.stdout).toContain(`cd '${app}' && npm install && npm run dev`)
    expect(made.stdout).toContain('npm run build && npm run audit && npm run look')
    const read = (file: string) => readFileSync(join(app, file), 'utf8')
    expect(JSON.parse(read('package.json'))).toMatchObject({ name: 'my-shop', scripts: { check: 'sigrid-check', look: 'sigrid-look', audit: 'sigrid-audit' }, dependencies: { '@acaprino/sigrid': 'file:../sigrid' } })
    expect(read('src/look.ts')).toContain(`{ id: 'my-shop', name: 'Anna\\'s shop' }`)
    expect(read('src/look.ts')).toContain(`color: '#00857a'`)
    expect(read('index.html')).toContain("<title>Anna's shop</title>")
    expect(read('.gitignore')).toContain('node_modules')
    for (const file of ['AGENTS.md', 'CLAUDE.md', 'sigrid-check.config.json', 'sigrid-look.config.json', 'src/main.tsx', 'src/App.tsx', 'src/Settings.tsx', 'src/app.css']) expect(existsSync(join(app, file)), file).toBe(true)
    expect(existsSync(join(app, 'gitignore'))).toBe(false)
    // The app as written passes the check it comes with.
    const check = spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`], { cwd: app, encoding: 'utf8' })
    expect(check.status, check.stdout + check.stderr).toBe(0)

    expect(make('My Shop')).toMatchObject({ status: 2, stdout: '', stderr: expect.stringContaining('is not empty') })
    expect(make('other', '--color', 'teal')).toMatchObject({ status: 2, stderr: expect.stringContaining('#rrggbb') })
    expect(make()).toMatchObject({ status: 2, stderr: expect.stringContaining('name one folder') })
    expect(existsSync(join(dir, 'other'))).toBe(false)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
