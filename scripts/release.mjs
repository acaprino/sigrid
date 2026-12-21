// Release build: the "build" of .github/release.json, run by the shared release workflow (and by hand to try it).
// Builds, checks, then packs the toolkit and its multi-agent plugin into release/ with the proof of what is in it.
// Usage: npm run release [-- --skip-test]     (--skip-test is for trying it locally: the release workflow runs the tests)
//   release/acaprino-sigrid-<version>.tgz   the npm package, installable with `npm i ./file.tgz` or from any URL
//   release/sigrid-plugin-<version>.zip     the plugin bundle with its host adapters and seven skills
//   release/manifest.json                    the version, and the file name and SHA-256 of the package and plugin zip
//   release/SHA256SUMS                       `<sha256>  <file>` for every other file here (`sha256sum -c SHA256SUMS`)
// Inside the package, provenance.json holds the commit and the SHA-256 of every other file of the package.
// The workflow bumps the version before the build. After a successful build it publishes the new
// version commit, v<version> tag and GitHub Release once. Existing tags and releases stay unchanged.
// release/ always holds only the current release (it is wiped first) and only files, because the workflow
// publishes the files at its top level.
import { execFileSync, execSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  manifestOf,
  PLUGIN_MANIFESTS,
  pluginZipName,
  PROVENANCE_FILE,
  provenanceOf,
  sha256Of,
  zipDirectory,
} from './release-files.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
for (const arg of args) if (arg !== '--skip-test') throw new Error(`unknown argument ${arg} (only --skip-test)`)

// On Windows npm is `npm.cmd`, which Node runs only through a shell. The arguments are fixed words, so they go in
// the command line as they are (`execFileSync` with `shell: true` and an argument list is deprecated).
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const npm = (argv, { capture = false } = {}) =>
  execSync(`${npmCommand} ${argv.join(' ')}`, { cwd: root, stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'], encoding: 'utf8' })
const json = (argv) => JSON.parse(npm(argv, { capture: true }))

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
for (const rel of PLUGIN_MANIFESTS) {
  const version = JSON.parse(readFileSync(join(root, rel), 'utf8')).version
  if (version !== pkg.version) throw new Error(`${rel} has version ${version}, expected ${pkg.version}`)
}
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
const release = join(root, 'release')
const provenanceFile = join(root, PROVENANCE_FILE)

rmSync(release, { recursive: true, force: true })
rmSync(provenanceFile, { force: true })
mkdirSync(release, { recursive: true })

npm(['run', 'build'])
// The checks CI runs (.github/workflows/ci.yml), so a release is never built from a commit CI would refuse.
for (const check of ['design:check', 'typecheck', 'showcase:typecheck', 'typecheck:test']) npm(['run', check])
if (!args.includes('--skip-test')) {
  // The version bump changes the exported package. Exercise it even when the other browser tests already passed.
  if (process.env.GITHUB_EVENT_NAME === 'push' && process.env.GITHUB_REF === 'refs/heads/main' &&
      /^\d+$/.test(process.env.SIGRID_VERIFIED_CI_RUN ?? '')) {
    npm(['run', 'test:unit'])
    npm(['run', 'test:browser', '--', '--project=chromium', 'editor-export.spec.ts'])
  } else npm(['test'])
}

try {
  // Every file the package will hold (dist/, src/ and the files listed in package.json), as npm itself counts them.
  const [dryRun] = json(['pack', '--dry-run', '--json'])
  const provenance = provenanceOf(root, dryRun.files.map((f) => f.path), { version: pkg.version, commit })
  writeFileSync(provenanceFile, `${JSON.stringify(provenance, null, 2)}\n`)

  const [packed] = json(['pack', '--pack-destination', 'release', '--json'])
  // The tarball must hold exactly what the provenance lists, plus the provenance itself.
  const expected = new Set([...Object.keys(provenance.files), PROVENANCE_FILE])
  const actual = new Set(packed.files.map((f) => f.path))
  const differ = [
    ...[...expected].filter((f) => !actual.has(f)).map((f) => `not packed: ${f}`),
    ...[...actual].filter((f) => !expected.has(f)).map((f) => `not in provenance.json: ${f}`),
  ]
  if (differ.length) throw new Error(`${packed.filename} does not hold what provenance.json lists:\n  ${differ.join('\n  ')}`)

  const pluginZip = pluginZipName(pkg.version)
  const pluginBytes = zipDirectory(join(root, 'plugins', 'sigrid'))
  writeFileSync(join(release, pluginZip), pluginBytes)

  const manifest = manifestOf(
    pkg.version,
    [{ file: packed.filename, sha256: sha256Of(readFileSync(join(release, packed.filename))) }],
    { file: pluginZip, sha256: sha256Of(pluginBytes) },
  )
  writeFileSync(join(release, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)

  const sums = readdirSync(release).sort().map((file) => `${sha256Of(readFileSync(join(release, file)))}  ${file}`)
  writeFileSync(join(release, 'SHA256SUMS'), `${sums.join('\n')}\n`)

  console.log(`\nrelease ${pkg.version} (${commit.slice(0, 7)}):`)
  for (const file of readdirSync(release).sort()) console.log(`  release/${file}`)
} finally {
  // It belongs to the package, not to the working tree: a left-over would be stale the next time.
  rmSync(provenanceFile, { force: true })
}
