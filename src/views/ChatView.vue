<script setup lang="ts">
import MarkdownIt from 'markdown-it'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { streamChat, type ChatMessage } from '@/api/chat'
import { chunkMarkDown } from '@/utils/chunk'
import type { ChunkModel } from '@/utils/chunk'
import { vectorRetrieve } from '@/utils/retrieve'
import { rerank } from '@/utils/rerank'
import { rewriteQuery } from '@/utils/rewrite'

import { runEval } from '@/utils/eval'
import { embedTexts } from '@/utils/embed'

import { loadChunks, saveChunks, clearChunks, saveMessages, loadMessages, clearMessages } from '@/utils/storage'

onMounted(async () => {
  const data = await loadChunks()
  chunks.value = data.chunks
  console.log('恢复块数', chunks.value.length)
  messages.value = await loadMessages()
})

const evalRunning = ref(false)

interface Bubble extends ChatMessage {
  /** 正在接收流式输出 */
  pending?: boolean
  /** 本条是错误提示 */
  error?: boolean
  sources?: { title: string; content: string, doc?: string }[]   // 本次用到的资料
}

const md = new MarkdownIt({ linkify: true, breaks: true })

const messages = ref<Bubble[]>([
  // { role: 'assistant', content: '你好！我是AI聊天机器人', isHide: true }
])

const chatFileList = ref<any[]>([])

const newMessage = ref('')
const loading = ref(false)
let controller: AbortController | null = null
const isUploading = ref(false)

const fileList = ref<any[]>([])
// const uploadRef = ref()
const usage = ref<any>(null)
const chunks = ref<ChunkModel[]>([])


/*
  DeepSeek API 上传文件的请求头
  https://api-docs.deepseek.com/zh-cn/guides/files_api/
*/

// user_data 图片（JPEG、PNG、GIF、WebP）；纯文本（txt、md、csv、json、代码文件等）；表格（XLSX、XLS）与电子书（EPUB、MOBI）
// text_recognition PDF、Word（DOC、DOCX）、PowerPoint（PPT、PPTX），以及 PNG、JPEG、WebP、GIF、BMP、TIFF 等图片
// rich_layout_recognition 同上，图文混排解析：文字和文档里的图一起交给模型

// const uploadData = {
//   purpose: 'rich_layout_recognition',
// }

const sendMessage = async () => {
  const text = newMessage.value.trim()
  if ((!text && !fileList.value.length) || loading.value) return

  newMessage.value = ''
  const content = []
  if (text) {
    content.push({ type: 'text', text })
  }

  const recent = messages.value.slice(-4)
  const query = await rewriteQuery(text, recent) // 先改写问题，避免模型重复问同一个问题
  // const expanded = await expandQuery(query)
  const candidates = await vectorRetrieve(query, chunks.value, 10)
  const top = await rerank(query, candidates) // 再用模型重新排序，确保最相关的资料排在前面
  const context = top
    .map((c, i) => `【资料${i + 1}】${c.title}\n${c.content.trim()}`)
    .join('\n\n')

  const payload: ChatMessage[] = [
    { role: 'system', content: `只根据下面的资料回答，资料里没有就说「资料里没有」。\n\n${context}` },
    ...recent.map(({ role, content }) => ({ role, content })),
    { role: 'user', content: text },   // ← 补上这一行
  ]

  messages.value.push({ role: 'user', content: text })

  // chatFileList.value.push(...fileList.value.map((file) => ({ file_id: file.response.id, file: file.raw })))
  // content.push(...fileList.value.map((file) => ({ type: 'file', file_id: file.response.id })))
  // messages.value.push({
  //   role: 'user', content: content.map((item) => {
  //     if (item.type === 'file') delete item.file
  //     return item
  //   })
  // })
  // messages.value.push({ role: 'user', content })
  // fileList.value = []

  // if (chunks.value.length && text) {
  //   const top = retrieve(text, chunks.value).filter((c) => c.score > 0)
  //   console.log('问题：', text)
  //   console.table(top.map((c, i) => ({ 排名: i + 1, 分数: c.score, 标题: c.title })))
  // }

  // // 先取快照再插占位气泡，否则空白的 assistant 消息也会被当成历史发给模型
  // const payload: ChatMessage[] = messages.value.map(({ role, content }) => ({ role, content }))

  messages.value.push({ role: 'assistant', content: '', pending: true })
  const reply = messages.value[messages.value.length - 1]
  reply.sources = top.map((c) => ({ doc: c.doc, title: c.title, content: c.content }))

  loading.value = true
  controller = new AbortController()

  try {
    await streamChat(payload, {
      signal: controller.signal,
      onDelta(chunk) {
        reply.content += chunk
      },
      onUsage(usageData) {
        console.info('收到使用量信息', usageData)
        usage.value = usageData
      },
    })
  } catch (err) {
    // 用户主动停止不算错误
    if ((err as Error)?.name === 'AbortError') {
      if (!reply.content) reply.error = true
      reply.content ||= '（已停止生成）'
    } else {
      reply.error = true
      reply.content = err instanceof Error ? err.message : String(err)
    }
  } finally {
    reply.pending = false
    loading.value = false
    controller = null
    await saveMessages(messages.value)
  }
}

const stop = () => controller?.abort()

// 组件卸载时别让请求悬空
onBeforeUnmount(() => controller?.abort())

const handleRemove = (file: any, fileList: any) => {
  console.log(file, fileList)
}

const beforeRemove = (file: any) => {
  return window.confirm(`确定移除 ${file.name}？`)
}

const handleExceed = (files: any, fileList: any) => {
  console.log('超出文件数量限制', files, fileList)
}

const showFileName = (fileId: string) => {
  const file = chatFileList.value.find((f) => f.file_id === fileId)
  return file?.file?.name || '未知文件'
}

/**
 * File 对象不能直接 window.open（会被转成 "[object File]"）。
 * 必须先用 URL.createObjectURL 生成一个临时的 blob: 地址。
 */
const openFile = (fileId?: string | null) => {
  const file = chatFileList.value.find((f) => f.file_id === fileId)?.file
  if (!file) return

  const url = URL.createObjectURL(file)
  const win = window.open(url, '_blank')

  // 弹窗被拦截时退化成下载
  if (!win) {
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
  }

  // 延迟释放，避免预览窗口还没读完 blob 就被回收
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// const onProgress = (event: any) => {
//   console.log('上传进度', event)
//   isUploading.value = true
// }

// const onSuccess = (response: any, file: any, fileList: any) => {
//   console.log('上传成功', response, file, fileList)
//   isUploading.value = false
// }

// const onError = (error: any, file: any, fileList: any) => {
//   console.error('上传失败', error, file, fileList)
//   chatFileList.value = chatFileList.value.filter((f) => f.file_id !== file.response?.id)
//   uploadRef.value?.clearFiles()
//   isUploading.value = false
// }

// const beforeUpload = (file: any) => {
//   const fileType = file.name.split('.')[file.name.split('.').length - 1].toLowerCase()
//   const allowedTypes = ['txt', 'md', 'csv', 'json', 'js', 'jpeg', 'png', 'gif', 'webp', 'xlsx', 'xls', 'epub', 'mobi']
//   if (!allowedTypes.includes(fileType)) {
//     uploadData.purpose = 'rich_layout_recognition'
//   } else {
//     uploadData.purpose = 'user_data'
//   }
//   return true
// }

const handleFileChange = async (file: any) => {
  if (!file.raw) return
  try {
    const text = await file.raw.text()
    const parts = chunkMarkDown(text).map((c) => ({ ...c, doc: file.name }))
    const vecs = await embedTexts(parts.map((p) => `${p.title}\n${p.content}`.slice(0, 2000)))
    parts.forEach((p, i) => { p.vector = vecs[i] })
    // 同名文档先删掉旧的，再追加新的
    chunks.value = chunks.value.filter((c) => c.doc !== file.name)
    chunks.value.push(...parts)
    await saveChunks(chunks.value)
    console.log('累计块数', chunks.value.length)
  } catch (e) {
    console.error('嵌入失败', e)
    alert('文档处理失败：' + (e as Error).message)
  }
}

/** 如果你想要的是「读取文件内容」而不是打开预览：
 *  const text = await file.text()          // 文本类文件
 *  const buf  = await file.arrayBuffer()   // 二进制
 */

const handleEval = async () => {
  if (!chunks.value.length) {
    alert('先选一份文档')
    return
  }

  evalRunning.value = true
  try {
    const rows = await runEval(chunks.value)
    console.table(rows.map((r) => ({
      问题: r.q,
      结果: r.pass ? '✅' : '❌',
      答案: r.answer.slice(0, 50),
      资料: r.sources.join(' | ').slice(0, 60),
    })))
    const pass = rows.filter((r) => r.pass).length
    console.log(`通过率 ${pass}/${rows.length} = ${((pass / rows.length) * 100).toFixed(0)}%`)
  } finally {
    evalRunning.value = false
  }
}

const handleClear = async () => {
  if (!confirm('清空所有文档？')) return
  chunks.value = []
  await clearChunks()
  console.log('已清空')
}

const handleClearMsg = async () => {
  if (!confirm('清空所有聊天记录？')) return
  messages.value = []
  await clearMessages()
  console.log('已清空聊天记录')
}
</script>

<template>
  <section class="card">
    <h1>AI聊天</h1>
    <div class="chat-container">
      <div class="chat-messages" :class="{ 'hide-border': !messages.length }">
        <div v-for="(message, index) in messages" :key="index" class="chat-message"
          :class="`chat-message--${message.role}`">
          <div class="chat-message__content">
            <span class="chat-message__user">{{ message.role === 'user' ? '我' : 'AI' }}:</span>
            <span class="chat-message__text" :class="{ 'is-error': message.error }">
              <span class="content-text" v-if="Array.isArray(message.content)">
                <template v-for="(item, idx) in message.content" :key="idx">
                  <span v-if="item.type === 'text'">{{ item.text }}</span>
                  <span class="file-text" v-else-if="item.type === 'file'" @click="openFile(item.file_id)">[文件: {{
                    showFileName(item.file_id)
                    }}]</span>
                  <span v-else>[未知内容]</span>
                </template>
              </span>
              <span v-else class="md-body" v-html="md.render(String(message.content))"></span>
              <span v-if="message.pending" class="caret">▍</span>
            </span>
          </div>
          <div class="sources-box" v-if="message.sources?.length">
            <details v-if="message.sources?.length" class="sources">
              <summary>参考来源（{{ message.sources.length }}）</summary>
              <div v-for="(s, i) in message.sources" :key="i" class="source-item">
                <div class="source-title">{{ s.doc ? s.doc + ' · ' : '' }}{{ s.title }}</div>
                <pre class="source-body">{{ s.content.trim().slice(0, 400) }}</pre>
              </div>
            </details>
          </div>

        </div>
      </div>

      <div class="chat-footer">
        <div class="chat-upload">
          <el-upload v-model:file-list="fileList" :auto-upload="false" multiple :limit="10"
            :on-change="handleFileChange" :on-remove="handleRemove" :before-remove="beforeRemove"
            :on-exceed="handleExceed">
            <el-button type="primary">选择文件</el-button>
          </el-upload>
        </div>

        <div class="chat-input">
          <button class="eval-btn" :disabled="evalRunning" @click="handleEval">
            {{ evalRunning ? '评测中…' : '跑评测' }}
          </button>

          <button class="eval-btn" @click="handleClear">清空文档</button>
          <button class="eval-btn" @click="handleClearMsg">清空聊天记录</button>
        </div>

        <div class="chat-input">
          <input v-model="newMessage" :disabled="loading" placeholder="输入消息..." @keyup.enter="sendMessage" />
          <button v-if="loading" class="danger" @click="stop">停止</button>
          <button v-else :disabled="(!newMessage.trim() && !fileList.length) || isUploading"
            @click="sendMessage">发送</button>
        </div>

        <div class="usage" v-if="usage">
          <span>
            输入 {{ usage.prompt_tokens }}（缓存命中 {{ usage.prompt_cache_hit_tokens }}）
            · 输出 {{ usage.completion_tokens }}
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.card {
  max-width: 720px;
  padding: 32px;
  background: #fff;
  border-radius: $radius-md;
  box-shadow: 0 1px 4px rgb(0 0 0 / 6%);
}

.card h1 {
  margin: 0 0 8px;
  font-size: 22px;
}

.chat-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chat-messages {
  max-height: 800px;
  overflow-y: auto;
  border: 1px solid $border-color;
  border-radius: $radius-sm;
  padding: 8px;
}

.hide-border {
  border: none;
}

.chat-message__content {
  display: flex;
  gap: 4px;
}

.chat-message {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 4px;

  &--user .chat-message__user {
    color: $primary;
  }

  &__user {
    font-weight: bold;
  }

  &__text {
    word-break: break-word;

    &.is-error {
      color: $danger;
    }
  }
}

/* 流式输出时的光标 */
.caret {
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}

.chat-input {
  display: flex;
  gap: 8px;

  input {
    flex: 1;
    padding: 8px;
    border: 1px solid $border-color;
    border-radius: $radius-sm;
  }

  button {
    padding: 8px 16px;
    background-color: $primary;
    color: #fff;
    border: none;
    border-radius: $radius-sm;
    cursor: pointer;

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    &.danger {
      background-color: $danger;
    }

    &:hover {
      filter: brightness(0.92);
    }
  }
}

.file-text {
  color: #409EFF;
  cursor: pointer;
}

.sources-box {
  margin-top: 8px;
  font-size: 12px;
  color: #666;

  details {
    cursor: pointer;
    user-select: none;
  }
}

.sources {
  margin-top: 8px;
  font-size: 12px;
  color: #666;

  summary {
    cursor: pointer;
    user-select: none;
  }
}

.source-item {
  margin: 8px 0;
  padding: 8px;
  background: #f7f7f9;
  border-radius: 4px;
}

.source-title {
  font-weight: 600;
  margin-bottom: 4px;
}

.source-body {
  margin: 0;
  white-space: pre-wrap;
  font-size: 12px;
  color: #444;
}

.md-body {
  :deep(p) {
    margin: 0 0 6px;
  }

  :deep(ul),
  :deep(ol) {
    margin: 4px 0;
    padding-left: 20px;
  }

  :deep(code) {
    padding: 1px 4px;
    background: #f2f3f5;
    border-radius: 3px;
    font-size: 12px;
  }

  :deep(pre) {
    padding: 8px;
    background: #f7f7f9;
    border-radius: 4px;
    overflow-x: auto;
  }
}

.eval-btn {
  margin-bottom: 12px;
}
</style>
