import type { ChunkModel } from './chunk'
import { vectorRetrieve } from './retrieve'
import { rerank } from './rerank'
import { rewriteQuery } from './rewrite'
import { API_BASE } from '@/api/base'

const ENDPOINT = `${API_BASE}/api/chat`
export interface EvalCase {
  q: string
  expect: string[]      // 答案里必须出现这些词
  history?: { role: string; content: string }[]   // 多轮对话用
}

export interface EvalResult {
  q: string
  pass: boolean
  answer: string
  sources: string[]
}

// 评测用例
export const evalCases: EvalCase[] = [
  { q: '输出太长了，怎么限制', expect: ['max_tokens'] },
  { q: '这个项目跑起来之后地址是多少', expect: ['5173'] },
  { q: '流式的时候最后的用量信息怎么拿到', expect: ['include_usage'] },
  {
    q: '它和 temperature 有啥区别',
    history: [
      { role: 'user', content: 'max_tokens 最大多少' },
      { role: 'assistant', content: '根据资料，max_tokens 最大为 384K（393216）。' },
    ],
    expect: ['temperature', 'max_tokens'],
  },
]

// 
export async function runEval(chunks: ChunkModel[]): Promise<EvalResult[]> {
  const results: EvalResult[] = []

  for (const c of evalCases) {
    const query = await rewriteQuery(c.q, c.history ?? [])
    const candidates = await vectorRetrieve(query, chunks, 10)
    const top = await rerank(query, candidates) // 先检索再重排，得到最相关的 3 条
    const context = top
      .map((x, i) => `【资料${i + 1}】${x.title}\n${x.content.trim()}`)
      .join('\n\n')

    // 评测用非流式：一次拿完整答案，好判断
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'deepseek-flash',
        thinking: { type: 'disabled' },
        stream: false,
        messages: [
          { role: 'system', content: `只根据下面的资料回答，资料里没有就说「资料里没有」。\n\n${context}` },
          ...(c.history ?? []),
          { role: 'user', content: c.q },
        ],
      }),
    })

    const data = await res.json()
    const answer = data.choices?.[0]?.message?.content ?? ''

    results.push({
      q: c.q,
      pass: c.expect.every((k) => answer.includes(k)),
      answer,
      sources: top.map((x) => x.title),
    })
  }

  return results
}