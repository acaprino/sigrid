#!/usr/bin/env node
// `sigrid-new`: writes a new app that uses the toolkit, ready to run and ready for a coding agent. The app is the
// starter that comes with the package (agents/starter): the frame, one complete theme in src/look.ts (base theme,
// fonts), light and dark from the palette, motion and sound as the person's choice, the commands with Undo, the app
// checks set up, and an AGENTS.md (with a CLAUDE.md that reads it) that sends an agent to the toolkit's instructions.
//   sigrid-new my-app                     a folder `my-app` beside where the command runs
//   sigrid-new my-app --name "My app"     the name its bar and its window show
//   sigrid-new my-app --color '#00857a'   the app's colour (`sigrid-colors` shows what a colour gives)
//   sigrid-new my-app --toolkit SPEC      what `@acaprino/sigrid` is installed from (a folder as file:…, a tarball, a URL)
// It writes files and runs nothing: `npm install` and `npm run dev` are the next two commands, and it says so.
// Without --toolkit the app depends on the release this command comes from (its tarball on GitHub), or on the folder
// itself when the command runs from a checkout of the toolkit.
// Exit code: 0 written, 2 a wrong argument or a folder that is not empty.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const home = fileURLToPath(new URL('../', import.meta.url))
const USE = `sigrid-new FOLDER [--name NAME] [--color '#rrggbb'] [--toolkit SPEC]
Writes a new app made with @acaprino/sigrid in FOLDER, ready to run (npm install, npm run dev) and to be checked.`
const stop = (message) => {
  console.error(`sigrid-new: ${message}`)
  process.exit(2)
}

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(USE)
  process.exit(0)
}
const VALUED = new Set(['--name', '--color', '--toolkit'])
const given = {}
const folders = []
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i]
  if (VALUED.has(arg)) {
    if (args[i + 1] === undefined) stop(`${arg} needs a value\n${USE}`)
    given[arg] = args[(i += 1)]
  } else if (arg.startsWith('-')) stop(`unknown option ${arg}\n${USE}`)
  else folders.push(arg)
}
if (folders.length !== 1) stop(`name one folder for the app\n${USE}`)
const target = resolve(folders[0])
if (existsSync(target) && readdirSync(target).length > 0) stop(`${target} is not empty: name a new folder, the app is not written over what is there`)

// The id is what a package and a storage key can be named; the name is what a person reads.
const id = basename(target).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app'
const name = given['--name'] ?? basename(target)
if (/[\r\n]/.test(name) || name.trim() === '') stop('a name is one line of text')
const color = given['--color']
if (color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(color)) stop(`a colour is written as #rrggbb, not ${JSON.stringify(color)}`)
const version = JSON.parse(readFileSync(join(home, 'package.json'), 'utf8')).version
const toolkit = given['--toolkit'] ?? (existsSync(join(home, '.git')) ? `file:${home.replace(/[\\/]$/, '')}` : `https://github.com/acaprino/sigrid/releases/download/v${version}/acaprino-sigrid-${version}.tgz`)

const starter = join(home, 'agents', 'starter')
mkdirSync(target, { recursive: true })
cpSync(starter, target, { recursive: true, filter: (from) => !/[\\/](node_modules|dist)$/.test(from) })
// npm leaves a `.gitignore` out of a package, so the starter keeps it under another name.
renameSync(join(target, 'gitignore'), join(target, '.gitignore'))
const edit = (file, change) => writeFileSync(join(target, file), change(readFileSync(join(target, file), 'utf8')))
const quoted = (text) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
edit('package.json', (text) => {
  const pkg = JSON.parse(text)
  pkg.name = id
  pkg.dependencies['@acaprino/sigrid'] = toolkit
  return `${JSON.stringify(pkg, null, 2)}\n`
})
edit('index.html', (text) => text.replace('<title>Sigrid app</title>', `<title>${name.replace(/[<>&]/g, '')}</title>`))
edit('src/look.ts', (text) => {
  const named = text.replace("{ id: 'sigrid-app', name: 'Sigrid app' }", `{ id: ${quoted(id)}, name: ${quoted(name)} }`)
  return color ? named.replace("color: '#3f6dd7'", `color: ${quoted(color.toLowerCase())}`) : named
})

// Print one shell-safe command, so installation only happens inside the new project.
const folder = target.replaceAll("'", "'\\''")
console.log(`${name}: a new app with @acaprino/sigrid ${version} in ${target}

  cd '${folder}' && npm install && npm run dev

Open http://localhost:5173/. Before handing off, run these from the project folder.

  npm run build && npm run audit && npm run look

Its look is src/look.ts. A coding agent that opens the folder reads AGENTS.md first.`)
