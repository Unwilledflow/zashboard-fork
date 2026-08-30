<template>
  <div
    class="bg-base-200 home-page home-page-surface flex size-full"
    :class="sidebarLayoutCollapsed ? 'sidebar-collapsed' : 'sidebar-expanded'"
  >
    <div
      v-if="!isMiddleScreen"
      class="relative z-40 flex-none overflow-visible transition-none"
      :class="sidebarLayoutCollapsed ? 'w-18' : 'w-64'"
    >
      <SideBar
        class="absolute inset-y-0 left-0"
        @transitionend="syncSidebarLayoutState"
      />
    </div>
    <RouterView v-slot="{ Component, route }">
      <div
        class="relative flex-1 overflow-hidden"
        ref="swiperRef"
        style="touch-action: pan-y"
      >
        <div
          class="smooth-scroll-container absolute inset-0 flex h-full w-full flex-col overflow-x-hidden overflow-y-auto"
        >
          <Transition
            :name="pageTransitionName"
            :mode="pageTransitionMode"
          >
            <Component :is="Component" />
          </Transition>
        </div>

        <template v-if="isMiddleScreen">
          <nav
            class="dock-shell transition-opacity duration-200 ease-out"
            :class="dockHidden && 'pointer-events-none opacity-0'"
            :aria-label="$t('mainNavigation')"
            :aria-hidden="dockHidden ? 'true' : undefined"
            :inert="dockHidden ? true : undefined"
            ref="dockRef"
          >
            <div class="dock dock-xs h-[52px]">
              <button
                v-for="r in renderRoutes"
                :key="r"
                type="button"
                @click="navigateDockRoute(r)"
                class="dock-button h-[52px] flex-col items-center justify-center pt-1.5"
                :class="r === route.name && 'dock-active'"
                :aria-label="$t(r)"
                :aria-current="r === route.name ? 'page' : undefined"
              >
                <component
                  :is="ROUTE_ICON_MAP[r]"
                  class="dock-icon h-5 w-5 flex-shrink-0"
                  aria-hidden="true"
                  focusable="false"
                />
                <span class="dock-label">
                  {{ $t(r) }}
                </span>
              </button>
            </div>
          </nav>
        </template>
      </div>
    </RouterView>
  </div>
</template>

<script setup lang="ts">
import { isBackendAvailable } from '@/assembly/backend'
import { fetchProxies } from '@/assembly/proxies'
import { startBackendSession } from '@/assembly/session'
import { checkUIUpdate } from '@/assembly/version'
import { MOBILE_DOCK_RESERVED_BOTTOM, dockTop } from '@/composables/paddingViews'
import { disableProxiesPageScroll } from '@/composables/proxies'
import { pageTransitionMode, pageTransitionName } from '@/composables/pageTransition'
import { useSwipeRouter } from '@/composables/swipe'
import { ROUTE_ICON_MAP, ROUTE_NAME } from '@/constant'
import { renderRoutes } from '@/helper'
import { isMiddleScreen } from '@/helper/utils'
import { isSidebarCollapsed } from '@/store/settings'
import { activeBackend, activeUuid } from '@/store/setup'
import { useDocumentVisibility, useElementBounding } from '@vueuse/core'
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { RouterView, useRouter } from 'vue-router'

const router = useRouter()
const SideBar = defineAsyncComponent(() => import('@/components/sidebar/SideBar.vue'))
const { swiperRef } = useSwipeRouter()
const sidebarLayoutCollapsed = ref(isSidebarCollapsed.value)

const navigateDockRoute = (name: ROUTE_NAME) => {
  if (router.currentRoute.value.name === name) return
  void router.push({ name, replace: true })
}

const dockRef = ref<HTMLElement>()
const { top: dockRefTop } = useElementBounding(dockRef)
const dockHidden = computed(() => disableProxiesPageScroll.value)

const syncSidebarLayoutState = () => {
  sidebarLayoutCollapsed.value = isSidebarCollapsed.value
}

watch(isSidebarCollapsed, (value) => {
  if (value) {
    sidebarLayoutCollapsed.value = true
  }
})

watch(
  isMiddleScreen,
  (value) => {
    if (!value) {
      sidebarLayoutCollapsed.value = isSidebarCollapsed.value
    }
  },
  { immediate: true },
)

watch(
  dockRefTop,
  () => {
    const measuredDockTop = window.innerHeight - dockRefTop.value
    if (
      !Number.isFinite(measuredDockTop) ||
      measuredDockTop <= 0 ||
      measuredDockTop >= window.innerHeight
    ) {
      dockTop.value = MOBILE_DOCK_RESERVED_BOTTOM
      return
    }

    dockTop.value = Math.max(MOBILE_DOCK_RESERVED_BOTTOM, measuredDockTop)
  },
  { immediate: true },
)

const documentVisible = useDocumentVisibility()

// 息屏 / 切走期间后端可能已经没了(睡眠、换网、内核重启)。回到前台先确认一次,
// 连不上就重开会话 —— 探测失败会把 BackendConnectionError 顶出来,
// 由它给出诊断、重试和切换后端,这里不再自己弹一个只能二选一的对话框。
watch(
  documentVisible,
  async () => {
    if (!activeBackend.value || documentVisible.value !== 'visible') return

    const uuid = activeBackend.value.uuid

    if (await isBackendAvailable(activeBackend.value)) return
    // 探测期间用户可能已经自己切走了,别把新后端的会话也重开一遍。
    if (uuid === activeUuid.value) startBackendSession()
  },
  {
    immediate: true,
  },
)

watch(documentVisible, () => {
  if (documentVisible.value !== 'visible') return
  fetchProxies()
})

checkUIUpdate()
</script>
