import type { Database } from '../src/database/database.module';

type Resolver<T> = () => T | Promise<T>;

/** Минимальная цепочка Drizzle-запроса: все методы возвращают сам объект, await отдаёт результат. */
export class QueryMock<T> implements PromiseLike<T> {
  readonly calls = new Map<string, unknown[][]>();

  constructor(private readonly resolveRows: Resolver<T>) {}

  private record(method: string, args: unknown[]): this {
    const existing = this.calls.get(method) ?? [];
    this.calls.set(method, [...existing, args]);
    return this;
  }

  from(...args: unknown[]): this {
    return this.record('from', args);
  }

  where(...args: unknown[]): this {
    return this.record('where', args);
  }

  limit(...args: unknown[]): this {
    return this.record('limit', args);
  }

  orderBy(...args: unknown[]): this {
    return this.record('orderBy', args);
  }

  groupBy(...args: unknown[]): this {
    return this.record('groupBy', args);
  }

  having(...args: unknown[]): this {
    return this.record('having', args);
  }

  innerJoin(...args: unknown[]): this {
    return this.record('innerJoin', args);
  }

  values(...args: unknown[]): this {
    return this.record('values', args);
  }

  onConflictDoUpdate(...args: unknown[]): this {
    return this.record('onConflictDoUpdate', args);
  }

  set(...args: unknown[]): this {
    return this.record('set', args);
  }

  returning(...args: unknown[]): this {
    return this.record('returning', args);
  }

  as(...args: unknown[]): this {
    return this.record('as', args);
  }

  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.resolveRows()).then(onfulfilled, onrejected);
  }
}

export interface DbMockOptions {
  select?: Array<Resolver<unknown>>;
  insert?: Array<Resolver<unknown>>;
  update?: Array<Resolver<unknown>>;
  delete?: Array<Resolver<unknown>>;
}

export interface DbMock {
  db: Database;
  queries: QueryMock<unknown>[];
  raw: {
    select: jest.Mock;
    insert: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    execute: jest.Mock;
    transaction: jest.Mock;
  };
}

function queue(resolvers: Array<Resolver<unknown>> | undefined): Resolver<unknown> {
  const copy = [...(resolvers ?? [])];
  return () => {
    const next = copy.shift();
    return next ? next() : [];
  };
}

/** Возвращает подставной db и список всех созданных запросов для проверки цепочек. */
export function createDbMock(options: DbMockOptions = {}): DbMock {
  const queries: QueryMock<unknown>[] = [];
  const nextSelect = queue(options.select);
  const nextInsert = queue(options.insert);
  const nextUpdate = queue(options.update);
  const nextDelete = queue(options.delete);

  const makeQuery = (resolver: Resolver<unknown>): QueryMock<unknown> => {
    const query = new QueryMock(resolver);
    queries.push(query);
    return query;
  };

  const raw: DbMock['raw'] = {
    select: jest.fn(() => makeQuery(nextSelect)),
    insert: jest.fn(() => makeQuery(nextInsert)),
    update: jest.fn(() => makeQuery(nextUpdate)),
    delete: jest.fn(() => makeQuery(nextDelete)),
    execute: jest.fn(async () => []),
    transaction: jest.fn(async (callback: (tx: unknown) => unknown) => callback(raw)),
  };

  return { db: raw as unknown as Database, queries, raw };
}
