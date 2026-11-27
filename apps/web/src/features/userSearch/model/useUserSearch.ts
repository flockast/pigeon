import { shallowRef, watch, type Ref } from 'vue';
import type { PublicUserDto } from '@pigeon/shared';

export type UserSearch = (prefix: string, signal: AbortSignal) => Promise<PublicUserDto[]>;

/** Жизненный цикл поиска пользователей: дебаунс, отмена прошлого запроса, pending и ошибка. */
export function useUserSearch(query: Readonly<Ref<string>>, search: UserSearch, delay = 180) {
  const results = shallowRef<readonly PublicUserDto[]>([]);
  const pending = shallowRef(false);
  const error = shallowRef('');

  watch(
    query,
    async (value, _previous, onCleanup) => {
      const controller = new AbortController();
      let current = true;

      const timer = setTimeout(async () => {
        try {
          const found = await search(value.trim(), controller.signal);
          if (current) results.value = found;
        } catch (cause) {
          if (current) error.value = cause instanceof Error ? cause.message : 'Поиск недоступен';
        } finally {
          if (current) pending.value = false;
        }
      }, delay);

      onCleanup(() => {
        current = false;
        controller.abort();
        clearTimeout(timer);
      });

      pending.value = true;
      error.value = '';
    },
    { immediate: true },
  );

  return { results, pending, error };
}
