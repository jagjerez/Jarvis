import { Pool, type QueryResultRow } from "pg";

const globalForPostgres = globalThis as unknown as {
  postgresPool?: Pool;
};

export const pool =
  globalForPostgres.postgresPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/jarvis",
  });

if (process.env.NODE_ENV !== "production") {
  globalForPostgres.postgresPool = pool;
}

export async function query<T extends QueryResultRow>(sql: string, values: unknown[] = []) {
  return pool.query<T>(sql, values);
}
