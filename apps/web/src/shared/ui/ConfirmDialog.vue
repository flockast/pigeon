<script setup lang="ts">
import { nextTick, useId, useTemplateRef, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}>();

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

const titleId = useId();
const messageId = useId();
const cancelRef = useTemplateRef<HTMLButtonElement>('cancel');

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    await nextTick();
    cancelRef.value?.focus();
  },
);
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="confirm-overlay" @click.self="emit('cancel')">
      <div
        class="confirm-dialog"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-describedby="messageId"
        @keydown.esc="emit('cancel')"
      >
        <h2 :id="titleId" class="confirm-title">{{ title ?? 'Подтверждение' }}</h2>
        <p :id="messageId" class="confirm-message">{{ message }}</p>
        <div class="confirm-actions">
          <button ref="cancel" class="button button-quiet" type="button" @click="emit('cancel')">
            {{ cancelLabel ?? 'Отмена' }}
          </button>
          <button class="button" type="button" @click="emit('confirm')">
            {{ confirmLabel ?? 'Продолжить' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.confirm-overlay {
  position: fixed;
  z-index: 10;
  inset: 0;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background: var(--overlay);
}

.confirm-dialog {
  width: min(100%, 380px);
  padding: var(--space-5);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.2);
}

.confirm-title {
  margin: 0;
  font-size: 18px;
}

.confirm-message {
  margin: var(--space-3) 0 var(--space-5);
  color: var(--muted);
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}
</style>
