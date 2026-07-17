<template>
  <div
    ref="topBarRef"
    class="proxy-folder-pillbar bg-base-100/72 need-blur border-base-content/5 shadow-base-content/5 z-10 flex min-w-0 items-center gap-1 overflow-hidden rounded-[22px] border shadow-lg backdrop-blur-xl transition-all duration-300"
    :class="
      embedded ? 'mt-1.5 p-0.5' : isStuck ? 'sticky mx-3 mt-2 p-0.5' : 'sticky mx-3 mt-3 p-0.5'
    "
    :style="embedded ? undefined : { top: `${Math.max(ctrlsBottom - 1, 0)}px` }"
    @touchstart="disableSwipe = true"
    @touchend="disableSwipe = false"
    @touchcancel="disableSwipe = false"
  >
    <div
      class="proxy-folder-pillbar__scroller scrollbar-hidden flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
    >
      <FolderItem
        :id="VIRTUAL_ALL"
        :label="$t('folder_all')"
        :count="totalCount"
        :is-active="activeFolderId === VIRTUAL_ALL"
        orientation="horizontal"
        icon="all"
        @activate="activeFolderId = VIRTUAL_ALL"
      />
      <FolderItem
        v-for="f in foldersSorted"
        :key="f.id"
        :id="f.id"
        :label="displayFolderName(f.name)"
        :count="folderCount(f.id)"
        :is-active="activeFolderId === f.id"
        orientation="horizontal"
        icon="folder"
        @activate="activeFolderId = f.id"
      />
      <FolderItem
        v-if="folderCount(VIRTUAL_UNCAT) > 0"
        :id="VIRTUAL_UNCAT"
        :label="$t('folder_uncategorized')"
        :count="folderCount(VIRTUAL_UNCAT)"
        :is-active="activeFolderId === VIRTUAL_UNCAT"
        orientation="horizontal"
        icon="uncategorized"
        @activate="activeFolderId = VIRTUAL_UNCAT"
      />
    </div>
    <button
      type="button"
      class="proxy-folder-manage"
      @click="folderManagerOpen = !folderManagerOpen"
      :aria-label="$t('folder_manage')"
      :title="$t('folder_manage')"
    >
      <Cog6ToothIcon
        class="h-4 w-4"
        aria-hidden="true"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
import { ctrlsBottom } from '@/composables/paddingViews'
import { disableSwipe } from '@/composables/swipe'
import { proxyGroupList } from '@/assembly/proxies'
import {
  activeFolderId,
  folderCount,
  folderManagerOpen,
  folders,
  VIRTUAL_ALL,
  VIRTUAL_UNCAT,
} from '@/store/proxyFolders'
import { Cog6ToothIcon } from '@heroicons/vue/24/outline'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import FolderItem from './FolderItem.vue'
import { displayFolderName } from './folderName'

defineProps<{
  embedded?: boolean
}>()

const foldersSorted = computed(() => [...folders.value].sort((a, b) => a.order - b.order))
const totalCount = computed(() => proxyGroupList.value.length)

const topBarRef = ref<HTMLElement | null>(null)
const isStuck = ref(false)
let observer: IntersectionObserver | null = null

const createObserver = () => {
  observer?.disconnect()
  if (!topBarRef.value) return
  observer = new IntersectionObserver(([entry]) => (isStuck.value = entry.intersectionRatio < 1), {
    threshold: [1],
    // Offset the detection boundary by the height of the (fixed/sticky) ctrls bar
    // so the top bar registers as "stuck" once it pins right below the ctrls.
    rootMargin: `-${Math.max(ctrlsBottom.value, 0)}px 0px 0px 0px`,
  })
  observer.observe(topBarRef.value)
}

onMounted(createObserver)

// Recreate the observer when the ctrls bar height changes (resize / orientation).
watch(ctrlsBottom, createObserver)

onBeforeUnmount(() => observer?.disconnect())
</script>
