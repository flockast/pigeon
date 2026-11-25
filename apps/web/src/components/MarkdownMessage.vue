<script setup lang="ts">
import { computed } from 'vue';
import { renderMarkdown } from '../utils/markdown';

const props = defineProps<{
  body: string;
}>();

const safeHtml = computed(() => renderMarkdown(props.body));
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- HTML проходит markdown-it(html:false) и DOMPurify -->
  <div class="markdown-message" v-html="safeHtml" />
</template>

<style scoped>
.markdown-message {
  overflow-wrap: anywhere;
  line-height: 1.55;
  max-width: 68ch;
}

.markdown-message :deep(p) {
  margin: 0 0 6px;
}

.markdown-message :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-message :deep(a) {
  color: inherit;
  text-decoration: underline;
}

.markdown-message :deep(code) {
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(16, 42, 51, 0.08);
  font-family: var(--font-mono);
  font-size: 12px;
}
</style>
