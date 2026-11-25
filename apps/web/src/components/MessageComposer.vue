<script setup lang="ts">
const model = defineModel<string>({ required: true });

const emit = defineEmits<{
  send: [];
}>();

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    emit('send');
  }
}
</script>

<template>
  <form class="composer" @submit.prevent="emit('send')">
    <textarea
      v-model="model"
      class="composer-input"
      rows="1"
      placeholder="Напишите сообщение. Поддерживается markdown."
      aria-label="Сообщение"
      @keydown="onKeydown"
    />
    <button class="button composer-send" type="submit" :disabled="model.trim().length === 0">
      Отправить
    </button>
  </form>
</template>

<style scoped>
.composer {
  display: flex;
  align-items: flex-end;
  gap: var(--space-3);
  padding: var(--space-4);
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.composer-input {
  flex: 1;
  min-height: 44px;
  max-height: 160px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--canvas);
  resize: vertical;
}

.composer-send {
  min-height: 44px;
  white-space: nowrap;
}
</style>
