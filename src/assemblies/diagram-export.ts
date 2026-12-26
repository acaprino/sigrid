// A self-contained copy of the notation at its natural size, independent of the visible zoom and graph viewport.
export function rasterSize(w: number, h: number) {
  const scale = Math.min(2, 8192 / Math.max(w, h), Math.sqrt(16_000_000 / (w * h)))
  return { width: Math.max(1, Math.floor(w * scale)), height: Math.max(1, Math.floor(h * scale)) }
}

export async function exportDiagram(svg: SVGSVGElement, format: 'svg' | 'png'): Promise<Blob> {
  const view = svg.viewBox.baseVal
  const w = Math.ceil(view.width)
  const h = Math.ceil(view.height)
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw new Error('Invalid diagram dimensions')
  // Bound the SVG decoded by Image as well as the destination canvas. A large viewBox stays intact.
  const { width, height } = format === 'png' ? rasterSize(w, h) : { width: w, height: h }
  const copy = svg.cloneNode(true) as SVGSVGElement
  const style = getComputedStyle(svg)
  copy.removeAttribute('class')
  copy.removeAttribute('style')
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(height))
  copy.setAttribute('font-family', style.fontFamily || 'sans-serif')
  for (const token of ['paper', 'paper-2', 'ink', 'ink-soft', 'accent', 'selected', 'line']) {
    const key = `--color-${token}`
    copy.style.setProperty(key, style.getPropertyValue(key))
  }
  const blob = new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' })
  if (format === 'svg') return blob

  const canvas = svg.ownerDocument.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas unavailable')
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      result => result ? resolve(result) : reject(new Error('PNG encoding failed')), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}
