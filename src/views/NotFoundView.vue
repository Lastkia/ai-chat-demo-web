<script setup lang="ts"></script>

<template>
  <div class="nf">
    <p class="nf__code">404</p>
    <p class="nf__text">页面不存在</p>
    <RouterLink to="/home" class="nf__link">返回首页</RouterLink>
  </div>
</template>

<style scoped lang="scss">
.nf {
  padding: 80px 0;
  text-align: center;
}

.nf__code {
  margin: 0;
  font-size: 72px;
  font-weight: 700;
  color: $primary;
}

.nf__text {
  margin: 8px 0 24px;
  color: $text-secondary;
}

.nf__link {
  color: $primary;

  &:hover {
    text-decoration: underline;
  }
}
</style>
