import { BarChart, LineChart, SankeyChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'

// Registered behind a dynamic import (see use-echart.ts) so that the chart
// library stays out of the entry chunk. Static imports here are what let
// rollup tree-shake echarts down to the three chart types actually used.
echarts.use([BarChart, LineChart, SankeyChart, GridComponent, TooltipComponent, CanvasRenderer])

export { echarts }
