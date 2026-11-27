import { onBeforeUnmount, watch } from 'vue';
import { useAuthStore } from '@entities/session';
import { useSocket } from '@entities/socket';

/**
 * Жизненный цикл сокета привязан к access-token: подключение, отключение
 * и повторное подключение после истёкшего JWT. Монтируется один раз в app.
 */
export function useSocketSession(): void {
  const auth = useAuthStore();
  const socket = useSocket();

  watch(
    () => auth.accessToken,
    (token) => {
      if (token) socket.connect(token);
      else socket.disconnect();
    },
    { immediate: true },
  );

  const unsubscribe = socket.subscribe({
    onConnectError: (error) => {
      if (error.message !== 'Unauthorized') return;
      void auth.restore().then((ok) => {
        if (ok && auth.accessToken) socket.connect(auth.accessToken);
      });
    },
  });

  onBeforeUnmount(unsubscribe);
}
