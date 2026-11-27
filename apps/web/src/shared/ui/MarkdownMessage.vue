<script setup lang="ts">
import { computed } from 'vue';
import { renderMarkdown } from '@shared/lib/markdown/renderMarkdown';

const props = defineProps<{
  body: string;
}>();

const safeHtml = computed(() => renderMarkdown(props.body));
</script>

<template>
  <!-- HTML проходит markdown-it(html:false) и DOMPurify, поэтому v-html безопасен. -->
  <!-- eslint-disable vue/no-v-html -->
  <div class="markdown-message markdown-content" v-html="safeHtml" />
  <!-- eslint-enable vue/no-v-html -->
</template>

<style scoped>
.markdown-message {
  max-width: 68ch;
}
</style>
