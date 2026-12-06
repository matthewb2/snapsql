import type { DbAdapter } from '../DbAdapter.js';
import type { ConnectionProfile } from '../../../src/shared/types/connection.js';
import type { ColumnInfo, SchemaInfo, TableInfo } from '../../../src/shared/types/metadata.js';
import type { CellValue, QueryResult } from '../../../src/shared/types/query.js';

/**
 * H2 adapter.
 *
 * Supports H2 in PostgreSQL server mode (recommended for SnapSQL):
 *   java -cp h2*.jar org.h2.tools.Server -pg -pgPort 5435
 * Then connect with engine=h2, host/port pointing to that server.
 *
 * Embedded/file-only JDBC mode is not supported from Node directly.
 */
export class H2Adapter implements DbAdapter {
  private pool: any = null;

  async connect(profile: ConnectionProfile): Promise<void> {
    if (!profile.host || !profile.port) {
      throw new Error('H2 연결은 PostgreSQL 서버 모드(pg protocol)로 접속해 주세요. host/port를 설정하고 H2를 -pg 옵션으로 실행해야 합니다.');
    }
    const pg = await import('pg') as any;
    const Pool = pg.Pool ?? pg.default?.Pool;
    this.pool = new Pool({
      host: profile.host,
      port: profile.port,
      database: profile.database || 'test',
      user: profile.username || 'sa',
      password: profile.password || '',
      max: 3,
      connectionTimeoutMillis: 10_000,
    });
    await this.pool.query('SELECT 1');
  }

  async disconnect(): Promise<void> {
    if (this.pool) { await this.pool.end(); this.pool = null; }
  }

  private ensurePool(): any {
    if (!this.pool) throw new Error('Not connected');
    return this.pool;
  }

  async listSchemas(): Promise<SchemaInfo[]> {
    const res = await this.ensurePool().query(
      `SELECT SCHEMA_NAME AS name FROM INFORMATION_SCHEMA.SCHEMATA ORDER BY SCHEMA_NAME`);
    return res.rows.map((r: any) => ({ name: String(r.name) }));
  }

  async listTables(schema: string): Promise<TableInfo[]> {
    const res = await this.ensurePool().query(
      `SELECT TABLE_SCHEMA AS schema, TABLE_NAME AS name,
              CASE WHEN TABLE_TYPE = 'VIEW' THEN 'view' ELSE 'table' END AS type
       FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = $1
       ORDER BY TABLE_TYPE, TABLE_NAME`, [schema]);
    return res.rows.map((r: any) => ({ schema: String(r.schema), name: String(r.name), type: r.type === 'view' ? 'view' : 'table' }));
  }

  async listColumns(schema: string, table: string): Promise<ColumnInfo[]> {
    const res = await this.ensurePool().query(
      `SELECT c.COLUMN_NAME AS name,
              c.DATA_TYPE AS "dataType",
              c.IS_NULLABLE = 'YES' AS nullable,
              CASE WHEN pk.COLUMN_NAME IS NOT NULL THEN true ELSE false END AS "isPrimaryKey",
              c.COLUMN_DEFAULT AS "defaultValue",
              c.ORDINAL_POSITION AS ordinal
       FROM INFORMATION_SCHEMA.COLUMNS c
       LEFT JOIN INFORMATION_SCHEMA.CONSTRAINTS cons
         ON cons.TABLE_SCHEMA = c.TABLE_SCHEMA AND cons.TABLE_NAME = c.TABLE_NAME AND cons.CONSTRAINT_TYPE = 'PRIMARY KEY'
       LEFT JOIN INFORMATION_SCHEMA.INDEXES pk
         ON pk.TABLE_SCHEMA = c.TABLE_SCHEMA AND pk.TABLE_NAME = c.TABLE_NAME AND pk.COLUMN_NAME = c.COLUMN_NAME AND pk.PRIMARY_KEY = TRUE
       WHERE c.TABLE_SCHEMA = $1 AND c.TABLE_NAME = $2
       ORDER BY c.ORDINAL_POSITION`, [schema, table]);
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
    const columns = (res.fields ?? []).map((f: any) => ({ name: String(f.name) }));
    const rows = (res.rows ?? []).map((row: any) => {
      const out: Record<string, CellValue> = {};
      for (const c of columns) out[c.name] = normalizeValue(row[c.name]);
      return out;
    });
    return { columns, rows, rowCount: res.rowCount ?? rows.length, durationMs, statementType: detectStatement(sql, res.command) };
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
