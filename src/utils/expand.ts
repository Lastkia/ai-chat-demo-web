import { API_BASE } from '@/api/base'

const ENDPOINT = `${API_BASE}/api/chat`

export async function expandQuery(question: string): Promise<string> {
 const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'deepseek-flash',
      thinking: { type: 'disabled' },
      temperature: 0,
      messages: [{
        role: 'user',
        content: `把这个问题扩展成 8 个可能出现在技术文档里的检索词（中文或英文，空格分隔），只输出词，不要解释。\n\n问题：${question}`,
      }],
    }),
  })
  const data = await res.json()
  return (data.choices?.[0]?.message?.content ?? '').trim()
}