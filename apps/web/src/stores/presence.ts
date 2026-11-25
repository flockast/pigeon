import { shallowRef } from 'vue';
import { defineStore } from 'pinia';
import type { PresenceStatus } from '@pigeon/shared';

export interface PresenceState {
  status: PresenceStatus;
  lastSeenAt: string;
}

export const usePresenceStore = defineStore('presence', () => {
  const states = shallowRef<Record<string, PresenceState>>({});

  function set(userId: string, status: PresenceStatus, lastSeenAt: string): void {
    states.value = { ...states.value, [userId]: { status, lastSeenAt } };
  }

  function get(userId: string): PresenceState | undefined {
    return states.value[userId];
  }

  return { states, set, get };
});
