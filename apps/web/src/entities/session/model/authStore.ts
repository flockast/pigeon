import { computed, shallowRef, watch } from 'vue';
import { defineStore } from 'pinia';
import type { AuthResponseDto, PublicUserDto } from '@pigeon/shared';
import { authApi } from '../api/authApi';
import type { Credentials } from './types';
import { apiToken } from '@shared/api/http';

export const useAuthStore = defineStore('auth', () => {
  const accessToken = shallowRef<string | null>(null);
  const user = shallowRef<PublicUserDto | null>(null);
  const loading = shallowRef(false);
  const isAuthenticated = computed(() => accessToken.value !== null && user.value !== null);

  function setSession(session: AuthResponseDto): void {
    accessToken.value = session.accessToken;
    user.value = session.user;
    apiToken.current = session.accessToken;
  }

  function clear(): void {
    accessToken.value = null;
    user.value = null;
    apiToken.current = null;
  }

  async function login(credentials: Credentials): Promise<void> {
    loading.value = true;
    try {
      setSession(await authApi.login(credentials));
    } finally {
      loading.value = false;
    }
  }

  async function register(credentials: Credentials): Promise<void> {
    loading.value = true;
    try {
      setSession(await authApi.register(credentials));
    } finally {
      loading.value = false;
    }
  }

  // Router-guard, onMounted и 401-перехватчик могут просить restore одновременно.
  let restorePromise: Promise<boolean> | null = null;

  async function restore(): Promise<boolean> {
    if (restorePromise) return restorePromise;

    restorePromise = (async () => {
      try {
        setSession(await authApi.refresh());
        return true;
      } catch {
        clear();
        return false;
      }
    })();

    try {
      return await restorePromise;
    } finally {
      restorePromise = null;
    }
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout();
    } finally {
      clear();
    }
  }

  watch(accessToken, (value) => {
    apiToken.current = value;
  });
  apiToken.refresh = () => restore();

  return {
    accessToken,
    user,
    loading,
    isAuthenticated,
    login,
    register,
    restore,
    logout,
    clear,
  };
});
