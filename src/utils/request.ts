import axios from 'axios'

import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'

/** 后端统一响应结构，按你的实际约定改 */
export interface ApiResult<T = unknown> {
  code: number
  message: string
  data: T
}

const request: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// 请求拦截：带上 token
request.interceptors.request.use(
  (config) => {
    // 这里用 localStorage 而非 useUserStore()，避免模块循环依赖
    const raw = localStorage.getItem('app-user')
    if (raw) {
      try {
        const { token } = JSON.parse(raw)
        if (token) config.headers.Authorization = `Bearer ${token}`
      } catch {
        // 存储被污染，忽略
      }
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 响应拦截：剥掉外层包装，把业务错误转成 reject
request.interceptors.response.use(
  (response: AxiosResponse<ApiResult>) => {
    const body = response.data

    // 这里返回的是剥好的业务 data，而不是 AxiosResponse。
    // axios 的类型签名要求返回 AxiosResponse，所以断言一次；
    // 调用方用下面的 get<T>/post<T> 就能拿到正确类型。
    const unwrap = (value: unknown) => value as unknown as AxiosResponse

    // 后端没用统一包装（比如直接返回数组）时原样返回
    if (body == null || typeof body !== 'object' || !('code' in body)) {
      return unwrap(body)
    }

    if (body.code === 0 || body.code === 200) {
      return unwrap(body.data)
    }

    return Promise.reject(new Error(body.message || '请求失败'))
  },
  (error) => {
    const status = error.response?.status

    if (status === 401) {
      localStorage.removeItem('app-user')
      // 用整页跳转避免在拦截器里引入 router 造成循环依赖
      if (location.pathname !== '/login') {
        location.href = `/login?redirect=${encodeURIComponent(location.pathname)}`
      }
      return Promise.reject(new Error('登录已过期，请重新登录'))
    }

    const msg =
      error.response?.data?.message || (status ? `请求失败（${status}）` : '网络异常，请检查连接')

    return Promise.reject(new Error(msg))
  },
)

export default request

/** 带类型的快捷方法，返回值已是拦截器剥好的 data */
export function get<T>(url: string, config?: AxiosRequestConfig) {
  return request.get(url, config) as Promise<T>
}

export function post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
  return request.post(url, data, config) as Promise<T>
}

export function put<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
  return request.put(url, data, config) as Promise<T>
}

export function del<T>(url: string, config?: AxiosRequestConfig) {
  return request.delete(url, config) as Promise<T>
}
