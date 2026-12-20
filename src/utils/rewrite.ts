import { API_BASE } from '@/api/base'

export async function rewriteQuery(question: string, recent: { role: string, content: string }[]): Promise<string> {
  const history = recent.map((m) => `${m.role === 'user' ? '用户' : '助手'}：${String(m.content).slice(0, 120)}`).join('\n')
  const ENDPOINT = `${API_BASE}/api/chat`

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'deepseek-flash',
      thinking: { type: 'disabled' },
      temperature: 0,
      messages: [{
        role: 'user',
        content: `把用户的最新问题改写成一个不依赖上下文的独立问句，保留专有名词，只输出改写后的问句本身。\n\n最近对话：\n${history}\n\n最新问题：${question}`,
      }],
    }),
  })
  const data = await res.json()
  return (data.choices?.[0]?.message?.content ?? question).trim()
}