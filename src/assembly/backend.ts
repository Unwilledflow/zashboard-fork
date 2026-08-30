// 组装层 · 后端判别与能力表。channel 是用户配置的确定事实，core 是运行时探测结果。
// 两者分开维护，避免 sing-box 原生 gRPC 被误当成 Clash 兼容 API。
import { probeClashChannel } from '@/api/clash'
import type { ProbeResult } from '@/helper/connectivity'
import { getSingboxUrlFromBackend } from '@/helper/utils'
import { displayAllFeatures } from '@/store/settings'
import { activeBackend } from '@/store/setup'
import type { Backend } from '@/types'
import { computed, ref } from 'vue'

const USBIP_MIN_API_VERSION = 2
const OPENVPN_MIN_API_VERSION = 3

export enum Channel {
  Clash = 'clash',
  Singbox = 'singbox',
}

export enum Core {
  Mihomo = 'mihomo',
  Singbox = 'singbox',
  Honk = 'honk',
  Unknown = 'unknown',
}

export const channel = computed<Channel>(() =>
  activeBackend.value?.type === 'singbox' ? Channel.Singbox : Channel.Clash,
)

export const core = ref<Core>(Core.Unknown)
export const apiVersion = ref(0)

export const resetCore = () => {
  core.value = Core.Unknown
  apiVersion.value = 0
}

const isNonMihomoClashCore = computed(
  () =>
    channel.value === Channel.Clash && (core.value === Core.Singbox || core.value === Core.Honk),
)
const isForkCoreOverride = computed(() => isNonMihomoClashCore.value && displayAllFeatures.value)

export const showDisplayAllFeatures = computed(
  () => !!activeBackend.value && isNonMihomoClashCore.value,
)

const hard = computed(() => {
  const clash = !!activeBackend.value && channel.value === Channel.Clash
  const singbox = !!activeBackend.value && channel.value === Channel.Singbox

  return {
    rules: clash,
    dnsQuery: clash,
    dnsFlush: clash,
    fakeIPFlush: clash,
    coreActions: clash,
    dashboardUpgrade: clash,
    tools: singbox,
    goroutines: singbox,
    startedAt: singbox,
    usbip: singbox && apiVersion.value >= USBIP_MIN_API_VERSION,
    openvpn: singbox && apiVersion.value >= OPENVPN_MIN_API_VERSION,
  }
})

const soft = computed(() => {
  const singbox = core.value === Core.Singbox
  const mihomo = core.value === Core.Mihomo
  const honk = core.value === Core.Honk
  const mihomoOrForkCore = mihomo || isForkCoreOverride.value

  return {
    coreUpgrade: mihomoOrForkCore,
    coreRestart: mihomoOrForkCore,
    reloadConfigs: mihomoOrForkCore,
    updateConfigs: mihomoOrForkCore,
    updateGeoDatabase: mihomoOrForkCore,
    syncSettings: mihomoOrForkCore,
    independentLatency: mihomoOrForkCore,
    coreUpdateCheck: mihomo,
    configPatch: mihomo,
    customGlobalNode: singbox,
    logTypeFilter: singbox,
    logConnectionDetail: singbox,
    disconnectOnModeChange: singbox,
    traceLogLevel: singbox || honk,
    extraLogLevels: singbox,
    silentLogLevel: mihomo || singbox,
    runtimeStats: honk,
  }
})

type HardCaps = typeof hard.value
type SoftCaps = typeof soft.value
export type HardCap = keyof HardCaps
export type SoftCap = keyof SoftCaps
export type Cap = HardCap | SoftCap

export const can = (cap: Cap): boolean => {
  if (!activeBackend.value) return false
  if (cap in hard.value) return hard.value[cap as HardCap]
  return soft.value[cap as SoftCap]
}

export const isSingboxChannelAvailable = (backend: Backend, timeout = 10000) => {
  if (!getSingboxUrlFromBackend(backend)) return Promise.resolve(false)
  return import('@/api/singbox/client').then((m) => m.probeSingboxChannel(backend, timeout))
}

export const probeBackend = async (
  backend: Backend,
  timeout = 10000,
  signal?: AbortSignal,
): Promise<ProbeResult> => {
  if (backend.type === 'singbox') {
    const startedAt = Date.now()
    try {
      const ok = await isSingboxChannelAvailable(backend, timeout)
      return ok
        ? { ok: true, latency: Date.now() - startedAt }
        : {
            ok: false,
            latency: Date.now() - startedAt,
            kind: signal?.aborted ? 'timeout' : 'network',
            message: 'sing-box probe failed',
          }
    } catch (error) {
      return {
        ok: false,
        latency: Date.now() - startedAt,
        kind: signal?.aborted ? 'timeout' : 'network',
        message: error instanceof Error ? error.message : String(error),
      }
    }
  }

  return probeClashChannel(backend, timeout, signal)
}

export const isBackendAvailable = (backend: Backend, timeout = 10000) =>
  probeBackend(backend, timeout).then((result) => result.ok)
