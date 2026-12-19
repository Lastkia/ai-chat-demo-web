<script setup lang="ts">
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const form = reactive({ username: 'admin', password: '123456' })
const loading = ref(false)
const error = ref('')

async function onSubmit() {
  error.value = ''
  if (!form.username || !form.password) {
    error.value = '请填写用户名和密码'
    return
  }

  loading.value = true
  try {
    await userStore.login({ username: form.username, password: form.password })
    const redirect = (route.query.redirect as string) || '/home'
    await router.replace(redirect)
  } catch (e) {
    error.value = e instanceof Error ? e.message : '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login">
    <form class="login__box" @submit.prevent="onSubmit">
      <h1 class="login__title">登录</h1>

      <label class="login__field">
        <span>用户名</span>
        <input v-model.trim="form.username" type="text" autocomplete="username" />
      </label>

      <label class="login__field">
        <span>密码</span>
        <input v-model="form.password" type="password" autocomplete="current-password" />
      </label>

      <p v-if="error" class="login__error">{{ error }}</p>

      <button class="login__submit" type="submit" :disabled="loading">
        {{ loading ? '登录中...' : '登录' }}
      </button>

      <p class="login__hint">当前是 mock 登录，任意用户名密码都能进。</p>
    </form>
  </div>
</template>

<style scoped lang="scss">
.login {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.login__box {
  width: 340px;
  padding: 32px;
  background: #fff;
  border-radius: $radius-md;
  box-shadow: 0 4px 16px rgb(0 0 0 / 8%);
}

.login__title {
  margin: 0 0 24px;
  font-size: 20px;
  text-align: center;
}

.login__field {
  display: block;
  margin-bottom: 16px;
}

.login__field span {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  color: $text-regular;
}

.login__field input {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  font-size: 14px;
  border: 1px solid $border-color;
  border-radius: $radius-sm;
  outline: none;

  &:focus {
    border-color: $primary;
  }
}

.login__error {
  margin: 0 0 12px;
  font-size: 13px;
  color: $danger;
}

.login__submit {
  width: 100%;
  height: 38px;
  font-size: 14px;
  color: #fff;
  cursor: pointer;
  background: $primary;
  border: none;
  border-radius: $radius-sm;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.login__hint {
  margin: 16px 0 0;
  font-size: 12px;
  color: $text-secondary;
  text-align: center;
}
</style>
