<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { AuthForm } from '@features/auth/login';
import { useRegister } from '@features/auth/register';

const { loading, error, submit } = useRegister();
</script>

<template>
  <main class="auth-page">
    <section class="auth-card">
      <div class="auth-brand">
        <span class="auth-brand-mark" aria-hidden="true">⌁</span>
        Pigeon
      </div>
      <h1 class="auth-title">Новая почтовая станция</h1>
      <p class="auth-subtitle">Одно имя — и можно отправлять первые сообщения.</p>

      <AuthForm mode="register" :loading="loading" :error="error" @submit="submit" />

      <p class="auth-switch">
        Уже есть аккаунт? <RouterLink to="/login">Войти</RouterLink>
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
  border-top: 2px solid var(--line);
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
  color: var(--ink);
  font-size: 22px;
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
