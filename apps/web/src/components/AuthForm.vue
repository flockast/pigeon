<script setup lang="ts">
import { shallowRef } from 'vue';
import type { Credentials } from '../api/auth';

defineProps<{
  mode: 'login' | 'register';
  loading: boolean;
  error: string;
}>();

const emit = defineEmits<{
  submit: [credentials: Credentials];
}>();

const username = shallowRef('');
const password = shallowRef('');

function submit(): void {
  emit('submit', {
    username: username.value.trim(),
    password: password.value,
  });
}
</script>

<template>
  <form class="auth-form" @submit.prevent="submit">
    <label class="field">
      <span class="field-label">Имя пользователя</span>
      <input
        v-model="username"
        class="field-input"
        name="username"
        autocomplete="username"
        required
        minlength="3"
        maxlength="20"
      />
    </label>

    <label class="field">
      <span class="field-label">Пароль</span>
      <input
        v-model="password"
        class="field-input"
        type="password"
        name="password"
        :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
        required
        minlength="8"
      />
    </label>

    <p v-if="error" class="auth-form-error" role="alert">{{ error }}</p>

    <button class="button auth-form-submit" type="submit" :disabled="loading">
      {{ mode === 'register' ? 'Создать аккаунт' : 'Войти' }}
    </button>
  </form>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
}

.auth-form-error {
  margin: 0;
  color: var(--danger);
  font-size: 13px;
}

.auth-form-submit {
  width: 100%;
}
</style>
