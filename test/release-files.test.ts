// @vitest-environment node
// The release package carries its own proof: `provenance.json` lists the SHA-256 of every other file,
// `sigrid-plugin-<version>.zip` packs the multi-agent plugin deterministically, and `manifest.json` names both with
// their SHA-256 hashes. These tests cover scripts/release-files.mjs and the multi-platform plugin contract.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { afterEach, describe, expect, test } from 'vitest'
// @ts-expect-error the release scripts are plain ESM JavaScript without declarations
import { manifestOf, PLUGIN_MANIFESTS, provenanceOf, zipDirectory } from '../scripts/release-files.mjs'
// @ts-expect-error the OpenCode plugin entry is plain ESM JavaScript without declarations
import opencodePlugin from '../plugins/sigrid/opencode.mjs'
import { root } from './helpers'

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')
const dirs: string[] = []
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'sigrid-release-files-'))
  dirs.push(dir)
  return dir
}

/** Parse a ZIP buffer's local file entries and verify its Central Directory + EOCD records. */
function readZipEntries(buf: Buffer) {
  const entries: Record<string, Buffer> = {}
  let offset = 0
  while (offset + 4 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const method = buf.readUInt16LE(offset + 8)
    const compSize = buf.readUInt32LE(offset + 18)
    const nameLen = buf.readUInt16LE(offset + 26)
    const extraLen = buf.readUInt16LE(offset + 28)
    const name = buf.subarray(offset + 30, offset + 30 + nameLen).toString('utf8')
    const dataStart = offset + 30 + nameLen + extraLen
    const raw = buf.subarray(dataStart, dataStart + compSize)
    entries[name] = method === 8 ? inflateRawSync(raw) : raw
    offset = dataStart + compSize
  }
  const eocdOffset = buf.length - 22
  expect(buf.readUInt32LE(eocdOffset)).toBe(0x06054b50)
  const count = Object.keys(entries).length
  expect(buf.readUInt16LE(eocdOffset + 8)).toBe(count)
  expect(buf.readUInt16LE(eocdOffset + 10)).toBe(count)
  expect(buf.readUInt32LE(eocdOffset + 16)).toBe(offset)
  if (count > 0) expect(buf.readUInt32LE(offset)).toBe(0x02014b50)
  return entries
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('provenanceOf', () => {
  test('lists the SHA-256 of every file, without provenance.json, with the version and the commit', () => {
    const dir = temp()
    mkdirSync(join(dir, 'dist'))
    writeFileSync(join(dir, 'package.json'), '{"name":"@acaprino/sigrid"}')
    writeFileSync(join(dir, 'dist', 'index.js'), 'export {}\n')
    writeFileSync(join(dir, 'provenance.json'), 'a stale one from an earlier run')

    const provenance = provenanceOf(dir, ['package.json', 'dist/index.js', 'provenance.json'], { version: '1.2.3', commit: 'abc123' })

    expect(provenance).toEqual({
      package: '@acaprino/sigrid',
      version: '1.2.3',
      commit: 'abc123',
      files: {
        'dist/index.js': sha256('export {}\n'),
        'package.json': sha256('{"name":"@acaprino/sigrid"}'),
      },
    })
  })

  test('refuses a file that is not there', () => {
    expect(() => provenanceOf(temp(), ['missing.txt'], { version: '1.0.0', commit: 'c' })).toThrow(/missing\.txt/)
  })
})

describe('manifestOf', () => {
  test('names the toolkit package and optional plugin archive with their SHA-256 hashes', () => {
    expect(manifestOf('1.2.3', [{ file: 'a.tgz', sha256: 'x' }])).toEqual({
      version: '1.2.3',
      packages: [{ name: '@acaprino/sigrid', file: 'a.tgz', sha256: 'x' }],
    })
    expect(manifestOf('1.2.3', [{ file: 'a.tgz', sha256: 'x' }], { file: 'sigrid-plugin-1.2.3.zip', sha256: 'y' })).toEqual({
      version: '1.2.3',
      packages: [{ name: '@acaprino/sigrid', file: 'a.tgz', sha256: 'x' }],
      plugin: { name: 'sigrid', file: 'sigrid-plugin-1.2.3.zip', sha256: 'y' },
    })
  })
})

describe('multi-platform plugin release', () => {
  test('packs plugins/sigrid into a deterministic POSIX-path zip archive', () => {
    const pluginRoot = join(root, 'plugins', 'sigrid')
    const first = zipDirectory(pluginRoot)
    const second = zipDirectory(pluginRoot)
    expect(first.equals(second)).toBe(true)

    const entries = readZipEntries(first)
    const names = Object.keys(entries)
    expect(names.every((name) => !name.includes('\\'))).toBe(true)
    // ASCII code-point order stays identical across system locales (README.md precedes lowercase assets/).
    expect(names.indexOf('README.md')).toBeLessThan(names.indexOf('assets/icon.png'))
    expect(entries['plugin.json']?.toString('utf8')).toBe(readFileSync(join(pluginRoot, 'plugin.json'), 'utf8'))
    expect(entries['.claude-plugin/plugin.json']?.toString('utf8')).toBe(
      readFileSync(join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8'),
    )
    expect(entries['package.json']?.toString('utf8')).toBe(readFileSync(join(pluginRoot, 'package.json'), 'utf8'))
    expect(entries['skills/sigrid/SKILL.md']).toBeDefined()

    // Stray node_modules and OS metadata are skipped.
    const scratch = temp()
    mkdirSync(join(scratch, 'node_modules', 'dep'), { recursive: true })
    writeFileSync(join(scratch, 'node_modules', 'dep', 'index.js'), 'x')
    writeFileSync(join(scratch, '.DS_Store'), 'junk')
    writeFileSync(join(scratch, 'plugin.json'), '{}')
    expect(Object.keys(readZipEntries(zipDirectory(scratch)))).toEqual(['plugin.json'])
  })

  test('keeps plugin manifests aligned across Claude Code, Antigravity, Codex and OpenCode', async () => {
    const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
    const releaseConfig = JSON.parse(readFileSync(join(root, '.github', 'release.json'), 'utf8'))
    for (const rel of PLUGIN_MANIFESTS as string[]) {
      expect(releaseConfig.files).toContain(rel)
      expect(JSON.parse(readFileSync(join(root, rel), 'utf8')).version).toBe(version)
    }

    const claudeMp = JSON.parse(readFileSync(join(root, '.claude-plugin', 'marketplace.json'), 'utf8'))
    expect(claudeMp.plugins[0].source).toBe('./plugins/sigrid')

    const codexMp = JSON.parse(readFileSync(join(root, '.agents', 'plugins', 'marketplace.json'), 'utf8'))
    expect(codexMp.plugins[0].source).toEqual({ source: 'local', path: './plugins/sigrid' })

    const rootManifest = JSON.parse(readFileSync(join(root, 'plugins', 'sigrid', 'plugin.json'), 'utf8'))
    expect(existsSync(join(root, 'plugins', 'sigrid', rootManifest.logo))).toBe(true)
    expect(rootManifest.extensions['com.openai'].interface.displayName).toBe('Sigrid UI')
    expect(existsSync(join(root, 'plugins', 'sigrid', rootManifest.extensions['com.openai'].interface.logo))).toBe(true)

    const claudeManifest = JSON.parse(readFileSync(join(root, 'plugins', 'sigrid', '.claude-plugin', 'plugin.json'), 'utf8'))
    expect(existsSync(join(root, 'plugins', 'sigrid', claudeManifest.icon))).toBe(true)

    // OpenCode v2 plugin registers all five skills and yields to any pre-existing skill id.
    const registered = new Map<string, { id: string; description?: string; content: string; path: string }>()
    registered.set('sigrid-theme', { id: 'sigrid-theme', content: 'project override', path: '/override' })
    await opencodePlugin.setup({
      skill: {
        async transform(fn: (editor: { get: (id: string) => unknown; add: (s: { id: string; description?: string; content: string; path: string }) => void }) => void) {
          fn({
            get: (id) => registered.get(id),
            add: (skill) => {
              registered.set(skill.id, skill)
            },
          })
        },
      },
    })
    expect([...registered.keys()].sort()).toEqual(['sigrid', 'sigrid-audit', 'sigrid-new-app', 'sigrid-review', 'sigrid-theme'])
    expect(registered.get('sigrid-theme')?.content).toBe('project override')
    expect(registered.get('sigrid')?.description).toContain('@acaprino/sigrid')
    expect(registered.get('sigrid')?.content).not.toMatch(/^---/)
  })
})
