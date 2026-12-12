// The `./mermaid` entry of the package: `MermaidDiagram` (a diagram written as text, drawn by Mermaid in the page's
// colours) and `mermaidPlugin`, which draws the «```mermaid» fences of a `MarkdownBlocks` or a `MarkdownDocument`.
// Kept separate because it uses Mermaid, which the app installs itself (an optional peer dependency) and which is
// loaded when the first diagram is drawn.
export { MermaidDiagram, mermaidPlugin, type MermaidDiagramProps } from './assemblies/MermaidDiagram'
