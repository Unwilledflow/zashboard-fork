<template>
  <div
    class="ctrls-bar-shell top-0 right-0 left-0 z-30"
    :class="isMiddleScreen ? 'fixed' : 'sticky'"
    ref="ctrlsBarRef"
  >
    <div
      class="ctrls-bar need-blur border-base-content/10 mx-2 mt-2 overflow-visible rounded-[20px] border md:mx-0 md:mt-0 md:rounded-none md:border-x-0 md:border-t-0"
      :class="{ 'md:bg-base-100/50': !solid, 'ctrls-bar--solid': solid }"
    >
      <slot></slot>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { ctrlsBottom } from '@/composables/paddingViews'
import { isMiddleScreen } from '@/helper/utils'
import { useElementSize } from '@vueuse/core'
import { onUnmounted, ref, watch } from 'vue'

defineProps<{
  solid?: boolean
}>()

const ctrlsBarRef = ref<HTMLDivElement | null>(null)
const { height: ctrlsBarHeight } = useElementSize(ctrlsBarRef)

watch(
  ctrlsBarHeight,
  (height) => {
    ctrlsBottom.value = Math.max(0, height)
  },
  { immediate: true, flush: 'post' },
)

onUnmounted(() => {
  ctrlsBottom.value = 0
})
</script>
