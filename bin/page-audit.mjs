// The audit of a page as drawn: one function that runs inside the page and measures what the browser computed, so it
// finds what `sigrid-check` cannot see in the sources (a value in an inline style, a named class off the scale, the
// contrast as drawn, the room a finger has, a part that leaves the window). `sigrid-look` runs it in every view it
// opens; a Playwright test of an app runs it on a screen behind an interaction (an open dialog, a later step):
//   import { auditPage } from '@acaprino/sigrid/page-audit'
//   const { findings } = await page.evaluate(auditPage, { touch: true })
// The function closes over nothing: Playwright sends its text to the page, so every helper it needs is inside it.

/** The rules of the audit, in the order they are reported, and what each one asks. */
export const RULES = {
  'type-size': 'Text uses the base R7 scale (12, 13, 14, 16, 18, 20, 24px) or the active direction’s expression (R7)',
  'type-weight': 'Text uses 400, 500 or 600, or 700 where the active direction or role declares it (R7)',
  spacing: 'Padding and gaps land on the 2px half step of the 4px grid (R7)',
  radius: "A corner is one of the theme's radii, concentric to one, or round (R7)",
  'inline-style': 'No colour, size, space, radius or shadow written by hand in a style attribute',
  contrast: 'Text is at least 4.5:1 on what is drawn behind it, 3:1 from 24px; a label on a fill, 3:1 and |Lc| 65 (R9)',
  'target-size': 'With a finger a control answers on 36px at least, with 44px around it where it has the room',
  overflow: 'Nothing leaves the window sideways',
  'one-primary': 'One solid primary action in a region, including BottomTabs center action (R3)',
  'surface-order': 'Elevation climbs one way: no sunken tray or card inside a raised card (R4)',
}

/**
 * Audits the document it runs in. `rules` turns a rule off (`{ contrast: 'off' }`); `ignore` passes over what a
 * selector matches, for one rule or (with no `rule`) for all; `touch` says the view is a finger's, which is when
 * `target-size` is measured.
 * @param {{ rules?: Record<string, string>, ignore?: { selector: string, rule?: string }[], touch?: boolean }} [options]
 * @returns {{ findings: { rule: string, where: string, text: string, message: string, known?: true }[], elements: number, checked: string[], notChecked: string[], direction?: string }}
 */
export function auditPage(options) {
  const { rules = {}, ignore = [], touch = false } = options ?? {}
  const ALL = ['type-size', 'type-weight', 'spacing', 'radius', 'inline-style', 'contrast', 'target-size', 'overflow', 'one-primary', 'surface-order']
  const on = (rule) => rules[rule] !== 'off'
  const findings = []
  const seen = new Set()
  const notChecked = []

  // Sizes are written in rem: a page whose root is not 16px draws the same scale, larger or smaller.
  const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const unit = (px) => (px * 16) / rootPx
  const near = (a, b) => Math.abs(a - b) < 0.05
  const round = (n) => Math.round(n * 100) / 100

  // What a token is worth here, read from a probe: a custom property holds its text, not its length.
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;inline-size:0;block-size:0'
  document.body.appendChild(probe)
  const lengthOf = (property, value) => {
    probe.style.setProperty(property, value)
    const px = parseFloat(getComputedStyle(probe).getPropertyValue(property))
    probe.style.removeProperty(property)
    return Number.isFinite(px) ? px : 0
  }
  const TEXT_SIZES = [12, 13, 14, 16, 18, 20, 24]
  for (const name of ['2xs', 'xs', 'sm', 'base', 'lg', 'xl', '2xl']) {
    const px = lengthOf('font-size', `var(--text-${name}, 0px)`)
    if (px > 0) TEXT_SIZES.push(unit(px))
  }
  const radiusSm = lengthOf('border-top-left-radius', 'var(--radius-sm, 4px)')
  const radiusLg = lengthOf('border-top-left-radius', 'var(--radius-lg, 10px)')
  const headingWeight = Number(getComputedStyle(document.documentElement).getPropertyValue('--font-heading-weight')) || 600
  const rootDirection = document.documentElement.getAttribute('data-direction')
  // Direction-specific R7 extensions (docs/specs/style-directions.md §11 & D7): `kinetic` adds Phazly Calm display,
  // card, section, figure, day-strip and bottom-tab sizes plus weight 700; `dreamdiver`, `clean`, `neotokyo` and Base
  // keep the base R7 scale.
  const DIRECTION_STEPS = {
    kinetic: {
      sizes: [11, 12.5, 13.5, 15, 17, 19, 22, 26, 48],
      weights: [700],
    },
  }
  const directionOf = (el) => el.closest('[data-direction]')?.getAttribute('data-direction') ?? rootDirection

  // What the toolkit's own parts draw off the scale, on purpose, by the part's `data-slot`. A new part that leaves
  // the scale is named here, and an app's own part never is.
  //   sizes, radii, weights  what the part and what is inside it may have beside the scale
  //   spaces                 the part's own padding is not a step (a button's side by its icon is 3px under its pad)
  //   styles                 the part, or what it holds directly, is sized or coloured from the data it shows
  //   faint                  what is inside is dimmed while it is out of the question (a node of a graph that waits)
  //   small                  a mark as large as its datum (a cell of a heatmap, an hour of a schedule)
  //   mirrored               a text box whose own text is transparent over a mirror that draws it (a `PromptInput`
  //                          or a `LinesComposer` with marks): only its caret is drawn, so its text has no
  //                          contrast to measure
  const OWN_PARTS = {
    'article-title': { sizes: [30, 40] },
    'sheet-pile-title': { sizes: [17] },
    'sheet-pile-head': { radii: [22] },
    // A sheet that rises from the foot of a phone has the corners of the phone's own sheets.
    'sheet-content': { radii: [22] },
    // The panel at the foot of a first screen has the same corners, and the sentence over its picture is at the
    // size of an article's name.
    'cover-layout-panel': { radii: [22] },
    'cover-layout-title': { sizes: [30] },
    // The optical centre of a window over the page: a share of the height, not a step of the grid.
    'dialog-positioner': { spaces: true },
    'steady-label': { weights: [700] },
    // The one figure a screen is about, at the display size (`ProgressRing size="lg"`, `Metric size="lg"`).
    'progress-ring': { sizes: [40] },
    metric: { sizes: [40] },
    button: { spaces: true },
    'agent-steering-now': { spaces: true },
    'treemap-tile': { styles: true, small: true },
    'virtual-list': { styles: true },
    'tree-window': { styles: true },
    'conversation-content': { styles: true },
    'color-picker-area': { styles: true },
    'color-picker-hue': { styles: true },
    'graph-node': { faint: true },
    'heatmap-cell': { small: true },
    'schedule-span-bar': { small: true },
    'schedule-time-block-trigger': { small: true },
    'prompt-input-body': { mirrored: true },
    'lines-composer-body': { mirrored: true },
    'select-item-preview': { styles: true, small: true, faint: true },
    'tool-call-card-code': { styles: true },
    'trace-waterfall-label': { styles: true },
    'trace-waterfall-bar': { styles: true, small: true },
    'trace-waterfall-child-mark': { styles: true, small: true },
    'trace-waterfall-now': { styles: true, small: true },
    'rich-text-editor-content': { styles: true, sizes: [8, 10, 12, 14, 16, 18, 24, 36] },
    'rich-text-editor-image': { styles: true },
    'rich-text-editor-swatch': { styles: true, small: true },
  }
  // Where the toolkit itself falls short of its own rule, by a selector around the thing and the rule. An app
  // cannot mend these, so they are found and marked `known`, apart from the app's findings, until the part is mended
  // and its line here goes.
  const KNOWN = [
    ['[data-slot="schedule-day-header"]', 'target-size'],
    // The checkbox of an event is as tall as the event's row (28 to 32px): under a finger's 44px.
    ['[data-slot="schedule-event-done"]', 'target-size'],
    ['[data-slot="graph-add"]', 'target-size'],
    ['[data-slot="nav-pages-trail"]', 'target-size'],
  ]
  const partsAround = function* (el) {
    for (let part = el.closest('[data-slot]'); part; part = part.parentElement?.closest('[data-slot]') ?? null) yield part.getAttribute('data-slot')
  }
  /** The steps the parts around an element add to a scale. */
  const stepsOf = (el, what) => {
    for (const slot of partsAround(el)) if (OWN_PARTS[slot]?.[what]) return OWN_PARTS[slot][what]
    return []
  }
  /** Whether a part around an element is one of those `what` says. */
  const within = (el, what) => {
    for (const slot of partsAround(el)) if (OWN_PARTS[slot]?.[what]) return true
    return false
  }
  const knownOf = (el, rule) => KNOWN.some(([selector, of]) => of === rule && el.closest(selector))

  // What is not the app's drawing: a picture, a canvas, another document, and the editors that bring their own sheet.
  const FOREIGN = 'svg, canvas, iframe, video, img, .xterm, .cm-editor, .react-flow__panel, [id^="recharts_measurement"]'
  const passes = ignore.filter((entry) => entry && typeof entry.selector === 'string')
  const ignored = (el, rule) => passes.some((entry) => (!entry.rule || entry.rule === rule) && el.closest(entry.selector))
  const drawn = (el) => {
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
    const box = el.getBoundingClientRect()
    // One pixel or less is the way a control is hidden from the eye and kept for a screen reader.
    return box.width > 1 && box.height > 1
  }
  const words = (el) => (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ')
  const tagOf = (el) => {
    const slot = el.getAttribute('data-slot')
    return `${el.tagName.toLowerCase()}${slot ? `[data-slot="${slot}"]` : el.id ? `#${el.id}` : ''}`
  }
  /** Where a thing is, in words an agent can find in the code: the element, what it says, and the part around it. */
  const whereOf = (el) => {
    const said = words(el)
    const around = el.parentElement?.closest('[data-slot], [id]')
    return `${tagOf(el)}${said ? ` «${said.length > 40 ? `${said.slice(0, 40)}…` : said}»` : ''}${around && around !== document.body ? ` in ${tagOf(around)}` : ''}`
  }
  const report = (rule, el, text, message) => {
    if (el && ignored(el, rule)) return
    const where = el ? whereOf(el) : 'the page'
    const key = `${rule}|${where}|${text}`
    if (seen.has(key)) return
    seen.add(key)
    findings.push({ rule, where, text, message, ...(el && knownOf(el, rule) ? { known: true } : {}) })
  }

  // A colour as the browser draws it, whatever it was written in (oklch, color-mix, a name): [r, g, b, a].
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ink = canvas.getContext('2d', { willReadFrequently: true })
  const colours = new Map()
  const rgba = (value) => {
    if (colours.has(value)) return colours.get(value)
    let out = [0, 0, 0, 0]
    if (ink) {
      ink.clearRect(0, 0, 1, 1)
      ink.fillStyle = '#000'
      ink.fillStyle = value
      ink.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = ink.getImageData(0, 0, 1, 1).data
      // The canvas keeps the colour multiplied by its alpha.
      out = a === 0 ? [0, 0, 0, 0] : [r, g, b, a / 255]
    }
    colours.set(value, out)
    return out
  }
  const over = (top, under) => {
    const a = top[3] + under[3] * (1 - top[3])
    if (a === 0) return [0, 0, 0, 0]
    return [0, 1, 2].map((i) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a).concat(a)
  }
  const luminance = ([r, g, b]) => {
    const [R, G, B] = [r, g, b].map((c) => {
      const v = c / 255
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * R + 0.7152 * G + 0.0722 * B
  }
  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }
  /** APCA's lightness contrast as |Lc| (APCA-W3 0.1.9): the engine's second reading, for a label on a fill. */
  const apca = (text, ground) => {
    const y = ([r, g, b]) => {
      const v = 0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (b / 255) ** 2.4
      return v < 0.022 ? v + (0.022 - v) ** 1.414 : v
    }
    const t = y(text)
    const g = y(ground)
    if (Math.abs(g - t) < 0.0005) return 0
    if (g > t) {
      const s = (g ** 0.56 - t ** 0.57) * 1.14
      return s < 0.1 ? 0 : (s - 0.027) * 100
    }
    const s = (g ** 0.65 - t ** 0.62) * 1.14
    return s > -0.1 ? 0 : -(s + 0.027) * 100
  }
  /**
   * What is drawn behind a piece of text: the fills of its ancestors, and those of a positioned part one of them
   * lays under it (the pill under the chosen item of a segment). A positioned part painted over the text (a veil
   * over a page) dims the text and its ground alike and is passed over. Null where a picture is behind the text:
   * not measured.
   */
  const groundOf = (el, box) => {
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const depth = (style) => (style.zIndex === 'auto' ? 0 : Number(style.zIndex))
    let ground = [0, 0, 0, 0]
    // The layer the text is painted in: that of the positioned part nearest around it, none while it is in the flow.
    let layer = null
    for (let node = el; node && ground[3] < 0.999; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.backgroundImage !== 'none') return null
      ground = over(ground, rgba(style.backgroundColor))
      if (layer === null && style.position !== 'static') layer = depth(style)
      const parent = node.parentElement
      if (!parent || ground[3] >= 0.999) continue
      for (const side of parent.children) {
        if (side === node) continue
        const sideStyle = getComputedStyle(side)
        if (sideStyle.position !== 'absolute' && sideStyle.position !== 'fixed') continue
        const fill = rgba(sideStyle.backgroundColor)
        if (fill[3] === 0 || !drawn(side)) continue
        const sideDepth = depth(sideStyle)
        const before = Boolean(side.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)
        const under = sideDepth < 0 || (layer !== null && (layer > sideDepth || (layer === sideDepth && before)))
        if (!under) continue
        const sideBox = side.getBoundingClientRect()
        if (x >= sideBox.left && x <= sideBox.right && y >= sideBox.top && y <= sideBox.bottom) ground = over(ground, fill)
      }
    }
    // Under everything is the canvas: white, or the dark one of a page that says it is dark.
    const scheme = getComputedStyle(document.documentElement).colorScheme
    return over(ground, scheme.includes('dark') && !scheme.includes('light') ? [18, 18, 18, 1] : [255, 255, 255, 1])
  }

  const CONTROLS = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [role="option"], [role="slider"]'
  const OFF = ':disabled, [aria-disabled="true"], [data-disabled], [inert], [aria-hidden="true"]'
  const SPACES = [['padding-top', 'border-top-width'], ['padding-right', 'border-right-width'], ['padding-bottom', 'border-bottom-width'], ['padding-left', 'border-left-width'], ['row-gap'], ['column-gap']]
  // What a part is laid out and coloured with: in a style attribute each of these is a value written by hand.
  const BY_HAND = /^(color|background-color|background-image|font-size|font-family|font-weight|line-height|letter-spacing|box-shadow|row-gap|column-gap|padding-.+|margin-.+|border-.+-radius|border-.+-color)$/
  const NO_VALUE = /^(0(px|%)?|auto|none|normal|inherit|initial|unset|revert|transparent|currentcolor)$/i
  // The page's own regions: what cuts or scrolls there is the page, not a part that holds its content.
  const PAGE = 'html, body, main, [data-slot^="app-shell"]'
  const view = { width: document.documentElement.clientWidth, height: window.innerHeight }
  const scrolled = [window.scrollX, window.scrollY]
  let elements = 0
  let leaving = 0

  for (const el of document.body.querySelectorAll('*')) {
    if (el === probe || el.closest(FOREIGN) || !drawn(el)) continue
    elements += 1
    const style = getComputedStyle(el)
    const box = el.getBoundingClientRect()
    const said = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== '')

    if (said) {
      const dirSteps = DIRECTION_STEPS[directionOf(el)]
      const size = unit(parseFloat(style.fontSize))
      if (on('type-size') && ![...TEXT_SIZES, ...stepsOf(el, 'sizes'), ...(dirSteps?.sizes ?? [])].some((step) => near(step, size))) {
        report('type-size', el, `${round(size)}px`, 'A text size off the scale: take the size from `Text`, `Heading` or the part that holds the text.')
      }
      const weight = Number(style.fontWeight)
      if (on('type-weight') && ![400, 500, 600, headingWeight, ...stepsOf(el, 'weights'), ...(dirSteps?.weights ?? [])].includes(weight)) {
        report('type-weight', el, String(weight), 'A weight off the scale: 400 for text, 500 for what is chosen or named, 600 for a title.')
      }
      if (on('contrast') && !el.closest(OFF) && !within(el, 'faint') && !within(el, 'mirrored')) {
        const ground = groundOf(el, box)
        if (ground) {
          let alpha = 1
          for (let node = el; node; node = node.parentElement) alpha *= Number(getComputedStyle(node).opacity)
          const colour = rgba(style.color)
          const drawnInk = over([colour[0], colour[1], colour[2], colour[3] * alpha], ground)
          const got = ratio(drawnInk, ground)
          const asked = size >= 24 ? 3 : 4.5
          // A label on a fill (a solid button, a badge, the mark of today) is held by the engine at |Lc| 65 and 3:1;
          // a ground with a hue is such a fill, and the page's own surfaces are not.
          const fill = Math.max(ground[0], ground[1], ground[2]) - Math.min(ground[0], ground[1], ground[2]) > 32
          const reads = got >= asked - 0.05 || (fill && got >= 3 && apca(drawnInk, ground) >= 65)
          if (!reads) report('contrast', el, `${round(got)}:1`, `Text at ${round(got)}:1 on what is behind it, where ${asked}:1 is asked: use a text tone of the theme (\`Text tone\`), not a colour of your own.`)
        }
      }
    }

    if (on('spacing') && style.display !== 'inline' && !OWN_PARTS[el.getAttribute('data-slot')]?.spaces) {
      for (const [space, border] of SPACES) {
        const px = parseFloat(style.getPropertyValue(space))
        if (!Number.isFinite(px) || px <= 1) continue
        // A part with a border takes it off its padding, so its content sits where a part without one puts it.
        const edge = border ? parseFloat(style.getPropertyValue(border)) || 0 : 0
        const even = (n) => near(n / 2, Math.round(n / 2))
        if (!even(unit(px)) && !even(unit(px) + edge)) {
          report('spacing', el, `${space}: ${round(px)}px`, 'A space off the grid: lay out with `Column`, `Cluster`, `Split` and `Grid`, whose gaps and pads are steps of the scale.')
        }
      }
    }

    if (on('radius') && Math.min(box.width, box.height) >= 12) {
      const raw = style.borderTopLeftRadius.split(' ')[0]
      const r = raw.endsWith('%') ? (parseFloat(raw) / 100) * Math.min(box.width, box.height) : parseFloat(raw)
      const roundShape = r >= Math.min(box.width, box.height) / 2 - 0.5
      // Between the smallest radius and the cap of a concentric container every value is a step of some part.
      // The radii are those of the theme the part stands in: a direction or a theme put on a part of the page (a
      // preview, a frame) has its own, which the root does not know.
      const own = (name, fallback) => {
        const px = parseFloat(style.getPropertyValue(name))
        return Number.isFinite(px) ? px : fallback
      }
      const sm = own('--radius-sm', radiusSm)
      const lg = own('--radius-lg', radiusLg)
      const onScale = r >= sm - 0.05 && r <= lg + 6 + 0.05
      if (r > 0 && !roundShape && !onScale && !stepsOf(el, 'radii').some((step) => near(step, r))) {
        report('radius', el, `${round(r)}px`, `A corner off the theme's radii (${round(sm)} to ${round(lg)}px, ${round(lg + 6)}px at most around a padded part): the corners are the theme's, never a part's own.`)
      }
    }

    const dataSized = OWN_PARTS[el.getAttribute('data-slot')]?.styles || OWN_PARTS[el.parentElement?.getAttribute('data-slot')]?.styles || Boolean(el.closest('[data-slot="select-item-preview"]'))
    if (on('inline-style') && el.style.length > 0 && !dataSized) {
      // A colour of the data is a dot or a swatch, never a fill (R10): as large as a finger's target at most.
      const mark = box.width <= 44.5 && box.height <= 44.5
      const byHand = []
      for (const property of el.style) {
        if (!BY_HAND.test(property) || (mark && property === 'background-color')) continue
        const value = el.style.getPropertyValue(property).trim()
        if (value === '' || value.includes('var(') || NO_VALUE.test(value)) continue
        byHand.push(`${property}: ${value}`)
      }
      if (byHand.length > 0) report('inline-style', el, byHand.slice(0, 4).join('; '), 'A value written by hand in a style attribute: take the part that has this look, and give it a colour of the app through its `color` prop (a colour of the data is a dot, never a fill).')
    }

    if (on('overflow') && !el.closest('[inert], [aria-hidden="true"]') && style.position !== 'fixed') {
      // What the part must fit in: the window, or the page's own region around it (the frame, its content). A part
      // of its own that scrolls or cuts what it holds (a table in its scroll area, a line cut short) holds it.
      let room = { left: 0, right: view.width }
      let held = false
      for (let node = el.parentElement; node; node = node.parentElement) {
        if (getComputedStyle(node).overflowX === 'visible') continue
        if (node.matches(PAGE)) {
          const edge = node.getBoundingClientRect()
          room = { left: edge.left, right: edge.right }
        } else held = true
        break
      }
      // A few pixels over the edge are a bleed (the room a focus ring is given), not content that leaves.
      const leaves = (edge) => (edge.right > room.right + 8 && edge.left < room.right) || (edge.left < room.left - 8 && edge.right > room.left)
      // The outermost part that leaves is the one to mend: what is inside it leaves with it.
      if (!held && leaves(box) && !(el.parentElement && el.parentElement !== document.body && leaves(el.parentElement.getBoundingClientRect()))) {
        leaving += 1
        if (leaving <= 5) report('overflow', el, `${Math.round(box.left)} to ${Math.round(box.right)}px in ${Math.round(room.left)} to ${Math.round(room.right)}px`, 'A part wider than the room it has: let the frame and the layout parts give way (`AppShell`, `Split`, `Grid`), and scroll a wide table inside its own part.')
      }
    }
  }

  const page = document.scrollingElement
  if (on('overflow') && page && page.scrollWidth > page.clientWidth + 1 && leaving === 0) {
    report('overflow', null, `${page.scrollWidth}px of ${page.clientWidth}px`, 'The page scrolls sideways at this width.')
  }

  if (on('target-size') && touch) {
    const least = lengthOf('inline-size', 'var(--touch-control, 36px)') || 36
    const ownerOf = (hit) => hit?.closest(`${CONTROLS}, label`) ?? null
    for (const el of document.body.querySelectorAll(CONTROLS)) {
      if (el.closest(`${FOREIGN}, ${OFF}`) || !drawn(el) || within(el, 'small')) continue
      const style = getComputedStyle(el)
      // A link in a line of text is as tall as the line.
      if (style.display === 'inline' && el.parentElement && [...el.parentElement.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== '')) continue
      let box = el.getBoundingClientRect()
      if (box.width >= least - 0.5 && box.height >= least - 0.5) continue
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
      box = el.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height / 2
      // The thumb of a slider is moved from anywhere on its control, and the field inside a control (the one that
      // holds chips) is reached from anywhere on it.
      const widget = el.matches('[role="slider"], input, textarea, [data-slot="color-picker-area-thumb"]')
        ? el.closest('[data-part="control"], [data-slot$="-control"], [data-slot="color-picker-area"], [data-slot="color-picker-hue"]')
        : null
      const mine = (hit) => {
        if (!hit) return false
        if (el.contains(hit) || widget?.contains(hit)) return true
        const owner = ownerOf(hit)
        return owner === el || (owner?.tagName === 'LABEL' && (owner.contains(el) || owner.control === el))
      }
      // Covered where it is, or not within reach of a scroll: nothing to say about it from here.
      if (x < 0 || y < 0 || x > view.width || y > view.height || !mine(document.elementFromPoint(x, y))) continue
      // A small part may answer around itself (the area the toolkit lays around a control): ask the page what
      // answers there, a pixel at a time, and count how far this control does.
      const answers = (size, dx, dy) => {
        if (size >= least - 0.5) return size
        const most = Math.ceil((least - size) / 2)
        let got = size
        for (const way of [-1, 1]) {
          for (let step = 1; step <= most; step += 1) {
            const px = x + way * dx * (size / 2 + step - 0.5)
            const py = y + way * dy * (size / 2 + step - 0.5)
            // Past the edge of the window there is nothing to press, and nothing that takes the press away.
            if (px < 0 || py < 0 || px > view.width || py > view.height) {
              got += most - step + 1
              break
            }
            if (!mine(document.elementFromPoint(px, py))) break
            got += 1
          }
        }
        return got
      }
      const wide = answers(box.width, 1, 0)
      const tall = answers(box.height, 0, 1)
      if (wide < least - 0.5 || tall < least - 0.5) report('target-size', el, `${Math.round(wide)}×${Math.round(tall)}px`, `With a finger this answers on less than ${round(least)}px, the least a control is there (with 44px around it where it has the room): take the control from the toolkit and leave its size to it.`)
    }
    window.scrollTo(scrolled[0], scrolled[1])
  } else if (on('target-size')) notChecked.push('the room a finger has (target-size): measured in a view as narrow as a phone')

  // What the toolkit counts by itself while an app is being made, where the page is not a production build.
  const primary = window.__sigridPrimaryActions
  if (on('one-primary') && primary) {
    for (const { region, buttons } of primary.conflicts()) report('one-primary', region, buttons.map((name) => `«${name}»`).join(', '), `${buttons.length} solid buttons in one region: keep one solid action in sight and make the others \`outline\` or \`ghost\`.`)
  }
  const surfaces = window.__sigridSurfaces
  if (on('surface-order') && surfaces) {
    for (const { kind, offender, card } of surfaces.conflicts()) report('surface-order', offender ?? card, kind, kind === 'nested-card' ? 'A card inside a raised card: keep one raised surface and separate with `Column`, `Split` or `Separator`.' : 'A sunken surface inside a raised card: keep the card clean and separate with space or `Separator`.')
  }
  if (!primary && !surfaces) notChecked.push('solid buttons and surfaces (one-primary, surface-order): the toolkit counts them only in a page that is not a production build, and only once such a part is on the page')

  probe.remove()
  notChecked.push('a screen behind an interaction (an open dialog, a later step)', 'hover, focus and pressed states', 'the accent where it does not belong', 'a navigation row without an icon', 'the hierarchy of the screen')
  // The style direction of the page (`applyDirection`), where it names one: the measures above are read from the
  // tokens as computed, so they are the direction's own and no direction is held to another's geometry.
  const direction = document.documentElement.getAttribute('data-direction')
  return { findings, elements, checked: ALL.filter((rule) => on(rule)), notChecked, ...(direction ? { direction } : {}) }
}
