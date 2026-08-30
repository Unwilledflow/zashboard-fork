<template>
  <div
    class="relative flex size-full flex-col overflow-hidden"
    :style="!isConnectionCard && padding"
  >
    <template v-if="isConnectionCard">
      <ErrorBoundary @retry="() => {}">
        <ConnectionCardList />
      </ErrorBoundary>
    </template>
    <template v-else>
      <ConnectionCtrl />
      <ErrorBoundary @retry="() => {}">
        <ConnectionTable />
      </ErrorBoundary>
    </template>
    <ConnectionDetails />
  </div>
</template>

<script setup lang="ts">
import { setConnectionGeoIPEnabled } from '@/api/connectionGeoip'
import ErrorBoundary from '@/components/common/ErrorBoundary.vue'
import ConnectionDetails from '@/components/connections/ConnectionDetails.vue'
import ConnectionCtrl from '@/components/controls/ConnectionCtrl.tsx'
import { usePaddingForViews } from '@/composables/paddingViews'
import { CONNECTIONS_TABLE_ACCESSOR_KEY } from '@/constant'
import { connectionCardGroupKey } from '@/store/connections'
import { connectionCardLines, connectionTableColumns, isConnectionCard } from '@/store/settings'
import { computed, defineAsyncComponent, onScopeDispose, watch } from 'vue'

const ConnectionCardList = defineAsyncComponent(
  () => import('@/components/connections/ConnectionCardList.vue'),
)
const ConnectionTable = defineAsyncComponent(
  () => import('@/components/connections/ConnectionTable.vue'),
)

const { padding } = usePaddingForViews({
  offsetTop: 0,
  offsetBottom: 0,
})

const isGeoIPVisible = computed(() =>
  isConnectionCard.value
    ? connectionCardGroupKey.value === CONNECTIONS_TABLE_ACCESSOR_KEY.GeoIP ||
      connectionCardLines.value.some((line) => line.includes(CONNECTIONS_TABLE_ACCESSOR_KEY.GeoIP))
    : connectionTableColumns.value.includes(CONNECTIONS_TABLE_ACCESSOR_KEY.GeoIP),
)

watch(isGeoIPVisible, setConnectionGeoIPEnabled, { immediate: true })
onScopeDispose(() => setConnectionGeoIPEnabled(false))
</script>

<style>
.vjs-tree {
  font-family:
    NotoEmoji,
    Monaco,
    Menlo,
    Consolas,
    Bitstream Vera Sans Mono,
    monospace;
}
.vjs-tree-node.is-highlight,
.vjs-tree-node:hover {
  background-color: var(--color-base-200);
}
</style>
