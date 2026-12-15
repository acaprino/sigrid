// What an app carries beyond what its pages use, taken away by its build. `sigrid()` is the Vite plugin an app adds to
// its `vite.config` (`import { sigrid } from '@acaprino/sigrid/vite'`); `optimizeCss` is the function behind it, which
// reads the CSS Tailwind compiled and writes it again smaller and quicker for the browser to match, drawing the same.
// Three passes, each on its own switch:
// - `colorMix`: Tailwind writes every `color-mix()` twice, a flat colour first and the real one inside
//   `@supports (color: color-mix(in lab, red, red))`, for browsers older than the ones it runs in (Chrome 111,
//   Firefox 128, Safari 16.4, which all have `color-mix()`). That cuts a rule into as many pieces as it has mixed
//   colours, each repeating its selector. The real colour takes the place of the flat one and the pieces are one rule.
// - `selectors`: Chromium (Chrome, Edge, a Tauri window on Windows) files each rule under one id, class, attribute or
//   tag of the element it styles, and tries a rule it cannot file (`:is(a, b)`, `:where(a, b)` standing alone) on every
//   element of the page. Such a selector is written behind what its arguments are filed under, so the rule is filed.
//   The elements matched and the specificity stay the same; Firefox matches both forms alike.
// - `used`: the rules of what the app does not have. Tailwind compiles a utility for every class it reads in Sigrid's
//   source, and the theme styles every part by its `data-slot`. A class or a slot whose name is nowhere in the app's
//   bundled JavaScript and HTML can be on no element, so its rules go. This holds because a class and a `data-slot`
//   are always written whole in the source, never put together from pieces (`test/css-optimize.test.ts` keeps it so).
// The CSS is read as the minifier wrote it. Where a pass meets what it does not know it leaves that rule as it is, and
// a stylesheet that does not read back whole is returned unchanged.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

/** The condition Tailwind wraps a real `color-mix()` in. */
const COLOR_MIX_SUPPORTS = /^@supports\s*\(\s*color\s*:\s*color-mix\(\s*in lab\s*,\s*red\s*,\s*red\s*\)\s*\)$/
/** At-rules whose block holds rules: read into. Any other at-rule with a block (`@font-face`, `@keyframes`) is kept as written. */
const GROUP_RULES = /^@(?:media|supports|layer|container|scope|starting-style)\b/

/** Where the block that opens at `open` (a `{`) closes, minding strings, escapes and comments; -1 if it never does. */
function blockEnd(text, open) {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    const c = text[i]
    if (c === '\\') i++
    else if (c === '"' || c === "'") i = stringEnd(text, i)
    else if (c === '/' && text[i + 1] === '*') i = commentEnd(text, i)
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return i
    if (i < 0) return -1
  }
  return -1
}

function stringEnd(text, at) {
  const quote = text[at]
  for (let i = at + 1; i < text.length; i++) {
    if (text[i] === '\\') i++
    else if (text[i] === quote) return i
  }
  return text.length
}

function commentEnd(text, at) {
  const end = text.indexOf('*/', at + 2)
  return end < 0 ? text.length : end + 1
}

/** The first of `chars` at or after `from` that stands outside strings, escapes, comments, parentheses and brackets; -1 if none. */
function findTop(text, chars, from = 0) {
  let round = 0
  let square = 0
  for (let i = from; i < text.length; i++) {
    const c = text[i]
    if (c === '\\') i++
    else if (c === '"' || c === "'") i = stringEnd(text, i)
    else if (c === '/' && text[i + 1] === '*') i = commentEnd(text, i)
    else if (c === '(') round++
    else if (c === ')') round--
    else if (c === '[') square++
    else if (c === ']') square--
    else if (round === 0 && square === 0 && chars.includes(c)) return i
  }
  return -1
}

/** `text` cut at each top-level `separator`. */
function splitTop(text, separator) {
  const parts = []
  let from = 0
  for (let at = findTop(text, separator); at >= 0; at = findTop(text, separator, from)) {
    parts.push(text.slice(from, at))
    from = at + 1
  }
  parts.push(text.slice(from))
  return parts
}

/**
 * The stylesheet as a tree: `{ rule, selector, body }` for a style rule (its body as written), `{ group, head, children }`
 * for an at-rule that holds rules, `{ raw }` for everything else. Returns null when the text does not read as CSS.
 */
function parse(text) {
  const nodes = []
  let i = 0
  while (i < text.length) {
    const stop = findTop(text, '{;}', i)
    if (stop < 0) {
      if (text.slice(i).trim()) nodes.push({ raw: text.slice(i) })
      break
    }
    if (text[stop] === '}') return null
    if (text[stop] === ';') {
      nodes.push({ raw: text.slice(i, stop + 1) })
      i = stop + 1
      continue
    }
    const end = blockEnd(text, stop)
    if (end < 0) return null
    const head = text.slice(i, stop).trim()
    const body = text.slice(stop + 1, end)
    if (head.startsWith('@')) {
      const children = GROUP_RULES.test(head) ? parse(body) : null
      // A group that holds declarations of its own (a nested `@media` inside a rule never reaches here) is kept as written.
      if (children && children.every((node) => !node.raw || node.raw.trim().startsWith('@') || node.raw.trim().startsWith('/*'))) nodes.push({ group: true, head, children })
      else nodes.push({ raw: text.slice(i, end + 1) })
    } else if (head.startsWith('/*')) {
      // A comment the minifier kept (the licence) in front of a rule: it stays with it.
      const after = commentEnd(head, 0) + 1
      nodes.push({ raw: head.slice(0, after) }, { rule: true, selector: head.slice(after).trim(), body })
    } else {
      nodes.push({ rule: true, selector: head, body })
    }
    i = end + 1
  }
  return nodes
}

function print(nodes) {
  let out = ''
  for (const node of nodes) {
    if (node.rule) out += `${node.selector}{${node.body}}`
    else if (node.group) out += `${node.head}{${print(node.children)}}`
    else out += node.raw
  }
  return out
}

function walk(nodes, visit) {
  for (const node of nodes) {
    if (node.rule) visit(node, nodes)
    else if (node.group) walk(node.children, visit)
  }
}

// --- `colorMix`: the real colour in place of the flat one, and the pieces of a rule back in one. ---

const propertyOf = (declaration) => declaration.slice(0, declaration.indexOf(':')).trim()
/** A body that is declarations only: one with a block inside (a nested rule) is left alone. */
const plain = (body) => !body.includes('{')

/** Puts `from`'s declarations at the end of `into`, each taking the place of the last one of the same property there. */
function takeOver(into, from) {
  const kept = splitTop(into.body, ';').filter((declaration) => declaration.trim())
  for (const declaration of splitTop(from.body, ';')) {
    if (!declaration.trim()) continue
    const property = propertyOf(declaration)
    for (let at = kept.length - 1; at >= 0; at--) {
      if (propertyOf(kept[at]) !== property) continue
      // `!important` on one side only is another declaration: both stay.
      if (/!important\s*$/.test(kept[at]) === /!important\s*$/.test(declaration)) kept.splice(at, 1)
      break
    }
    kept.push(declaration)
  }
  into.body = kept.join(';')
}

function mergeColorMix(nodes) {
  const out = []
  const last = () => out[out.length - 1]
  for (const node of nodes) {
    if (node.group && COLOR_MIX_SUPPORTS.test(node.head) && node.children.every((child) => child.rule && plain(child.body))) {
      for (const child of node.children) {
        const before = last()
        if (before?.rule && before.selector === child.selector && plain(before.body)) takeOver(before, child)
        else out.push(child)
      }
      continue
    }
    if (node.group) node.children = mergeColorMix(node.children)
    const before = last()
    // The piece that followed the `@supports`: the same rule going on.
    if (node.rule && before?.rule && before.selector === node.selector && plain(before.body) && plain(node.body)) {
      before.body = [before.body, node.body].filter((body) => body.trim()).join(';')
      continue
    }
    out.push(node)
  }
  return out
}

// --- `selectors`: a rule Chromium can file. ---

/** The compound selectors of a complex selector and what joins them: `a > b c` is `['a', '>', 'b', ' ', 'c']`. */
function compounds(selector) {
  const parts = []
  let from = 0
  let i = 0
  const push = (to) => {
    const part = selector.slice(from, to)
    if (part) parts.push(part)
  }
  while (i < selector.length) {
    const c = selector[i]
    if (c === '\\') i = escapeEnd(selector, i)
    else if (c === '"' || c === "'") i = stringEnd(selector, i) + 1
    else if (c === '(' || c === '[') {
      const close = c === '(' ? ')' : ']'
      let depth = 0
      for (; i < selector.length; i++) {
        if (selector[i] === '\\') i++
        else if (selector[i] === '"' || selector[i] === "'") i = stringEnd(selector, i)
        else if (selector[i] === c) depth++
        else if (selector[i] === close && --depth === 0) break
      }
      i++
    } else if (c === ' ' || c === '>' || c === '+' || c === '~') {
      push(i)
      let j = i
      while (j < selector.length && ' >+~'.includes(selector[j])) j++
      // `||` (the column combinator) and anything else unusual is not split: the selector is left as it is.
      parts.push(selector.slice(i, j).trim() || ' ')
      from = j
      i = j
    } else i++
  }
  push(selector.length)
  return parts
}

/** The simple selectors of a compound: `a.b[c]:is(d)::e` is `['a', '.b', '[c]', ':is(d)', '::e']`. Null when it does not read. */
function simples(compound) {
  const out = []
  let i = 0
  while (i < compound.length) {
    const start = i
    const c = compound[i]
    if (c === '[') {
      const end = findClose(compound, i, '[', ']')
      if (end < 0) return null
      i = end + 1
    } else if (c === '.' || c === '#') {
      i = identEnd(compound, i + 1)
    } else if (c === ':') {
      i = identEnd(compound, compound[i + 1] === ':' ? i + 2 : i + 1)
      if (compound[i] === '(') {
        const end = findClose(compound, i, '(', ')')
        if (end < 0) return null
        i = end + 1
      }
    } else if (c === '*' || c === '&') {
      i++
    } else {
      i = identEnd(compound, i)
      // A namespace (`svg|a`) or a character this does not know.
      if (i === start) return null
    }
    out.push(compound.slice(start, i))
  }
  return out
}

/** Where the escape that starts at `at` (a backslash) ends: one character, or up to six hex digits and the space that closes them. */
function escapeEnd(text, at) {
  const hex = /^[0-9a-fA-F]{1,6}[ \t\n]?/.exec(text.slice(at + 1, at + 8))
  return at + 1 + (hex ? hex[0].length : 1)
}

function identEnd(text, from) {
  let i = from
  while (i < text.length) {
    const c = text[i]
    if (c === '\\') i = escapeEnd(text, i)
    else if (/[\w-]/.test(c) || c.charCodeAt(0) > 127) i++
    else break
  }
  return i
}

function findClose(text, open, opening, closing) {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    const c = text[i]
    if (c === '\\') i++
    else if (c === '"' || c === "'") i = stringEnd(text, i)
    else if (c === opening) depth++
    else if (c === closing && --depth === 0) return i
  }
  return -1
}

const isTag = (simple) => /^[a-zA-Z]/.test(simple)
/** What Chromium can file a rule under: an id, a class, an attribute or a tag standing in the compound itself. */
const filed = (simple) => simple[0] === '#' || simple[0] === '.' || simple[0] === '[' || isTag(simple)
/** `:is(…)` or `:where(…)`, and what is inside. */
const listOf = (simple) => /^:(is|where)\((.*)\)$/s.exec(simple)

/** Specificity of a complex selector as [ids, classes, tags]; null where it cannot be told (a pseudo this does not know the weight of). */
function specificity(selector) {
  const total = [0, 0, 0]
  for (const part of compounds(selector)) {
    if (' >+~'.includes(part)) continue
    const parts = simples(part)
    if (!parts) return null
    for (const simple of parts) {
      if (simple[0] === '#') total[0]++
      else if (simple[0] === '.' || simple[0] === '[') total[1]++
      else if (simple === '*' || simple === '&') continue
      else if (simple.startsWith('::')) total[2]++
      else if (simple[0] === ':') {
        const inner = /^:([\w-]+)\((.*)\)$/s.exec(simple)
        if (!inner) total[1]++
        else if (inner[1] === 'where') continue
        else if (inner[1] === 'is' || inner[1] === 'not' || inner[1] === 'has') {
          // The most specific of its arguments.
          let most = [0, 0, 0]
          for (const arg of splitTop(inner[2], ',')) {
            const own = specificity(arg.trim())
            if (!own) return null
            if (own[0] > most[0] || (own[0] === most[0] && (own[1] > most[1] || (own[1] === most[1] && own[2] > most[2])))) most = own
          }
          for (let at = 0; at < 3; at++) total[at] += most[at]
        } else return null
      } else total[2]++
    }
  }
  return total
}

/** The simple selector a complex selector's subject can be filed under: an id first, then a class, an attribute, a tag. Null if none. */
function keyOf(selector) {
  const parts = compounds(selector)
  const subject = parts[parts.length - 1]
  if (!subject || ' >+~'.includes(subject)) return null
  const own = simples(subject)
  if (!own || own.some((simple) => simple.startsWith('::'))) return null
  const direct = own.find((simple) => simple[0] === '#') ?? own.find((simple) => simple[0] === '.') ?? own.find((simple) => simple[0] === '[') ?? own.find(isTag)
  if (direct) return direct
  // `:is(x)` with one argument is filed as `x` is.
  for (const simple of own) {
    const list = listOf(simple)
    if (!list) continue
    const args = splitTop(list[2], ',')
    if (args.length === 1) return keyOf(args[0].trim())
  }
  return null
}

/**
 * A complex selector as the list Chromium can file, or itself where it already is filed or cannot be. The subject
 * (its last compound) is looked at: when no id, class, attribute or tag stands there and one `:is()`/`:where()` with
 * several arguments does, the selector is written once for each argument (`:where()`, or `:is()` whose arguments
 * weigh the same) or once for each thing its arguments are filed under, behind a `:where()` that weighs nothing.
 */
function fileable(selector) {
  const parts = compounds(selector)
  const subject = parts[parts.length - 1]
  if (!subject || ' >+~'.includes(subject)) return [selector]
  const own = simples(subject)
  if (!own || own.some(filed)) return [selector]
  const at = own.findIndex((simple) => {
    const list = listOf(simple)
    return list !== null && splitTop(list[2], ',').length > 1
  })
  if (at < 0) return [selector]
  // A single-argument list beside it already files the rule.
  if (own.some((simple, index) => index !== at && listOf(simple) && keyOf(simple) !== null)) return [selector]
  const [, kind, inside] = listOf(own[at])
  const args = splitTop(inside, ',').map((arg) => arg.trim())
  const keys = args.map(keyOf)
  if (keys.some((key) => key === null)) return [selector]
  const lead = parts.slice(0, -1).join('')
  const around = (middle) => lead + own.slice(0, at).join('') + middle + own.slice(at + 1).join('')
  // An attribute is filed by its name alone: the arguments that share one are tried on the same elements, and stay one rule.
  const groups = new Map()
  keys.forEach((key, index) => {
    const under = key[0] === '[' ? `[${/^\[\s*([^\s~|^$*=\]]+)/.exec(key)[1]}]` : key
    groups.set(under, [...(groups.get(under) ?? []), args[index]])
  })
  const weights = args.map(specificity)
  // `:is()` weighs what its heaviest argument does: cut into smaller lists only when every argument weighs the same.
  const whole = kind === 'is' && !weights.every((weight) => weight && weight.join() === weights[0].join())
  return [...groups].map(([under, group]) => {
    if (whole) return around(`:where(${under})${own[at]}`)
    return around(group.length === 1 ? `:${kind}(${group[0]})` : `:where(${under}):${kind}(${group.join(',')})`)
  })
}

function fileSelectors(nodes) {
  walk(nodes, (rule) => {
    const list = splitTop(rule.selector, ',').map((selector) => selector.trim())
    const next = list.flatMap(fileable)
    if (next.some((selector, at) => selector !== list[at])) rule.selector = next.join(',')
  })
}

// --- `used`: the utilities of parts the app does not import. ---

const unescape = (name) => name.replace(/\\([0-9a-fA-F]{1,6})[ \t\n]?|\\([\s\S])/g, (_, hex, char) => (hex ? String.fromCodePoint(Number.parseInt(hex, 16)) : char))

/**
 * What must be in the page for a complex selector to match anything: the classes and the `data-slot` values that stand
 * outside `:not()` and outside a list of several (`[class, …]` and `[slot, …]`). Null when the selector does not read.
 */
function required(selector, into = { classes: [], slots: [] }) {
  for (const part of compounds(selector)) {
    if (' >+~'.includes(part)) continue
    const parts = simples(part)
    if (!parts) return null
    for (const simple of parts) {
      if (simple[0] === '.') into.classes.push(unescape(simple.slice(1)))
      else if (simple[0] === '[') {
        const slot = /^\[data-slot=(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*\]$/.exec(simple)
        if (slot) into.slots.push(unescape(slot[1] ?? slot[2] ?? slot[3]))
      } else if (simple[0] === ':') {
        const inner = /^:([\w-]+)\((.*)\)$/s.exec(simple)
        if (!inner || !['is', 'where', 'has'].includes(inner[1])) continue
        const args = splitTop(inner[2], ',')
        if (args.length === 1 && required(args[0].trim().replace(/^[>+~]\s*/, ''), into) === null) return null
      }
    }
  }
  return into
}

/**
 * Takes away what can match nothing in the app: in `@layer utilities` a rule whose class is not used, and anywhere a
 * rule for a part (`[data-slot="…"]`) the app does not have. A list of selectors keeps the ones that can still match.
 */
function dropUnused(nodes, isUsed) {
  let dropped = 0
  const visit = (list, inUtilities) => {
    for (let at = list.length - 1; at >= 0; at--) {
      const node = list[at]
      if (node.group) {
        visit(node.children, inUtilities || /^@layer\s+utilities$/.test(node.head))
        // A group left with nothing (a `@media` of one unused rule) goes with it; a layer keeps its place in the order.
        if (node.children.length === 0 && !node.head.startsWith('@layer')) list.splice(at, 1)
        continue
      }
      if (!node.rule) continue
      const selectors = splitTop(node.selector, ',')
      const alive = selectors.filter((selector) => {
        const needs = required(selector.trim())
        if (needs === null) return true
        return needs.slots.every(isUsed) && (!inUtilities || needs.classes.every(isUsed))
      })
      if (alive.length === selectors.length) continue
      if (alive.length === 0) {
        list.splice(at, 1)
        dropped++
      } else node.selector = alive.join(',')
    }
  }
  visit(nodes, false)
  return dropped
}

/**
 * A test for "is this name in the app": true when a class or a slot is in the text given (the bundled JavaScript and
 * HTML). Both are compared without backslashes, since a bundler writes a quote inside a string either way. A name
 * with a character outside ASCII is always kept (a bundler may write it as an escape). `seek(names)` answers for many
 * names in one reading of the text: a bundle is megabytes long, and a search for each name alone would read it
 * thousands of times.
 */
export function usedIn(...texts) {
  const hay = texts.join('\n').replaceAll('\\', '')
  const known = new Map()
  const run = (text, at) => ((((text.charCodeAt(at) * 31 + text.charCodeAt(at + 1)) * 31 + text.charCodeAt(at + 2)) * 31 + text.charCodeAt(at + 3)) >>> 0) & 0xffffff
  const seek = (names) => {
    // The names not answered yet, by their first four characters; `marks` says at once that no name starts with a run.
    const waiting = new Map()
    const marks = new Uint8Array(1 << 21)
    for (const name of names) {
      if (known.has(name)) continue
      const plain = name.replaceAll('\\', '')
      // eslint-disable-next-line no-control-regex
      if (/[^\x00-\x7f]/.test(name) || plain.length < 4) {
        // eslint-disable-next-line no-control-regex
        known.set(name, /[^\x00-\x7f]/.test(name) || hay.includes(plain))
        continue
      }
      known.set(name, false)
      const key = run(plain, 0)
      marks[key >> 3] |= 1 << (key & 7)
      waiting.set(key, [...(waiting.get(key) ?? []), [name, plain]])
    }
    for (let at = 0; at <= hay.length - 4 && waiting.size > 0; at++) {
      const key = run(hay, at)
      if (!(marks[key >> 3] & (1 << (key & 7)))) continue
      const list = waiting.get(key)
      if (!list) continue
      const left = list.filter(([name, plain]) => !(hay.startsWith(plain, at) && known.set(name, true)))
      if (left.length === 0) waiting.delete(key)
      else if (left.length !== list.length) waiting.set(key, left)
    }
  }
  const used = (name) => {
    if (!known.has(name)) seek([name])
    return known.get(name)
  }
  used.seek = seek
  return used
}

/**
 * The stylesheet, smaller and quicker to match, drawing the same. `options.used(name)` says whether a class is in the
 * app (see `usedIn`); without it no utility is taken away. `colorMix: false` keeps Tailwind's flat colours for
 * browsers without `color-mix()`, `selectors: false` keeps the selectors as written. `keep` names classes (or a
 * pattern of them) to keep whatever `used` says: the ones an app puts on an element from data it loads.
 */
export function optimizeCss(css, options = {}) {
  const { used, keep = [], colorMix = true, selectors = true } = options
  let nodes = parse(css)
  if (!nodes) return { css, changed: false, dropped: 0 }
  if (colorMix) nodes = mergeColorMix(nodes)
  if (selectors) fileSelectors(nodes)
  const kept = (name) => keep.some((entry) => (typeof entry === 'string' ? entry === name : entry.test(name)))
  if (used?.seek) {
    // Every name the stylesheet asks for, in one reading of the app's text.
    const names = new Set()
    walk(nodes, (rule) => {
      for (const selector of splitTop(rule.selector, ',')) {
        const needs = required(selector.trim())
        if (needs) for (const name of [...needs.classes, ...needs.slots]) names.add(name)
      }
    })
    used.seek(names)
  }
  const dropped = used ? dropUnused(nodes, (name) => kept(name) || used(name)) : 0
  const out = print(nodes)
  // What was written must read back as the same number of rules it was built from: else the original is the answer.
  const again = parse(out)
  if (!again || count(again) !== count(nodes)) return { css, changed: false, dropped: 0 }
  return { css: out, changed: out !== css, dropped }
}

function count(nodes) {
  let total = 0
  for (const node of nodes) total += node.group ? 1 + count(node.children) : 1
  return total
}

/** Whether a source file under `dir` mounts `<IconProvider pack={…}>`. */
function mountsIconPack(dir) {
  if (!existsSync(dir)) return false
  return readdirSync(dir, { withFileTypes: true }).some((entry) => {
    if (entry.isDirectory()) return entry.name !== 'node_modules' && mountsIconPack(`${dir}/${entry.name}`)
    return /\.[jt]sx$/.test(entry.name) && /<IconProvider\b[^>]*\bpack=/.test(readFileSync(`${dir}/${entry.name}`, 'utf8'))
  })
}

/**
 * The Vite plugin of an app built with Sigrid: `plugins: [react(), tailwind(), sigrid()]`.
 * - After a production build, every stylesheet of the bundle goes through `optimizeCss`, with the bundle's own
 *   JavaScript and HTML as what the app uses. The file takes the hash of its new text, and what names it (the page, a
 *   chunk that preloads it) is written again with the new name. `unused: false` keeps every rule; `keep`, `colorMix`
 *   and `selectors` are `optimizeCss`'s.
 * - An app whose own source mounts `<IconProvider pack={…}>` draws no icon with Dreamdiver, the pack used where no
 *   provider is, so Dreamdiver stays out of its bundle (`src/internal/default-icons.ts`). The app chooses one pack at
 *   its root (AGENTS.md); `defaultIcons: true` keeps Dreamdiver for one that mounts a provider around a part of
 *   itself only, and `defaultIcons: false` leaves it out whatever the source says.
 */
export function sigrid(options = {}) {
  const { unused = true, defaultIcons, ...passes } = options
  const textOf = (file) => (typeof file.source === 'string' ? file.source : Buffer.from(file.source).toString('utf8'))
  const isPage = (file) => file.type === 'asset' && /\.html?$/.test(file.fileName)
  return {
    name: 'sigrid',
    enforce: 'post',
    config: (config) => ((defaultIcons ?? !mountsIconPack(resolve(config?.root ?? '.', 'src'))) ? {} : { define: { __SIGRID_DEFAULT_ICONS__: 'false' } }),
    generateBundle(_, bundle) {
      const files = Object.values(bundle)
      const used = unused ? usedIn(...files.map((file) => (file.type === 'chunk' ? file.code : isPage(file) ? textOf(file) : ''))) : undefined
      for (const file of files) {
        if (file.type !== 'asset' || !file.fileName.endsWith('.css')) continue
        const result = optimizeCss(textOf(file), { ...passes, used })
        if (!result.changed) continue
        const before = file.fileName
        // The name carries the hash of the text, and a browser keeps a hashed file for good: new text, new name.
        // shortcut: a chunk that names the stylesheet keeps its own name though its text changes, rename it too if apps start loading stylesheets with lazy chunks.
        const after = before.replace(/-[\w-]{8}\.css$/, `-${createHash('sha256').update(result.css).digest('base64url').slice(0, 8)}.css`)
        if (after === before) {
          file.source = result.css
          continue
        }
        delete bundle[before]
        this.emitFile({ type: 'asset', fileName: after, source: result.css })
        const from = before.slice(before.lastIndexOf('/') + 1)
        const to = after.slice(after.lastIndexOf('/') + 1)
        for (const other of files) {
          if (other.type === 'chunk') {
            other.code = other.code.replaceAll(from, to)
            if (other.viteMetadata?.importedCss?.delete(before)) other.viteMetadata.importedCss.add(after)
          } else if (isPage(other)) other.source = textOf(other).replaceAll(from, to)
        }
      }
    },
  }
}
