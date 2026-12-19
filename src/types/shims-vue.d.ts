// 让 TS 认识 .vue 文件（vue-tsc 内建支持，此文件用于纯 tsc/编辑器兜底）
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
