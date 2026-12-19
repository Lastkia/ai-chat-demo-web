import type { Router } from 'vue-router'
import { useUserStore } from '@/stores/user'

const APP_TITLE = import.meta.env.VITE_APP_TITLE || 'Vue3 App'

export function setupGuards(router: Router) {
  router.beforeEach((to) => {
    const title = to.meta.title as string | undefined
    document.title = title ? `${title} - ${APP_TITLE}` : APP_TITLE

    // 在守卫内部调用 useUserStore()，此时 pinia 已挂载
    const userStore = useUserStore()

    if (to.meta.requiresAuth && !userStore.isLoggedIn) {
      return { name: 'Login', query: { redirect: to.fullPath } }
    }

    // 已登录用户不需要再看登录页
    if (to.name === 'Login' && userStore.isLoggedIn) {
      return { name: 'Home' }
    }

    return true
  })
}
