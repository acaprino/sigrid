// A dedicated worker per document isolates embedded fonts and keeps rendering off the UI thread.
const classes = { pdfcraft: 'PdfDocument', wordcraft: 'DocxDocument', gridcraft: 'XlsxDocument', deckcraft: 'PptxDocument' }
let doc
self.onmessage = async ({ data: { engine, bytes, page } }) => {
  try {
    if (bytes) {
      if (!Object.hasOwn(classes, engine) || doc) throw new Error('Invalid engine')
      const module = await import(`./${engine}/${engine}.js`)
      await module.default()
      doc = new module[classes[engine]](bytes)
      const { pages, warnings } = JSON.parse(doc.metadata())
      return self.postMessage({ pages, warnings })
    }
    const png = doc.renderPage(page, 1.5)
    // GridCraft produces text runs when it renders. PDF warnings can also arrive at this point.
    const text = JSON.parse(doc.pageText(page)).map(run => run.text).join('\n')
    const { warnings } = JSON.parse(doc.metadata())
    self.postMessage({ page, png, text, warnings }, [png.buffer])
  } catch (error) {
    self.postMessage({ error: String(error.message || error) })
  }
}
