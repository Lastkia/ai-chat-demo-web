import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface UserInfo {
  id: number
  username: string
  nickname: string
  avatar: string
  roles: string[]
}

export const useUserStore = defineStore(
  'user',
  () => {
    const token = ref<string>('')
    const userInfo = ref<UserInfo | null>(null)

    const isLoggedIn = computed(() => Boolean(token.value))
    const roles = computed(() => userInfo.value?.roles ?? [])

    /** 登录：替换成真实接口后删掉这里的 mock */
    async function login(payload: { username: string; password: string }) {
      // const { data } = await request.post('/auth/login', payload)
      // token.value = data.token
      await new Promise((resolve) => setTimeout(resolve, 300))
      token.value = `mock-token-${Date.now()}`
      userInfo.value = {
        id: 1,
        username: payload.username,
        nickname: payload.username,
        avatar: '',
        roles: ['admin'],
      }
      return true
    }

    /** 拉取当前用户信息 */
    async function fetchUserInfo() {
      // const { data } = await request.get('/user/info')
      // userInfo.value = data
      return userInfo.value
    }

    function logout() {
      token.value = ''
      userInfo.value = null
    }

    return { token, userInfo, isLoggedIn, roles, login, fetchUserInfo, logout }
  },
  {
    // 只持久化 token，用户信息每次登录后重新拉取
    persist: {
      key: 'app-user',
      pick: ['token'],
    },
  },
)
