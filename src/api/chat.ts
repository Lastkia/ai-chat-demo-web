import { fetchEventSource } from '@microsoft/fetch-event-source'
import { API_BASE } from '@/api/base'

export type ChatRole = 'system' | 'user' | 'assistant'

export interface ChatMessage {
  role: ChatRole
  content: any
}

export interface ChatStreamHandlers {
  /** 每收到一段增量文本回调一次 */
  onDelta: (text: string) => void
  /** 收到 data: [DONE] 时回调 */
  onDone?: () => void
  /** 用于中断请求 */
  signal?: AbortSignal
  /** 收到使用量信息时回调 */
  onUsage?: (usage: any) => void
}

const ENDPOINT = `${API_BASE}/api/chat`
const MODEL = 'deepseek-flash'

/**
 * 调用 DeepSeek Chat Completions 流式接口。
 *
 * 两个关键点：
 * 1. 必须显式传 `stream: true`。默认是 false，此时返回 `application/json`，
 *    fetchEventSource 会因 content-type 不是 `text/event-stream` 直接抛错。
 * 2. `thinking` 默认是开启的。开启后会先持续返回 `reasoning_content`，
 *    再返回 `content`，聊天界面通常只想渲染后者，所以这里显式关闭。
 */
export async function streamChat(messages: ChatMessage[], handlers: ChatStreamHandlers) {
  await fetchEventSource(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: true,
      thinking: { type: 'disabled' },
    }),
    signal: handlers.signal,
    async onopen(response) {
      const contentType = response.headers.get('content-type') ?? ''
      if (response.ok && contentType.includes('text/event-stream')) return

      // 401 / 402 / 400 等错误会走到这里，body 里是 JSON 错误详情
      const detail = await response.text().catch(() => '')
      throw new Error(`HTTP ${response.status} ${response.statusText}${detail ? ` — ${detail}` : ''}`)
    },
    onmessage(event) {
      if (!event.data || event.data === '[DONE]') {
        handlers.onDone?.()
        return
      }

      const chunk = JSON.parse(event.data) as {
        choices?: Array<{ delta?: { content?: string | null } }>
        usage?: any
      }
      
      // if (import.meta.env.DEV) console.info('chunk', chunk)

      // usage 是可选回调，调用方没传时跳过
      if (chunk.usage) {
        handlers.onUsage?.(chunk.usage)
      }

      const text = chunk.choices?.[0]?.delta?.content
      if (text) handlers.onDelta(text)
    },
    onerror(err) {
      // 这里必须抛：返回 undefined 会让库按 retry 字段自动重连，
      // 流式对话里重连会重复请求、重复计费。
      throw err
    },
  })
}
