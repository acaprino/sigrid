// The pure pieces of a release: the provenance the package carries, the deterministic plugin zip and the manifest
// that sits beside them. scripts/release.mjs does the building, the packing and the writing;
// test/release-files.test.ts covers these.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateRawSync } from 'node:zlib'

export const PACKAGE_NAME = '@acaprino/sigrid'
export const PLUGIN_NAME = 'sigrid'
/** The proof inside the package: it lists every other file, so it cannot list itself. */
export const PROVENANCE_FILE = 'provenance.json'
/** Plugin manifests whose top-level version stays aligned with package.json at every release. */
export const PLUGIN_MANIFESTS = [
  'plugins/sigrid/plugin.json',
  'plugins/sigrid/plugin.yaml',
  'plugins/sigrid/.claude-plugin/plugin.json',
  'plugins/sigrid/package.json',
]

export const sha256Of = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const pluginZipName = (version) => `${PLUGIN_NAME}-plugin-${version}.zip`

/**
 * What `provenance.json` says: which version of which commit the package is, and the SHA-256 of each of its files.
 * `files` are the paths (relative to `dir`, with `/`) the package will hold; the provenance file itself is left out.
 * The paths are sorted, so the same tree always gives the same file.
 */
export function provenanceOf(dir, files, { version, commit }) {
  const hashes = {}
  for (const file of [...new Set(files)].filter((f) => f !== PROVENANCE_FILE).sort()) {
    hashes[file] = sha256Of(readFileSync(join(dir, file)))
  }
  return { package: PACKAGE_NAME, version, commit, files: hashes }
}

/** `release/manifest.json`: the version, each npm package tarball, and optionally the multi-agent plugin archive. */
export function manifestOf(version, entries, plugin) {
  const manifest = {
    version,
    packages: entries.map(({ file, sha256 }) => ({ name: PACKAGE_NAME, file, sha256 })),
  }
  if (plugin) manifest.plugin = { name: PLUGIN_NAME, file: plugin.file, sha256: plugin.sha256 }
  return manifest
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i += 1) {
    let c = i
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes) {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i += 1) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const ZIP_IGNORE = new Set(['node_modules', '.DS_Store', 'Thumbs.db'])

function collectFiles(root, prefix = '') {
  const results = []
  const entries = readdirSync(root, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const entry of entries) {
    if (ZIP_IGNORE.has(entry.name)) continue
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const full = join(root, entry.name)
    if (entry.isDirectory()) results.push(...collectFiles(full, rel))
    else if (entry.isFile()) results.push({ name: rel, data: readFileSync(full) })
  }
  return results
}

/**
 * Pack every file under `dir` into a deterministic, POSIX-path ZIP buffer (flat root, UTF-8 names, deflate).
 * Identical inputs produce identical bytes on Windows, Linux and macOS without external zip binaries.
 */
export function zipDirectory(dir) {
  const files = collectFiles(dir)
  // Fixed DOS timestamp (2026-01-01 00:00:00) keeps archives deterministic across builds.
  const dosTime = 0x0000
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1
  const locals = []
  const centrals = []
  let offset = 0

  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, 'utf8')
    const compressed = deflateRawSync(data, { level: 9 })
    const useDeflate = compressed.length < data.length
    const body = useDeflate ? compressed : data
    const method = useDeflate ? 8 : 0
    const crc = crc32(data)

    const local = Buffer.alloc(30 + nameBuf.length)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6) // UTF-8 filename flag
    local.writeUInt16LE(method, 8)
    local.writeUInt16LE(dosTime, 10)
    local.writeUInt16LE(dosDate, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(body.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)
    nameBuf.copy(local, 30)

    const central = Buffer.alloc(46 + nameBuf.length)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE((3 << 8) | 20, 4) // UNIX + version 2.0
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(method, 10)
    central.writeUInt16LE(dosTime, 12)
    central.writeUInt16LE(dosDate, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(body.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38)
    central.writeUInt32LE(offset, 42)
    nameBuf.copy(central, 46)

    locals.push(local, body)
    centrals.push(central)
    offset += local.length + body.length
  }

  const centralDir = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(files.length, 8)
  eocd.writeUInt16LE(files.length, 10)
  eocd.writeUInt32LE(centralDir.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)

  return Buffer.concat([...locals, centralDir, eocd])
}
