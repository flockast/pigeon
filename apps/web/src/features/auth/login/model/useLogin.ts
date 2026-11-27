import { computed, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore, type Credentials } from '@entities/session';

/** Вход: вызывает entity-экшен и уводит в чат после успеха. */
export function useLogin() {
  const auth = useAuthStore();
  const router = useRouter();
  const error = shallowRef('');

  async function submit(credentials: Credentials): Promise<void> {
    error.value = '';
    try {
      await auth.login(credentials);
      await router.push('/chat');
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Не удалось войти';
    }
  }

  return { loading: computed(() => auth.loading), error, submit };
}
