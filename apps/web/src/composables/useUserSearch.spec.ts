import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import type { PublicUserDto } from '@pigeon/shared';
import { useUserSearch } from './useUserSearch';

const alice: PublicUserDto = { id: '1', username: 'alice' };
const bob: PublicUserDto = { id: '2', username: 'bob' };

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 5));
}

describe('useUserSearch', () => {
  it('ищет по очищенному запросу после дебаунса', async () => {
    const query = ref('  bob  ');
    const search = vi.fn().mockResolvedValue([bob]);

    const state = useUserSearch(query, search, 0);
    await flush();

    expect(search).toHaveBeenCalledWith('bob', expect.any(AbortSignal));
    expect(state.results.value).toEqual([bob]);
    expect(state.pending.value).toBe(false);
  });

  it('отменяет предыдущий запрос и игнорирует его результат', async () => {
    const signals: AbortSignal[] = [];
    const resolvers: ((value: PublicUserDto[]) => void)[] = [];
    const query = ref('');
    const search = vi.fn((_prefix: string, signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<PublicUserDto[]>((resolve) => {
        resolvers.push(resolve);
      });
    });

    const state = useUserSearch(query, search, 0);
    await flush();

    query.value = 'bob';
    await nextTick();
    expect(signals[0]?.aborted).toBe(true);

    resolvers[0]?.([alice]);
    await flush();
    expect(state.results.value).toEqual([]);

    resolvers[1]?.([bob]);
    await flush();
    expect(state.results.value).toEqual([bob]);
  });

  it('показывает ошибку поиска', async () => {
    const search = vi.fn().mockRejectedValue(new Error('Сеть недоступна'));

    const state = useUserSearch(ref(''), search, 0);
    await flush();

    expect(state.error.value).toBe('Сеть недоступна');
    expect(state.pending.value).toBe(false);
  });
});
