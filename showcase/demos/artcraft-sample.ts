// A small, editable Word document created locally. ZIP stored entries keep the example independent of a server.
function archive(entries: Record<string, string>) {
  const local: number[] = [], directory: number[] = []
  const short = (n: number) => [n & 255, (n >> 8) & 255]
  const long = (n: number) => [...short(n), ...short(n >>> 16)]
  const encoder = new TextEncoder()
  for (const [path, xml] of Object.entries(entries)) {
    const name = encoder.encode(path), bytes = encoder.encode(xml)
    let crc = -1
    for (const byte of bytes) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
    const header = [...short(20), ...long(0), ...long(0), ...long(~crc), ...long(bytes.length), ...long(bytes.length), ...short(name.length), ...short(0)]
    directory.push(...long(0x02014b50), ...short(20), ...header, ...long(0), ...short(0), ...long(0), ...long(local.length), ...name)
    local.push(...long(0x04034b50), ...header, ...name, ...bytes)
  }
  const count = short(Object.keys(entries).length)
  return new Uint8Array([...local, ...directory, ...long(0x06054b50), ...long(0), ...count, ...count, ...long(directory.length), ...long(local.length), ...short(0)])
}

export function sampleBrief() {
  const paragraph = (text: string, size = 23, bold = false, color = '263248') =>
    `<w:p><w:pPr><w:spacing w:after="180"/></w:pPr><w:r><w:rPr>${bold ? '<w:b/>' : ''}<w:sz w:val="${size}"/><w:color w:val="${color}"/></w:rPr><w:t>${text}</w:t></w:r></w:p>`
  const body = [
    paragraph('STUDIO   /   FIELD NOTES                    04', 18, true, '425FA6'),
    paragraph('A weekend in Rome', 44, true),
    paragraph('Check-in opens on Friday at 15:00. Leave your bags at reception and pick up a key for the courtyard.'),
    paragraph('Saturday   /   The morning walk', 26, true),
    paragraph('Meet under the clock at 09:30. We will follow the river as far as the flower market and stop for coffee.'),
    paragraph('Sunday   /   Departure', 26, true),
    paragraph('Return your key before 11:00. The reading room is open all afternoon.'),
  ].join('')
  const ns = 'http://schemas.openxmlformats.org'
  const bytes = archive({
    '[Content_Types].xml': `<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    '_rels/.rels': `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/document.xml': `<w:document xmlns:w="${ns}/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1200" w:bottom="1080" w:left="1200"/></w:sectPr></w:body></w:document>`,
  })
  return new File([bytes], 'Weekend in Rome.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}
