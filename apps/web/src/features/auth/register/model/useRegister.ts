import { computed, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore, type Credentials } from '@entities/session';

/** Регистрация: та же форма, отдельный экшен и текст ошибки. */
export function useRegister() {
  const auth = useAuthStore();
  const router = useRouter();
  const error = shallowRef('');

  async function submit(credentials: Credentials): Promise<void> {
    error.value = '';
    try {
      await auth.register(credentials);
      await router.push('/chat');
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Не удалось зарегистрироваться';
    }
  }

  return { loading: computed(() => auth.loading), error, submit };
}
