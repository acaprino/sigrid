// The audit of a page as drawn: one function that runs inside the page and measures what the browser computed, so it
// finds what `sigrid-check` cannot see in the sources (a value in an inline style, a named class off the scale, the
// contrast as drawn, the room a finger has, a part that leaves the window, text or a control cut by the box that holds
// it, two controls drawn over each other). `sigrid-look` runs it in every view it
// opens; a Playwright test of an app runs it on a screen behind an interaction (an open dialog, a later step):
//   import { auditPage } from '@acaprino/sigrid/page-audit'
//   const { findings } = await page.evaluate(auditPage, { touch: true })
// The function closes over nothing: Playwright sends its text to the page, so every helper it needs is inside it.

/** The rules of the audit, in the order they are reported, and what each one asks. */
export const RULES = {
  'type-size': 'Text uses the base R7 scale (12, 13, 14, 16, 18, 20, 24px) or the active theme’s typeScale (R7)',
  'type-leading': 'A heading wrapping onto three or more lines has line height of at least 1.4 (R7)',
  'type-weight': 'Text uses 400, 500 or 600, or 700 and 800 where the active theme or role declares them (R7)',
  spacing: 'Padding and gaps are steps of the space scale (2, 4, 8, 12, 16, 24, 32, 48, 64px) or, for padding, the density of a control (R7)',
  'row-padding': 'Full-width interactive rows leave space between their label or icon and both sides of the highlight (R7)',
  radius: "A corner is one of the theme's radii, concentric to one, or round (R7)",
  'inline-style': 'No colour, size, space, radius or shadow written by hand in a style attribute',
  contrast: 'Text is at least 4.5:1 on what is drawn behind it, 3:1 from 24px; a label on a fill, 3:1 and |Lc| 65 (R9)',
  'clipped-text': 'Text fits its box: it is not cut where the box hides what overflows (unless it ends in an ellipsis or a clamp), and a label does not spill out of its control',
  'target-size': 'With a finger a control answers on 36px at least, with 44px around it where it has the room',
  overlap: 'Two controls are not drawn over each other',
  overflow: 'Nothing leaves the window sideways',
  'clipped-content': 'Nothing that says something or answers a press is cut by a box that hides what overflows it',
  'one-primary': 'One solid primary action in a region, including BottomTabs center action unless it is quiet (R3)',
  'surface-order': 'Elevation climbs one way: no sunken tray or card inside a raised card (R4)',
  'group-align': 'Group headings, column headers/brands and list search magnifiers share the inline-start edge (0px offset) of the row content below them, ignoring hover or selection highlight padding',
  'reduced-motion': 'Where the system asks for reduced motion no part keeps a time to move or ease by: nothing travels, fades or loops by itself',
  'place-blank': 'A change of place never shows an empty frame, a spinner alone or a new document: the next place draws its structure at once (R15)',
  'place-late': 'The structure of the next place (its heading, its regions) is drawn within 100ms of the tap, not after a chunk or its data (R15)',
  'place-shift': 'The place does not move when its data arrive: what was drawn keeps its room (R15)',
  'place-kept': 'A place already seen comes back as it was left: the same content and the same scroll (R15)',
}

/**
 * Audits the document it runs in. `rules` turns a rule off (`{ contrast: 'off' }`); `ignore` passes over what a
 * selector matches, for one rule or (with no `rule`) for all; `touch` says the view is a finger's, which is when
 * `target-size` is measured.
 * @param {{ rules?: Record<string, string>, ignore?: { selector: string, rule?: string }[], touch?: boolean }} [options]
 * @returns {{ findings: { rule: string, where: string, text: string, message: string, known?: true }[], elements: number, checked: string[], notChecked: string[], theme?: string }}
 */
export function auditPage(options) {
  const { rules = {}, ignore = [], touch = false } = options ?? {}
  const ALL = ['type-size', 'type-leading', 'type-weight', 'spacing', 'row-padding', 'radius', 'inline-style', 'contrast', 'clipped-text', 'target-size', 'overlap', 'overflow', 'clipped-content', 'one-primary', 'surface-order', 'group-align', 'reduced-motion']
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
  // The scale of space (R7): the steps of `Column`, `Cluster`, `Grid` and `Section` (4 to 64px), the 2px hairline
  // between the rows of one group, and, for padding, the side and row padding of the active density, which are measures
  // of a control as its height is. From 32px up a space may be any multiple of 8 (the room kept for a control laid over
  // a field, the indent of a level).
  const SPACE_STEPS = [2, 4, 8, 12, 16, 24, 32, 48, 64]
  const CONTROL_PADS = []
  for (const token of ['--pad-md', '--pad-sm', '--pad-xs', '--row-pad']) {
    const px = lengthOf('padding-top', `var(${token}, 0px)`)
    if (px > 0) CONTROL_PADS.push(unit(px))
  }
  // The room a part keeps beside its content for a control laid there (a column of buttons over a page) is the
  // control's height and a step.
  const CONTROL_ROOMS = []
  for (const token of ['--control-md', '--control-sm', '--control-xs']) {
    const px = lengthOf('padding-top', `var(${token}, 0px)`)
    if (px > 0) for (const step of [4, 8, 12, 16]) CONTROL_ROOMS.push(unit(px) + step)
  }
  const onSpace = (px, padding) => SPACE_STEPS.some((step) => near(step, px)) ||
    (padding && [...CONTROL_PADS, ...CONTROL_ROOMS].some((step) => near(step, px))) ||
    (px >= 32 && near(px / 8, Math.round(px / 8)))
  // Inside a control (a button, a tab, a row that is pressed, a chip) its glyph, its words and its edge are measures of
  // the control, as its height is: there the half step of the 4px grid is allowed too.
  const onControlSpace = (px) => onSpace(px, true) || near(px / 2, Math.round(px / 2))
  const radiusSm = lengthOf('border-top-left-radius', 'var(--radius-sm, 4px)')
  const radiusLg = lengthOf('border-top-left-radius', 'var(--radius-lg, 10px)')
  const headingWeight = Number(getComputedStyle(document.documentElement).getPropertyValue('--font-heading-weight')) || 600
  const rootTypeScale = document.documentElement.getAttribute('data-type-scale')
  // Extended R7 steps for base-engine `typeScale` presets (`ThemeDef.typeScale`): `expressive` adds display,
  // card, section, figure, day-strip and bottom-tab sizes plus weight 700; all other scales keep the base R7 scale.
  const TYPE_SCALE_STEPS = {
    expressive: {
      sizes: [11, 12.5, 13.5, 15, 17, 19, 22, 26, 48],
      weights: [700],
    },
  }
  const typeScaleOf = (el) => el.closest('[data-type-scale]')?.getAttribute('data-type-scale') ?? rootTypeScale

  // What the toolkit's own parts draw off the scale, on purpose, by the part's `data-slot`. A new part that leaves
  // the scale is named here, and an app's own part never is.
  //   sizes, radii, weights  what the part and what is inside it may have beside the scale
  //   spaces                 the part's own padding is not a step (a button's side by its icon is 3px under its pad)
  //   styles                 the part, or what it holds directly, is sized or coloured from the data it shows
  //   small                  a mark as large as its datum (a tile of a treemap, an hour of a schedule)
  //   cuts                   the part cuts what it holds on purpose, and shows that it does
  //   beneath                a control laid under others on purpose, pressed where nothing lies on it (an hour of a
  //                          schedule, under the events placed on it; an event of a schedule, under a later one that
  //                          lies over its lower part while both titles stay in sight)
  //   mirrored               a text box whose own text is transparent over a mirror that draws it (a `PromptInput`
  //                          or a `LinesComposer` with marks): only its caret is drawn, so its text has no
  //                          contrast to measure
  const OWN_PARTS = {
    'article-title': { sizes: [30, 40] },
    'display-sample': { sizes: [40] },
    // The display heading has two fluid sizes. Measure both at this viewport, including browser zoom.
    'display-heading': {
      // 26px: a `MediaHero` narrower than 352px. 56px: a wide one without a picture.
      sizes: [26, 32, 36, 40, 56, unit(lengthOf('font-size', 'clamp(2.25rem, 6vw, 3.5rem)')), unit(lengthOf('font-size', 'clamp(2.5rem, 8vw, 5rem)'))],
      weights: [700, 800],
    },
    'sheet-pile-title': { sizes: [17] },
    'sheet-pile-head': { radii: [22] },
    // A sheet that rises from the foot of a phone has the corners of the phone's own sheets.
    'sheet-content': { radii: [22] },
    // The panel at the foot of a first screen has the same corners, and the sentence over its picture is at the
    // size of an article's name.
    'cover-layout-frame': { radii: [22] },
    'cover-layout-panel': { radii: [22] },
    'cover-layout-title': { sizes: [30] },
    // The words of a dictation at `size="lg"` on the page: read from arm's length while one talks.
    'dictation-text': { sizes: [30] },
    // The optical centre of a window over the page: a share of the height, not a step of the grid.
    'dialog-positioner': { spaces: true },
    // The frame's cell over the sidebar starts at the sidebar button's place (`SIDEBAR_TOGGLE_INSET`,
    // src/internal/frame.ts): the middle of the rail less half the button, 8px to 16px, not a step.
    'app-shell-top-start': { spaces: true },
    'steady-label': { weights: [700] },
    // Bold tabs (`ThemeDef.tabs: 'bold'`, `data-tabs="bold"` on the root; the owner's decision of 2026-11-24): the
    // chosen view of a bar and the chosen item of a segment are marked by weight 700, an exception to R7 the theme
    // asks for. The parts take 700 only under that attribute.
    'toolbar-tab': { weights: [700] },
    'toolbar-tab-word': { sizes: [11] },
    'toggle-group-item': { weights: [700] },
    // The one figure a screen is about, at the display size (`ProgressRing size="lg"`, `Metric size="lg"`).
    'progress-ring': { sizes: [40] },
    // With `display.figure` the metric's is fluid, and as heavy as the display title.
    metric: {
      sizes: [40, unit(lengthOf('font-size', 'clamp(2.75rem, 13vw, 3.5rem)')), unit(lengthOf('font-size', 'clamp(3.5rem, 22vw, 6rem)'))],
      weights: [700, 800],
    },
    button: { spaces: true },
    'agent-steering-now': { spaces: true },
    // A count is a mark as wide as its digits: its 6px sides keep one digit round; a badge keeps 10px sides (`px-2.5`) across densities.
    count: { spaces: true },
    badge: { spaces: true },
    // The side of a chips field is the field padding less the text box's own 4px, so its text starts where an
    // Input's does at every density.
    'chips-control': { spaces: true },
    // The ticks of a ruler start half a thumb in (10px), whatever the density, so the first tick is under the thumb.
    'ruler-slider-ticks': { spaces: true },
    // One row (44px) above and below the options, so the first and the last reach the centre of the wheel.
    'wheel-picker-list': { spaces: true },
    // A row of a tree starts at the density's row padding and one indent (20px) per level, the width of a chevron and
    // its gap, so a child's chevron stands under its parent's name.
    'tree-row': { spaces: true },
    // An inset menu group label pads by row-pad + icon + gap across densities to share the indented items' start edge.
    'dropdown-menu-label': { spaces: true },
    // Category headers track column 1's centered glyph edge dynamically across sizes and container widths.
    'emoji-picker-section-header': { spaces: true },
    // A drawing of a density at a quarter of its size: its gaps are the density's, scaled.
    'density-preview': { spaces: true },
    'treemap-tile': { styles: true, small: true },
    // The disc of an actor on the tile of the part it is at: placed by the tile, in the actor's tint.
    'treemap-actor-mark': { styles: true, small: true },
    'virtual-list': { styles: true },
    'emoji-picker-list': { styles: true },
    'tree-window': { styles: true },
    'conversation-content': { styles: true },
    'color-picker-area': { styles: true },
    'color-picker-hue': { styles: true },
    // The paint on each rotated card is the colour being sampled, sized by the deck.
    'color-fan-shade': { styles: true },
    // A cell of a heatmap is as small as its datum, but one a person presses (a button, when the heatmap chooses a
    // day) is a control like any other, and is measured: so the cell is not one of these.
    'schedule-span-bar': { small: true },
    'schedule-time-block-trigger': { small: true, beneath: true },
    'schedule-event-join': { small: true, beneath: true },
    'schedule-hour-slot': { beneath: true },
    'prompt-input-body': { mirrored: true },
    'lines-composer-body': { mirrored: true },
    'select-item-preview': { styles: true, small: true },
    // A capped code preview cuts its lines under a «Show all» that says so.
    'tool-call-card-code': { styles: true, cuts: true },
    'code-box-body': { cuts: true },
    'trace-waterfall-label': { styles: true },
    'trace-waterfall-bar': { styles: true, small: true },
    'trace-waterfall-child-mark': { styles: true, small: true },
    'trace-waterfall-now': { styles: true, small: true },
    // RunTimeline places every span, line and name on its scale from the times it shows.
    'run-timeline-track': { styles: true },
    'run-timeline-bar': { styles: true, small: true },
    'run-timeline-port': { small: true },
    'run-timeline-link': { styles: true, small: true },
    'run-timeline-tick': { styles: true },
    'run-timeline-end': { styles: true },
    'run-timeline-rule': { styles: true, small: true },
    'run-timeline-now': { styles: true, small: true },
    'run-timeline-key': { small: true },
    'rich-text-editor-content': { styles: true, sizes: [8, 10, 12, 14, 16, 18, 24, 36] },
    'rich-text-editor-image': { styles: true },
    'rich-text-editor-swatch': { styles: true, small: true },
    // SlideToConfirm positions its thumb and fill via `--slide-ratio` and keeps the prompt centered behind the thumb.
    'slide-confirm': { spaces: true },
    'speed-dial-item': { spaces: true },
  }
  // Where the toolkit itself falls short of its own rule, by a selector around the thing and the rule. An app
  // cannot mend these, so they are found and marked `known`, apart from the app's findings, until the part is mended
  // and its line here goes.
  const KNOWN = [
    // A user can zoom the graph out below its automatic fit, scaling its 44px control with the node.
    ['[data-slot="graph-add"]', 'target-size'],
  ]
  const partsAround = function* (el) {
    for (let part = el.closest('[data-slot]'); part; part = part.parentElement?.closest('[data-slot]') ?? null) {
      if (part.matches('[data-slot="heading"][data-size="display"]')) yield 'display-heading'
      yield part.getAttribute('data-slot')
    }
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
    // One pixel or less is the way a control is hidden from the eye and kept for a screen reader, and so is a clip
    // that leaves nothing of it (`sr-only`, whose padding a part may keep for when it is shown).
    if (box.width <= 1 || box.height <= 1) return false
    const { clipPath, clip } = getComputedStyle(el)
    return !/^inset\((50|100)%\)$/.test(clipPath) && !/^rect\(0px,? 0px,? 0px,? 0px\)$/.test(clip)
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
        // The two clipped halves of a morphing button paint the same fill on
        // their translated faces. Sample it once, including translucent variants.
        const face = side.getAttribute('data-slot') === 'button-morph-surface' && side.firstElementChild
        const fill = rgba(face ? getComputedStyle(face, '::before').backgroundColor : sideStyle.backgroundColor)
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

  const CONTROLS = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="slider"]'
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

  // What cuts what an element draws: each box around it that hides (`cut`) or scrolls (`scroll`) what overflows it,
  // side by side (`x`, `y`). A box placed out of the flow is cut only by the boxes around the one it is placed in, and
  // a box fixed to the window by none.
  const clipsOf = (el) => {
    const out = []
    const own = getComputedStyle(el).position
    if (own === 'fixed') return out
    let placedIn = own === 'absolute' ? el.offsetParent : null
    if (own === 'absolute' && !placedIn) return out
    for (let node = el.parentElement; node && node !== document.documentElement; node = node.parentElement) {
      if (placedIn) {
        if (node !== placedIn) continue
        placedIn = null
      }
      const style = getComputedStyle(node)
      if (style.display !== 'inline' && style.display !== 'contents') {
        const side = (overflow) => (overflow === 'hidden' || overflow === 'clip' ? 'cut' : overflow === 'auto' || overflow === 'scroll' ? 'scroll' : null)
        const x = side(style.overflowX)
        const y = side(style.overflowY)
        if (x || y) out.push({ node, x, y })
      }
      if (style.position === 'fixed') break
      if (style.position === 'absolute') {
        placedIn = node.offsetParent
        if (!placedIn) break
      }
    }
    return out
  }
  /** The box inside the border, where what a box holds is drawn and past which it is cut. */
  const paddingBox = (node) => {
    const box = node.getBoundingClientRect()
    const sx = node.offsetWidth ? box.width / node.offsetWidth : 1
    const sy = node.offsetHeight ? box.height / node.offsetHeight : 1
    const left = box.left + node.clientLeft * sx
    const top = box.top + node.clientTop * sy
    return { left, top, right: left + node.clientWidth * sx, bottom: top + node.clientHeight * sy }
  }
  /** The box inside the padding: where a control draws its own content, and leaves the rest as room. */
  const contentBox = (node) => {
    const box = node.getBoundingClientRect()
    const style = getComputedStyle(node)
    const px = (property) => parseFloat(style.getPropertyValue(property)) || 0
    return {
      left: box.left + px('border-left-width') + px('padding-left'),
      top: box.top + px('border-top-width') + px('padding-top'),
      right: box.right - px('border-right-width') - px('padding-right'),
      bottom: box.bottom - px('border-bottom-width') - px('padding-bottom'),
    }
  }
  const meet = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) })
  const sizeOf = (box) => ({ w: box.right - box.left, h: box.bottom - box.top })
  /** How far a box goes past another, side by side. */
  const past = (a, b) => ({ x: Math.max(b.left - a.left, a.right - b.right, 0), y: Math.max(b.top - a.top, a.bottom - b.bottom, 0) })
  /** The lines of an element's own text, as one box: where its words are drawn, whatever box holds them. */
  const lines = document.createRange()
  const textBoxOf = (el) => {
    let box = null
    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || node.textContent.trim() === '') continue
      lines.selectNodeContents(node)
      for (const r of lines.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue
        box = box ? { left: Math.min(box.left, r.left), top: Math.min(box.top, r.top), right: Math.max(box.right, r.right), bottom: Math.max(box.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
      }
    }
    return box
  }
  // The generic spacing check skips 0 and optical icon padding. A full-width ghost has a
  // highlight even if it is transparent at rest. Measure visible content, including padding
  // supplied by a child, so centred text and icon-only controls do not trigger this rule.
  const checkRowPadding = (el, style, box) => {
    if (parseFloat(style.paddingLeft) > 1 && parseFloat(style.paddingRight) > 1) return
    // A media card deliberately bleeds its cover to the edge. Its label sits over or beside that picture.
    if (el.matches('[data-slot="media-card"]')) return
    if (!el.matches('button, a[href], [role="button"], [role="menuitem"], [role="option"], summary') ||
        el.matches('[data-variant="link"], [data-size^="icon"]') || !el.textContent.trim()) return
    const parent = el.parentElement
    // An inline wrapper shrinks to its contents. Matching its width does not make an action a row.
    if (!parent || !drawn(parent) || getComputedStyle(parent).display === 'inline' || box.width + 1 < sizeOf(contentBox(parent)).w) return
    if (!el.matches('[data-slot="button"], [data-slot="nav-item"], [data-slot="item-row"], [data-slot="item-row-button"], [data-slot="disclosure-row"]') &&
        rgba(style.backgroundColor)[3] === 0) return
    const bounds = paddingBox(el)
    let left = Infinity
    let right = Infinity
    let label = false
    for (const part of [el, ...el.querySelectorAll('*')]) {
      if (part !== el && (part.matches('svg *') || !drawn(part))) continue
      const icon = part.matches('svg, img')
      if (!icon && part.closest('[aria-hidden="true"]')) continue
      const rect = icon ? part.getBoundingClientRect() : textBoxOf(part)
      if (!rect) continue
      // A truncated label's range extends past its box. Only its visible portion counts.
      const visible = meet(rect, part.getBoundingClientRect())
      if (visible.right <= visible.left || visible.bottom <= bounds.top || visible.top >= bounds.bottom) continue
      label ||= !icon
      left = Math.min(left, visible.left - bounds.left)
      right = Math.min(right, bounds.right - visible.right)
    }
    if (!label || Math.min(left, right) > 1) return
    const [start, end] = style.direction === 'rtl' ? [right, left] : [left, right]
    report('row-padding', el, `start ${round(start)}px, end ${round(end)}px`,
      'Content touches the row highlight. Use ItemRow, Disclosure or a padded Button. Reserve size="inline" for actions in text or cells.')
  }
  // A cut that is seen: the line ends in an ellipsis, or the lines in a clamp.
  const ellipsis = (style) => style.textOverflow === 'ellipsis'
  const clamp = (style) => !['', 'none'].includes(style.getPropertyValue('-webkit-line-clamp') || 'none') || !['', 'none'].includes(style.getPropertyValue('line-clamp') || 'none')
  /** The part pinned to the window, its scroll, or a floating popup layer: what is pinned/floating is laid over what scrolls under it. */
  const pinOf = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const { position } = getComputedStyle(node)
      if (position === 'fixed' || position === 'sticky') return node
      if (position === 'absolute' && node.matches('[data-part="positioner"], [data-slot$="-positioner"], [role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]')) return node
      // The head of a screen on a phone lays its strip over the top of the content as the content scrolls under it
      // (`PageHead stickyBar`, src/layout/page-head.tsx): it is the frame, as a pinned bar is.
      if (node.matches('[data-slot="title-bar"][data-head="page"]')) return node
    }
    return null
  }
  const textCut = new Set()
  const cutBy = new Set()
  const controls = []

  // Whether the view asks for reduced motion (`sigrid-look` opens every view so): only then is `reduced-motion` read.
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const longest = (list) => Math.max(0, ...list.split(',').map((value) => (value.trim().endsWith('ms') ? parseFloat(value) / 1000 : parseFloat(value)) || 0))

  for (const el of document.body.querySelectorAll('*')) {
    if (el === probe || el.closest(FOREIGN) || !drawn(el)) continue
    elements += 1
    const style = getComputedStyle(el)

    // Every movement of the toolkit is behind `prefers-reduced-motion: no-preference`, so a time left on a part here
    // is the app's own or a library's. What follows the person's own scroll (a scroll timeline) is not by itself.
    if (reduced && on('reduced-motion')) {
      const runs = style.animationName !== 'none' && (style.animationTimeline ?? 'auto') === 'auto' ? longest(style.animationDuration) : 0
      const eases = longest(style.transitionDuration)
      if (runs > 0) report('reduced-motion', el, `animation ${style.animationName} ${round(runs * 1000)}ms${style.animationIterationCount === 'infinite' ? ', endless' : ''}`, 'A part animates although the system asks for reduced motion: move with the toolkit’s parts (`MotionProvider`, `animated`), which stand still here, and show the result at once.')
      else if (eases > 0) report('reduced-motion', el, `transition ${style.transitionProperty.split(',')[0].trim()} ${round(eases * 1000)}ms`, 'A part eases although the system asks for reduced motion: leave the change to the toolkit’s part, which applies it at once here.')
    }
    const box = el.getBoundingClientRect()
    const said = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== '')

    // Count distinct lines of ink, not inline fragments (bidi, <em>, icons) or the
    // height of a padded container. Only inspect headings whose leading is tight.
    if (on('type-leading') && el.matches('h1,h2,h3,h4,h5,h6,[role="heading"]') && !clamp(style) && !ellipsis(style)) {
      const line = parseFloat(style.lineHeight)
      const size = parseFloat(style.fontSize)
      if (line > 0 && line + 0.02 < 1.4 * size && el.clientHeight > 2.5 * line) {
        const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        const rows = []
        const step = line * (box.height / el.offsetHeight || 1)
        for (let word = words.nextNode(); word && rows.length < 3; word = words.nextNode()) {
          if (!word.textContent.trim()) continue
          lines.selectNodeContents(word)
          for (const rect of lines.getClientRects()) {
            const middle = rect.top + rect.height / 2
            if (rect.width && rect.height && rows.every(y => Math.abs(middle - y) > step * 0.6)) rows.push(middle)
            if (rows.length >= 3) break
          }
        }
        if (rows.length >= 3) report('type-leading', el, String(round(line / size)), 'A heading spans at least three lines. Use Heading with room to wrap and at least 1.4 line height.')
      }
    }

    if (said) {
      const scaleSteps = TYPE_SCALE_STEPS[typeScaleOf(el)]
      const size = unit(parseFloat(style.fontSize))
      if (on('type-size') && ![...TEXT_SIZES, ...stepsOf(el, 'sizes'), ...(scaleSteps?.sizes ?? [])].some((step) => near(step, size))) {
        report('type-size', el, `${round(size)}px`, 'A text size off the scale: take the size from `Text`, `Heading` or the part that holds the text.')
      }
      const weight = Number(style.fontWeight)
      if (on('type-weight') && ![400, 500, 600, headingWeight, ...stepsOf(el, 'weights'), ...(scaleSteps?.weights ?? [])].includes(weight)) {
        report('type-weight', el, String(weight), 'A weight off the scale: 400 for text, 500 for what is chosen or named, 600 for a title.')
      }
      if (on('contrast') && !el.closest(OFF) && !within(el, 'mirrored')) {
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

      // The text against the boxes that should hold it: the element itself where it hides what overflows, the boxes
      // that hide it on the way to the control around it, and that control's own edges (a label wider or taller than
      // its button is drawn over them). A line clamp or an ellipsis is a cut that is seen; a box placed out of the
      // flow (a count on the corner of a button) is placed there on purpose; what scrolls is read by scrolling.
      const text = on('clipped-text') && !el.matches('textarea, select, option') && !el.closest('[inert], [aria-hidden="true"]') ? textBoxOf(el) : null
      if (text) {
        // Two pixels are a rounding, or the tall letters of a face over a tight line: past them, ink is over the edge.
        const slack = 2
        let control = el.closest(CONTROLS)
        if (control && /^(inline|contents)$/.test(getComputedStyle(control).display)) control = null
        let [seenX, seenY] = [false, false]
        let worst = null
        for (let node = el; node; node = node.parentElement) {
          const nodeStyle = node === el ? style : getComputedStyle(node)
          seenX ||= ellipsis(nodeStyle)
          seenY ||= clamp(nodeStyle)
          if (/auto|scroll/.test(`${nodeStyle.overflowX} ${nodeStyle.overflowY}`)) break
          const boxed = !/^(inline|contents)$/.test(nodeStyle.display)
          const cutX = boxed && /hidden|clip/.test(nodeStyle.overflowX)
          const cutY = boxed && /hidden|clip/.test(nodeStyle.overflowY)
          if (cutX || cutY || node === control) {
            const holder = cutX || cutY ? paddingBox(node) : node.getBoundingClientRect()
            const out = past(text, holder)
            const by = Math.max(seenX || !(cutX || node === control) ? 0 : out.x, seenY || !(cutY || node === control) ? 0 : out.y)
            // Wholly outside the box, the text is put away on purpose (a fold that is closed), not cut.
            const { w, h } = sizeOf(meet(text, holder))
            if (by > slack && w > 1 && h > 1 && by > (worst?.by ?? 0)) worst = { by, holder, hides: cutX || cutY }
          }
          if (!control || node === control || /absolute|fixed/.test(nodeStyle.position)) break
        }
        if (worst) {
          textCut.add(el)
          const { w, h } = sizeOf(worst.holder)
          report('clipped-text', el, `${Math.round(text.right - text.left)}×${Math.round(text.bottom - text.top)}px of text in ${Math.round(w)}×${Math.round(h)}px`, worst.hides
            ? 'Text cut by a box that hides what overflows it: let it wrap where its part has the room, or use `Text truncate` and verify the full value on touch and keyboard.'
            : 'A label larger than its control, drawn over its edges: give the control the room its label needs (a wider place, a shorter label), and leave its height to the toolkit.')
        }
      }
    }

    // A `Button` keeps its optical padding (3px less beside its icon) under any slot a part names it with.
    // Attached `DocumentTabs` (`top="unified"` or `edge="top"`) space and pad their `tabs-list` by `--radius-lg` so the
    // chosen tab's fillet curve into the sheet never covers the adjacent tab's close button.
    if (on('spacing') && style.display !== 'inline' && !OWN_PARTS[el.getAttribute('data-slot')]?.spaces && !el.hasAttribute('data-icon-side')) {
      const inControl = el.closest(CONTROLS) !== null
      const attachedDocFillet = el.matches('[data-slot="document-tabs"][data-appearance="attached"] [data-slot="tabs-list"]')
        ? (parseFloat(style.getPropertyValue('--radius-lg')) || radiusLg)
        : 0
      for (const [space, border] of SPACES) {
        const px = parseFloat(style.getPropertyValue(space))
        if (!Number.isFinite(px) || px <= 1) continue
        if (attachedDocFillet > 0 && near(px, attachedDocFillet)) continue
        // A part drawn from its data (a list that pads the rows it does not draw) sets that room by hand, on purpose.
        if (el instanceof HTMLElement && el.style.getPropertyValue(space) && within(el, 'styles')) continue
        // A part with a border takes it off its padding, so its content sits where a part without one puts it.
        const edge = border ? parseFloat(style.getPropertyValue(border)) || 0 : 0
        const padding = space.startsWith('padding')
        const fits = inControl ? onControlSpace : onSpace
        if (!fits(unit(px), padding) && !fits(unit(px) + edge, padding)) {
          report('spacing', el, `${space}: ${round(px)}px`, 'A space off the scale (4, 8, 12, 16, 24, 32px): lay out with `Column`, `Cluster`, `Split` and `Grid`, whose gaps and pads are its steps.')
        }
      }
    }

    if (on('radius') && Math.min(box.width, box.height) >= 12) {
      const raw = style.borderTopLeftRadius.split(' ')[0]
      const r = raw.endsWith('%') ? (parseFloat(raw) / 100) * Math.min(box.width, box.height) : parseFloat(raw)
      const roundShape = r >= Math.min(box.width, box.height) / 2 - 0.5
      // Between the smallest radius and the cap of a concentric container every value is a step of some part.
      // The radii are those of the theme the part stands in: a complete theme or palette put on a part of the page (a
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

    const control = el.matches(CONTROLS) && !/^(inline|contents)$/.test(style.display)
    const away = el.closest('[inert], [aria-hidden="true"]')
    if (control && !away && on('row-padding') && !el.matches(OFF)) checkRowPadding(el, style, box)
    // What says something or answers a press, cut by a box around it that hides what overflows: a control by its
    // box, text by its lines. Once for each box that cuts, by the first thing it cuts (what is inside that is cut
    // with it). Not a box that scrolls (what is past it is reached by scrolling), not the page's own regions (what
    // leaves them is `overflow`), not what is wholly outside (put away on purpose: a fold, the other pages of a pager).
    // A label answers a press too: it is the row of a checkbox or a radio, whose own input is hidden.
    const pressed = control || (el.tagName === 'LABEL' && !/^(inline|contents)$/.test(style.display))
    if (on('clipped-content') && (pressed || said) && !away && !textCut.has(el) && !within(el, 'cuts')) {
      // A control is measured by what it draws inside its padding: a ghost button pulled to the edge of its column
      // (`edge`) leaves only its padding, empty at rest, past a box that cuts.
      const own = pressed ? contentBox(el) : textBoxOf(el)
      let [openX, openY, seenX, seenY] = [true, true, false, false]
      let node = el
      for (const { node: cutter, x, y } of own ? clipsOf(el) : []) {
        if (cutter.matches(PAGE)) break
        for (; node && node !== cutter; node = node.parentElement) {
          const nodeStyle = getComputedStyle(node)
          seenX ||= ellipsis(nodeStyle)
          seenY ||= clamp(nodeStyle)
        }
        const cutterStyle = getComputedStyle(cutter)
        seenX ||= ellipsis(cutterStyle)
        seenY ||= clamp(cutterStyle)
        const cutX = openX && x === 'cut' && !seenX
        const cutY = openY && y === 'cut' && !seenY
        if (x === 'scroll') openX = false
        if (y === 'scroll') openY = false
        if (!cutX && !cutY) {
          if (!openX && !openY) break
          continue
        }
        const holder = paddingBox(cutter)
        const out = past(own, holder)
        const by = Math.max(cutX ? out.x : 0, cutY ? out.y : 0)
        const { w, h } = sizeOf(meet(pressed ? box : own, holder))
        if (by <= 4 || w <= 1 || h <= 1 || !drawn(cutter) || within(cutter, 'cuts')) continue
        if (!cutBy.has(cutter)) {
          cutBy.add(cutter)
          const size = sizeOf(holder)
          report('clipped-content', el, `${Math.round(by)}px past ${tagOf(cutter)} (${Math.round(size.w)}×${Math.round(size.h)}px)`, 'Content cut by a box that hides what overflows it: let the box grow with what it holds, or lay the content out to fit (`Column`, `Cluster`, `Grid` give way), or scroll it inside its own part.')
        }
        break
      }
    }

    // The controls, for `overlap` below.
    if (on('overlap') && control && !away) controls.push({ el, box, pin: pinOf(el) })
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

  // Two controls drawn over each other, neither inside the other: the page says which is on top where they meet, and
  // the one under it is found. What is pinned (a bar fixed to the window, a sticky head) is laid over what scrolls
  // under it on purpose, and a control laid in the room another leaves in its padding (the clear button at the end of
  // a field) sits where that one makes room for it.
  if (on('overlap')) {
    /**
     * Where two controls are each seen, inside the boxes that cut or scroll them: up to a box that scrolls them both,
     * since they move together inside it, and what of them it hides now is reached by scrolling.
     */
    const seenOf = (el, other) => {
      const box = el.getBoundingClientRect()
      let seen = { left: box.left, top: box.top, right: box.right, bottom: box.bottom }
      for (const { node, x, y } of clipsOf(el)) {
        if ((x === 'scroll' || y === 'scroll') && node.contains(other)) break
        seen = meet(seen, paddingBox(node))
      }
      return seen
    }
    const meeting = (a, b) => meet(seenOf(a, b), seenOf(b, a))
    const both = []
    for (let i = 0; i < controls.length; i += 1) {
      for (let j = i + 1; j < controls.length; j += 1) {
        const [a, b] = [controls[i], controls[j]]
        const { w, h } = sizeOf(meet(a.box, b.box))
        if (w <= 4 || h <= 4 || a.pin !== b.pin || a.el.contains(b.el) || b.el.contains(a.el)) continue
        const seen = sizeOf(meeting(a.el, b.el))
        if (seen.w > 4 && seen.h > 4) both.push([a.el, b.el])
      }
    }
    // Scrolling to see a pair moves the boxes that scroll: each is put back as it was.
    const moved = new Map()
    for (const [a, b] of both.slice(0, 40)) {
      let where = meeting(a, b)
      let x = (where.left + where.right) / 2
      let y = (where.top + where.bottom) / 2
      if (x < 0 || y < 0 || x > view.width || y > view.height) {
        for (const { node } of clipsOf(a)) if (!moved.has(node)) moved.set(node, [node.scrollLeft, node.scrollTop])
        a.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
        where = meeting(a, b)
        x = (where.left + where.right) / 2
        y = (where.top + where.bottom) / 2
      }
      const { w, h } = sizeOf(where)
      if (w <= 4 || h <= 4 || x < 0 || y < 0 || x > view.width || y > view.height) continue
      const hit = document.elementFromPoint(x, y)
      const top = hit && a.contains(hit) ? a : hit && b.contains(hit) ? b : null
      if (!top) continue
      const under = top === a ? b : a
      if (within(under, 'beneath')) continue
      const room = sizeOf(meet(where, contentBox(under)))
      if (room.w <= 4 || room.h <= 4) continue
      const said = words(top)
      report('overlap', under, `${Math.round(w)}×${Math.round(h)}px under ${tagOf(top)}${said ? ` «${said.length > 24 ? `${said.slice(0, 24)}…` : said}»` : ''}`, 'A control drawn over another: the one under it is hidden where they meet, and a press there goes to the one on top. Give each its own room (`Cluster`, `Split`), and let the part that holds them lay them out.')
    }
    for (const [node, [left, top]] of moved) node.scrollTo({ left, top, behavior: 'instant' })
    window.scrollTo(scrolled[0], scrolled[1])
  }

  if (on('group-align')) {
    const startOf = (rect, rtl) => (rtl ? rect.right : rect.left)
    const hasGraphic = (el) => {
      for (const mark of el.querySelectorAll('svg, img, [data-slot="dot"], [data-slot="avatar"]')) {
        if (drawn(mark)) return true
      }
      return false
    }
    /** Inline-start edge of a heading's visible content (leading populated mark or first non-empty label, skipping empty icon slots). */
    const headingStartOf = (el, rtl) => {
      const iconSlot = el.querySelector('[data-slot="sidebar-group-icon"], [data-slot="item-group-icon"], [data-slot="section-icon"]')
      if (iconSlot && drawn(iconSlot) && (hasGraphic(iconSlot) || iconSlot.textContent.trim() !== '')) {
        return startOf(iconSlot.getBoundingClientRect(), rtl)
      }
      let best = null
      const take = (x) => {
        if (best === null || (rtl ? x > best : x < best)) best = x
      }
      for (const child of el.children) {
        if (!drawn(child)) continue
        if (child.matches('[data-slot$="-actions"], [data-slot$="-count"], [data-slot="count"], [data-slot="dropdown-menu-shortcut"]')) continue
        if (child.getAttribute('aria-hidden') === 'true') {
          if (hasGraphic(child)) take(startOf(child.getBoundingClientRect(), rtl))
          continue
        }
        if (child.textContent.trim() !== '' || hasGraphic(child)) {
          take(startOf(child.getBoundingClientRect(), rtl))
        }
      }
      if (best !== null) return best
      return startOf(contentBox(el), rtl)
    }
    const checkPair = (heading, headX, rowX, rtl, label) => {
      if (!Number.isFinite(headX) || !Number.isFinite(rowX)) return
      const delta = rtl ? headX - rowX : rowX - headX
      if (Math.abs(delta) > 1.5) {
        const dir = delta > 0 ? 'before' : 'past'
        report(
          'group-align',
          heading,
          `${round(Math.abs(delta))}px ${dir} ${label}`,
          'Group headings, column headers/brands and list search magnifiers align at 0px with the inline-start edge of the row content below them (icons, indicators or labels), ignoring hover or selection highlight padding.',
        )
      }
    }
    const HEADER_MARKS = 'svg, img, [data-slot="dot"], [data-slot="avatar"], [data-slot="toolbar-brand-mark"]'
    const HEADER_TRAIL = '[data-slot$="-actions"], [data-slot$="-end"], [data-slot="toolbar"], [data-slot="count"]'
    const columnHeaderStartOf = (header, rtl) => {
      let best = null
      const take = (x) => {
        if (Number.isFinite(x) && (best === null || (rtl ? x > best : x < best))) best = x
      }
      for (const mark of header.querySelectorAll(HEADER_MARKS)) {
        if (!drawn(mark) || mark.closest(HEADER_TRAIL)) continue
        const enclosingMark = mark.parentElement?.closest(HEADER_MARKS)
        if (enclosingMark && header.contains(enclosingMark)) continue
        take(startOf(mark.getBoundingClientRect(), rtl))
      }
      const walker = document.createTreeWalker(header, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim()) continue
        const parent = node.parentElement
        if (!parent || !drawn(parent) || parent.closest(HEADER_TRAIL) || parent.closest(HEADER_MARKS) || parent.closest('[inert], [aria-hidden="true"]')) continue
        lines.selectNodeContents(node)
        const r = lines.getBoundingClientRect()
        if (r.width >= 1 && r.height >= 1) take(startOf(r, rtl))
      }
      return best
    }
    const menuItemSelector = '[data-slot="dropdown-menu-item"], [data-slot="dropdown-menu-checkbox-item"], [data-slot="dropdown-menu-radio-item"], [data-slot="dropdown-menu-sub-trigger"]'
    const menuRowStartOf = (row, rtl, inset) => {
      if (inset) {
        const itemText = row.querySelector('[data-part="item-text"]')
        if (itemText && drawn(itemText)) return startOf(itemText.getBoundingClientRect(), rtl)
        const textBox = textBoxOf(row)
        if (textBox) return startOf(textBox, rtl)
      }
      const mark = row.querySelector('[data-slot="dropdown-menu-item-mark"]')
      if (mark && drawn(mark)) return startOf(mark.getBoundingClientRect(), rtl)
      return startOf(contentBox(row), rtl)
    }
    const checkedGroups = new Set()
    const skipGroup = (el) => !drawn(el) || Boolean(el.closest('[inert], [aria-hidden="true"]'))
    const rootRem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const navAxisX = (scope, selector, rtl) => {
      const navItems = [...scope.querySelectorAll(selector)].filter(drawn)
      if (navItems.length === 0) return null
      const topRow = navItems.reduce((pick, row) => {
        const a = parseFloat(getComputedStyle(pick).paddingInlineStart) || 0
        const b = parseFloat(getComputedStyle(row).paddingInlineStart) || 0
        return b < a ? row : pick
      })
      const icon = topRow.querySelector('[data-slot="nav-item-icon"]')
      const rowX = icon && drawn(icon) ? startOf(icon.getBoundingClientRect(), rtl) : startOf(contentBox(topRow), rtl)
      const level = Number(topRow.dataset.level) || 0
      return level > 0 ? rowX + (rtl ? 1 : -1) * level * 1.5 * rootRem : rowX
    }

    // 1. Sidebar / Drawer navigation groups
    for (const group of document.body.querySelectorAll('[data-slot="sidebar-group"]')) {
      if (skipGroup(group)) continue
      checkedGroups.add(group)
      const heading = group.querySelector(':scope > [data-slot="sidebar-group-head"] [data-slot="sidebar-group-heading"]')
      if (!heading || !drawn(heading)) continue
      const rtl = getComputedStyle(group).direction === 'rtl'
      const rowX = navAxisX(group, ':scope > ul > [data-slot="nav-item-row"] [data-slot="nav-item"]', rtl)
      if (rowX !== null) checkPair(heading, headingStartOf(heading, rtl), rowX, rtl, 'row content')
    }

    // 1b. Navigation column axis: expanded Sidebar, Drawer and rail-results Popover align header/brand and search magnifier with row content
    for (const nav of document.body.querySelectorAll('[data-slot="sidebar"]:not([data-collapsed]) > [data-slot="sidebar-nav"], [data-slot="drawer"] > [data-slot="drawer-nav"], [data-slot="sidebar-results"]')) {
      const col = nav.parentElement
      if (!col || skipGroup(col)) continue
      const rtl = getComputedStyle(col).direction === 'rtl'
      const rowX = navAxisX(nav, '[data-slot="nav-item-row"] [data-slot="nav-item"]', rtl)
      if (rowX === null) continue
      for (const searchField of col.querySelectorAll(':scope > [data-slot="search-field"]')) {
        const mag = searchField.querySelector(':scope > svg')
        if (drawn(searchField) && mag && drawn(mag)) {
          checkPair(searchField, startOf(mag.getBoundingClientRect(), rtl), rowX, rtl, 'row content')
        }
      }
      for (const header of [
        ...col.querySelectorAll(':scope > [data-slot="sidebar-header"], :scope > [data-slot="sidebar-head"] > [data-slot="sidebar-header"], :scope > [data-slot="drawer-header"]'),
        ...nav.querySelectorAll(':scope > [data-slot="theme-shell-sidebar-header"]'),
      ]) {
        if (!drawn(header) || header.parentElement?.querySelector(':scope > [data-slot="sidebar-head-divider"]')) continue
        const headX = columnHeaderStartOf(header, rtl)
        if (headX !== null) checkPair(header, headX, rowX, rtl, 'row content')
      }
    }

    // 1c. Tree filter magnifier vs root tree rows
    for (const tree of document.body.querySelectorAll('[data-slot="tree"]')) {
      if (skipGroup(tree)) continue
      const searchField = tree.querySelector(':scope > [data-slot="search-field"]')
      const mag = searchField?.querySelector(':scope > svg')
      if (!searchField || !drawn(searchField) || !mag || !drawn(mag)) continue
      const rootRow = [...tree.querySelectorAll('[data-slot="tree-rows"] [role="treeitem"][aria-level="1"]')].find(drawn)
      if (!rootRow) continue
      const rtl = getComputedStyle(tree).direction === 'rtl'
      const chev = rootRow.querySelector('[data-slot="tree-chevron"]')
      const rowX = chev && drawn(chev) ? startOf(chev.getBoundingClientRect(), rtl) : startOf(contentBox(rootRow), rtl)
      checkPair(searchField, startOf(mag.getBoundingClientRect(), rtl), rowX, rtl, 'tree rows')
    }

    // 2. DropdownMenu / ContextMenu / Menubar popups
    for (const menu of document.body.querySelectorAll('[data-slot="dropdown-menu-content"], [data-slot="dropdown-menu-sub-content"]')) {
      if (skipGroup(menu)) continue
      const rtl = getComputedStyle(menu).direction === 'rtl'
      const firstItem = [...menu.querySelectorAll(menuItemSelector)].find(drawn)
      const header = menu.querySelector(':scope > [data-slot="dropdown-menu-header"]')
      if (header && drawn(header) && firstItem) {
        checkPair(header, startOf(contentBox(header), rtl), menuRowStartOf(firstItem, rtl, false), rtl, 'menu items')
      }
      const ordered = [...menu.querySelectorAll(`[data-slot="dropdown-menu-label"], [data-slot="dropdown-menu-separator"], ${menuItemSelector}`)].filter(drawn)
      for (let i = 0; i < ordered.length; i += 1) {
        const label = ordered[i]
        if (label.getAttribute('data-slot') !== 'dropdown-menu-label') continue
        const parentGroup = label.closest('[data-slot="dropdown-menu-group"]')
        if (parentGroup) checkedGroups.add(parentGroup)
        let target = null
        for (let j = i + 1; j < ordered.length; j += 1) {
          const next = ordered[j]
          const slot = next.getAttribute('data-slot')
          if (slot === 'dropdown-menu-label' || slot === 'dropdown-menu-separator') break
          if (parentGroup && !parentGroup.contains(next)) break
          target = next
          break
        }
        if (!target) continue
        const inset = label.hasAttribute('data-inset') && label.getAttribute('data-inset') !== 'false'
        checkPair(label, startOf(contentBox(label), rtl), menuRowStartOf(target, rtl, inset), rtl, 'menu items')
      }
    }

    // 3. Select option groups (list rows vs bordered card grid)
    for (const group of document.body.querySelectorAll('[data-slot="select-group"]')) {
      if (skipGroup(group)) continue
      checkedGroups.add(group)
      const label = group.querySelector(':scope > [data-slot="select-group-label"]')
      const firstItem = [...group.querySelectorAll('[data-slot="select-item"]')].find(drawn)
      if (!label || !drawn(label) || !firstItem) continue
      const rtl = getComputedStyle(group).direction === 'rtl'
      const rowX = firstItem.hasAttribute('data-card')
        ? startOf(firstItem.getBoundingClientRect(), rtl)
        : startOf(contentBox(firstItem), rtl)
      checkPair(label, startOf(contentBox(label), rtl), rowX, rtl, firstItem.hasAttribute('data-card') ? 'option cards' : 'option rows')
    }

    // 4. CommandPalette groups and search header
    for (const palette of document.body.querySelectorAll('[data-slot="command-palette"]')) {
      if (skipGroup(palette)) continue
      const rtl = getComputedStyle(palette).direction === 'rtl'
      const firstRow = [...palette.querySelectorAll('[data-slot="command-palette-item"]')].find(drawn)
      const header = palette.querySelector('[data-slot="command-palette-header"]')
      if (header && drawn(header) && firstRow) {
        checkPair(header, startOf(contentBox(header), rtl), startOf(contentBox(firstRow), rtl), rtl, 'command rows')
      }
      for (const group of palette.querySelectorAll('[data-slot="command-palette-list"] > [role="group"]')) {
        if (!drawn(group)) continue
        checkedGroups.add(group)
        const label = group.querySelector(':scope > [data-slot="command-palette-group-label"]')
        const row = [...group.querySelectorAll(':scope > [data-slot="command-palette-item"]')].find(drawn)
        if (!label || !drawn(label) || !row) continue
        checkPair(label, startOf(contentBox(label), rtl), startOf(contentBox(row), rtl), rtl, 'command rows')
      }
    }

    // 5. ItemGroup headings vs ItemRow content (or card outer edge when explicit flush + raised)
    for (const group of document.body.querySelectorAll('[data-slot="item-group"]')) {
      if (skipGroup(group)) continue
      checkedGroups.add(group)
      const headWrap = group.querySelector(':scope > [data-slot="item-group-heading"]')
      const rowsWrap = group.querySelector(':scope > [data-slot="item-group-rows"]')
      if (!headWrap || !drawn(headWrap) || !rowsWrap || !drawn(rowsWrap)) continue
      const rtl = getComputedStyle(group).direction === 'rtl'
      const headingInner = headWrap.querySelector(':scope > :is(h2, h3, h4) > :is(button, span)') ?? headWrap
      const headX = headingStartOf(headingInner, rtl)
      if (group.hasAttribute('data-flush') && group.getAttribute('data-variant') === 'raised') {
        checkPair(headWrap, headX, startOf(rowsWrap.getBoundingClientRect(), rtl), rtl, 'raised group card')
        continue
      }
      const firstRow = [...rowsWrap.querySelectorAll('[data-slot="item-row"]')].find((r) => drawn(r) && !r.closest('[data-slot="item-row-below"]'))
      if (!firstRow) continue
      const startControl = firstRow.getAttribute('data-control') === 'start' ? firstRow.querySelector(':scope > [data-slot="item-row-control"]') : null
      const rowButton = firstRow.querySelector(':scope > :is([data-slot="item-row-button"], [data-slot="item-row-body"]), :scope > [data-slot="item-row-main"] > :is([data-slot="item-row-button"], [data-slot="item-row-body"])')
      const rowTarget = startControl && drawn(startControl) ? startControl : rowButton && drawn(rowButton) ? rowButton : firstRow
      checkPair(headWrap, headX, startOf(contentBox(rowTarget), rtl), rtl, 'row content')
    }

    // 6. FieldGroup header vs FieldRow labels
    for (const section of document.body.querySelectorAll('[data-slot="field-group-section"]')) {
      if (skipGroup(section)) continue
      const header = section.querySelector(':scope > [data-slot="field-group-header"]')
      const fieldGroup = section.querySelector(':scope > [data-slot="field-group"]')
      if (fieldGroup) checkedGroups.add(fieldGroup)
      if (!header || !drawn(header) || !fieldGroup || !drawn(fieldGroup)) continue
      const firstLabel = [...fieldGroup.querySelectorAll('[data-slot="field-row-label"]')].find((l) => drawn(l) && l.closest('[data-slot="field-group"]') === fieldGroup)
      if (!firstLabel) continue
      const rtl = getComputedStyle(section).direction === 'rtl'
      checkPair(header, startOf(contentBox(header), rtl), startOf(firstLabel.getBoundingClientRect(), rtl), rtl, 'field row labels')
    }

    // 7. EmojiPicker section headers vs column 1 glyph edge
    for (const section of document.body.querySelectorAll('[data-slot="emoji-picker-section"]')) {
      if (skipGroup(section)) continue
      checkedGroups.add(section)
      const header = section.querySelector(':scope > [data-slot="emoji-picker-section-header"]')
      const firstCell = section.querySelector(':scope > [data-slot="emoji-picker-row"] > [data-slot="emoji-picker-emoji"]')
      if (!header || !drawn(header) || !firstCell || !drawn(firstCell)) continue
      const rtl = getComputedStyle(section).direction === 'rtl'
      const cellRect = firstCell.getBoundingClientRect()
      const glyphPx = parseFloat(getComputedStyle(section).getPropertyValue('--emoji-picker-glyph')) || 20
      const expectedGlyphX = rtl
        ? cellRect.right - Math.max(0, (cellRect.width - glyphPx) / 2)
        : cellRect.left + Math.max(0, (cellRect.width - glyphPx) / 2)
      checkPair(header, startOf(contentBox(header), rtl), expectedGlyphX, rtl, 'picker column 1 glyphs')
    }

    // 8. Generic ARIA option/menu/tree groups (catches custom grouped lists too)
    for (const group of document.body.querySelectorAll('[role="group"][aria-labelledby]')) {
      if (checkedGroups.has(group) || skipGroup(group)) continue
      const id = group.getAttribute('aria-labelledby')?.trim()
      if (!id || id.includes(' ')) continue
      const heading = document.getElementById(id)
      if (!heading || !drawn(heading) || (!group.contains(heading) && heading.nextElementSibling !== group)) continue
      const firstRow = [...group.querySelectorAll('[role="option"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="treeitem"]')].find(drawn)
      if (!firstRow) continue
      const rtl = getComputedStyle(group).direction === 'rtl'
      checkPair(heading, headingStartOf(heading, rtl), startOf(contentBox(firstRow), rtl), rtl, 'row content')
    }
  }

  // What the toolkit counts by itself while an app is being made, where the page is not a production build.
  const primary = window.__sigridPrimaryActions
  if (on('one-primary') && primary) {
    for (const { region, buttons } of primary.conflicts()) report('one-primary', region, buttons.map((name) => `«${name}»`).join(', '), `${buttons.length} solid buttons in one region: keep one solid action in sight and make the others \`outline\` or \`ghost\`.`)
  }
  const surfaces = window.__sigridSurfaces
  if (on('surface-order') && surfaces) {
    for (const { kind, offender, card } of surfaces.conflicts()) report('surface-order', offender ?? card, kind, kind === 'nested-card' ? 'A card inside a raised card: keep one raised surface and separate with `Column`, `Split` or `Separator`.' : 'A sunken surface inside a raised card: keep the card clean and separate with space or `Separator`.')
  }
  if (on('one-primary') && !primary) notChecked.push('solid buttons (one-primary): no development action registry on this page')
  if (on('surface-order') && !surfaces) notChecked.push('nested surfaces (surface-order): no development surface registry on this page')
  if (on('reduced-motion') && !reduced) notChecked.push('stillness under reduced motion (reduced-motion): the view does not ask for reduced motion')

  probe.remove()
  notChecked.push('a screen behind an interaction (an open dialog, a later step)', 'hover, focus and pressed states', 'the accent where it does not belong', 'a navigation row without an icon', 'the hierarchy of the screen')
  // The theme of the page (`applyTheme` / `applyThemePreset`), where it names one: the measures above are read from
  // the tokens as computed, so every theme is verified against its own geometry.
  const theme = document.documentElement.getAttribute('data-theme')
  if (!elements) notChecked.unshift('No visible elements to measure.')
  const checked = elements ? ALL.filter((rule) => {
    if (rule === 'target-size' && !touch) return false
    if (rule === 'one-primary' && !primary) return false
    if (rule === 'surface-order' && !surfaces) return false
    if (rule === 'reduced-motion' && !reduced) return false
    return on(rule)
  }) : []
  return { findings, elements, checked, notChecked, ...(theme ? { theme } : {}) }
}

/**
 * Moves between the places of the app it runs in and measures each change (R15): it presses up to `limit` other
 * places of the navigation that marks the current one with `aria-current="page"`, watches the content of the frame
 * for `settle` milliseconds after each press, and comes back to the first place. It closes over nothing, so a
 * Playwright test sends it to the page as it is: `await page.evaluate(auditPlaces, { limit: 3 })`. It leaves the page
 * on the place it found, scrolled as it was.
 * @param {{ rules?: Record<string, string>, limit?: number, settle?: number }} [options]
 * @returns {Promise<{ findings: { rule: string, where: string, text: string, message: string }[], places: number, checked: string[], notChecked: string[] }>}
 */
export async function auditPlaces(options) {
  const { rules = {}, limit = 3, settle = 800 } = options ?? {}
  const RULES = ['place-blank', 'place-late', 'place-shift', 'place-kept']
  const on = (rule) => rules[rule] !== 'off'
  const findings = []
  const notChecked = []
  const LATE = 100
  const frame = () => new Promise((done) => requestAnimationFrame(() => done(performance.now())))
  const shown = (el) => {
    if (!el.isConnected) return false
    const box = el.getBoundingClientRect()
    if (box.width < 1 || box.height < 1) return false
    const style = getComputedStyle(el)
    return style.visibility !== 'hidden' && Number(style.opacity) > 0
  }
  // The name of a place: its label alone, without the count beside it.
  const label = (el) => (el.getAttribute('aria-label') || el.querySelector('[data-slot="nav-item-label"]')?.textContent || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
  const content = document.querySelector('[data-slot="app-shell-content"]') ?? document.querySelector('main')
  const done = (places) => ({ findings, places, checked: places ? RULES.filter(on) : [], notChecked })
  if (!content) {
    notChecked.push('the change of place (place-*): no content region (`AppShell`, or a `main`) on this page')
    return done(0)
  }
  const CONTROL = 'a[href], button, [role="tab"], [role="link"]'
  const current = () => [...document.querySelectorAll('[aria-current="page"]')].find((el) => !content.contains(el) && el.matches(CONTROL) && shown(el))
  const start = current()
  const group = start?.closest('nav, [role="tablist"], [data-slot="bottom-tabs"], [data-slot="rail"], [data-slot="sidebar"]')
  if (!start || !group) {
    notChecked.push('the change of place (place-*): no navigation marks its current place with aria-current="page"')
    return done(0)
  }
  const others = [...group.querySelectorAll(CONTROL)].filter((el) => el !== start && !el.hasAttribute('aria-current') && !el.matches('[aria-haspopup], [aria-expanded], :disabled, [aria-disabled="true"]') && !el.closest('[data-slot="nav-item-actions"]') && shown(el)).slice(0, limit)
  if (!others.length) {
    notChecked.push('the change of place (place-*): the navigation shows one place only')
    return done(0)
  }

  // What the content draws in a frame: the visible elements that are not a spinner or a bar of progress, and its
  // first visible heading.
  const drawn = () => {
    let count = 0
    let heading = null
    for (const el of content.querySelectorAll('*')) {
      if (el.closest('[role="progressbar"], [data-slot="spinner"]') || !shown(el)) continue
      count += 1
      if (!heading && el.matches('h1, h2, h3, [role="heading"]')) heading = el
      if (count >= 3 && heading) break
    }
    return { count, heading }
  }
  // A link the app does not hold opens a new document: it is stopped here, and counted.
  let reloads = 0
  const hold = (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null
    if (!link || event.defaultPrevented) return
    const to = new URL(link.href, location.href)
    if (to.origin !== location.origin || to.pathname !== location.pathname || to.search !== location.search) {
      event.preventDefault()
      reloads += 1
    }
  }
  window.addEventListener('click', hold)
  const shifts = []
  const watch = typeof PerformanceObserver === 'function' && PerformanceObserver.supportedEntryTypes?.includes('layout-shift')
  const observer = watch ? new PerformanceObserver((list) => shifts.push(...list.getEntries())) : null
  if (!watch) notChecked.push('what moves when the data arrive (place-shift): this browser does not report layout shifts')
  observer?.observe({ type: 'layout-shift' })

  const press = async (control) => {
    const before = reloads
    shifts.length = 0
    // The heading of the place being left: the next place is ready when another one is drawn (an app that keeps the
    // old screen during a transition is not mistaken for one that is ready).
    const leaving = drawn().heading
    const pressed = performance.now()
    control.click()
    let first = null
    let ready = null
    let blank = false
    for (let now = await frame(); now - pressed < settle; now = await frame()) {
      const { count, heading } = drawn()
      if (first === null) {
        first = now
        blank = count < 3
      }
      if (ready === null && count >= 3 && heading && heading !== leaving) ready = now - pressed
    }
    const name = label(control)
    if (reloads > before) {
      if (on('place-blank')) findings.push({ rule: 'place-blank', where: name, text: 'a new document', message: 'The place opens a new document, so the whole window is drawn again: change the place inside the app (keep it after the `#`) and hold the screens in `Places`.' })
      return false
    }
    if (on('place-blank') && blank) findings.push({ rule: 'place-blank', where: name, text: 'an empty frame', message: 'The first frame after the tap is empty or shows a spinner alone: draw the structure of the place at once (its `PageHead`, its regions) and put a `Loading` of `Skeleton` shapes only where a value has not arrived.' })
    if (on('place-late') && !blank && (ready === null || ready > LATE)) findings.push({ rule: 'place-late', where: name, text: ready === null ? `no heading within ${settle}ms` : `${Math.round(ready)}ms`, message: 'The heading and the regions of the place arrive late: do not load a screen with `React.lazy`, and do not wait for the data before drawing its structure (`Places` prepares every place before its first visit).' })
    const moved = shifts.filter((entry) => (entry.sources ?? []).some((source) => source.node && content.contains(source.node))).reduce((sum, entry) => sum + entry.value, 0)
    if (on('place-shift') && moved > 0.05) findings.push({ rule: 'place-shift', where: name, text: `layout shift ${Math.round(moved * 1000) / 1000}`, message: 'The place moves when its data arrive: give each `Skeleton` the size of what it stands for, and keep the old values in place while they refresh.' })
    return true
  }

  // The first place is marked, scrolled a little where it can be, and left.
  const scrollable = content.scrollHeight - content.clientHeight
  const scrolledTo = scrollable > 80 ? Math.round(scrollable / 2) : 0
  const startScroll = content.scrollTop
  content.scrollTop = scrolledTo
  await frame()
  const marker = [...content.querySelectorAll('h1, h2, h3, [role="heading"], [data-slot]')].find(shown) ?? null
  let places = 0
  try {
    for (const control of others) {
      if (!control.isConnected || !shown(control)) continue
      if (await press(control)) places += 1
    }
    const back = start.isConnected && shown(start) ? start : [...group.querySelectorAll(CONTROL)].find((el) => label(el) === label(start) && shown(el))
    if (back && places) {
      await press(back)
      const where = label(start)
      if (on('place-kept') && marker && !marker.isConnected) findings.push({ rule: 'place-kept', where, text: 'drawn again', message: 'The place seen before is built again from nothing when it comes back: hold the screens of the app in `Places`, which keeps each one as it was left.' })
      else if (on('place-kept') && scrolledTo && Math.abs(content.scrollTop - scrolledTo) > 2) findings.push({ rule: 'place-kept', where, text: `scroll ${Math.round(content.scrollTop)}px, left at ${scrolledTo}px`, message: 'The place seen before comes back at another scroll: hold the screens in `Places`, which gives each place its scroll back.' })
    } else if (on('place-kept')) notChecked.push('the place seen before (place-kept): the first place could not be pressed again')
  } finally {
    observer?.disconnect()
    window.removeEventListener('click', hold)
    content.scrollTop = startScroll
  }
  if (!places) notChecked.push('the change of place (place-*): no other place could be opened')
  return done(places)
}
