import { get, post } from '@/utils/request'
import type { UserInfo } from '@/stores/user'

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginResult {
  token: string
  userInfo: UserInfo
}

export interface PageParams {
  page?: number
  pageSize?: number
  keyword?: string
}

export interface PageResult<T> {
  list: T[]
  total: number
}

/**
 * 接口层只负责拼 URL 和参数，不处理 UI 逻辑。
 * 组件里 import { login } from '@/api/user' 直接调。
 */
export function login(data: LoginPayload) {
  return post<LoginResult>('/auth/login', data)
}

export function getUserInfo() {
  return get<UserInfo>('/user/info')
}

export function logout() {
  return post<void>('/auth/logout')
}

export function getUserList(params?: PageParams) {
  return get<PageResult<UserInfo>>('/user/list', { params })
}
