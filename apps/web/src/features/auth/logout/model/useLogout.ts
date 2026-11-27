import { useRouter } from 'vue-router';
import { useAuthStore } from '@entities/session';
import { useSocket } from '@entities/socket';

/** Выход: сначала снимаем сокет, затем чистим сессию и уходим на /login. */
export function useLogout() {
  const auth = useAuthStore();
  const router = useRouter();
  const socket = useSocket();

  async function logout(): Promise<void> {
    socket.disconnect();
    await auth.logout();
    await router.replace('/login');
  }

  return { logout };
}
