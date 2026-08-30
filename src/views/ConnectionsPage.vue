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
import ErrorBoundary from '@/components/common/ErrorBoundary.vue'
import ConnectionDetails from '@/components/connections/ConnectionDetails.vue'
import ConnectionCtrl from '@/components/controls/ConnectionCtrl.tsx'
import { usePaddingForViews } from '@/composables/paddingViews'
import { isConnectionCard } from '@/store/settings'
import { defineAsyncComponent } from 'vue'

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
