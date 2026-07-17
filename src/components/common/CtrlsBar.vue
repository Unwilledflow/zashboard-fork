<template>
  <div
    class="ctrls-bar-shell top-0 right-0 left-0 z-30"
    :class="isMiddleScreen ? 'fixed' : 'sticky'"
    ref="ctrlsBarRef"
  >
    <div
      class="ctrls-bar need-blur bg-base-100/55 border-base-content/8 mx-3 mt-1.5 overflow-visible rounded-[24px] border shadow-sm md:mx-0 md:mt-0 md:rounded-none md:border-x-0 md:border-t-0"
      :class="{ 'md:bg-base-100/50': !solid }"
    >
      <slot></slot>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { ctrlsBottom } from '@/composables/paddingViews'
import { isMiddleScreen } from '@/helper/utils'
import { useElementBounding } from '@vueuse/core'
import { onUnmounted, ref, watch } from 'vue'

defineProps<{
  solid?: boolean
}>()

const ctrlsBarRef = ref<HTMLDivElement | null>(null)
const { bottom: ctrlsBarBottom } = useElementBounding(ctrlsBarRef)

watch(
  ctrlsBarBottom,
  () => {
    ctrlsBottom.value = ctrlsBarBottom.value
  },
  { immediate: true },
)

onUnmounted(() => {
  ctrlsBottom.value = 0
})
</script>
