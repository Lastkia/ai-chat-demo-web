<script setup lang="ts">
import { useUserStore } from '@/stores/user'

const route = useRoute()
const userStore = useUserStore()

const navs = [
  { name: 'Home', path: '/home', label: '首页' },
  { name: 'About', path: '/about', label: '关于' },
  { name: 'Chat', path: '/chat', label: 'AI聊天' },
]

const activeName = computed(() => route.name)
</script>

<template>
  <div class="layout">
    <header class="layout__header">
      <div class="layout__brand">ai-chat</div>
      <nav class="layout__nav">
        <RouterLink v-for="nav in navs" :key="nav.name" :to="nav.path" class="layout__link"
          :class="{ 'is-active': activeName === nav.name }">
          {{ nav.label }}
        </RouterLink>
      </nav>
      <div class="layout__user">
        <template v-if="userStore.isLoggedIn">
          <span>{{ userStore.userInfo?.nickname }}</span>
          <button class="layout__btn" @click="userStore.logout()">退出</button>
        </template>
        <RouterLink v-else to="/login" class="layout__link">登录</RouterLink>
      </div>
    </header>

    <main class="layout__main">
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<style scoped lang="scss">
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.layout__header {
  display: flex;
  align-items: center;
  gap: 24px;
  height: $header-height;
  padding: 0 24px;
  background: #fff;
  border-bottom: 1px solid $border-color;
}

.layout__brand {
  font-size: 16px;
  font-weight: 600;
  color: $primary;
}

.layout__nav {
  display: flex;
  gap: 16px;
}

.layout__link {
  padding: 4px 0;
  color: $text-regular;
  border-bottom: 2px solid transparent;
  transition: color 0.2s;

  &:hover {
    color: $primary;
  }

  &.is-active {
    color: $primary;
    border-bottom-color: $primary;
  }
}

.layout__user {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
  color: $text-secondary;
}

.layout__btn {
  padding: 4px 12px;
  font-size: 13px;
  color: $text-regular;
  cursor: pointer;
  background: transparent;
  border: 1px solid $border-color;
  border-radius: $radius-sm;

  &:hover {
    color: $primary;
    border-color: $primary;
  }
}

.layout__main {
  flex: 1;
  padding: 24px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
