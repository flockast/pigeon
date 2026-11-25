<script setup lang="ts">
import { computed } from 'vue';
import { renderMarkdown } from '../utils/markdown';

const props = defineProps<{
  body: string;
  own?: boolean;
}>();

const safeHtml = computed(() => renderMarkdown(props.body));
</script>

<template>
  <!-- HTML проходит markdown-it(html:false) и DOMPurify, поэтому v-html безопасен. -->
  <!-- eslint-disable vue/no-v-html -->
  <div
    class="markdown-message markdown-content"
    :class="{ 'markdown-content-own': own }"
    v-html="safeHtml"
  />
  <!-- eslint-enable vue/no-v-html -->
</template>

<style scoped>
.markdown-message {
  max-width: 68ch;
}
</style>
