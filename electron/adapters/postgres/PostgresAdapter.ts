import type { DbAdapter } from '../DbAdapter.js';
import type { ConnectionProfile } from '../../../src/shared/types/connection.js';
import type { ColumnInfo, SchemaInfo, TableInfo } from '../../../src/shared/types/metadata.js';
import type { CellValue, QueryResult } from '../../../src/shared/types/query.js';
import { PG_LIST_COLUMNS, PG_LIST_SCHEMAS, PG_LIST_TABLES } from './pgMetadataSql.js';

type PgPool = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: any[]; fields: any[]; rowCount: number | null; command: string }>;
  connect: () => Promise<PgClient>;
  end: () => Promise<void>;
};
type PgClient = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: any[]; fields: any[]; rowCount: number | null; command: string }>;
  release: () => void;
};

export class PostgresAdapter implements DbAdapter {
  private pool: PgPool | null = null;

  async connect(profile: ConnectionProfile): Promise<void> {
    const pg = await import('pg') as any;
    const Pool = pg.Pool ?? pg.default?.Pool;
    this.pool = new Pool({
      host: profile.host,
      port: profile.port,
      database: profile.database,
      user: profile.username,
      password: profile.password,
      max: 5,
      connectionTimeoutMillis: 10_000,
    }) as PgPool;
    // Verify connectivity early.
    await this.pool.query('SELECT 1');
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  private ensurePool(): PgPool {
    if (!this.pool) throw new Error('Not connected');
    return this.pool;
  }

  async listSchemas(): Promise<SchemaInfo[]> {
    const res = await this.ensurePool().query(PG_LIST_SCHEMAS);
    return res.rows.map((r: any) => ({ name: String(r.name) }));
  }

  async listTables(schema: string): Promise<TableInfo[]> {
    const res = await this.ensurePool().query(PG_LIST_TABLES, [schema]);
    return res.rows.map((r: any) => ({ schema: String(r.schema), name: String(r.name), type: r.type === 'view' ? 'view' : 'table' }));
  }

  async listColumns(schema: string, table: string): Promise<ColumnInfo[]> {
    const res = await this.ensurePool().query(PG_LIST_COLUMNS, [schema, table]);
    return res.rows.map((r: any) => ({
      name: String(r.name),
      dataType: String(r.dataType),
      nullable: Boolean(r.nullable),
      isPrimaryKey: Boolean(r.isPrimaryKey),
      defaultValue: r.defaultValue ?? null,
      ordinal: Number(r.ordinal),
    }));
  }

  async query(sql: string, params?: unknown[]): Promise<QueryResult> {
    const start = Date.now();
    const res = await this.ensurePool().query(sql, params);
    const durationMs = Date.now() - start;
    const columns = (res.fields ?? []).map((f: any) => ({ name: String(f.name), dataType: undefined }));
    const rows = (res.rows ?? []).map((row: any) => {
      const out: Record<string, CellValue> = {};
      for (const c of columns) out[c.name] = normalizeValue(row[c.name]);
      return out;
    });
    return {
      columns,
      rows,
      rowCount: res.rowCount ?? rows.length,
      durationMs,
      statementType: detectStatement(sql, res.command),
    };
  }

  async transaction<T>(fn: (run: (sql: string, params?: unknown[]) => Promise<QueryResult>) => Promise<T>): Promise<T> {
    const client = await this.ensurePool().connect();
    try {
      await client.query('BEGIN');
      const run = async (sql: string, params?: unknown[]): Promise<QueryResult> => {
        const start = Date.now();
        const res = await client.query(sql, params);
        const columns = (res.fields ?? []).map((f: any) => ({ name: String(f.name) }));
        const rows = (res.rows ?? []).map((row: any) => {
          const out: Record<string, CellValue> = {};
          for (const c of columns) out[c.name] = normalizeValue(row[c.name]);
          return out;
        });
        return { columns, rows, rowCount: res.rowCount ?? rows.length, durationMs: Date.now() - start, statementType: detectStatement(sql, res.command) };
      };
      const result = await fn(run);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch { /* ignore */ }
      throw err;
    } finally {
      client.release();
    }
  }
}

function normalizeValue(v: unknown): CellValue {
  if (v === null || v === undefined) return null;
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function detectStatement(sql: string, command?: string): string {
  const c = (command || sql).trim().toLowerCase();
  if (c.startsWith('select') || c.startsWith('show') || c.startsWith('describe') || c.startsWith('explain')) return 'select';
  if (c.startsWith('insert')) return 'insert';
  if (c.startsWith('update')) return 'update';
  if (c.startsWith('delete')) return 'delete';
  if (c.startsWith('create') || c.startsWith('alter') || c.startsWith('drop') || c.startsWith('truncate')) return 'ddl';
  return 'other';
}
