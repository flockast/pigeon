import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@entities/session';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/chat',
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@pages/auth/LoginPage.vue'),
    meta: { public: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@pages/auth/RegisterPage.vue'),
    meta: { public: true },
  },
  {
    path: '/chat/:chatId?',
    name: 'chat',
    component: () => import('@pages/chat/ChatPage.vue'),
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (!to.meta.public && !auth.isAuthenticated) await auth.restore();

  if (!to.meta.public && !auth.isAuthenticated) return { name: 'login' };
  if (to.meta.public && auth.isAuthenticated) return { name: 'chat' };
  return true;
});

export default router;
