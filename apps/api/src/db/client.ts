import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';
import * as schema from './schema.ts';

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** O que os repositórios recebem: o banco, ou uma transação em andamento. */
export type Queryable = Database | Transaction;

export interface Connection {
  db: Database;
  migrate: () => Promise<void>;
  close: () => Promise<void>;
}

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

export async function connect(url: string): Promise<Connection> {
  return url.startsWith('pglite:')
    ? connectPglite(url.slice('pglite:'.length))
    : connectPostgres(url);
}

function connectPostgres(connectionString: string): Connection {
  const pool = new pg.Pool({ connectionString });
  const db = drizzlePg(pool, { schema });
  return {
    db,
    migrate: () => migratePg(db, { migrationsFolder }),
    close: () => pool.end(),
  };
}

/** Postgres em WebAssembly, para testes e para quem não tem Docker. Nunca em produção. */
async function connectPglite(folder: string): Promise<Connection> {
  const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('drizzle-orm/pglite'),
    import('drizzle-orm/pglite/migrator'),
  ]);
  const inMemory = folder === 'memory';
  if (!inMemory) mkdirSync(dirname(resolve(folder)), { recursive: true });
  const client = await PGlite.create(inMemory ? undefined : folder);
  const db = drizzle(client, { schema });
  return {
    db,
    migrate: () => migrate(db, { migrationsFolder }),
    close: () => client.close(),
  };
}
