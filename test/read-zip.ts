// The editor stores its entries verbatim. Release bundles also use deflate.
import assert from 'node:assert/strict'
import { inflateRawSync } from 'node:zlib'

/** Parse a ZIP buffer's local file entries and verify its Central Directory + EOCD records. */
export function readZipEntries(buf: Buffer) {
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
  assert.equal(buf.readUInt32LE(eocdOffset), 0x06054b50)
  const count = Object.keys(entries).length
  assert.equal(buf.readUInt16LE(eocdOffset + 8), count)
  assert.equal(buf.readUInt16LE(eocdOffset + 10), count)
  assert.equal(buf.readUInt32LE(eocdOffset + 16), offset)
  if (count > 0) assert.equal(buf.readUInt32LE(offset), 0x02014b50)
  return entries
}
