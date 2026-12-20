import { API_BASE } from '@/api/base'

const ENDPOINT = `${API_BASE}/api/embed`

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const out: number[][] = []
  const BATCH = 32

  for (let i = 0; i < texts.length; i += BATCH) {
    const batch = texts.slice(i, i + BATCH)
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'BAAI/bge-m3',
        input: batch,
        encoding_format: 'float',
      }),
    })
    const data = await res.json()

    if (!res.ok || !data.data) {
      throw new Error(`embed 失败 ${res.status}: ${JSON.stringify(data).slice(0, 300)}`)
    }

    out.push(
      ...data.data
        .sort((a: any, b: any) => a.index - b.index)
        .map((d: any) => d.embedding),
    )
  }

  return out
}

export function cosine(a: number[], b: number[]) {
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb))
}