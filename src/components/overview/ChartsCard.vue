<template>
  <div class="charts-card base-container overview-card w-full p-3.5 md:p-4">
    <div class="charts-card-grid grid grid-cols-2 gap-2.5 md:gap-3">
      <div class="overview-stat-card overview-stat-card--upload">
        <div class="overview-stat-label">
          {{ $t('upload') }}
        </div>
        <div class="flex items-baseline gap-1.5">
          <span class="overview-stat-value">{{ ulSpeedParts.value }}</span>
          <span class="overview-stat-unit">{{ ulSpeedParts.unit }}/s</span>
        </div>
        <div class="mt-1 h-14">
          <SparklineChart
            :data="uploadSpeedHistory"
            :y-axis-floor="60000"
            :window-seconds="timeSaved"
            color="info"
            :name="t('upload')"
            :label-formatter="speedLabelFormatter"
            :tooltip-formatter="speedTooltipFormatter"
          />
        </div>
        <div class="overview-stat-footer">{{ $t('total') }} {{ ulTotalStr }}</div>
      </div>

      <div class="overview-stat-card overview-stat-card--download">
        <div class="overview-stat-label">
          {{ $t('download') }}
        </div>
        <div class="flex items-baseline gap-1.5">
          <span class="overview-stat-value">{{ dlSpeedParts.value }}</span>
          <span class="overview-stat-unit">{{ dlSpeedParts.unit }}/s</span>
        </div>
        <div class="mt-1 h-14">
          <SparklineChart
            :data="downloadSpeedHistory"
            :y-axis-floor="60000"
            :window-seconds="timeSaved"
            :name="t('download')"
            :label-formatter="speedLabelFormatter"
            :tooltip-formatter="speedTooltipFormatter"
          />
        </div>
        <div class="overview-stat-footer">{{ $t('total') }} {{ dlTotalStr }}</div>
      </div>

      <div
        class="charts-card-connections overview-stat-card overview-stat-card--connections col-span-2"
      >
        <div class="overview-stat-label flex items-center gap-2">
          {{ $t('connections') }}
          <span
            class="live-dot"
            aria-hidden="true"
          />
        </div>
        <div class="overview-stat-value">
          {{ connectionCount }}
        </div>
        <div class="mt-1 h-14">
          <SparklineChart
            :data="connectionsHistory"
            :y-axis-floor="10"
            :window-seconds="timeSaved"
            :name="t('connections')"
            :label-formatter="connLabelFormatter"
            :tooltip-formatter="connTooltipFormatter"
          />
        </div>
        <div class="overview-stat-footer flex items-center justify-between gap-2">
          <span>{{ $t('memoryUsage') }} {{ memoryStr }}</span>
          <span v-if="can('goroutines')">{{ $t('goroutines') }} {{ goroutines }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import SparklineChart from '@/components/charts/SparklineChart.vue'
import {
  formatHistoryTooltipParam,
  formatTimeSeriesTooltipParam,
} from '@/components/charts/chartTooltip'
import type { ChartTooltipParam } from '@/components/charts/chartTypes'
import { can } from '@/assembly/backend'
import { prettyBytesHelper } from '@/helper/utils'
import { activeConnections, downloadTotal, uploadTotal } from '@/store/connections'
import {
  connectionsHistory,
  downloadSpeed,
  downloadSpeedHistory,
  goroutines,
  memory,
  timeSaved,
  uploadSpeed,
  uploadSpeedHistory,
} from '@/store/overview'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const splitBytes = (bytes: number) => {
  const str = prettyBytesHelper(bytes, { binary: false })
  const match = str.match(/^([\d.]+)\s*(.*)$/)
  return match ? { value: match[1], unit: match[2] } : { value: str, unit: '' }
}

const ulSpeedParts = computed(() => splitBytes(uploadSpeed.value))
const dlSpeedParts = computed(() => splitBytes(downloadSpeed.value))
const ulTotalStr = computed(() => prettyBytesHelper(uploadTotal.value))
const dlTotalStr = computed(() => prettyBytesHelper(downloadTotal.value))
const connectionCount = computed(() => activeConnections.value.length)
const memoryStr = computed(() => prettyBytesHelper(memory.value, { binary: true }))

const speedLabelFormatter = (value: number) => {
  return `${prettyBytesHelper(value, { maximumFractionDigits: 0, binary: false })}/s`
}

const speedTooltipFormatter = (value: ChartTooltipParam[]) => {
  return value
    .map((item) => formatHistoryTooltipParam(item, { binary: false, suffix: '/s' }))
    .join('')
}

const connLabelFormatter = (value: number) => {
  return `${value}`
}

const connTooltipFormatter = (value: ChartTooltipParam[]) => {
  return value.map((item) => formatTimeSeriesTooltipParam(item, String)).join('\n')
}
</script>

<style scoped>
.charts-card {
  container-type: inline-size;
}

@container (min-width: 768px) {
  .charts-card-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .charts-card-connections {
    grid-column: span 1 / span 1;
  }
}
</style>
