// One order, seen from the type system, a live checkout, the deployment and the delivery pipeline.
import type { DiagramData, DiagramNode, DiagramEdge, DiagramType } from '../src/graph'

const node = (id: string, label: string, role?: DiagramNode['role']): DiagramNode => ({ id, label, role })
const line = (from: string, to: string, label?: string, relation?: DiagramEdge['relation']): DiagramEdge =>
  ({ from, to, label, relation })
const buyer = node('buyer', 'Customer', 'person')
const api = { ...node('api', 'Orders API'), detail: 'TypeScript' }
const store = { ...node('db', 'Order database', 'database'), detail: 'PostgreSQL' }
const start = node('start', 'Start', 'initial')
const end = node('end', 'End', 'final')
const order = { ...node('order', 'Order'), members: ['+ id: UUID', '− total: Money'], operations: ['+ submit()'] }
const lifelines = [node('ui', 'Checkout'), node('api', 'Order service'), node('db', 'Repository')]
const messages = [line('ui', 'api', 'submit()'), line('api', 'db', 'save()'), line('db', 'api', 'id', 'return'), line('api', 'ui', 'confirmed', 'return')]

export const samples: Record<DiagramType, DiagramData & { title: string }> = {
  class: {
    title: 'Class',
    nodes: [order, { ...node('item', 'LineItem'), members: ['+ quantity: int'], operations: ['+ subtotal(): Money'] }],
    edges: [line('order', 'item', '1..*', 'composition')],
  },
  object: {
    title: 'Object',
    nodes: [{ ...node('a', 'cart42 : Order'), members: ['total = €60'] }, { ...node('b', 'tee : LineItem'), members: ['quantity = 2'] }],
    edges: [line('a', 'b', 'items', 'association')],
  },
  component: {
    title: 'Component', nodes: [node('ui', 'Storefront'), node('orders', 'Orders')],
    edges: [line('ui', 'orders', 'IOrders', 'dependency')],
  },
  'composite-structure': {
    title: 'Composite structure',
    nodes: [{ ...node('orders', 'Checkout'), members: ['cart : Basket', 'gateway : Payments'] }, node('receipt', 'Receipt', 'part')],
    edges: [line('orders', 'receipt', 'issues')],
  },
  package: {
    title: 'Package', nodes: [node('shop', 'Shop'), node('domain', 'Domain')],
    edges: [line('shop', 'domain', '«import»', 'dependency')],
  },
  deployment: {
    title: 'Deployment', nodes: [{ ...node('web', 'Web server'), members: ['«artifact» orders.js'] }, node('data', 'DB server')],
    edges: [line('web', 'data', 'TLS', 'association')],
  },
  profile: {
    title: 'Profile', nodes: [{ ...node('audit', 'Audited'), members: ['retention: Integer'] }, node('class', 'Class', 'metaclass')],
    edges: [line('audit', 'class', undefined, 'extension')],
  },
  'use-case': {
    title: 'Use case', nodes: [node('buyer', 'Customer', 'actor'), node('buy', 'Place order'), node('pay', 'Pay')],
    edges: [line('buyer', 'buy'), line('buy', 'pay', undefined, 'include')],
  },
  activity: {
    title: 'Activity', nodes: [start, node('check', 'In stock?', 'decision'), node('ship', 'Ship'), node('wait', 'Backorder'), end],
    edges: [line('start', 'check'), line('check', 'ship', '[yes]'), line('check', 'wait', '[no]'), line('ship', 'end'), line('wait', 'end')],
  },
  'state-machine': {
    title: 'State machine', nodes: [start, node('draft', 'Draft'), node('paid', 'Paid'), end],
    edges: [line('start', 'draft'), line('draft', 'paid', 'capture'), line('paid', 'end', 'ship')],
  },
  sequence: { title: 'Sequence', nodes: lifelines, edges: messages },
  communication: { title: 'Communication', nodes: lifelines, edges: messages },
  'interaction-overview': {
    title: 'Interaction overview', nodes: [start, node('buy', 'Place order'), node('notify', 'Send receipt'), end],
    edges: [line('start', 'buy'), line('buy', 'notify'), line('notify', 'end')],
  },
  timing: {
    title: 'Timing', nodes: [
      { id: 'api', label: 'API (ms)', states: [{ at: 0, label: 'Idle' }, { at: 10, label: 'Busy' }, { at: 80, label: 'Idle' }] },
      { id: 'db', label: 'DB (ms)', states: [{ at: 0, label: 'Idle' }, { at: 30, label: 'Writing' }, { at: 60, label: 'Idle' }] },
    ], edges: [],
  },
  'c4-context': {
    title: 'C4 · Context',
    nodes: [buyer, node('shop', 'Shop'), { ...node('bank', 'Bank'), external: true }],
    edges: [line('buyer', 'shop', 'Orders'), line('shop', 'bank', 'Charges')],
  },
  'c4-container': {
    title: 'C4 · Container', nodes: [{ ...node('web', 'Web app'), detail: 'React' }, api, store],
    edges: [{ ...line('web', 'api', 'HTTPS'), flow: true }, { ...line('api', 'db', 'SQL'), flow: true }],
  },
  'c4-component': {
    title: 'C4 · Component', nodes: [node('http', 'Controller'), node('svc', 'Order service'), node('repo', 'Repository')],
    edges: [line('http', 'svc', 'Calls'), line('svc', 'repo', 'Saves')],
  },
  'c4-code': {
    title: 'C4 · Code', nodes: [{ ...node('svc', 'OrderService'), operations: ['+ submit(order: Order)'] }, order],
    edges: [line('svc', 'order', 'uses', 'dependency')],
  },
  dag: {
    title: 'DAG', nodes: [node('build', 'Build'), node('test', 'Test'), node('lint', 'Lint'), node('release', 'Publish')],
    edges: [line('build', 'test'), line('build', 'lint'), line('test', 'release'), line('lint', 'release')],
  },
  dfd: {
    title: 'Data flow', nodes: [node('buyer', 'Customer', 'entity'), node('pay', '1. Charge', 'process'), node('db', 'D1 Payments', 'store')],
    edges: [line('buyer', 'pay', 'Token'), line('pay', 'db', 'Receipt')],
  },
  graph: {
    title: 'Generic graph', nodes: [node('a', 'Order'), node('b', 'Invoice'), node('c', 'Shipment')],
    edges: [line('a', 'b', 'billed on'), line('a', 'c', 'sent in')],
  },
}
