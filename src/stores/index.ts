import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

const pinia = createPinia()

// 给 store 加 persist: true 即可自动读写 localStorage
pinia.use(piniaPluginPersistedstate)

export default pinia
