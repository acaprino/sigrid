#!/usr/bin/env node
// Install a self-hosted ArtCraft runtime. No network or dependency installation when importing Sigrid.
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const args = process.argv.slice(2)
const previewOnly = args.includes('--preview-only')
const paths = args.filter(arg => arg !== '--preview-only')
if (paths.length > 1 || paths[0]?.startsWith('-')) {
  console.log('Usage: sigrid-artcraft [public/artcraft] [--preview-only]')
  process.exit(paths[0] === '--help' ? 0 : 1)
}
const dest = resolve(paths[0] || 'public/artcraft')
const source = 'https://raw.githubusercontent.com/acaprino/artcraft-web/b30c29833ff40b1bc84ff50f94eba4768f0d10fe'
const engines = {
  pdfcraft: ['9e3147b6c33328ef314195b35a67e4ebcb6df3e4849b6a02816c7fc78235f711', '0.23.2', 'b5e754838b000e4ad1633cfe9f73b268a3a1dc905ffcfbfdbadd530c9358dedb'],
  wordcraft: ['ba723916f9f1479cfda83160b90bc7ca21421dad462c15a259b7f29c9b0f07d7', '0.22.0', 'ea3eeb3b4239964de05b27264e46fe0b2722f68b3bcffb3a2e7425ce5f416b40'],
  gridcraft: ['19f4043f9a5b2334681e675c96e1f98002b92b76a4e710b30f3a37fe6987fc83', '0.20.0', '0ae1cc078775c692fcdb1f034367024d56f41cd143d9e47086f1b63796f07e4e'],
  deckcraft: ['ad0e415730a94d0a8ee4dbae6453a6f9da762f7ebf7db66f931fd7c3df85b560', '0.21.0', 'd23f0dc62b087b09fbed2c8cecd2428117efda5f81abfc7efac32fb8e168ef62'],
}
const bridge = {
  'demo/editor.js': '2a2cf7462127079331a31d51d5ba40fc3b3f4cd49df6ac0d9238ca9a6c3a52c2',
  'demo/agent.js': 'd029deaf79ebc5a0a613a569cbe8b99c5dd1f0a61a747e6b9f5ae19afe4dcbc8',
  'LICENSE-MIT': 'd070194a8930baf6abb4d8c8acf0604eccdd02208f98d21c6e7535dccd419bd0',
}
const worker = new URL('./artcraft-worker.mjs', import.meta.url)
const digest = value => hash('sha256', value)
const version = digest(JSON.stringify({ engines, bridge, previewOnly, worker: digest(readFileSync(worker)) }))
const marker = '.sigrid-artcraft.json'

function receipt(dir) {
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name !== marker)
    .map(entry => relative(dir, join(entry.parentPath, entry.name))).sort()
  return JSON.stringify({ version, files: files.map(name => [name, digest(readFileSync(join(dir, name)))]) })
}

async function download(url, sha, file) {
  const response = await fetch(url, { signal: AbortSignal.timeout(180_000) })
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (digest(bytes) !== sha) throw new Error(`SHA-256 mismatch for ${url}`)
  writeFileSync(file, bytes, { flag: 'wx' })
}

async function install(dir, engine, [preview, tag, editor]) {
  const pkg = join(dir, engine)
  mkdirSync(pkg)
  const archive = join(dir, engine + '.tgz')
  await download(`https://github.com/acaprino/artcraft-web/releases/download/v0.6.0/artcraft-web-${engine}-0.6.0.tgz`, preview, archive)
  execFileSync('tar', ['-xzf', archive, '--strip-components', '1', '-C', pkg])
  rmSync(archive)
  if (previewOnly) return
  const name = `${engine}-web-${tag}`
  const zip = join(dir, name + '.zip')
  await download(`https://github.com/storytold/${engine}/releases/download/v${tag}/${name}.zip`, editor, zip)
  if (process.platform === 'win32') execFileSync('tar', ['-xf', zip], { cwd: dir })
  else execFileSync('unzip', ['-q', zip], { cwd: dir })
  rmSync(zip)
  renameSync(join(dir, name), join(dir, 'editors', engine))
}

if (existsSync(dest)) {
  const file = join(dest, marker)
  if (!existsSync(file) || readFileSync(file, 'utf8') !== receipt(dest)) {
    throw new Error(`Refusing to overwrite ${dest}. Choose a new directory.`)
  }
  console.log(`ArtCraft already installed at ${dest}`)
} else {
  mkdirSync(dirname(dest), { recursive: true })
  const dir = mkdtempSync(join(dirname(dest), '.sigrid-artcraft-'))
  try {
    copyFileSync(worker, join(dir, 'worker.mjs'))
    if (!previewOnly) {
      mkdirSync(join(dir, 'editors'))
      for (const [file, sha] of Object.entries(bridge)) {
        await download(`${source}/${file}`, sha, join(dir, file.split('/').pop()))
      }
    }
    for (const [engine, pins] of Object.entries(engines)) {
      console.log(`Installing ${engine}`)
      await install(dir, engine, pins)
    }
    writeFileSync(join(dir, marker), receipt(dir), { flag: 'wx' })
    renameSync(dir, dest)
    console.log(`ArtCraft installed at ${dest}`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
