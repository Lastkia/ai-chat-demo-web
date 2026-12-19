import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/**
 * 组合式写法的 store 示例。
 * ref -> state，computed -> getter，function -> action。
 */
export const useCounterStore = defineStore(
  'counter',
  () => {
    const count = ref(0)
    const doubled = computed(() => count.value * 2)

    function increment(step = 1) {
      count.value += step
    }

    function reset() {
      count.value = 0
    }

    return { count, doubled, increment, reset }
  },
  { persist: true },
)
