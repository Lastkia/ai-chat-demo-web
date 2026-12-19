import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** 浏览器标签页标题 */
    title?: string
    /** 是否需要登录后访问 */
    requiresAuth?: boolean
    /** 侧边栏图标名（Element Plus 图标组件名） */
    icon?: string
  }
}
