// The image is independent of the canvas, icons, controls and editing state. Markdown imports this part alone.
import * as React from 'react'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import type { DiagramModel, DiagramType } from './diagram-model'
import { layoutDiagram, lineLabel } from './diagram-layout'
import { Notation, Timing, timingLayout } from './diagram-symbols'

const StaticNotation = /* @__PURE__ */ React.memo(Notation)
const StaticTiming = /* @__PURE__ */ React.memo(Timing)

function describe(model: DiagramModel) {
  const names = new Map(model.nodes.map(node => [node.id, node.label]))
  return [
    ...model.nodes.map(node => [node.label, node.role, node.detail, ...node.members ?? [], ...node.operations ?? [],
      ...node.states?.map(s => `${s.at} ${s.label}`) ?? []].filter(Boolean).join(', ')),
    ...model.edges.map((e, i) => [names.get(e.from), e.relation, lineLabel(model.type, e, i), names.get(e.to)].filter(Boolean).join(' → ')),
  ].join('. ')
}

export function defaultDirection(type: DiagramType) {
  return type === 'activity' || type === 'interaction-overview' ? 'down' : 'right'
}

export function prepareImage(model: DiagramModel, direction: 'down' | 'right' = defaultDirection(model.type), autoLayout = true) {
  const description = describe(model)
  if (model.type === 'timing') {
    const timing = timingLayout(model.nodes)
    return { timing, box: timing.box, description }
  }
  const drawing = layoutDiagram(model, direction, autoLayout)
  return { drawing, box: drawing, description }
}

export function DiagramImage({ type, name, scene, svg, hidden, selected, scale = 1 }: {
  type: DiagramType
  name: string
  scene: ReturnType<typeof prepareImage>
  svg?: React.Ref<SVGSVGElement>
  hidden?: boolean
  selected?: string | null
  scale?: number
}) {
  const { box } = scene
  return (
    <div hidden={hidden} tabIndex={0} role="region" aria-label={name}
      className={cn('max-h-[70vh] overflow-auto overscroll-contain rounded-md', FOCUS_RING_INSET)}>
      <svg ref={svg} role="img" aria-label={name} data-slot="diagram-notation"
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`} width={box.width * scale} height={box.height * scale}
        className="mx-auto block max-w-none" fontSize="14" textAnchor="middle" fill="var(--color-ink)" direction="ltr">
        <title>{name}</title>
        <desc>{scene.description}</desc>
        <rect x={box.x} y={box.y} width={box.width} height={box.height} fill="var(--color-paper)" />
        {scene.timing ? <StaticTiming layout={scene.timing} /> : <StaticNotation type={type} drawing={scene.drawing} selected={selected} />}
      </svg>
    </div>
  )
}
