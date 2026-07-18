import '@/api/http'
import '@/helper/dayjs'
import 'tippy.js/animations/scale.css'
import 'tippy.js/dist/tippy.css'
import { createApp } from 'vue'
import App from './App.vue'
import { loadFonts } from './assets/load-fonts'
import './assets/main.css'
import { applyCustomThemes, applyKsuTheme } from './helper'
import { i18n } from './i18n'
import router from './router'

const PRELOAD_RECOVERY_KEY = 'runtime/preload-recovery'
const CHUNK_LOAD_ERROR_PATTERN =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk .* failed|Unable to preload CSS for/i

const reloadOnceForPreloadFailure = () => {
  if (sessionStorage.getItem(PRELOAD_RECOVERY_KEY)) return false

  sessionStorage.setItem(PRELOAD_RECOVERY_KEY, '1')
  window.location.reload()
  return true
}

const recoverFromChunkLoadError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error ?? '')
  if (!CHUNK_LOAD_ERROR_PATTERN.test(message)) return false

  return reloadOnceForPreloadFailure()
}

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  reloadOnceForPreloadFailure()
})

router.onError((error) => {
  recoverFromChunkLoadError(error)
})

const clearPreloadRecoveryAfterStartup = async () => {
  if (!sessionStorage.getItem(PRELOAD_RECOVERY_KEY)) return

  await router.isReady()

  const rendersHomePage = router.currentRoute.value.matched.some((record) => record.path === '/')
  const rendersSidebar = rendersHomePage && !window.matchMedia('(max-width: 768px)').matches
  if (rendersSidebar) {
    await import('./components/sidebar/SideBar.vue')
  }

  sessionStorage.removeItem(PRELOAD_RECOVERY_KEY)
}

const isEdge = /Edg\//.test(navigator.userAgent)

if (isEdge) {
  const originalReplaceState = history.replaceState
  history.replaceState = function (...args) {
    if (document.visibilityState === 'hidden') return
    return originalReplaceState.apply(this, args)
  }
}

applyCustomThemes()
applyKsuTheme()
loadFonts()

const app = createApp(App)

app.use(router)
app.use(i18n)
app.mount('#app')

void clearPreloadRecoveryAfterStartup().catch((error) => {
  recoverFromChunkLoadError(error)
})
