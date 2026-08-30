import { prettyBytesHelper } from '@/helper/utils'
import dayjs from 'dayjs'
import type { ChartTooltipParam } from './chartTypes'
import { getChartPointValue, isInitialChartPoint } from './chartTypes'

export const escapeChartHtml = (value: unknown) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

export const chartTooltipRow = ({
  color,
  label,
  detail,
  icon,
}: {
  color: string
  label: string
  detail: string
  icon?: string
}) => `
  <div class="flex items-center my-2 gap-1.5">
    ${icon ? `<span class="text-xs">${icon}</span>` : `<div class="w-3 h-3 rounded-full shrink-0" style="background-color: ${escapeChartHtml(color)}"></div>`}
    <span class="font-medium truncate max-w-[100px]">${escapeChartHtml(label)}</span>
    <span class="ml-auto text-right whitespace-nowrap">${escapeChartHtml(detail)}</span>
  </div>`

export const chartTooltipHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => `
  <div class="px-2 pt-2 pb-1 border-b border-base-content/10">
    <div class="text-xs font-semibold">${escapeChartHtml(title)}</div>
    ${subtitle ? `<div class="text-[10px] opacity-60">${escapeChartHtml(subtitle)}</div>` : ''}
  </div>`

export const chartTooltipFooter = (content: string) => `
  <div class="px-2 pt-1 pb-2 text-[10px] opacity-60">
    ${content}
  </div>`

export const formatHistoryTooltipParam = (
  param: ChartTooltipParam,
  {
    binary,
    suffix = '',
  }: {
    binary: boolean
    suffix?: string
  },
) =>
  formatTimeSeriesTooltipParam(param, (value) => `${prettyBytesHelper(value, { binary })}${suffix}`)

export const formatTimeSeriesTooltipParam = (
  param: ChartTooltipParam,
  formatValue: (value: number) => string,
) => {
  if (isInitialChartPoint(param.data)) return ''

  const [timestamp, value] = getChartPointValue(param.data)
  const timeStr = dayjs(timestamp).format('HH:mm:ss')

  return chartTooltipRow({
    color: param.color,
    label: param.seriesName,
    detail: `${timeStr}: ${formatValue(value)}`,
  })
}

export const formatMultipleParamsTooltip = (
  params: ChartTooltipParam[],
  formatValue: (param: ChartTooltipParam) => string,
) => {
  if (Array.isArray(params) && params.length > 0) {
    const firstPoint = params[0].data
    if (isInitialChartPoint(firstPoint)) return ''

    const [timestamp] = getChartPointValue(firstPoint)
    const header = chartTooltipHeader({
      title: dayjs(timestamp).format('HH:mm:ss'),
    })

    const rows = params
      .map((param) => formatValue(param))
      .filter(Boolean)
      .join('')

    return header + rows
  }
  return ''
}
