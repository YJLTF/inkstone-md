<script setup lang="ts">
// 编辑区 textarea(纯编辑模式与分栏模式共用,消除模板重复)。
// 1.7.1 起带搜索镜像层:textarea 失焦时原生选区不显示、setSelectionRange 不滚动,
// 所以搜索高亮用同排版的镜像 <div> 绘制全部命中(排版参数逐项从 textarea 实测同步)。
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { escapeHtml } from '../utils';
import type { SearchHit } from '../types';

const props = defineProps<{
  content: string;
  searchHits?: SearchHit[];
}>();

defineEmits<{
  input: [e: Event];
  keydown: [e: KeyboardEvent];
  paste: [e: ClipboardEvent];
}>();

const ta = ref<HTMLTextAreaElement | null>(null);
// 镜像几何:宽高取 textarea 的 client 尺寸(自动排除滚动条占位),滚动偏移随 textarea 同步
const geom = ref({ w: 0, h: 0, sl: 0, st: 0, pt: 16, pl: 16 });

function syncGeom() {
  const el = ta.value;
  if (!el) return;
  const cs = getComputedStyle(el);
  geom.value = {
    w: el.clientWidth,
    h: el.clientHeight,
    sl: el.scrollLeft,
    st: el.scrollTop,
    pt: parseFloat(cs.paddingTop) || 0,
    pl: parseFloat(cs.paddingLeft) || 0,
  };
}

let resizeObserver: ResizeObserver | null = null;
onMounted(() => {
  syncGeom();
  if (ta.value && 'ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(() => syncGeom());
    resizeObserver.observe(ta.value);
  }
});
onBeforeUnmount(() => resizeObserver?.disconnect());

watch(() => props.content, () => nextTick(syncGeom));
watch(() => props.searchHits, () => nextTick(syncGeom));

// 镜像层 HTML:按命中偏移切分 content,命中包 <mark>(与 textarea 值同一字符串,偏移严格一致)
const mirrorHtml = computed(() => {
  const hits = props.searchHits ?? [];
  if (hits.length === 0) return '';
  const content = props.content;
  let out = '';
  let pos = 0;
  for (const h of hits) {
    if (h.start > pos) out += escapeHtml(content.slice(pos, h.start));
    out += `<mark class="ink-editor-hit${h.current ? ' ink-editor-hit-current' : ''}">${escapeHtml(content.slice(h.start, h.end))}</mark>`;
    pos = h.end;
  }
  out += escapeHtml(content.slice(pos));
  // 结尾换行补零宽字符,让镜像的末空行与 textarea 渲染一致
  if (out.endsWith('\n')) out += '\u200b';
  return out;
});
</script>

<template>
  <div class="editor-shell">
    <textarea
      ref="ta"
      :value="content"
      @input="$emit('input', $event)"
      @keydown="$emit('keydown', $event)"
      @paste="$emit('paste', $event)"
      @scroll="syncGeom"
      class="editor-input dark:text-gray-200"
      placeholder="开始写作..."
    ></textarea>
    <div
      v-if="mirrorHtml"
      class="editor-search-overlay"
      :style="{ width: geom.w + 'px', height: geom.h + 'px' }"
      aria-hidden="true"
    >
      <div
        class="editor-search-overlay-inner editor-input"
        :style="{
          transform: `translate(${-geom.sl}px, ${-geom.st}px)`,
          width: geom.w + 'px',
          paddingTop: geom.pt + 'px',
          paddingLeft: geom.pl + 'px',
        }"
        v-html="mirrorHtml"
      ></div>
    </div>
  </div>
</template>
