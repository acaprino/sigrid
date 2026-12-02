// The `./chart` entry of the package: statistical charts (`LineChart`, `BarChart`, `PieChart`, `RadialGauge`), their
// tooltip, legend and colour helpers, `Treemap`, a whole and the weight of its parts as a map of tiles, and `FileMap`, that map for the files of a repository. It is apart from the entry of the assemblies so an app without charts
// loads none of Recharts.
export {
  BarChart,
  ChartLegend,
  ChartTooltip,
  DEFAULT_CHART_HUES,
  LineChart,
  PieChart,
  RadialGauge,
  chartSeriesColors,
  selectEvenlySpacedItems,
  type BarChartProps,
  type ChartLegendProps,
  type ChartSeries,
  type ChartTooltipProps,
  type LineChartProps,
  type PieChartProps,
  type PieSlice,
  type RadialGaugeItem,
  type RadialGaugeProps,
} from './assemblies/Chart'
export { FileMap, Treemap, layoutTreemap, type FileMapFile, type FileMapProps, type TreemapItem, type TreemapProps } from './assemblies/Treemap'
