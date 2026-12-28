// Sigrid streaming UI for React. Use /generative/core for the language without a renderer.
export * from './generative/core'
export { CORE_GENERATIVE_PARTS, SIGRID_GENERATIVE, defineGenerativePart } from './assemblies/generative-preset'
export { createGenerativeCharts, type GenerativeChartComponents } from './assemblies/generative-charts'
export { createGenerativeDiagrams, type GenerativeDiagramComponents } from './assemblies/generative-diagrams'
export type { GenerativeActions, GenerativeActionOptions, GenerativeActionRule } from './assemblies/generative-actions'
export {
  GENERATIVE_PLUGIN, GenerativeSurface, generativePlugin,
  type GenerativePluginOptions, type GenerativeSurfaceProps,
} from './assemblies/generative-ui'
