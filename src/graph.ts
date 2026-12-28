// The `./graph` entry has Diagram, a canvas and a key for its things and lines. Apps without a graph skip React Flow
// and dagre. The stylesheet is `./graph.css`.
export { GraphCanvas, layoutGraph, visibleGraph, type Graph, type GraphCanvasHandle, type GraphCanvasProps, type GraphChange, type GraphEdge, type GraphNode, type GraphState } from './assemblies/GraphCanvas'
export { GraphLegend, type GraphLegendEntry, type GraphLegendProps } from './assemblies/GraphLegend'
export { Diagram, type DiagramProps, type DiagramHandle } from './assemblies/Diagram'
export { DIAGRAM_TYPES, validateDiagram, type DiagramType, type DiagramModel, type DiagramData, type DiagramNode, type DiagramEdge, type DiagramIssue } from './assemblies/diagram-model'
export { createDiagramPlugin, diagramPlugin, type DiagramPluginOptions } from './assemblies/diagram-markdown'
