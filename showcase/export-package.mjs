// The editor can use components that have not shipped yet. Give its downloads the npm
// package built from this checkout, including the types, Tailwind sources and agent tools.
import { exec } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const run = promisify(exec)
const fileName = 'sigrid.tgz'

async function pack() {
  const dir = await mkdtemp(join(tmpdir(), 'sigrid-showcase-'))
  try {
    await run('npm run build', { cwd })
    await run('npm pack --ignore-scripts --silent', { cwd, env: { ...process.env, npm_config_pack_destination: dir } })
    const archive = (await readdir(dir)).find((name) => name.endsWith('.tgz'))
    if (!archive) throw new Error('npm pack did not produce the Sigrid archive')
    return await readFile(join(dir, archive))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

export function exportPackage() {
  let isBuild = false
  let packed
  return {
    name: 'sigrid-editor-package',
    configResolved(config) {
      isBuild = config.command === 'build'
    },
    async buildStart() {
      // Build and pack before Vite loads 5,000+ showcase modules so `tsc` and Rollup/Rolldown do not overlap in peak RAM.
      if (isBuild) packed = await pack()
    },
    async generateBundle() {
      const source = packed ?? await pack()
      packed = undefined
      this.emitFile({ type: 'asset', fileName, source })
    },
    configureServer(server) {
      // Local development only. Build on first download and share the work between tabs.
      let pending
      server.watcher.on('all', (_, path) => {
        if (/[/\\](src|tauri|shell|agents|bin|docs)[/\\]|[/\\]package\.json$/.test(path)) pending = undefined
      })
      server.middlewares.use('/' + fileName, async (req, res, next) => {
        if (req.method !== 'GET' || req.url !== '/') return next()
        try {
          pending ??= pack()
          const bytes = await pending
          res.writeHead(200, { 'Content-Type': 'application/gzip', 'Cache-Control': 'no-store' })
          res.end(bytes)
        } catch (error) {
          pending = undefined
          next(error)
        }
      })
    },
  }
}
