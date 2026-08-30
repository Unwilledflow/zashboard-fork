<template>
  <div
    class="relative h-full w-full overflow-hidden"
    data-page-swipe-ignore
  >
    <div
      ref="chartRef"
      class="h-full w-full"
    />
  </div>
</template>

<script setup lang="ts">
import { echarts, useChartTheme, useEChart, type EChartOption } from '@/composables/useEChart'
import { computed, ref } from 'vue'
import type { ChartPoint, ChartTooltipParam } from './chartTypes'
import { getChartPointValue } from './chartTypes'

const props = withDefaults(
  defineProps<{
    data: ChartPoint[]
    yAxisFloor?: number
    color?: 'primary' | 'secondary'
    name?: string
    windowSeconds?: number
    labelFormatter?: (value: number) => string
    tooltipFormatter?: (value: ChartTooltipParam[]) => string
    enableSampling?: boolean
  }>(),
  {
    yAxisFloor: 1,
    color: 'primary',
    windowSeconds: 60,
    enableSampling: false,
  },
)

const chartRef = ref<HTMLElement>()
const { colors, fontFamily } = useChartTheme(chartRef)

const options = computed<EChartOption>(() => {
  const latestPoint = props.data.at(-1)
  const latest = latestPoint ? getChartPointValue(latestPoint)[0] : Date.now()
  const lineColor = props.color === 'secondary' ? colors.seriesSecondary : colors.seriesPrimary
  const areaColor =
    props.color === 'secondary' ? colors.seriesSecondaryMuted : colors.seriesPrimaryMuted

  return {
    animation: true,
    animationDuration: 200,
    animationDurationUpdate: 800,
    animationEasingUpdate: 'cubicInOut',
    grid: { left: 0, top: 0, right: props.labelFormatter ? 30 : 0, bottom: 0 },
    tooltip: props.tooltipFormatter
      ? {
          show: true,
          trigger: 'axis',
          axisPointer: {
            type: 'line',
            lineStyle: {
              color: colors.border,
              type: 'dashed',
              width: 1,
            },
          },
          backgroundColor: colors.surface,
          borderColor: colors.surface,
          borderRadius: 8,
          confine: true,
          padding: [0, 5],
          textStyle: {
            color: colors.text,
            fontFamily: fontFamily.value,
            fontSize: 11,
          },
          formatter: props.tooltipFormatter,
        }
      : { show: false },
    xAxis: {
      type: 'time',
      show: false,
      min: latest - (props.windowSeconds - 1) * 1000,
      max: latest - 1000,
    },
    yAxis: {
      type: 'value',
      show: true,
      position: 'right',
      splitNumber: 2,
      min: 0,
      max: (value: { max: number }) => Math.max(value.max, props.yAxisFloor),
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: props.labelFormatter
        ? {
            show: true,
            inside: false,
            fontSize: 9,
            color: colors.textMuted,
            fontFamily: fontFamily.value,
            margin: 4,
            formatter: (value: number) => (value === 0 ? '' : props.labelFormatter!(value)),
          }
        : { show: false },
    },
    series: [
      {
        type: 'line',
        name: props.name,
        symbol: 'none',
        smooth: 0.3,
        sampling: props.enableSampling ? 'lttb' : undefined,
        lineStyle: { width: 1.5 },
        data: props.data,
        color: lineColor,
        emphasis: { disabled: true },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: lineColor },
            { offset: 1, color: areaColor + '80' },
          ]),
        },
      },
    ],
  }
})

useEChart(chartRef, options, { enableSampling: props.enableSampling })
</script>
