// Make a Markdown document from one evidence-backed C4 path. Read JSON on stdin, never load project code.
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const levels = ['c4-context', 'c4-container', 'c4-component', 'c4-code']
const roles = ['system', 'container', 'component']
const cache = new Map()
let remaining = 32 * 1024 * 1024

function check(ok, message) {
  if (!ok) throw new Error(message)
}
const text = value => typeof value === 'string' && value.trim() && value.length <= 512 && !/[\u0000-\u001f]/.test(value)
const id = value => text(value) && /^[a-zA-Z0-9._-]+$/.test(value)

function fields(value, allowed, where) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => allowed.includes(key)), `${where}: unexpected fields`)
}

// Stay inside the checkout. Refuse links, special files, credential files and ambiguous source locations.
function source(file, where) {
  if (cache.has(file)) return cache.get(file)
  check(text(file) && !/[\\:`]/.test(file) && !/(^|\/)(\.env($|\.)|\.git\/)|\.(key|pem|p12|pfx)$/i.test(file),
    `${where}: use a relative source path`)
  let path = process.cwd()
  let stat
  for (const part of file.split('/')) {
    check(part && part !== '.' && part !== '..', `${where}: invalid path`)
    path = join(path, part)
    stat = lstatSync(path, { throwIfNoEntry: false })
    check(stat && !stat.isSymbolicLink(), `${where}: missing file or symbolic link`)
  }
  check(stat.isFile() && stat.size <= Math.min(remaining, 2 * 1024 * 1024), `${where}: source exceeds file budget`)
  remaining -= stat.size
  const body = readFileSync(path, 'utf8')
  check(!body.includes('\0'), `${where}: expected a text file`)
  cache.set(file, body)
  return body
}

function citations(refs, where) {
  check(Array.isArray(refs) && refs.length > 0 && refs.length <= 8, `${where}: supply 1–8 source references`)
  return refs.map(pair => {
    check(Array.isArray(pair) && pair.length === 2 && text(pair[1]), `${where}: expected [file, fragment]`)
    const [file, fragment] = pair
    const body = source(file, where)
    const at = body.indexOf(fragment)
    check(at >= 0, `${where}: source fragment missing`)
    check(body.indexOf(fragment, at + 1) < 0, `${where}: ambiguous fragment, include more context`)
    let line = 1
    for (let i = 0; i < at; i++) if (body[i] === '\n') line++
    return '`' + file + ':' + line + '`'
  }).join(', ')
}

function render(view, index, views) {
  const title = `View ${index + 1}`
  fields(view, ['type', 'parent', 'nodes', 'edges'], title)
  const { type, parent, nodes, edges } = view
  const level = levels.indexOf(type)
  check(level >= 0, `${title}: unknown C4 level`)
  if (index) {
    const prior = views[index - 1]
    const focus = prior.nodes.find(node => node.id === parent)
    check(level === levels.indexOf(prior.type) + 1 && focus && !focus.external &&
      (!focus.role || focus.role === roles[level - 1]), `${title}: expand an internal node of the preceding level`)
  } else check(parent === undefined, 'Start with an unscoped view')
  check(Array.isArray(nodes) && nodes.length && nodes.length <= 100 && Array.isArray(edges) && edges.length <= 200,
    `${title}: expected 1–100 nodes and up to 200 edges`)
  const ids = new Set()
  const notes = []
  const model = { type, nodes: [], edges: [] }
  let rows = 0
  for (const [i, node] of nodes.entries()) {
    const where = `${title}, node ${i + 1}`
    fields(node, ['id', 'label', 'role', 'external', 'detail', 'members', 'operations', 'refs'], where)
    const { refs, ...data } = node
    check(id(data.id) && !ids.has(data.id) && text(data.label), `${where}: expected a unique ID and a label`)
    check(data.role === undefined || [...roles, 'person', 'database'].includes(data.role), `${where}: invalid role`)
    check((data.detail === undefined || text(data.detail)) && (data.external === undefined || typeof data.external === 'boolean'),
      `${where}: invalid detail or external flag`)
    for (const list of [data.members, data.operations]) {
      if (list === undefined) continue
      check(Array.isArray(list) && list.every(text), `${where}: expected an array of strings`)
      rows += list.length
    }
    ids.add(data.id)
    model.nodes.push(data)
    notes.push('- `' + data.id + '` — ' + citations(refs, where))
  }
  for (const [i, edge] of edges.entries()) {
    const where = `${title}, edge ${i + 1}`
    fields(edge, ['from', 'to', 'label', 'relation', 'refs'], where)
    const { refs, ...data } = edge
    check(ids.has(data.from) && ids.has(data.to) && text(data.label), `${where}: unknown endpoint or missing label`)
    check(data.relation === undefined || ['dependency', 'association', 'composition', 'aggregation', 'inheritance', 'realization'].includes(data.relation),
      `${where}: invalid relation`)
    model.edges.push(data)
    notes.push('- ' + (i + 1) + '. `' + data.from + ' → ' + data.to + '` — ' + citations(refs, where))
  }
  const json = JSON.stringify(model, null, 2)
  check(rows <= 1024 && json.length + 1 <= 64000, `${title}: split the view into smaller diagrams`)
  return ['## ' + type + (parent ? ' · `' + parent + '`' : ''), '', '```sigrid-diagram', json, '```', '', ...notes].join('\n')
}

try {
  const chunks = []
  let size = 0
  for await (const chunk of process.stdin) {
    size += chunk.length
    check(size <= 1024 * 1024, 'Input exceeds 1 MiB')
    chunks.push(chunk)
  }
  const views = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  check(Array.isArray(views) && views.length >= 1 && views.length <= levels.length, 'Supply one to four C4 views as an array')
  console.log(views.map(render).join('\n\n'))
} catch (error) {
  // Native parse and file errors can contain fragments of input or absolute paths.
  console.error(error instanceof SyntaxError ? 'Invalid JSON input' : error.code ? 'Cannot read source file' : error.message)
  process.exitCode = 1
}
