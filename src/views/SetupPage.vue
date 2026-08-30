<template>
  <div
    class="setup-page bg-base-200/50 h-full w-full items-center justify-center overflow-auto sm:flex"
    @keydown.enter="handleSubmit(form)"
  >
    <div
      class="setup-page-orb setup-page-orb--a"
      aria-hidden="true"
    />
    <div
      class="setup-page-orb setup-page-orb--b"
      aria-hidden="true"
    />
    <div class="absolute top-4 right-4 z-10 max-sm:hidden">
      <DashboardSettings />
    </div>
    <div class="absolute right-4 bottom-4 z-10 max-sm:hidden">
      <LanguageSelect />
    </div>
    <div
      class="setup-card border-base-border bg-base-100 relative z-10 mx-auto flex w-96 max-w-[90%] flex-col gap-3.5 rounded-2xl border px-6 py-6 max-sm:my-4"
    >
      <div class="mb-0.5 flex flex-col gap-1">
        <h1 class="text-xl font-semibold tracking-tight">{{ $t('setup') }}</h1>
        <p class="text-base-content/50 text-xs leading-relaxed">
          {{ $t('backendType') }} · Clash / sing-box
        </p>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm">{{ $t('backendType') }}</label>
        <div class="join w-full">
          <button
            type="button"
            class="btn btn-sm join-item flex-1"
            :class="!isSingbox ? 'btn-primary' : 'border-base-border border'"
            @click="selectBackendType('clash')"
          >
            {{ $t('clashApi') }}
          </button>
          <button
            type="button"
            class="btn btn-sm join-item flex-1"
            :class="isSingbox ? 'btn-primary' : 'border-base-border border'"
            @click="selectBackendType('singbox')"
          >
            {{ $t('singboxApi') }}
          </button>
        </div>
      </div>

      <div class="flex gap-2">
        <div class="flex w-24 flex-none flex-col gap-1">
          <label class="text-sm">{{ $t('protocol') }}</label>
          <select
            v-model="form.protocol"
            class="select select-sm w-full"
          >
            <option value="http">HTTP</option>
            <option value="https">HTTPS</option>
          </select>
        </div>
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <label class="text-sm">{{ $t('host') }}</label>
          <TextInput
            v-model="form.host"
            class="w-full"
            name="username"
            autocomplete="username"
          />
        </div>
        <div class="flex w-20 flex-none flex-col gap-1">
          <label class="text-sm">{{ $t('port') }}</label>
          <TextInput
            v-model="form.port"
            class="w-full"
          />
        </div>
      </div>

      <div class="flex gap-2">
        <div
          v-if="!isSingbox"
          class="flex min-w-0 flex-1 flex-col gap-1"
        >
          <label class="flex items-center gap-1 text-sm">
            <span class="truncate">{{ $t('secondaryPath') }} ({{ $t('optional') }})</span>
            <span
              class="tooltip flex-none"
              :data-tip="$t('secondaryPathTip')"
            >
              <QuestionMarkCircleIcon class="h-4 w-4" />
            </span>
          </label>
          <TextInput
            v-model="form.secondaryPath"
            class="w-full"
          />
        </div>
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <label class="truncate text-sm">{{ $t('label') }}</label>
          <TextInput
            v-model="form.label"
            class="w-full"
          />
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm">{{ $t('password') }}</label>
        <input
          v-model="form.password"
          type="password"
          class="input input-sm w-full"
          autocomplete="current-password"
        />
      </div>

      <ReachabilityIndicator
        class="min-h-5"
        :status="reachabilityStatus"
        :latency="reachabilityLatency"
        :message="reachabilityMessage"
        @retry="retryReachability"
      />

      <button
        class="btn btn-primary btn-sm mt-1 w-full"
        :disabled="!canSubmit"
        @click="handleSubmit(form)"
      >
        <span
          v-if="isSubmitting"
          class="loading loading-spinner loading-xs"
        ></span>
        {{ isSubmitting ? $t('backendConnecting') : $t('submit') }}
      </button>

      <!-- 已经存过后端却落到这里(当前后端被删、或存档里的 uuid 失效),
           给一条回到管理面板的路,而不是逼他把地址重填一遍。 -->
      <button
        v-if="backendList.length"
        class="btn btn-ghost btn-sm w-full"
        @click="openBackendManager()"
      >
        {{ $t('manageBackends') }}
      </button>

      <div class="mt-4 sm:hidden">
        <LanguageSelect />
      </div>
      <div class="absolute top-2 right-2 sm:hidden">
        <DashboardSettings />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { probeBackend } from '@/assembly/backend'
import DashboardSettings from '@/components/common/DashboardSettings.vue'
import ReachabilityIndicator from '@/components/common/ReachabilityIndicator.vue'
import TextInput from '@/components/common/TextInput.vue'
import LanguageSelect from '@/components/settings/general/LanguageSelect.vue'
import { ROUTE_NAME } from '@/constant'
import { syncSettingsFromCore } from '@/helper/autoImportSettings'
import { useBackendReachability } from '@/composables/backendReachability'
import { describeProbeFailure } from '@/helper/connectivity'
import { showNotification } from '@/helper/notification'
import { getBackendFromUrl, getBackendProbeUrl } from '@/helper/utils'
import router from '@/router'
import { addBackend, backendList, openBackendManager } from '@/store/setup'
import type { Backend } from '@/types'
import { QuestionMarkCircleIcon } from '@heroicons/vue/24/outline'
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

type SetupBackend = Omit<Backend, 'uuid' | 'type'> & {
  type: 'clash' | 'singbox'
}

const form = ref<SetupBackend>({
  type: 'clash',
  protocol: 'http',
  host: '127.0.0.1',
  port: '9090',
  secondaryPath: '',
  password: '',
  label: '',
})

const isSingbox = computed(() => String(form.value.type) === 'singbox')
const selectBackendType = (type: 'clash' | 'singbox') => {
  form.value.type = type
  if (type === 'singbox') form.value.secondaryPath = ''
}

// Clash 表单沿用 v3.24 的实时可达性诊断。sing-box 使用原生 gRPC 通道,
// 不能拿 Clash 探测器判断,因此保留提交时的原生通道验证。
const reachabilityForm = computed(() =>
  isSingbox.value ? null : (form.value as unknown as Omit<Backend, 'uuid'>),
)
const reachability = useBackendReachability(reachabilityForm)

const isSubmitting = ref(false)

type SetupForm = SetupBackend

const getSetupBackendFromUrl = (): SetupForm | null => {
  const backend = getBackendFromUrl()
  if (!backend) return null

  const query = new URLSearchParams(
    window.location.search || window.location.hash.match(/\?.*$/)?.[0]?.slice(1),
  )

  return {
    ...backend,
    type: query.get('type') === 'singbox' ? 'singbox' : 'clash',
  }
}

const probeSingboxBackend = async (setupForm: SetupForm, timeout = 10000, signal?: AbortSignal) => {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeout)
  const abort = () => controller.abort()
  const baseUrl = `${setupForm.protocol}://${setupForm.host}:${setupForm.port}`
  const startedAt = performance.now()

  signal?.addEventListener('abort', abort, { once: true })

  try {
    const response = await fetch(`${baseUrl}/daemon.StartedService/GetVersion`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/grpc-web+proto',
        'X-Grpc-Web': '1',
        ...(setupForm.password ? { Authorization: `Bearer ${setupForm.password}` } : {}),
      },
      // gRPC-Web frame containing an empty protobuf message.
      body: new Uint8Array([0, 0, 0, 0, 0]),
      signal: controller.signal,
    })

    if (!response.ok || !response.headers.get('content-type')?.includes('grpc-web')) {
      return { ok: false, latency: 0 }
    }
    const headerStatus = response.headers.get('grpc-status')
    if (headerStatus && headerStatus !== '0') return { ok: false, latency: 0 }

    const payload = new TextDecoder().decode(await response.arrayBuffer())
    const grpcStatus = payload.match(/grpc-status:\s*(\d+)/i)?.[1]
    return {
      ok: grpcStatus === undefined || grpcStatus === '0',
      latency: Math.max(1, Math.round(performance.now() - startedAt)),
    }
  } catch {
    return { ok: false, latency: 0 }
  } finally {
    window.clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

const singboxStatus = ref<'idle' | 'checking' | 'online' | 'offline'>('idle')
const singboxLatency = ref(0)
let singboxProbeTimer = -1
let singboxProbeController: AbortController | null = null
let singboxProbeGeneration = 0

const scheduleSingboxProbe = (immediate = false) => {
  window.clearTimeout(singboxProbeTimer)
  singboxProbeController?.abort()
  singboxProbeController = null

  if (!isSingbox.value || !form.value.protocol || !form.value.host || !form.value.port) {
    singboxProbeGeneration++
    singboxStatus.value = 'idle'
    singboxLatency.value = 0
    return
  }

  const generation = ++singboxProbeGeneration
  singboxStatus.value = 'checking'
  singboxLatency.value = 0
  singboxProbeTimer = window.setTimeout(
    async () => {
      singboxProbeController = new AbortController()
      const result = await probeSingboxBackend(form.value, 8000, singboxProbeController.signal)
      if (generation !== singboxProbeGeneration) return

      singboxStatus.value = result.ok ? 'online' : 'offline'
      singboxLatency.value = result.latency
    },
    immediate ? 0 : 400,
  )
}

watch(
  () => [
    form.value.type,
    form.value.protocol,
    form.value.host,
    form.value.port,
    form.value.password,
  ],
  () => scheduleSingboxProbe(),
  { immediate: true },
)

onScopeDispose(() => {
  window.clearTimeout(singboxProbeTimer)
  singboxProbeController?.abort()
})

const reachabilityStatus = computed(() =>
  isSingbox.value ? singboxStatus.value : reachability.status.value,
)
const reachabilityLatency = computed(() =>
  isSingbox.value ? singboxLatency.value : reachability.latency.value,
)
const reachabilityMessage = computed(() =>
  isSingbox.value && singboxStatus.value === 'offline'
    ? t('singboxConnectionFailed')
    : reachability.message.value,
)
const retryReachability = () => {
  if (isSingbox.value) scheduleSingboxProbe(true)
  else reachability.retry()
}
const canSubmit = computed(() => reachabilityStatus.value === 'online' && !isSubmitting.value)

const finishLogin = async () => {
  // 先切到 proxies 再同步:同步一旦被用户确认就会 location.reload(),
  // 那时 hash 还停在 #/setup 的话,刷新后就卡在设置页回不去面板。
  await router.push({ name: ROUTE_NAME.proxies })

  try {
    await syncSettingsFromCore()
  } catch (error) {
    console.error('Failed to sync settings after login:', error)
  }
}

// 提交 = 再确认一次连通性后存下并进入面板。
// 失败不再弹 alert:原因写在表单里的可达性指示器上,用户改哪个字段一目了然。
const handleSubmit = async (setupForm: SetupForm, quiet = false) => {
  const { protocol, host, port } = setupForm

  if (!protocol || !host || !port) return
  if (isSubmitting.value) return

  if (
    window.location.protocol === 'https:' &&
    protocol === 'http' &&
    !['::1', '0.0.0.0', '127.0.0.1', 'localhost'].includes(host) &&
    !quiet
  ) {
    showNotification({ content: 'protocolTips' })
  }

  isSubmitting.value = true

  try {
    const candidate = { uuid: '', ...setupForm } as unknown as Backend

    if (String(setupForm.type) === 'singbox') {
      const result = await probeSingboxBackend(setupForm)
      if (!result.ok) {
        singboxStatus.value = 'offline'
        singboxLatency.value = 0
        if (!quiet) {
          showNotification({ content: 'singboxConnectionFailed', type: 'alert-error' })
        }
        return
      }

      addBackend(setupForm as unknown as Omit<Backend, 'uuid'>)
      await finishLogin()
      return
    }

    const result = await probeBackend(candidate)

    if (!result.ok) {
      // 表单自身的失败已经由指示器呈现,让它重探一轮拿到最新结论即可;
      // URL 带来的后端不在表单里,只能单独提示。
      if (setupForm === form.value) {
        reachability.retry()
      } else if (!quiet) {
        showNotification({
          content: await describeProbeFailure(result, getBackendProbeUrl(candidate)),
          type: 'alert-error',
        })
      }
      return
    }

    addBackend(setupForm as unknown as Omit<Backend, 'uuid'>)
    await finishLogin()
  } finally {
    isSubmitting.value = false
  }
}

const backend = getSetupBackendFromUrl()

if (backend) {
  handleSubmit(backend)
} else if (backendList.value.length === 0) {
  // 一个后端都没有时,默认地址本来就通就别再让用户点一次 ——
  // 但只认首轮探测的结论,之后一律以用户的操作为准。
  const stopAutoLogin = watch(
    () => reachability.status.value,
    (status) => {
      if (status === 'checking') return
      stopAutoLogin()
      if (status === 'online') handleSubmit(form.value, true)
    },
  )
}
</script>
