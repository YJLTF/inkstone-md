<script setup lang="ts">
const searchQuery = defineModel<string>('searchQuery', { required: true });
const replaceQuery = defineModel<string>('replaceQuery', { required: true });

defineProps<{
  visible: boolean;
  matchCount: number;
  currentIndex: number;
  caseSensitive: boolean;
}>();

defineEmits<{
  'next': [];
  'prev': [];
  'replace-current': [];
  'replace-all': [];
  'toggle-case': [];
  'close': [];
}>();
</script>

<template>
  <div
    v-show="visible"
    class="search-panel flex items-center gap-2 px-3 py-2 border-b bg-gray-100 dark:bg-gray-800 dark:border-gray-700"
  >
    <input
      v-model="searchQuery"
      type="text"
      placeholder="搜索..."
      class="search-input px-2 py-1 text-sm border rounded-sm flex-1 max-w-xs dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
      @keydown.enter.exact.prevent="$emit('next')"
      @keydown.shift.enter.prevent="$emit('prev')"
    />
    <button
      @click="$emit('toggle-case')"
      class="px-2 py-1 text-sm border rounded-sm shrink-0 font-mono"
      :class="caseSensitive
        ? 'bg-blue-500 text-white border-blue-500 dark:bg-blue-600 dark:border-blue-600'
        : 'hover:bg-gray-200 dark:hover:bg-gray-700'"
      title="区分大小写"
    >Aa</button>
    <input
      v-model="replaceQuery"
      type="text"
      placeholder="替换为..."
      class="px-2 py-1 text-sm border rounded-sm flex-1 max-w-xs dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
      @keydown.enter.prevent="$emit('replace-current')"
    />
    <span class="text-xs text-gray-500 dark:text-gray-400 shrink-0">
      {{ matchCount > 0 ? `${currentIndex + 1}/${matchCount}` : '0/0' }}
    </span>
    <button @click="$emit('prev')" class="px-2 py-1 text-sm border rounded-sm hover:bg-gray-200 dark:hover:bg-gray-700">↑ 上一条</button>
    <button @click="$emit('next')" class="px-2 py-1 text-sm border rounded-sm hover:bg-gray-200 dark:hover:bg-gray-700">↓ 下一条</button>
    <button @click="$emit('replace-current')" class="px-2 py-1 text-sm border rounded-sm hover:bg-gray-200 dark:hover:bg-gray-700">替换</button>
    <button @click="$emit('replace-all')" class="px-2 py-1 text-sm border rounded-sm hover:bg-gray-200 dark:hover:bg-gray-700">全部替换</button>
    <button @click="$emit('close')" class="px-2 py-1 text-sm border rounded-sm hover:bg-gray-200 dark:hover:bg-gray-700">× 关闭</button>
  </div>
</template>
