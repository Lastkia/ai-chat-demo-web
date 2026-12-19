<script setup lang="ts">
import { useCounterStore } from '@/stores/counter'

const counter = useCounterStore()

// 直接读 store 的 getter，不需要 mapGetters
const summary = computed(() => `当前 ${counter.count}，翻倍 ${counter.doubled}`)
</script>

<template>
  <section class="card">
    <h1>Vue 3 + Vite + TypeScript 已就绪</h1>
    <p class="card__desc">路由、Pinia、别名 <code>@</code>、代理都已配好，可以直接开始写业务。</p>

    <div class="counter">
      <button class="counter__btn" @click="counter.increment()">+1</button>
      <button class="counter__btn" @click="counter.increment(5)">+5</button>
      <button class="counter__btn" @click="counter.reset()">重置</button>
      <span class="counter__text">{{ summary }}</span>
    </div>

    <ul class="tips">
      <li>页面放在 <code>src/views/</code>，路由在 <code>src/router/routes.ts</code></li>
      <li>状态放在 <code>src/stores/</code>，每个模块一个文件</li>
      <li>接口封装在 <code>src/api/</code>，统一走 <code>src/utils/request.ts</code></li>
    </ul>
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

.card__desc {
  margin: 0 0 24px;
  color: $text-secondary;
}

.counter {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 0;
  border-top: 1px solid $border-color;
  border-bottom: 1px solid $border-color;
}

.counter__btn {
  padding: 6px 14px;
  color: #fff;
  cursor: pointer;
  background: $primary;
  border: none;
  border-radius: $radius-sm;

  &:hover {
    opacity: 0.85;
  }
}

.counter__text {
  margin-left: 8px;
  color: $text-regular;
}

.tips {
  margin-top: 20px;
  color: $text-regular;
}

.tips li {
  padding: 4px 0;
}

code {
  padding: 1px 5px;
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 13px;
  background: $bg-page;
  border-radius: 3px;
}
</style>
