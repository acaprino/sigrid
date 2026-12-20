// Keyframes for a single surface. The text, focus targets and tab order never need visual copies.
// Insets and circles use percentages where possible so they also work in a scaled phone preview.
export type FullscreenMenuTransition = 'circle-reveal' | 'curtain' | 'blinds' | 'push-back' | 'liquid' | 'pill-expand'

type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

/** Five touching strips, joined along the top edge of one polygon. */
function blinds(amount: number) {
  const edge = ['0% 0%']
  for (let x = 0; x < 100; x += 20) {
    const end = x + amount * 20
    edge.push(`${x}% 100%`, `${end}% 100%`, `${end}% 0%`, `${x + 20}% 0%`)
  }
  return `polygon(${edge.join(',')})`
}

/** A travelling wave. Matching cubic segments keep the mask interpolable all the way to a straight edge. */
function wave(w: number, y: number, amplitude: number) {
  return `path("M0 0 H${w} V${y} C${w * 0.6} ${y + amplitude} ${w * 0.4} ${y - amplitude} 0 ${y} Z")`
}

// A portal can be in a scaled frame. Map both viewport rectangles to local CSS pixels before clipping.
export function menuRevealFrames(effect: FullscreenMenuTransition, box: Box, from: Box, rtl: boolean, w: number, h: number) {
  const x = (from.left - box.left) * w / box.width
  const y = (from.top - box.top) * h / box.height
  const width = from.width * w / box.width
  const height = from.height * h / box.height
  switch (effect) {
    case 'circle-reveal': {
      const cx = x + width / 2
      const cy = y + height / 2
      const radius = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))
      const at = `at ${cx}px ${cy}px`
      return [`circle(0px ${at})`, `circle(${radius}px ${at})`]
    }
    case 'curtain': return ['inset(0 0 100% 0)', 'inset(0 0 0% 0)']
    case 'blinds': return [blinds(0), blinds(1)]
    case 'push-back': return [rtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', 'inset(0 0% 0 0%)']
    case 'liquid': return [wave(w, 0, 0), wave(w, h / 2, h / 2), wave(w, h, 0)]
    case 'pill-expand': return [
      `inset(${y}px ${w - x - width}px ${h - y - height}px ${x}px round ${height / 2}px)`,
      // Keep both keyframes rounded so Chromium can composite the clip. Put the final
      // radius outside the panel, leaving every pixel of its square corners visible.
      'inset(-1px round 1px)',
    ]
  }
}
