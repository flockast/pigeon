import { z } from 'zod';

function emptyAsUndefined<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((value) => (value === '' ? undefined : value), schema.optional());
}

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL обязателен'),
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET слишком короткий'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET слишком короткий'),
  JWT_ACCESS_TTL: z.string().min(1).default('15m'),
  JWT_REFRESH_TTL: z.string().min(1).default('7d'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5174'),
  // Web Push выключается, если ключи не заданы: остальные уведомления продолжают работать.
  // Пустая строка из docker-compose приравнивается к отсутствию ключа.
  VAPID_PUBLIC_KEY: emptyAsUndefined(z.string().min(1)),
  VAPID_PRIVATE_KEY: emptyAsUndefined(z.string().min(1)),
  VAPID_SUBJECT: emptyAsUndefined(z.string().min(3)),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Невалидные переменные окружения: ${issues}`);
  }
  return result.data;
}
