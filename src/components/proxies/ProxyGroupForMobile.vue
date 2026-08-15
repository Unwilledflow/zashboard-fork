<template>
  <div
    class="group relative h-22 cursor-pointer"
    :data-group-name="proxyGroup.name"
    :data-page-swipe-ignore="modalMode || undefined"
    ref="cardWrapperRef"
    @click="handlerGroupClick"
  >
    <!--
      压暗强度与 .modal 的遮罩一致（daisyUI 默认 40%），淡入淡出刻意和下面卡片
      生长动画同时长同曲线（200ms ease-out），让两者读起来是一个动作而非两个。
    -->
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-200 ease-out"
      leave-to-class="opacity-0"
    >
      <div
        v-if="modalMode"
        class="fixed inset-0 z-40 overflow-hidden bg-black/40"
      />
    </Transition>
    <div
      class="mobile-proxy-modal-panel base-container glass-panel absolute flex flex-col gap-2 overflow-hidden p-2"
      :style="cardStyle"
      @contextmenu.prevent.stop="handlerLatencyTest"
    >
      <ProxyGroupHeaderForMobile
        :name="name"
        :proxies-count="proxiesCount"
        :is-latency-testing="isLatencyTesting"
        :display-content="displayContent"
        @latency-test="handlerLatencyTest"
      />

      <div
        v-if="displayContent"
        class="smooth-scroll-container max-h-108 overflow-y-auto overscroll-contain"
        :class="[PROXIES_PARENT_CLASS]"
        :data-expanded-ready="expandedContentReady ? 'true' : 'false'"
        :style="{
          width: 'var(--expanded-content-width, calc(100vw - 2.5rem))',
          contain: 'layout style paint',
        }"
      >
        <Component
          :is="groupProxiesByProvider ? ProxiesByProvider : ProxiesContent"
          :name="name"
          :now="proxyGroup.now"
          :render-proxies="renderProxies"
          :nested-scroll-surface="true"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { proxyGroupLatencyTest, proxyMap } from '@/assembly/proxies'
import { dockTop } from '@/composables/paddingViews'
import { disableProxiesPageScroll } from '@/composables/proxies'
import { useRenderProxyList } from '@/composables/renderProxies'
import { PROXIES_PARENT_CLASS } from '@/helper/utils'
import { groupProxiesByProvider } from '@/store/settings'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import ProxiesByProvider from './ProxiesByProvider.vue'
import ProxiesContent from './ProxiesContent.vue'
import ProxyGroupHeaderForMobile from './ProxyGroupHeaderForMobile.vue'

const props = defineProps<{
  name: string
}>()
const proxyGroup = computed(() => proxyMap.value[props.name])
const allProxies = computed(() => proxyGroup.value.all ?? [])
const { proxiesCount, renderProxies } = useRenderProxyList(allProxies, props.name)
const isLatencyTesting = ref(false)

const modalMode = ref(false)
const displayContent = ref(false)
const expandedContentReady = ref(false)
const cardWrapperRef = ref<HTMLElement | null>(null)

const INIT_STYLE = {
  width: '100%',
  maxHeight: '100%',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 1,
  transform: 'translate3d(0, 0, 0) scale(1)',
}
const cardStyle = ref<Record<string, string | number>>({ ...INIT_STYLE })

let calcStyleFrame: number | undefined
let expandedReadyFrame: number | undefined
let viewportListenerCleanup: (() => void) | undefined
let isComponentAlive = true

const clearExpandedReadyFrame = () => {
  if (expandedReadyFrame === undefined) return
  cancelAnimationFrame(expandedReadyFrame)
  expandedReadyFrame = undefined
}

const queueExpandedContentReady = () => {
  clearExpandedReadyFrame()
  expandedContentReady.value = false
  expandedReadyFrame = requestAnimationFrame(() => {
    expandedReadyFrame = requestAnimationFrame(() => {
      expandedReadyFrame = undefined
      if (!isComponentAlive || !modalMode.value || !displayContent.value) return
      expandedContentReady.value = true
    })
  })
}

const getViewportBounds = () => {
  const viewport = window.visualViewport
  const height = viewport?.height ?? window.innerHeight
  const width = viewport?.width ?? window.innerWidth
  const top = viewport?.offsetTop ?? 0
  const left = viewport?.offsetLeft ?? 0

  return {
    bottom: top + height,
    height,
    left,
    right: left + width,
    top,
    width,
  }
}

const getExpandedBottomReserve = () => Math.max(96, dockTop.value + 32)

const clearCalcStyleFrame = () => {
  if (calcStyleFrame === undefined) return
  cancelAnimationFrame(calcStyleFrame)
  calcStyleFrame = undefined
}

const calcCardStyle = () => {
  clearCalcStyleFrame()
  calcStyleFrame = requestAnimationFrame(() => {
    calcStyleFrame = undefined
    if (!isComponentAlive || !cardWrapperRef.value) return

    if (!modalMode.value) {
      cardStyle.value = { ...INIT_STYLE }
      return
    }

    const manyProxies = renderProxies.value.length > 4
    const { left, top, right, bottom } = cardWrapperRef.value.getBoundingClientRect()
    const viewport = getViewportBounds()
    const viewportHeight = viewport.height
    const viewportWidth = viewport.width
    const minSafeArea = viewportHeight * 0.15
    const baseLine = viewportHeight * 0.2
    const maxSafeArea = viewportHeight * 0.3
    const minSafeTop = viewport.top + minSafeArea
    const maxSafeTop = viewport.top + maxSafeArea
    const topBaseLine = viewport.top + baseLine
    const minSafeBottom = viewport.bottom - minSafeArea
    const maxSafeBottom = viewport.bottom - maxSafeArea
    const bottomBaseLine = viewport.bottom - baseLine
    const isLeft = left < viewport.left + viewportWidth / 3
    const isTop = (top + bottom) * 0.5 < viewport.top + viewportHeight * (manyProxies ? 0.7 : 0.5)
    const transformOrigin = isLeft
      ? isTop
        ? 'top left'
        : 'bottom left'
      : isTop
        ? 'top right'
        : 'bottom right'
    const positionKeyX = isLeft ? 'left' : 'right'
    const positionKeyY = isTop ? 'top' : 'bottom'

    const horizontalMargin = 12
    const transformValueX = isLeft
      ? viewport.left + horizontalMargin - left
      : viewport.right - horizontalMargin - right
    let transformValueY = 0
    let verticalOffset = 0

    if (isTop) {
      if (top < minSafeTop || (top > maxSafeTop && manyProxies)) {
        transformValueY = topBaseLine - top
      }
      verticalOffset = top + transformValueY - viewport.top
    } else {
      if (bottom > minSafeBottom || (bottom < maxSafeBottom && manyProxies)) {
        transformValueY = bottomBaseLine - bottom
      }
      verticalOffset = viewport.bottom - bottom - transformValueY
    }

    const maxHeight = Math.max(
      0,
      viewportHeight - Math.max(0, verticalOffset) - getExpandedBottomReserve(),
    )
    const expandedWidth = Math.max(0, viewportWidth - horizontalMargin * 2)
    const expandedContentWidth = Math.max(0, expandedWidth - 16)

    cardStyle.value = {
      '--expanded-content-width': `${expandedContentWidth}px`,
      width: `${expandedWidth}px`,
      maxHeight: `${maxHeight}px`,
      transform: `translate3d(${transformValueX}px, ${transformValueY}px, 0) scale(1)`,
      transformOrigin,
      zIndex: 50,
      [positionKeyY]: 0,
      [positionKeyX]: 0,
    }
  })
}

const clearViewportListeners = () => {
  viewportListenerCleanup?.()
  viewportListenerCleanup = undefined
}

const attachViewportListeners = () => {
  if (viewportListenerCleanup) return

  const viewport = window.visualViewport
  const handler = () => {
    if (modalMode.value) calcCardStyle()
  }

  window.addEventListener('resize', handler, { passive: true })
  window.addEventListener('orientationchange', handler, { passive: true })
  viewport?.addEventListener('resize', handler, { passive: true })
  viewport?.addEventListener('scroll', handler, { passive: true })

  viewportListenerCleanup = () => {
    window.removeEventListener('resize', handler)
    window.removeEventListener('orientationchange', handler)
    viewport?.removeEventListener('resize', handler)
    viewport?.removeEventListener('scroll', handler)
  }
}

const settleExpandedState = () => {
  if (!isComponentAlive) return

  if (modalMode.value) {
    displayContent.value = true
    nextTick(queueExpandedContentReady)
    return
  }

  displayContent.value = false
  expandedContentReady.value = false
  clearExpandedReadyFrame()
  clearCalcStyleFrame()
  cardStyle.value = { ...INIT_STYLE }
}

const handlerGroupClick = () => {
  modalMode.value = !modalMode.value
  disableProxiesPageScroll.value = modalMode.value

  if (modalMode.value) attachViewportListeners()
  else clearViewportListeners()

  expandedContentReady.value = false
  clearExpandedReadyFrame()
  if (modalMode.value) calcCardStyle()
  settleExpandedState()
}

const handlerLatencyTest = async () => {
  if (isLatencyTesting.value) return

  isLatencyTesting.value = true
  try {
    await proxyGroupLatencyTest(props.name)
  } finally {
    isLatencyTesting.value = false
  }
}

watch(dockTop, () => {
  if (modalMode.value) calcCardStyle()
})

onUnmounted(() => {
  isComponentAlive = false
  clearCalcStyleFrame()
  clearExpandedReadyFrame()
  clearViewportListeners()
  if (modalMode.value) disableProxiesPageScroll.value = false
})
</script>
