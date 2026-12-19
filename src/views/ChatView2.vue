<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { streamChat, type ChatMessage } from '@/api/chat'

interface Bubble extends ChatMessage {
  /** 正在接收流式输出 */
  pending?: boolean
  /** 本条是错误提示 */
  error?: boolean
}

const messages = ref<Bubble[]>([
  { role: 'assistant', content: '你好！我是AI聊天机器人' },
])

const newMessage = ref('')
const loading = ref(false)
let controller: AbortController | null = null

const sendMessage = async () => {
  const text = newMessage.value.trim()
  if (!text || loading.value) return

  newMessage.value = ''
  messages.value.push({ role: 'user', content: text })

  // 先取快照再插占位气泡，否则空白的 assistant 消息也会被当成历史发给模型
  const payload: ChatMessage[] = messages.value.map(({ role, content }) => ({ role, content }))
  messages.value.push({ role: 'assistant', content: '', pending: true })
  const reply = messages.value[messages.value.length - 1]

  loading.value = true
  controller = new AbortController()

  try {
    await streamChat(payload, {
      signal: controller.signal,
      onDelta(chunk) {
        reply.content += chunk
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
  }
}

const stop = () => controller?.abort()

// 组件卸载时别让请求悬空
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <section class="card">
    <h1>AI聊天</h1>
    <div class="chat-container">
      <div class="chat-messages">
        <div v-for="(message, index) in messages" :key="index" class="chat-message"
          :class="`chat-message--${message.role}`">
          <span class="chat-message__user">{{ message.role === 'user' ? '我' : 'AI' }}:</span>
          <span class="chat-message__text" :class="{ 'is-error': message.error }">
            {{ message.content }}<span v-if="message.pending" class="caret">▍</span>
          </span>
        </div>
      </div>
      <div class="chat-input">
        <input v-model="newMessage" :disabled="loading" placeholder="输入消息..." @keyup.enter="sendMessage" />
        <button v-if="loading" class="danger" @click="stop">停止</button>
        <button v-else :disabled="!newMessage.trim()" @click="sendMessage">发送</button>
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
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid $border-color;
  border-radius: $radius-sm;
  padding: 8px;
}

.chat-message {
  display: flex;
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
</style>
