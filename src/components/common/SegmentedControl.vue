<template>
  <div
    role="tablist"
    :class="[
      'ios-segment bg-base-300/45 inline-flex rounded-full p-1 align-middle shadow-[inset_0_0_0_0.5px_color-mix(in_srgb,var(--color-base-content)_8%,transparent)]',
      block && 'flex w-full',
    ]"
  >
    <div
      ref="containerRef"
      class="relative flex flex-1 gap-0"
    >
      <div
        class="ios-segment-indicator bg-primary ring-base-content/5 pointer-events-none absolute top-0 bottom-0 left-0 rounded-full shadow-[0_1px_3px_rgb(0_0_0/0.12)] ring-1"
        :class="ready ? 'ios-segment-indicator-ready' : 'opacity-0'"
        :style="indicatorStyle"
      ></div>
      <button
        v-for="(opt, index) in options"
        ref="segmentRefs"
        :key="opt.value"
        :data-value="opt.value"
        role="tab"
        type="button"
        :aria-label="optionAriaLabel(opt)"
        :aria-selected="modelValue === opt.value"
        :tabindex="modelValue === opt.value ? 0 : -1"
        :class="[
          'ios-segment-item relative z-1 flex items-center justify-center gap-1 rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap transition-colors duration-150',
          modelValue === opt.value
            ? 'text-primary-content'
            : 'text-base-content/55 hover:text-base-content/80',
          block && 'flex-1',
        ]"
        @click="select(opt.value)"
        @keydown="handleKeydown($event, index)"
      >
        <component
          :is="opt.icon"
          v-if="opt.icon"
          class="h-4 w-4"
          aria-hidden="true"
        />
        <span v-if="opt.label">{{ opt.label }}</span>
        <span
          v-if="opt.count !== undefined && opt.count !== ''"
          class="opacity-85"
        >
          ({{ opt.count }})
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, nextTick, ref, watch, type Component } from 'vue'

export type SegmentOption = {
  value: string
  label?: string
  ariaLabel?: string
  count?: string | number
  icon?: Component
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: SegmentOption[]
    block?: boolean
  }>(),
  {
    block: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const containerRef = ref<HTMLDivElement>()
const segmentRefs = ref<HTMLButtonElement[]>([])
const { width } = useElementSize(containerRef)

const indicatorLeft = ref(0)
const indicatorWidth = ref(0)
const ready = ref(false)

const indicatorStyle = computed(() => ({
  transform: `translateX(${indicatorLeft.value}px)`,
  width: `${indicatorWidth.value}px`,
}))

const updateIndicator = async () => {
  await nextTick()
  const el = segmentRefs.value.find((s) => s.dataset.value === props.modelValue)
  if (!el) return
  indicatorLeft.value = el.offsetLeft
  indicatorWidth.value = el.offsetWidth
  if (!ready.value && indicatorWidth.value > 0) {
    requestAnimationFrame(() => (ready.value = true))
  }
}

const select = (value: string) => {
  if (value === props.modelValue) return
  emit('update:modelValue', value)
}

const optionAriaLabel = (option: SegmentOption) => {
  const label = option.ariaLabel || option.label || option.value
  return option.count === undefined || option.count === '' ? label : `${label} ${option.count}`
}

const handleKeydown = (event: KeyboardEvent, index: number) => {
  let nextIndex: number | undefined

  if (event.key === 'ArrowRight') {
    nextIndex = (index + 1) % props.options.length
  } else if (event.key === 'ArrowLeft') {
    nextIndex = (index - 1 + props.options.length) % props.options.length
  } else if (event.key === 'Home') {
    nextIndex = 0
  } else if (event.key === 'End') {
    nextIndex = props.options.length - 1
  }

  if (nextIndex === undefined) return
  event.preventDefault()

  const option = props.options[nextIndex]
  if (!option) return
  select(option.value)
  requestAnimationFrame(() => {
    segmentRefs.value.find((segment) => segment.dataset.value === option.value)?.focus()
  })
}

watch(() => [props.modelValue, props.options, width.value], updateIndicator, {
  immediate: true,
  deep: true,
})
</script>
