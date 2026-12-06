import type { DbAdapter } from '../DbAdapter.js';
import type { ConnectionProfile } from '../../../src/shared/types/connection.js';
import type { ColumnInfo, SchemaInfo, TableInfo } from '../../../src/shared/types/metadata.js';
import type { CellValue, QueryResult } from '../../../src/shared/types/query.js';

type MysqlPool = {
  query: (sql: string, params?: unknown[]) => Promise<[any[], any[]]>;
  getConnection: () => Promise<MysqlConn>;
  end: () => Promise<void>;
};
type MysqlConn = {
  query: (sql: string, params?: unknown[]) => Promise<[any[], any[]]>;
  beginTransaction: () => Promise<void>;
  commit: () => Promise<void>;
  rollback: () => Promise<void>;
  release: () => void;
};

export class MariaDbAdapter implements DbAdapter {
  private pool: MysqlPool | null = null;

  async connect(profile: ConnectionProfile): Promise<void> {
    const mysql = await import('mysql2/promise') as any;
    const createPool = mysql.createPool ?? mysql.default?.createPool;
    this.pool = createPool({
      host: profile.host,
      port: profile.port,
      database: profile.database,
      user: profile.username,
      password: profile.password,
      connectionLimit: 5,
      connectTimeout: 10_000,
    }) as MysqlPool;
    await this.pool.query('SELECT 1');
  }

  async disconnect(): Promise<void> {
    if (this.pool) { await this.pool.end(); this.pool = null; }
  }

  private ensurePool(): MysqlPool {
    if (!this.pool) throw new Error('Not connected');
    return this.pool;
  }

  async listSchemas(): Promise<SchemaInfo[]> {
    const [rows] = await this.ensurePool().query(
      `SELECT schema_name AS name FROM information_schema.schemata
       WHERE schema_name NOT IN ('information_schema','mysql','performance_schema','sys')
       ORDER BY schema_name`);
    return (rows as any[]).map(r => ({ name: String(r.name) }));
  }

  async listTables(schema: string): Promise<TableInfo[]> {
    const [rows] = await this.ensurePool().query(
      `SELECT table_schema AS \`schema\`, table_name AS name,
              CASE WHEN table_type = 'VIEW' THEN 'view' ELSE 'table' END AS type
       FROM information_schema.tables
       WHERE table_schema = ? AND table_type IN ('BASE TABLE','VIEW')
       ORDER BY table_type, table_name`, [schema]);
    return (rows as any[]).map(r => ({ schema: String(r.schema), name: String(r.name), type: r.type === 'view' ? 'view' : 'table' }));
  }

  async listColumns(schema: string, table: string): Promise<ColumnInfo[]> {
    const [rows] = await this.ensurePool().query(
      `SELECT c.column_name AS name,
              c.data_type AS dataType,
              c.is_nullable = 'YES' AS nullable,
              c.column_key = 'PRI' AS isPrimaryKey,
              c.column_default AS defaultValue,
              c.ordinal_position AS ordinal
       FROM information_schema.columns c
       WHERE c.table_schema = ? AND c.table_name = ?
       ORDER BY c.ordinal_position`, [schema, table]);
    return (rows as any[]).map(r => ({
      name: String(r.name),
      dataType: String(r.dataType),
      nullable: Boolean(r.nullable),
      isPrimaryKey: Boolean(Number(r.isPrimaryKey) === 1 || r.isPrimaryKey === true),
      defaultValue: r.defaultValue ?? null,
      ordinal: Number(r.ordinal),
    }));
  }

  async query(sql: string, params?: unknown[]): Promise<QueryResult> {
    const start = Date.now();
    const [rows, fields] = await this.ensurePool().query(sql, params);
    const durationMs = Date.now() - start;
    const isArray = Array.isArray(rows);
    const cols = Array.isArray(fields) ? (fields as any[]).map(f => ({ name: String(f.name), dataType: undefined })) : [];
    const dataRows = isArray ? (rows as any[]) : [];
    const mapped = dataRows.map((row: any) => {
      if (typeof row !== 'object' || row === null) return { value: normalizeValue(row) } as any;
      const out: Record<string, CellValue> = {};
      // if no field metadata (e.g. INSERT), derive from row keys
      const names = cols.length ? cols.map(c => c.name) : Object.keys(row);
      for (const n of names) out[n] = normalizeValue(row[n]);
      return out;
    });
    // handle non-select results
    const header = !isArray ? (rows as any) : null;
    const rowCount = header?.affectedRows != null ? Number(header.affectedRows) : mapped.length;
    const columns = cols.length ? cols : (mapped[0] ? Object.keys(mapped[0]).map(n => ({ name: n })) : []);
    return { columns, rows: mapped, rowCount, durationMs, statementType: detectStatement(sql) };
  }

  async transaction<T>(fn: (run: (sql: string, params?: unknown[]) => Promise<QueryResult>) => Promise<T>): Promise<T> {
    const conn = await this.ensurePool().getConnection();
    try {
      await conn.beginTransaction();
      const run = async (sql: string, params?: unknown[]): Promise<QueryResult> => {
        const start = Date.now();
        const [rows, fields] = await conn.query(sql, params);
        const isArray = Array.isArray(rows);
        const cols = Array.isArray(fields) ? (fields as any[]).map(f => ({ name: String(f.name) })) : [];
        const dataRows = isArray ? (rows as any[]) : [];
        const mapped = dataRows.map((row: any) => {
          const out: Record<string, CellValue> = {};
          const names = cols.length ? cols.map(c => c.name) : Object.keys(row ?? {});
          for (const n of names) out[n] = normalizeValue(row?.[n]);
          return out;
        });
        const header = !isArray ? (rows as any) : null;
        return { columns: cols.length ? cols : (mapped[0] ? Object.keys(mapped[0]).map(n => ({ name: n })) : []), rows: mapped, rowCount: header?.affectedRows != null ? Number(header.affectedRows) : mapped.length, durationMs: Date.now() - start, statementType: detectStatement(sql) };
      };
      const result = await fn(run);
      await conn.commit();
      return result;
    } catch (err) {
      try { await conn.rollback(); } catch { /* ignore */ }
      throw err;
    } finally {
      conn.release();
    }
  }
}

function normalizeValue(v: unknown): CellValue {
  if (v === null || v === undefined) return null;
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'bigint') return v.toString();
  if (Buffer.isBuffer(v)) return v.toString('base64');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function detectStatement(sql: string): string {
  const c = sql.trim().toLowerCase();
  if (c.startsWith('select') || c.startsWith('show') || c.startsWith('describe') || c.startsWith('explain')) return 'select';
  if (c.startsWith('insert')) return 'insert';
  if (c.startsWith('update')) return 'update';
  if (c.startsWith('delete')) return 'delete';
  if (c.startsWith('create') || c.startsWith('alter') || c.startsWith('drop') || c.startsWith('truncate')) return 'ddl';
  return 'other';
}
