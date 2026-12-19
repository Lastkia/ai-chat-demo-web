import type { ChunkModel } from './chunk';

export async function rerank(question: string, candidates: ChunkModel[]): Promise<ChunkModel[]> {
  const list = candidates.map((c, i) => `${i}: [${c.doc ?? '未知'}] ${c.title}`).join('\n')
  const ENDPOINT = 'http://localhost:3001/api/chat'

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
        content: `问题：${question}\n\n候选章节：\n${list}\n\n选出最能回答这个问题的 3 个章节，只输出编号，用逗号分隔，不要输出任何其他文字。`,
      }],
    }),
  })
  const data = await res.json()
  const ids = (data.choices?.[0]?.message?.content ?? '').match(/\d+/g) ?? []
  return ids.map(Number).filter((i: any) => i >= 0 && i < candidates.length).slice(0, 3).map((i: any) => candidates[i])
}