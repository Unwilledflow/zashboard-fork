import { capabilities } from '@/composables/backendCapability'
import { ROUTE_NAME } from '@/constant'
import { i18n } from '@/i18n'
import { language } from '@/store/settings'
import { activeBackend } from '@/store/setup'
// HomePage is the shell (sidebar + dock) for every child route, so it must
// remain part of the initial bundle. Every page underneath ships in its own
// async chunk to keep the main-route payload small.
import HomePage from '@/views/HomePage.vue'
import { useTitle } from '@vueuse/core'
import { watch } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'

const childrenRouter = [
  {
    path: 'proxies',
    name: ROUTE_NAME.proxies,
    component: () => import('@/views/ProxiesPage.vue'),
  },
  {
    path: 'overview',
    name: ROUTE_NAME.overview,
    component: () => import('@/views/OverviewPage.vue'),
  },
  {
    path: 'connections',
    name: ROUTE_NAME.connections,
    component: () => import('@/views/ConnectionsPage.vue'),
  },
  {
    path: 'logs',
    name: ROUTE_NAME.logs,
    component: () => import('@/views/LogsPage.vue'),
  },
  {
    path: 'rules',
    name: ROUTE_NAME.rules,
    component: () => import('@/views/RulesPage.vue'),
  },
  // The Tools page pulls in the sing-box native API client, xterm and qrcode.
  // Lazy-import it behind the build flag so it is dropped entirely when the
  // native API support is disabled at build time.
  ...(__SINGBOX_NATIVE__
    ? [
        {
          path: 'tools',
          name: ROUTE_NAME.tools,
          component: () => import('@/views/ToolsPage.vue'),
        },
      ]
    : []),
  {
    path: 'settings',
    name: ROUTE_NAME.settings,
    component: () => import('@/views/SettingsPage.vue'),
  },
]

// Routes that require a specific channel capability to be visitable.
const ROUTE_CAPABILITY: Partial<Record<string, keyof typeof capabilities.value>> = {
  [ROUTE_NAME.rules]: 'rules',
  [ROUTE_NAME.tools]: 'tools',
}

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: ROUTE_NAME.proxies,
      component: HomePage,
      children: childrenRouter,
    },
    {
      path: '/setup',
      name: ROUTE_NAME.setup,
      component: () => import('@/views/SetupPage.vue'),
    },
    {
      path: '/:catchAll(.*)',
      redirect: ROUTE_NAME.proxies,
    },
  ],
})

const title = useTitle('zashboard')
const setTitleByName = (name: string | symbol | undefined) => {
  if (typeof name === 'string' && activeBackend.value) {
    const backend = activeBackend.value
    const prefix = backend.label || `${backend.host}:${backend.port}`
    title.value = `${prefix} | ${i18n.global.t(name)}`
  } else {
    title.value = 'zashboard'
  }
}

router.beforeEach((to) => {
  if (!activeBackend.value && to.name !== ROUTE_NAME.setup) {
    return { name: ROUTE_NAME.setup }
  }
})

router.afterEach((to) => {
  setTitleByName(to.name)
})

watch([language, activeBackend], () => {
  setTimeout(() => {
    setTitleByName(router.currentRoute.value.name)
  })
})

watch(capabilities, (currentCapabilities) => {
  const routeName = router.currentRoute.value.name
  const requiredCap = typeof routeName === 'string' ? ROUTE_CAPABILITY[routeName] : undefined
  if (requiredCap && !currentCapabilities[requiredCap]) {
    router.push({ name: ROUTE_NAME.proxies })
  }
})

export default router
