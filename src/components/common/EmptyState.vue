<template>
  <div
    class="empty-state flex flex-col items-center justify-center gap-3.5 py-14 text-center"
    role="status"
  >
    <div class="empty-state-icon">
      <component
        :is="icon"
        class="h-7 w-7"
        aria-hidden="true"
      />
    </div>
    <div class="flex max-w-sm flex-col gap-1.5">
      <div class="text-title tracking-tight">{{ title }}</div>
      <div
        v-if="description"
        class="text-caption text-base-content/55 leading-relaxed"
      >
        {{ description }}
      </div>
    </div>
    <button
      v-if="actionLabel"
      class="btn-tonal mt-1"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  icon: Component
  title: string
  description?: string
  actionLabel?: string
}>()

defineEmits<{
  action: []
}>()
</script>
