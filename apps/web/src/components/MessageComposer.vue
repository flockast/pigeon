<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue';

const MIN_HEIGHT = 52;
const MAX_HEIGHT = 160;

const model = defineModel<string>({ required: true });

const emit = defineEmits<{
  send: [];
}>();

const inputRef = useTemplateRef<HTMLTextAreaElement>('input');

function resizeInput(): void {
  const element = inputRef.value;
  if (!element) return;

  element.style.height = 'auto';
  const borders = element.offsetHeight - element.clientHeight;
  const contentHeight = element.scrollHeight + borders;
  element.style.height = `${Math.min(Math.max(contentHeight, MIN_HEIGHT), MAX_HEIGHT)}px`;
  element.style.overflowY = contentHeight > MAX_HEIGHT ? 'auto' : 'hidden';
}

onMounted(resizeInput);
watch(model, resizeInput, { flush: 'post' });

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    emit('send');
  }
}
</script>

<template>
  <form class="composer" @submit.prevent="emit('send')">
    <div class="composer-field">
      <textarea
        ref="input"
        v-model="model"
        class="composer-input"
        rows="1"
        placeholder="Введите сообщение"
        aria-label="Сообщение"
        @keydown="onKeydown"
      />
      <button
        class="button composer-send"
        type="submit"
        aria-label="Отправить"
        title="Отправить"
        :disabled="model.trim().length === 0"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M12 19V5m0 0-6 6m6-6 6 6"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </form>
</template>

<style scoped>
.composer {
  display: flex;
  padding: var(--space-4);
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.composer-field {
  position: relative;
  flex: 1;
  min-width: 0;
}

.composer-input {
  display: block;
  width: 100%;
  min-height: 52px;
  max-height: 160px;
  padding: 13px 56px 13px var(--space-3);
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--canvas);
  overflow-y: hidden;
  resize: none;
}

.composer-field:focus-within .composer-input {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-soft);
}

.composer-send {
  position: absolute;
  right: 6px;
  bottom: 6px;
  width: 40px;
  min-width: 40px;
  height: 40px;
  min-height: 40px;
  padding: 0;
  border-radius: 50%;
  background: var(--accent);
  color: var(--surface);
}

.composer-send.button:hover:not(:disabled) {
  background: var(--accent-hover);
}
</style>
