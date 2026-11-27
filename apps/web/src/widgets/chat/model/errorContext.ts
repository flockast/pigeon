import { inject, provide, readonly, shallowRef, type InjectionKey, type Ref } from 'vue';

/** Один текст ошибки на страницу чата: общий для поиска собеседника и отправки. */
export interface ChatErrorContext {
  error: Readonly<Ref<string>>;
  setError: (value: string) => void;
}

const chatErrorKey: InjectionKey<ChatErrorContext> = Symbol('chat-error');

export function provideChatError(): ChatErrorContext {
  const error = shallowRef('');
  const context: ChatErrorContext = {
    error: readonly(error),
    setError: (value) => {
      error.value = value;
    },
  };
  provide(chatErrorKey, context);
  return context;
}

export function useChatError(): ChatErrorContext {
  const context = inject(chatErrorKey);
  if (!context) throw new Error('useChatError требует провайдер из ChatPage');
  return context;
}
