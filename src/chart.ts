// The `./chart` entry of the package: statistical charts (`LineChart`, `BarChart`, `ComboChart`, `PieChart`, `RadialGauge`), their
// tooltip, legend and colour helpers, `Treemap`, a whole and the weight of its parts as a map of tiles, `FileMap`, that
// map for the files of a repository, and `Heatmap`, a calendar activity matrix over days and weeks. It is apart from
// the entry of the assemblies so an app without charts loads none of Recharts.
export {
  BarChart,
  ChartLegend,
  ComboChart,
  ChartTooltip,
  DEFAULT_CHART_HUES,
  LineChart,
  PieChart,
  RadialGauge,
  chartSeriesColors,
  chartSeriesStyle,
  selectEvenlySpacedItems,
  type BarChartProps,
  type ChartComboSeries,
  type ChartFillPattern,
  type ChartLegendProps,
  type ChartMarkerShape,
  type ChartReferenceBand,
  type ChartReferenceLine,
  type ChartReferencePoint,
  type ChartSeries,
  type ChartSeriesStyle,
  type ChartTooltipProps,
  type ComboChartProps,
  type LineChartProps,
  type PieChartProps,
  type PieSlice,
  type RadialGaugeItem,
  type RadialGaugeProps,
} from './assemblies/Chart'
export { FileMap, Treemap, layoutTreemap, type FileMapFile, type FileMapProps, type TreemapItem, type TreemapProps } from './assemblies/Treemap'
export {
  Heatmap,
  heatmapColors,
  layoutHeatmap,
  type HeatmapCell,
  type HeatmapDay,
  type HeatmapGrid,
  type HeatmapLayoutOptions,
  type HeatmapLevel,
  type HeatmapMonthHeader,
  type HeatmapProps,
} from './assemblies/Heatmap'
