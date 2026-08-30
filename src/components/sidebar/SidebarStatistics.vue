<template>
  <div class="sidebar-stats grid w-full grid-cols-2 gap-1.5 rounded-xl p-2">
    <div
      v-for="stat in statistics"
      :key="stat.label"
      class="sidebar-stat-cell flex flex-col items-start gap-0.5 rounded-lg px-2.5 py-2"
    >
      <div
        class="text-base-content/45 text-[10px] leading-tight font-medium tracking-wide uppercase"
      >
        {{ $t(stat.label) }}
      </div>
      <div class="text-base-content/90 text-[13px] leading-tight font-semibold tabular-nums">
        {{ stat.value }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { prettyBytesHelper } from '@/helper/utils'
import { activeConnections, downloadTotal, uploadTotal } from '@/store/connections'
import { downloadSpeed, memory, uploadSpeed } from '@/store/overview'
import { computed } from 'vue'

const statistics = computed(() => [
  {
    label: 'connections',
    value: activeConnections.value.length,
  },
  {
    label: 'memoryUsage',
    value: prettyBytesHelper(memory.value, { binary: true }),
  },
  {
    label: 'download',
    value: prettyBytesHelper(downloadTotal.value),
  },
  {
    label: 'dlSpeed',
    value: `${prettyBytesHelper(downloadSpeed.value)}/s`,
  },
  {
    label: 'upload',
    value: prettyBytesHelper(uploadTotal.value),
  },
  {
    label: 'ulSpeed',
    value: `${prettyBytesHelper(uploadSpeed.value)}/s`,
  },
])
</script>
