// One order, one model per question. The live example, copied source and installed recipes share these inputs.
import type { DiagramType } from '../src/graph'
import { samples } from './diagram-examples'

type Reading = [question: string, answer: string, instruction: string]
export const readings: Record<DiagramType, Reading> = {
  'c4-context': ['Who handles the charge?', 'The customer orders from the shop. The shop asks an external bank to charge the customer.', 'Show people and external systems. Mark external systems with external: true.'],
  'c4-container': ['Where does an order get stored?', 'The React app sends the order over HTTPS. Only the Orders API writes to PostgreSQL.', 'Show applications and data stores. Put technologies in detail and protocols on the edges.'],
  'c4-component': ['What happens inside the Orders API?', 'The controller delegates to the order service. The repository handles persistence.', 'Stay inside one container and label each dependency with its purpose.'],
  'c4-code': ['Which method accepts the order?', 'OrderService.submit takes an Order. The dashed arrow points to the type it uses.', 'Show one implementation with members and operations. Use dependency for a type it uses.'],
  class: ['What belongs to an order?', 'The filled diamond marks Order as the whole. Each order owns one or more line items.', 'Separate members from operations. Draw composition from the whole to its part.'],
  object: ['What is in this particular cart?', 'Cart 42 totals €60. Its line item has a quantity of two.', 'Use example instances and slot values. Avoid personal or production data.'],
  'use-case': ['What must the customer do?', 'Placing an order includes payment every time. The arrow points to the required use case.', 'Use actor for a person and include for a required use case.'],
  activity: ['What if an item is out of stock?', 'The stock check sends available items to shipping and unavailable items to backorder.', 'Give each path out of a decision a guard. Show initial and final nodes.'],
  'state-machine': ['When can the order ship?', 'Capturing payment moves the order from Draft to Paid. Shipping ends this lifecycle.', 'Name states with nouns or adjectives and transitions with events.'],
  'interaction-overview': ['When does the receipt go out?', 'The checkout finishes placing the order before it sends the receipt.', 'Name each referenced interaction and show the control flow between them.'],
  sequence: ['When does checkout get confirmation?', 'The repository returns an ID before the service confirms the order. Dashed arrows show replies.', 'Keep participants in reading order and messages in time order. Give replies relation: "return".'],
  communication: ['Who talks to the repository?', 'Only the order service exchanges messages with the repository. Read the numbers in order.', 'Order messages chronologically. The renderer numbers them.'],
  timing: ['How long does the database write take?', 'The write takes 30 ms, from 30 to 60 ms. The API stays busy for another 20 ms.', 'Supply ordered states with increasing numeric at values in a shared unit. Set edges to [].'],
  dfd: ['Which data reaches the payments store?', 'The charge process receives a token and writes a receipt to the store.', 'Use entity, process and store roles. Label each flow with the data exchanged.'],
  graph: ['What records link back to an order?', 'Follow the links from an order to its invoice and its shipment.', 'Name each connection. Set directed to false for an undirected relationship.'],
  component: ['Which interface does the storefront need?', 'The storefront depends on IOrders, provided by the Orders component.', 'Label dependency edges with the interface used by the caller.'],
  'composite-structure': ['What sits inside checkout?', 'Checkout holds a basket and a payment gateway. It issues a receipt.', 'List internal parts in members. Use part or port roles for separate symbols.'],
  package: ['Which package imports the domain?', 'Shop imports Domain. The dependency points towards the imported package.', 'Draw dependencies from the importing package to the package it imports.'],
  profile: ['How do we mark a class for auditing?', 'The Audited stereotype extends Class with an integer retention tag.', 'Use a metaclass role, a stereotype with tags in members and an extension edge.'],
  deployment: ['Where does orders.js run?', 'The web server hosts orders.js and connects to the database server over TLS.', 'Place artifacts in members and label the connection between devices.'],
  dag: ['What must pass before publishing?', 'Tests and lint can run in parallel after the build. Publishing waits for both.', 'Draw prerequisites before dependants. Use directed edges and reject cycles.'],
}

export const walkthrough = Object.keys(readings) as DiagramType[]

export function exampleSource(type: DiagramType) {
  const { nodes, edges, title } = samples[type]
  const [question, , instruction] = readings[type]
  const rows = (items: readonly unknown[]) => items.length
    ? `[\n    ${items.map(item => JSON.stringify(item)).join(',\n    ')}\n  ]` : '[]'
  const model = `{\n  "type": "${type}",\n  "nodes": ${rows(nodes)},\n  "edges": ${rows(edges)}\n}`
  const markdown = ['```sigrid-diagram', model, '```'].join('\n')
  const react = `import { NARROW, useMedia } from '@acaprino/sigrid'
import { Diagram, type DiagramModel } from '@acaprino/sigrid/graph'
import '@acaprino/sigrid/graph.css'

const model = ${model} satisfies DiagramModel

export default function Checkout() {
  const narrow = useMedia(NARROW)
  return <Diagram {...model} direction={narrow ? 'down' : undefined} aria-label="${title} · ${question}" interactive />
}`
  const prompt = `Inspect this repository to answer “${question}” for the checkout flow. Use only evidence in the code and configuration. If the flow is absent, say what is missing.

Return one closed sigrid-diagram Markdown fence with valid JSON. Use type "${type}", nodes with id and label, and edges with from and to matching node IDs. ${instruction}

List supporting file paths and symbols below the fence. Leave inferred connections out of the model. Omit secrets and customer data.`
  return { markdown, react, prompt }
}
