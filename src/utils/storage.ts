import type { ChunkModel } from './chunk'
import type { ChatMessage } from '@/api/chat'

const DB_NAME = 'ai-chat'
const STORE = 'chunks'
const MODEL = 'BAAI/bge-m3'  // 跟 embed.ts 里保持一致

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveChunks(chunks: ChunkModel[]) {
  const db = await openDB()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(JSON.parse(JSON.stringify({ model: MODEL, chunks })), 'all')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function loadChunks(): Promise<{ model: string; chunks: ChunkModel[] }> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get('all')

    req.onsuccess = () => {
      const data = req.result
      if (!data) return resolve({ model: '', chunks: [] })
      if (data.model !== MODEL) {
        console.warn('存储的向量是', data.model, '算的，和当前模型不一致，需要重新选文档')
        return resolve({ model: data.model, chunks: [] })
      }
      resolve(data)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function clearChunks() {
  const db = await openDB()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete('all')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function saveMessages(messages: ChatMessage[]) {
  const db = await openDB()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(JSON.parse(JSON.stringify(messages)), 'messages')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function loadMessages(): Promise<ChatMessage[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get('messages')
    req.onsuccess = () => resolve((req.result as ChatMessage[]) ?? [])
    req.onerror = () => reject(req.error)
  })
}

export async function clearMessages() {
  const db = await openDB()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete('messages')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}