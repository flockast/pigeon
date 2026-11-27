<script setup lang="ts">
import { shallowRef } from 'vue';
import type { Credentials } from '@entities/session';

defineProps<{
  mode: 'login' | 'register';
  loading: boolean;
  error: string;
}>();

const emit = defineEmits<{
  submit: [credentials: Credentials];
}>();

// Поля всегда начинаются пустыми: браузер не должен подставлять сохранённые логин/пароль.
const username = shallowRef('');
const password = shallowRef('');
const showPassword = shallowRef(false);

function submit(): void {
  emit('submit', {
    username: username.value.trim(),
    password: password.value,
  });
}
</script>

<template>
  <form class="auth-form" autocomplete="off" @submit.prevent="submit">
    <label class="field">
      <span class="field-label">Имя пользователя</span>
      <input
        v-model="username"
        class="field-input"
        name="username"
        placeholder="например, alice"
        autocomplete="off"
        required
        minlength="3"
        maxlength="20"
      />
    </label>

    <div class="field">
      <label class="field-label" for="password">Пароль</label>
      <div class="password-input">
        <input
          id="password"
          v-model="password"
          class="field-input"
          :type="showPassword ? 'text' : 'password'"
          name="password"
          placeholder="минимум 8 символов"
          autocomplete="new-password"
          required
          minlength="8"
        />
        <button
          class="password-toggle"
          type="button"
          :aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'"
          :aria-pressed="showPassword"
          @click="showPassword = !showPassword"
        >
          <svg v-if="showPassword" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M3 3l18 18M10.6 6.3A10.9 10.9 0 0 1 12 6.2c6 0 9.75 6.75 9.75 6.75a17 17 0 0 1-2.4 3.2M6.3 7.8A16.7 16.7 0 0 0 2.25 12S6 18.75 12 18.75c1.1 0 2.1-.2 3-.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
            />
            <path
              d="M9.6 9.6a3 3 0 0 0 4.2 4.2"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
            />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M2.25 12s3.75-6.75 9.75-6.75 9.75 6.75 9.75 6.75-3.75 6.75-9.75 6.75S2.25 12 2.25 12Z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
            />
            <circle cx="12" cy="12" r="2.75" fill="none" stroke="currentColor" stroke-width="1.6" />
          </svg>
        </button>
      </div>
    </div>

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

.password-input {
  position: relative;
  width: 100%;
}

.password-input .field-input {
  width: 100%;
  padding-right: 48px;
}

.password-toggle {
  position: absolute;
  top: 50%;
  right: 5px;
  display: inline-flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  transform: translateY(-50%);
}

.password-toggle:hover {
  background: var(--code-bg);
  color: var(--ink);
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
