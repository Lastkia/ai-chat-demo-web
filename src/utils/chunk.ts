export interface ChunkModel {
  title: string,
  content: string,
  doc?: string    // 来自哪份文档
  vector?: number[]
}

export function chunkMarkDown(text: string): ChunkModel[] {
  const line = text.split('\n')

  const chunks: ChunkModel[] = []
  let h2: any = null   
  let h3: any = null
  let current: any = null
  let lastField: any = null

  const FIELD_RE = /^ {2}- \*\*`([^`]+)`\*\*/

  const flush = () => {
    if (current && current.content.trim()) {
      chunks.push(current)
    }
    current = null
  }

  line.forEach((item) => {
    if (item.startsWith('## ')) {
      flush()
      h2 = item.trim() 
      current = null
    } else if (item.startsWith('### ')) {
      flush()
      h3 = item.trim()
      current = {
        title: `${h2} / ${h3}`,
        content: '',
      }
    } else if (item.match(FIELD_RE)) {
      flush()
      lastField = item.match(FIELD_RE)?.[1]
      current = {
        title: `${h2} / ${h3} / ${lastField}`,
        content: item + '\n',
      }
    } else {
      if (!current) {
        current = {
          title: h2 || '前言',
          content: '',
        }
      }
      current.content += item + '\n'
    }
  })

  flush()
  return chunks
}