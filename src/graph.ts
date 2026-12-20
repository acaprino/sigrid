// The `./graph` entry has a canvas and a key for its things and lines. Apps without a graph skip React Flow
// and dagre. The stylesheet is `./graph.css`.
export { GraphCanvas, layoutGraph, visibleGraph, type Graph, type GraphCanvasHandle, type GraphCanvasProps, type GraphChange, type GraphEdge, type GraphNode, type GraphState } from './assemblies/GraphCanvas'
export { GraphLegend, type GraphLegendEntry, type GraphLegendProps } from './assemblies/GraphLegend'
