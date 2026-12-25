// Writes where each element is written on the element itself, for the canvas's inspector and its comments. This is
// `tagSource` of Antidraw's packages/plugin-runtime/plugin.ts: the rest of that plugin serves an Antidraw workspace.
// Sigrid: Vite's own parser and plain string splicing stand in for @babel/parser and magic-string, the root is given
// (Vite's is showcase/, which leaves src/ out) and the component tags of the showcase are stamped too.
import path from 'node:path'
import { normalizePath, parseSync } from 'vite'

/** `SOURCE_ATTRIBUTE` of ../agent/protocol.ts, which Node cannot load here. */
const SOURCE_ATTRIBUTE = 'data-ad-loc'
const JSX_FILE_RE = /\.[jt]sx$/

// What a frame can show: the toolkit and the showcase's screens. Not the board, whose own elements nobody picks.
const isWorkspaceSource = (relative) => /^(src|showcase)\//.test(relative) && !relative.startsWith('showcase/canvas/')

// A screen of the showcase is written almost only with components, so without their tags an element has no line in the
// screen's own file. The toolkit's parts pass the attribute on to their DOM element with their other props, over the
// line it has in src/. These take no props of their own.
const PLAIN = new Set(['Fragment', 'Suspense', 'StrictMode', 'Profiler', 'Activity', 'Provider'])
const stampsComponents = (relative) => relative.startsWith('showcase/')

const isNode = (v) => !!v && typeof v === 'object' && typeof v.type === 'string'
const visit = (node, fn) => {
  fn(node)
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc' || !value || typeof value !== 'object') continue
    if (Array.isArray(value)) value.forEach((child) => isNode(child) && visit(child, fn))
    else if (isNode(value)) visit(value, fn)
  }
}
// The last name of a tag: `div` of <motion.div>, `Provider` of <Look.Provider>.
const nameOf = (name) => name.type === 'JSXIdentifier' ? name.name : name.type === 'JSXMemberExpression' ? nameOf(name.property) : ''
const rendersDomNode = (name) => /^[a-z]/.test(nameOf(name))
const isComponent = (name) => /^[A-Z]/.test(nameOf(name)) && !PLAIN.has(nameOf(name))

/**
 * Stamps each element in the JSX under `root` with where it is written: <div className="card"> becomes
 * <div data-ad-loc="src/components/card.tsx:12:5" className="card">. Dev server only: a build would publish these
 * lines on every element, and the packaged examples are copied from disk, where nothing is ever written.
 */
export const tagSource = ({ root }) => ({
  name: 'antidraw:tag-source',
  apply: 'serve',
  // Ahead of plugin-react, on the file as written. enforce alone isn't enough: plugin-react can be "pre" too and is
  // listed first. A "pre" hook runs before every hook that isn't.
  enforce: 'pre',
  transform: {
    order: 'pre',
    handler(code, id) {
      const file = id.split('?')[0]
      const relative = normalizePath(path.relative(root, file))
      if (!JSX_FILE_RE.test(file) || !isWorkspaceSource(relative)) return null
      const { program, errors } = parseSync(file, code)
      // plugin-react reports the syntax error.
      if (errors.length) return null
      // Line and column as editors and the agent's Read tool count them: lines end only at \n (or \r\n), not at a lone
      // \r, U+2028 or U+2029, so text pasted with one doesn't put every element after it a line too low. A byte order
      // mark isn't a column.
      const lineStarts = [0]
      for (let i = code.indexOf('\n'); i !== -1; i = code.indexOf('\n', i + 1)) lineStarts.push(i + 1)
      const bom = code.charCodeAt(0) === 0xfeff ? 1 : 0
      const position = (offset) => {
        let lo = 0
        let hi = lineStarts.length - 1
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1
          if (lineStarts[mid] <= offset) lo = mid
          else hi = mid - 1
        }
        return { line: lo + 1, column: offset - lineStarts[lo] + 1 - (lo === 0 ? bom : 0) }
      }
      const stamps = []
      visit(program, (node) => {
        if (node.type !== 'JSXOpeningElement') return
        if (!rendersDomNode(node.name) && !(stampsComponents(relative) && isComponent(node.name))) return
        if (node.attributes.some((a) => a.type === 'JSXAttribute' && a.name.name === SOURCE_ATTRIBUTE)) return
        const { line, column } = position(node.start)
        // After the name and any type arguments (<motion.div<Props>>).
        stamps.push([(node.typeArguments ?? node.name).end, ` ${SOURCE_ATTRIBUTE}={${JSON.stringify(`${relative}:${line}:${column}`)}}`])
      })
      if (!stamps.length) return null
      let out = ''
      let at = 0
      for (const [end, stamp] of stamps.sort((a, b) => a[0] - b[0])) {
        out += code.slice(at, end) + stamp
        at = end
      }
      // No line is added, so without a map only the columns of a stamped line are off in the browser's debugger.
      return { code: out + code.slice(at), map: null }
    },
  },
})
