# Checkout in 21 diagrams

Pick a question. Copy the whole fence into a Markdown reader with `diagramPlugin`. For React, pass the JSON as props to `Diagram`. See the [usage guide](../docs/diagrams.md) for imports, editing and export.

These examples describe a fictional shop. Check the code and configuration of your own app before reusing a connection.

| Question | View |
|---|---|
| [Who handles the charge?](#c4-context) | C4 · Context |
| [Where does an order get stored?](#c4-container) | C4 · Container |
| [What happens inside the Orders API?](#c4-component) | C4 · Component |
| [Which method accepts the order?](#c4-code) | C4 · Code |
| [What belongs to an order?](#class) | Class |
| [What is in this particular cart?](#object) | Object |
| [What must the customer do?](#use-case) | Use case |
| [What if an item is out of stock?](#activity) | Activity |
| [When can the order ship?](#state-machine) | State machine |
| [When does the receipt go out?](#interaction-overview) | Interaction overview |
| [When does checkout get confirmation?](#sequence) | Sequence |
| [Who talks to the repository?](#communication) | Communication |
| [How long does the database write take?](#timing) | Timing |
| [Which data reaches the payments store?](#dfd) | Data flow |
| [What records link back to an order?](#graph) | Generic graph |
| [Which interface does the storefront need?](#component) | Component |
| [What sits inside checkout?](#composite-structure) | Composite structure |
| [Which package imports the domain?](#package) | Package |
| [How do we mark a class for auditing?](#profile) | Profile |
| [Where does orders.js run?](#deployment) | Deployment |
| [What must pass before publishing?](#dag) | DAG |

## c4-context

**Who handles the charge?** The customer orders from the shop. The shop asks an external bank to charge the customer.

```sigrid-diagram
{
  "type": "c4-context",
  "nodes": [
    {"id":"buyer","label":"Customer","role":"person"},
    {"id":"shop","label":"Shop"},
    {"id":"bank","label":"Bank","external":true}
  ],
  "edges": [
    {"from":"buyer","to":"shop","label":"Orders"},
    {"from":"shop","to":"bank","label":"Charges"}
  ]
}
```

Show people and external systems. Mark external systems with external: true.

## c4-container

**Where does an order get stored?** The React app sends the order over HTTPS. Only the Orders API writes to PostgreSQL.

```sigrid-diagram
{
  "type": "c4-container",
  "nodes": [
    {"id":"web","label":"Web app","detail":"React"},
    {"id":"api","label":"Orders API","detail":"TypeScript"},
    {"id":"db","label":"Order database","role":"database","detail":"PostgreSQL"}
  ],
  "edges": [
    {"from":"web","to":"api","label":"HTTPS","flow":true},
    {"from":"api","to":"db","label":"SQL","flow":true}
  ]
}
```

Show applications and data stores. Put technologies in detail and protocols on the edges.

## c4-component

**What happens inside the Orders API?** The controller delegates to the order service. The repository handles persistence.

```sigrid-diagram
{
  "type": "c4-component",
  "nodes": [
    {"id":"http","label":"Controller"},
    {"id":"svc","label":"Order service"},
    {"id":"repo","label":"Repository"}
  ],
  "edges": [
    {"from":"http","to":"svc","label":"Calls"},
    {"from":"svc","to":"repo","label":"Saves"}
  ]
}
```

Stay inside one container and label each dependency with its purpose.

## c4-code

**Which method accepts the order?** OrderService.submit takes an Order. The dashed arrow points to the type it uses.

```sigrid-diagram
{
  "type": "c4-code",
  "nodes": [
    {"id":"svc","label":"OrderService","operations":["+ submit(order: Order)"]},
    {"id":"order","label":"Order","members":["+ id: UUID","− total: Money"],"operations":["+ submit()"]}
  ],
  "edges": [
    {"from":"svc","to":"order","label":"uses","relation":"dependency"}
  ]
}
```

Show one implementation with members and operations. Use dependency for a type it uses.

## class

**What belongs to an order?** The filled diamond marks Order as the whole. Each order owns one or more line items.

```sigrid-diagram
{
  "type": "class",
  "nodes": [
    {"id":"order","label":"Order","members":["+ id: UUID","− total: Money"],"operations":["+ submit()"]},
    {"id":"item","label":"LineItem","members":["+ quantity: int"],"operations":["+ subtotal(): Money"]}
  ],
  "edges": [
    {"from":"order","to":"item","label":"1..*","relation":"composition"}
  ]
}
```

Separate members from operations. Draw composition from the whole to its part.

## object

**What is in this particular cart?** Cart 42 totals €60. Its line item has a quantity of two.

```sigrid-diagram
{
  "type": "object",
  "nodes": [
    {"id":"a","label":"cart42 : Order","members":["total = €60"]},
    {"id":"b","label":"tee : LineItem","members":["quantity = 2"]}
  ],
  "edges": [
    {"from":"a","to":"b","label":"items","relation":"association"}
  ]
}
```

Use example instances and slot values. Avoid personal or production data.

## use-case

**What must the customer do?** Placing an order includes payment every time. The arrow points to the required use case.

```sigrid-diagram
{
  "type": "use-case",
  "nodes": [
    {"id":"buyer","label":"Customer","role":"actor"},
    {"id":"buy","label":"Place order"},
    {"id":"pay","label":"Pay"}
  ],
  "edges": [
    {"from":"buyer","to":"buy"},
    {"from":"buy","to":"pay","relation":"include"}
  ]
}
```

Use actor for a person and include for a required use case.

## activity

**What if an item is out of stock?** The stock check sends available items to shipping and unavailable items to backorder.

```sigrid-diagram
{
  "type": "activity",
  "nodes": [
    {"id":"start","label":"Start","role":"initial"},
    {"id":"check","label":"In stock?","role":"decision"},
    {"id":"ship","label":"Ship"},
    {"id":"wait","label":"Backorder"},
    {"id":"end","label":"End","role":"final"}
  ],
  "edges": [
    {"from":"start","to":"check"},
    {"from":"check","to":"ship","label":"[yes]"},
    {"from":"check","to":"wait","label":"[no]"},
    {"from":"ship","to":"end"},
    {"from":"wait","to":"end"}
  ]
}
```

Give each path out of a decision a guard. Show initial and final nodes.

## state-machine

**When can the order ship?** Capturing payment moves the order from Draft to Paid. Shipping ends this lifecycle.

```sigrid-diagram
{
  "type": "state-machine",
  "nodes": [
    {"id":"start","label":"Start","role":"initial"},
    {"id":"draft","label":"Draft"},
    {"id":"paid","label":"Paid"},
    {"id":"end","label":"End","role":"final"}
  ],
  "edges": [
    {"from":"start","to":"draft"},
    {"from":"draft","to":"paid","label":"capture"},
    {"from":"paid","to":"end","label":"ship"}
  ]
}
```

Name states with nouns or adjectives and transitions with events.

## interaction-overview

**When does the receipt go out?** The checkout finishes placing the order before it sends the receipt.

```sigrid-diagram
{
  "type": "interaction-overview",
  "nodes": [
    {"id":"start","label":"Start","role":"initial"},
    {"id":"buy","label":"Place order"},
    {"id":"notify","label":"Send receipt"},
    {"id":"end","label":"End","role":"final"}
  ],
  "edges": [
    {"from":"start","to":"buy"},
    {"from":"buy","to":"notify"},
    {"from":"notify","to":"end"}
  ]
}
```

Name each referenced interaction and show the control flow between them.

## sequence

**When does checkout get confirmation?** The repository returns an ID before the service confirms the order. Dashed arrows show replies.

```sigrid-diagram
{
  "type": "sequence",
  "nodes": [
    {"id":"ui","label":"Checkout"},
    {"id":"api","label":"Order service"},
    {"id":"db","label":"Repository"}
  ],
  "edges": [
    {"from":"ui","to":"api","label":"submit()"},
    {"from":"api","to":"db","label":"save()"},
    {"from":"db","to":"api","label":"id","relation":"return"},
    {"from":"api","to":"ui","label":"confirmed","relation":"return"}
  ]
}
```

Keep participants in reading order and messages in time order. Give replies relation: "return".

## communication

**Who talks to the repository?** Only the order service exchanges messages with the repository. Read the numbers in order.

```sigrid-diagram
{
  "type": "communication",
  "nodes": [
    {"id":"ui","label":"Checkout"},
    {"id":"api","label":"Order service"},
    {"id":"db","label":"Repository"}
  ],
  "edges": [
    {"from":"ui","to":"api","label":"submit()"},
    {"from":"api","to":"db","label":"save()"},
    {"from":"db","to":"api","label":"id","relation":"return"},
    {"from":"api","to":"ui","label":"confirmed","relation":"return"}
  ]
}
```

Order messages chronologically. The renderer numbers them.

## timing

**How long does the database write take?** The write takes 30 ms, from 30 to 60 ms. The API stays busy for another 20 ms.

```sigrid-diagram
{
  "type": "timing",
  "nodes": [
    {"id":"api","label":"API (ms)","states":[{"at":0,"label":"Idle"},{"at":10,"label":"Busy"},{"at":80,"label":"Idle"}]},
    {"id":"db","label":"DB (ms)","states":[{"at":0,"label":"Idle"},{"at":30,"label":"Writing"},{"at":60,"label":"Idle"}]}
  ],
  "edges": []
}
```

Supply ordered states with increasing numeric at values in a shared unit. Set edges to [].

## dfd

**Which data reaches the payments store?** The charge process receives a token and writes a receipt to the store.

```sigrid-diagram
{
  "type": "dfd",
  "nodes": [
    {"id":"buyer","label":"Customer","role":"entity"},
    {"id":"pay","label":"1. Charge","role":"process"},
    {"id":"db","label":"D1 Payments","role":"store"}
  ],
  "edges": [
    {"from":"buyer","to":"pay","label":"Token"},
    {"from":"pay","to":"db","label":"Receipt"}
  ]
}
```

Use entity, process and store roles. Label each flow with the data exchanged.

## graph

**What records link back to an order?** Follow the links from an order to its invoice and its shipment.

```sigrid-diagram
{
  "type": "graph",
  "nodes": [
    {"id":"a","label":"Order"},
    {"id":"b","label":"Invoice"},
    {"id":"c","label":"Shipment"}
  ],
  "edges": [
    {"from":"a","to":"b","label":"billed on"},
    {"from":"a","to":"c","label":"sent in"}
  ]
}
```

Name each connection. Set directed to false for an undirected relationship.

## component

**Which interface does the storefront need?** The storefront depends on IOrders, provided by the Orders component.

```sigrid-diagram
{
  "type": "component",
  "nodes": [
    {"id":"ui","label":"Storefront"},
    {"id":"orders","label":"Orders"}
  ],
  "edges": [
    {"from":"ui","to":"orders","label":"IOrders","relation":"dependency"}
  ]
}
```

Label dependency edges with the interface used by the caller.

## composite-structure

**What sits inside checkout?** Checkout holds a basket and a payment gateway. It issues a receipt.

```sigrid-diagram
{
  "type": "composite-structure",
  "nodes": [
    {"id":"orders","label":"Checkout","members":["cart : Basket","gateway : Payments"]},
    {"id":"receipt","label":"Receipt","role":"part"}
  ],
  "edges": [
    {"from":"orders","to":"receipt","label":"issues"}
  ]
}
```

List internal parts in members. Use part or port roles for separate symbols.

## package

**Which package imports the domain?** Shop imports Domain. The dependency points towards the imported package.

```sigrid-diagram
{
  "type": "package",
  "nodes": [
    {"id":"shop","label":"Shop"},
    {"id":"domain","label":"Domain"}
  ],
  "edges": [
    {"from":"shop","to":"domain","label":"«import»","relation":"dependency"}
  ]
}
```

Draw dependencies from the importing package to the package it imports.

## profile

**How do we mark a class for auditing?** The Audited stereotype extends Class with an integer retention tag.

```sigrid-diagram
{
  "type": "profile",
  "nodes": [
    {"id":"audit","label":"Audited","members":["retention: Integer"]},
    {"id":"class","label":"Class","role":"metaclass"}
  ],
  "edges": [
    {"from":"audit","to":"class","relation":"extension"}
  ]
}
```

Use a metaclass role, a stereotype with tags in members and an extension edge.

## deployment

**Where does orders.js run?** The web server hosts orders.js and connects to the database server over TLS.

```sigrid-diagram
{
  "type": "deployment",
  "nodes": [
    {"id":"web","label":"Web server","members":["«artifact» orders.js"]},
    {"id":"data","label":"DB server"}
  ],
  "edges": [
    {"from":"web","to":"data","label":"TLS","relation":"association"}
  ]
}
```

Place artifacts in members and label the connection between devices.

## dag

**What must pass before publishing?** Tests and lint can run in parallel after the build. Publishing waits for both.

```sigrid-diagram
{
  "type": "dag",
  "nodes": [
    {"id":"build","label":"Build"},
    {"id":"test","label":"Test"},
    {"id":"lint","label":"Lint"},
    {"id":"release","label":"Publish"}
  ],
  "edges": [
    {"from":"build","to":"test"},
    {"from":"build","to":"lint"},
    {"from":"test","to":"release"},
    {"from":"lint","to":"release"}
  ]
}
```

Draw prerequisites before dependants. Use directed edges and reject cycles.
