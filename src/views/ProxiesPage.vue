<template>
  <div
    class="relative flex size-full overflow-hidden"
    :class="[disableProxiesPageTextSelect ? 'select-none' : '']"
  >
    <FolderManagerPanel v-if="foldersUiVisible && folderManagerOpen" />
    <div
      class="smooth-scroll-container max-md:scrollbar-hidden relative h-full min-w-0 flex-1 overscroll-contain"
      :class="disableProxiesPageScroll ? 'overflow-y-hidden' : 'overflow-y-scroll'"
      :style="scrollPaddingStyle"
      id="proxies-scrollable-page"
      ref="proxiesRef"
      @scroll.passive="handleScroll"
    >
      <ProxiesCtrl />
      <template v-if="displayTwoColumns">
        <div class="proxies-page-grid grid grid-cols-2 gap-3 p-3 md:gap-3.5 md:p-4 md:pr-3">
          <div
            v-for="idx in [0, 1]"
            :key="idx"
            class="flex flex-1 flex-col gap-3 md:gap-3.5"
          >
            <component
              v-for="name in twoColumnRenderPageItems[idx]"
              :is="renderComponent"
              :key="name"
              :name="name"
            />
          </div>
        </div>
      </template>
      <div
        class="proxies-page-grid grid grid-cols-1 gap-3 p-3 md:gap-3.5 md:p-4 md:pr-3"
        v-else
      >
        <component
          v-for="name in renderPageItems"
          :is="renderComponent"
          :key="name"
          :name="name"
        />
      </div>
      <div
        v-if="isMiddleScreen"
        class="mobile-dock-scroll-spacer"
        :style="mobileDockScrollSpacerStyle"
        aria-hidden="true"
      />
    </div>
    <ProxyGroupChainModal />
  </div>
</template>

<script setup lang="ts">
import ProxiesCtrl from '@/components/controls/ProxiesCtrl'
import ProxyGroup from '@/components/proxies/ProxyGroup.vue'
import ProxyGroupForMobile from '@/components/proxies/ProxyGroupForMobile.vue'
import ProxyProvider from '@/components/proxies/ProxyProvider.vue'
import ProxyGroupChainModal from '@/components/proxies/ProxyGroupChainModal.vue'
import { usePaddingForViews } from '@/composables/paddingViews'
import {
  disableProxiesPageScroll,
  isProxiesPageMounted,
  renderProxiesPageItems,
} from '@/composables/proxies'
import { PROXY_TAB_TYPE } from '@/constant'
import { isMiddleScreen } from '@/helper/utils'
import { fetchProxies } from '@/assembly/proxies'
import { proxiesTabShow } from '@/assembly/proxies'
import { disableProxiesPageTextSelect, twoColumnProxyGroup } from '@/store/settings'
import { folderManagerOpen, isProxyFolderModeActive } from '@/store/proxyFolders'
import { useSessionStorage } from '@vueuse/core'
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

const FolderManagerPanel = defineAsyncComponent(
  () => import('@/components/proxies/folders/FolderManagerPanel.vue'),
)

const { paddingTop, paddingBottom } = usePaddingForViews({
  offsetTop: 0,
  offsetBottom: 0,
})
const scrollPaddingStyle = computed(() => ({
  paddingTop: isMiddleScreen.value ? `${paddingTop.value}px` : undefined,
  scrollPaddingBottom: isMiddleScreen.value ? `${paddingBottom.value}px` : undefined,
}))
const mobileDockScrollSpacerStyle = computed(() => ({
  height: `${paddingBottom.value + 16}px`,
}))
const renderPageItems = renderProxiesPageItems
const proxiesRef = ref()
const scrollStatus = useSessionStorage('cache/proxies-scroll-status', {
  [PROXY_TAB_TYPE.PROVIDER]: 0,
  [PROXY_TAB_TYPE.PROXIES]: 0,
})
let scrollSaveFrame: number | undefined
let restoreScrollFrame: number | undefined
let mountedTimer: ReturnType<typeof setTimeout> | undefined
let restoreScrollSeq = 0

const saveScrollStatus = () => {
  scrollSaveFrame = undefined
  if (!proxiesRef.value) return
  scrollStatus.value[proxiesTabShow.value] = proxiesRef.value.scrollTop
}

const handleScroll = () => {
  if (scrollSaveFrame !== undefined) return
  scrollSaveFrame = requestAnimationFrame(saveScrollStatus)
}

const waitTickUntilReady = (
  targetTab: PROXY_TAB_TYPE,
  sequence: number,
  startTime = performance.now(),
) => {
  if (sequence !== restoreScrollSeq) return

  const proxiesEl = proxiesRef.value
  const isTimedOut = performance.now() - startTime > 300
  const targetScrollTop = scrollStatus.value[targetTab]

  if (isTimedOut || (proxiesEl && proxiesEl.scrollHeight > targetScrollTop)) {
    if (!proxiesEl) return
    if (sequence !== restoreScrollSeq || proxiesTabShow.value !== targetTab) return
    proxiesEl.scrollTop = targetScrollTop
  } else {
    if (restoreScrollFrame !== undefined) cancelAnimationFrame(restoreScrollFrame)
    restoreScrollFrame = requestAnimationFrame(() => {
      restoreScrollFrame = undefined
      waitTickUntilReady(targetTab, sequence, startTime)
    })
  }
}

const scheduleScrollRestore = () => {
  const targetTab = proxiesTabShow.value
  const sequence = ++restoreScrollSeq

  if (restoreScrollFrame !== undefined) {
    cancelAnimationFrame(restoreScrollFrame)
    restoreScrollFrame = undefined
  }

  nextTick(() => {
    waitTickUntilReady(targetTab, sequence)
  })
}

watch(proxiesTabShow, scheduleScrollRestore)

isProxiesPageMounted.value = false

onMounted(() => {
  mountedTimer = setTimeout(() => {
    mountedTimer = undefined
    isProxiesPageMounted.value = true
    nextTick(() => {
      scheduleScrollRestore()
      fetchProxies()
    })
  })
})

onUnmounted(() => {
  if (mountedTimer !== undefined) clearTimeout(mountedTimer)
  if (restoreScrollFrame !== undefined) cancelAnimationFrame(restoreScrollFrame)
  if (scrollSaveFrame !== undefined) {
    cancelAnimationFrame(scrollSaveFrame)
    saveScrollStatus()
  }
  restoreScrollSeq++
  isProxiesPageMounted.value = false
})

const renderComponent = computed(() => {
  if (proxiesTabShow.value === PROXY_TAB_TYPE.PROVIDER) {
    return ProxyProvider
  }

  if (isMiddleScreen.value && displayTwoColumns.value) {
    return ProxyGroupForMobile
  }

  return ProxyGroup
})

const foldersUiVisible = computed(
  () => isProxyFolderModeActive.value && proxiesTabShow.value === PROXY_TAB_TYPE.PROXIES,
)

const displayTwoColumns = computed(() => {
  if (proxiesTabShow.value === PROXY_TAB_TYPE.PROVIDER && isMiddleScreen.value) {
    return false
  }
  return twoColumnProxyGroup.value && renderPageItems.value.length > 1
})

const twoColumnRenderPageItems = computed(() => {
  const columns: [string[], string[]] = [[], []]

  renderPageItems.value.forEach((name, index) => {
    columns[index % 2].push(name)
  })

  return columns
})
</script>
