<script setup lang="ts">
import { shallowRef } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import AuthForm from '../components/AuthForm.vue';
import type { Credentials } from '../api/auth';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();
const error = shallowRef('');

async function onSubmit(credentials: Credentials): Promise<void> {
  error.value = '';
  try {
    await auth.login(credentials);
    await router.push('/chat');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось войти';
  }
}
</script>

<template>
  <main class="auth-page">
    <section class="auth-card">
      <div class="auth-brand">
        <span class="auth-brand-mark" aria-hidden="true">⌁</span>
        Pigeon
      </div>
      <h1 class="auth-title">Почта, которая долетает</h1>
      <p class="auth-subtitle">Войдите, чтобы продолжить переписку.</p>

      <AuthForm mode="login" :loading="auth.loading" :error="error" @submit="onSubmit" />

      <p class="auth-switch">
        Нет аккаунта? <RouterLink to="/register">Зарегистрироваться</RouterLink>
      </p>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: var(--space-5);
  background: var(--canvas);
}

.auth-card {
  width: min(100%, 420px);
  padding: var(--space-6);
  border: 1px solid var(--line);
  border-top: 3px solid var(--accent);
  background: var(--surface);
}

.auth-brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-weight: 700;
  letter-spacing: 0.02em;
}

.auth-brand-mark {
  color: var(--accent);
  font-size: 22px;
  animation: wing 900ms ease-out 1;
}

@keyframes wing {
  from {
    transform: rotate(-25deg) translateX(-6px);
    opacity: 0;
  }
  to {
    transform: rotate(0) translateX(0);
    opacity: 1;
  }
}

.auth-title {
  margin: var(--space-5) 0 var(--space-2);
  font-size: 28px;
  line-height: 1.2;
}

.auth-subtitle {
  margin: 0 0 var(--space-5);
  color: var(--muted);
}

.auth-switch {
  margin: var(--space-5) 0 0;
  color: var(--muted);
  font-size: 13px;
}

.auth-switch a {
  color: var(--accent);
  font-weight: 600;
}
</style>
