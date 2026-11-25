/** Подставной токен БД для unit-тестов: не поднимает postgres-js. */
export const DATABASE = Symbol('DATABASE');

export type Database = unknown;
