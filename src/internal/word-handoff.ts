// How words heard become a thing of a list (`Dictation`): copies of the spoken words travel from the text to the same
// words of the new title, the rows already there make room, and the facts of the thing arrive with the last word.
// Part of the lazy motion chunk. The page is already in its final state when these start: they only draw the way there,
// so stopping one at any moment leaves the title, the rows and the facts where they belong.
import { motionCurve, motionMs, motionSettings, moveMs, type MotionKind } from './motion'
import { MOTION_SCALE, MOTION_TIMING, MOTION_TRAVEL, effectPlays } from './motion-registry'
import { matchWords } from './spoken-words'

const curve = (kind: MotionKind) => `cubic-bezier(${motionCurve(kind).join(', ')})`
const stagger = () => (effectPlays('stagger', motionSettings()) ? motionMs(MOTION_TIMING.stagger.gap) : 0)
const nth = (order: number) => Math.min(order, MOTION_TIMING.stagger.max) * stagger()

/** The share of the way at which a word is highest, and how far it leaves the straight line, as a share of the way. */
const ARC = { at: 0.45, lift: 0.14 } as const

/** How much of a word stays in the text while its copy travels. */
const LEFT_BEHIND = 0.25

const groundOf = (el: HTMLElement) => el.ownerDocument.defaultView?.getComputedStyle(el).backgroundColor ?? 'transparent'

/** Words that have just arrived come in one after the other, from below their line. */
export function wordsIn(words: readonly HTMLElement[]): void {
  const duration = moveMs('note')
  if (!duration) return
  const tinted = new Set<HTMLElement>()
  words.forEach((word, order) => {
    const timing = { duration, delay: nth(order), easing: curve('enter'), fill: 'backwards' } as const
    word.animate?.({ opacity: [0, 1], translate: [`0 ${MOTION_TRAVEL.hint}px`, '0 0'] }, timing)
    // The tint of what was recognized comes with the first of its words, never before them.
    const tint = word.closest<HTMLElement>('[data-slot="dictation-recognized"]')
    if (!tint || tinted.has(tint)) return
    tinted.add(tint)
    tint.animate?.({ backgroundColor: ['transparent', groundOf(tint)] }, timing)
  })
}

/** What stays and changed place goes there from where it was drawn, also when it was still on its way. */
export function slideFrom(el: HTMLElement, dy: number): Animation | undefined {
  const duration = moveMs('word-handoff')
  if (!duration || Math.abs(dy) < 1 || typeof el.animate !== 'function') return
  return el.animate({ translate: [`0 ${dy}px`, '0 0'] }, { duration, easing: curve('move') })
}

/** A fact that arrived or changed shows itself in its place. */
export function factIn(el: HTMLElement, delay = 0): Animation | undefined {
  const duration = moveMs('word-handoff')
  if (!duration || typeof el.animate !== 'function') return
  return el.animate({ opacity: [0, 1], scale: [MOTION_SCALE.chipFrom, 1] }, { duration, delay, easing: curve('enter'), fill: 'backwards' })
}

type Box = { left: number; top: number; width: number; height: number }

/** The words of a title, each with the box it is drawn in. The title is text, whatever the row wraps it in. */
function titleWords(title: HTMLElement): { text: string; box: Box }[] {
  const words: { text: string; box: Box }[] = []
  const walker = title.ownerDocument.createTreeWalker(title, 4 /* NodeFilter.SHOW_TEXT */)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
      const range = title.ownerDocument.createRange()
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const box = range.getClientRects()[0]
      if (box) words.push({ text: match[0], box })
    }
  }
  return words
}

/**
 * Sends the words of `title` from where they were heard to where they are written. `heard` are the words of the text, in
 * order. `within` is the part of the page they can be seen in, `layer` the empty box over both that carries the copies.
 * `lift` is how far the title is drawn from its place at this moment (its row is coming in). Returns how long it takes,
 * 0 when no word can be followed (the title then arrives with its row).
 */
export function handWords({ title, heard, within, layer, order, lift, running }: {
  title: HTMLElement
  heard: readonly HTMLElement[]
  within: HTMLElement
  layer: HTMLElement
  order: number
  lift: number
  running: Set<Animation>
}): number {
  const duration = moveMs('word-handoff')
  const view = title.ownerDocument.defaultView
  if (!duration || !view || typeof title.animate !== 'function') return 0
  const targets = titleWords(title)
  const matches = matchWords(targets.map(({ text }) => text), heard.map((word) => word.textContent ?? ''))
  const seen = within.getBoundingClientRect()
  const base = layer.getBoundingClientRect()
  const titleStyle = view.getComputedStyle(title)
  const begin = nth(order)
  const flights: { word: HTMLElement; copy: HTMLElement; frames: PropertyIndexedKeyframes; delay: number }[] = []
  // Every box is read before the first copy is added.
  matches.forEach((at, index) => {
    const word = heard[at]
    if (!word) return
    const from = word.getBoundingClientRect()
    // By its middle: a word that is still coming in stands a few pixels below its line.
    const middle = from.top + from.height / 2
    if (from.width === 0 || middle < seen.top || middle > seen.bottom) return
    const to = targets[index]!.box
    const style = view.getComputedStyle(word)
    const scale = parseFloat(titleStyle.fontSize) / parseFloat(style.fontSize) || 1
    const x0 = from.left - base.left
    const y0 = from.top - base.top
    const x1 = to.left - base.left
    const y1 = to.top - lift - base.top + (to.height - from.height * scale) / 2
    const bend = Math.abs(y1 - y0) * ARC.lift
    const copy = title.ownerDocument.createElement('span')
    copy.dataset['slot'] = 'dictation-flight'
    copy.textContent = targets[index]!.text
    // Seen only while it travels: when its animation ends or is stopped, the frame before it is removed must not show it.
    // One by one: the shorthand `font` of a computed style is empty where a part of it has no shorthand form.
    Object.assign(copy.style, {
      visibility: 'hidden', position: 'absolute', left: '0', top: '0', whiteSpace: 'pre', transformOrigin: '0 0', willChange: 'transform',
      fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, letterSpacing: style.letterSpacing, lineHeight: `${from.height}px`,
    })
    flights.push({
      word,
      copy,
      delay: begin + nth(flights.length),
      frames: {
        transform: [
          `translate(${x0}px, ${y0}px)`,
          `translate(${x0 + (x1 - x0) * ARC.at}px, ${y0 + (y1 - y0) * ARC.at - bend}px) scale(${1 + (scale - 1) * ARC.at})`,
          `translate(${x1}px, ${y1}px) scale(${scale})`,
        ],
        offset: [0, ARC.at, 1],
        visibility: ['visible', 'visible', 'visible'],
      },
    })
  })
  if (flights.length === 0) return 0
  const total = Math.max(...flights.map(({ delay }) => delay)) + duration
  for (const { word, copy, frames, delay } of flights) {
    layer.append(copy)
    const flight = copy.animate(frames, { duration, delay, easing: curve('move'), fill: 'both' })
    // The copies stay until the title takes their place, all together.
    running.add(flight)
    flight.oncancel = () => { copy.remove(); running.delete(flight) }
    // The word it left is faint until it has landed: one word is seen leaving, not two.
    const left = word.animate({ opacity: [LEFT_BEHIND, LEFT_BEHIND, 1] }, { duration: total - delay, delay, easing: curve('move') })
    running.add(left)
    left.onfinish = left.oncancel = () => running.delete(left)
  }
  const reveal = title.animate({ opacity: [0, 0] }, { duration: total })
  running.add(reveal)
  reveal.onfinish = reveal.oncancel = () => {
    running.delete(reveal)
    for (const { copy } of flights) copy.getAnimations().forEach((flight) => flight.cancel())
  }
  return total
}
