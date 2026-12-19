import type { ChunkModel } from './chunk';
import { embedTexts, cosine } from './embed'

export interface scoredChunk extends ChunkModel {
  score: number;
}

export async function vectorRetrieve(question: string, chunks: ChunkModel[], topK = 10) { // 
  const [qv] = await embedTexts([question])
  return chunks
    .filter((c) => c.vector?.length)
    .map((c) => ({ ...c, score: cosine(qv, c.vector!) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
}

export function retrieve(question: string, chunks: ChunkModel[], topK = 3, minRatio = 0.15): scoredChunk[] {
  const words = (question.toLocaleLowerCase().match(/[a-z_][a-z0-9_]{2,}/g) ?? []).filter((word, i, arr) => arr.indexOf(word) === i);

  // 把 ```...``` 整段剥掉，只剩正文
  const stripCode = (s: string) => s.replace(/```[\s\S]*?```/g, '')

  const scored = chunks.map((chunk) => {
    const title = chunk.title.toLowerCase()
    const raw = chunk.content.toLowerCase()
    const text = stripCode(chunk.content).toLowerCase()
    let score = 0

    for (const w of words) {
      if (title.includes(w)) score += 10

      const inText = text.split(w).length - 1
      const inCode = raw.split(w).length - 1 - inText

      score += inText + inCode * 0.2   // 正文算 1 分，代码里算 0.2 分
    }
    return { ...chunk, score }
  })

  // const scored = chunks.map((chunk) => {
  //   let score = 0;
  //   const title = (chunk as any).title.toLocaleLowerCase() || '';
  //   const content = (chunk as any).content.toLocaleLowerCase() || '';
  //   words.forEach((word) => {
  //     if (title.includes(word)) {
  //       score += 10;
  //     }
  //     score += content.split(word).length - 1;
  //   });
  //   return { ...chunk, score };
  // })
  scored.sort((a, b) => b.score - a.score);
  if (scored[0].score === 0) {
    // 一个关键词都没命中，别硬塞前 10 块，全交给重排
    return scored
  }
  const top = scored.filter((c) => c.score >= scored[0].score * minRatio).slice(0, topK)
  return top;
}