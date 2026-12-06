import type { ConnectionManager } from './ConnectionManager.js';
import type { MetadataCache } from './MetadataCache.js';
import type { QueryResult, SaveChangesRequest, SaveChangesResult, CellValue } from '../../src/shared/types/query.js';
import type { TableMetadata } from '../../src/shared/types/metadata.js';
import { DEFAULT_QUERY_LIMIT, MAX_QUERY_LIMIT, QUERY_TIMEOUT_MS } from '../../src/shared/constants/limits.js';

export class QueryExecutor {
  constructor(
    private readonly conns: ConnectionManager,
    private readonly cache: MetadataCache,
  ) {}

  async runQuery(connectionId: string, sql: string): Promise<QueryResult> {
    const adapter = this.conns.getAdapter(connectionId);
    // Basic timeout guard: race the query. (Does not cancel on server for all drivers, but prevents UI hang.)
    return await withTimeout(adapter.query(sql), QUERY_TIMEOUT_MS, 'Query timed out');
  }

  async previewTable(connectionId: string, schema: string, table: string, limit: number, offset: number): Promise<QueryResult> {
    const adapter = this.conns.getAdapter(connectionId);
    const profile = this.conns.getProfile(connectionId);
    const lim = Math.max(1, Math.min(limit || DEFAULT_QUERY_LIMIT, MAX_QUERY_LIMIT));
    const off = Math.max(0, offset || 0);
    const qualified = quoteQualified(profile.engine, schema, table);
    const sql = `SELECT * FROM ${qualified} LIMIT ${lim} OFFSET ${off}`;
    return await adapter.query(sql);
  }

  async getTableMetadata(connectionId: string, schema: string, table: string): Promise<TableMetadata> {
    const cached = this.cache.getTableMeta(connectionId, schema, table);
    if (cached) return cached;
    const adapter = this.conns.getAdapter(connectionId);
    const columns = await adapter.listColumns(schema, table);
    const primaryKey = columns.filter((c) => c.isPrimaryKey).map((c) => c.name);
    const meta: TableMetadata = { schema, table, columns, primaryKey };
    this.cache.setTableMeta(connectionId, meta);
    return meta;
  }

  async saveChanges(req: SaveChangesRequest): Promise<SaveChangesResult> {
    const adapter = this.conns.getAdapter(connectionId);
    const profile = this.conns.getProfile(connectionId);
    const engine = profile.engine;
    const qualified = quoteQualified(engine, req.schema, req.table);
    const pk = req.primaryKey;
    if ((req.updates.length > 0 || req.deletes.length > 0) && pk.length === 0) {
      throw new Error('이 테이블에는 기본 키(PK)가 없어 행 수정/삭제를 안전하게 반영할 수 없습니다.');
    }

    return await adapter.transaction(async (run) => {
      let updated = 0;
      let inserted = 0;
      let deleted = 0;

      for (const del of req.deletes) {
        const where = buildWhere(engine, pk, del.key);
        const sql = `DELETE FROM ${qualified} WHERE ${where.sql}`;
        const res = await run(sql, where.params);
        deleted += Math.max(1, res.rowCount || 0);
      }

      for (const ins of req.inserts) {
        const cols = Object.keys(ins.values);
        if (cols.length === 0) continue;
        const colSql = cols.map((c) => quoteIdent(engine, c)).join(', ');
        const placeholders = cols.map((_, i) => placeholder(engine, i + 1)).join(', ');
        const params = cols.map((c) => toDbValue(ins.values[c]));
        const sql = `INSERT INTO ${qualified} (${colSql}) VALUES (${placeholders})`;
        await run(sql, params);
        inserted += 1;
      }

      for (const upd of req.updates) {
        const cols = Object.keys(upd.values);
        if (cols.length === 0) continue;
        const setParts = cols.map((c, i) => `${quoteIdent(engine, c)} = ${placeholder(engine, i + 1)}`);
        const setParams = cols.map((c) => toDbValue(upd.values[c]));
        const where = buildWhere(engine, pk, upd.key, setParams.length);
        const sql = `UPDATE ${qualified} SET ${setParts.join(', ')} WHERE ${where.sql}`;
        const params = [...setParams, ...where.params];
        const res = await run(sql, params);
        updated += Math.max(1, res.rowCount || 0);
      }

      return { updated, inserted, deleted };
    });
  }
}

function quoteIdent(engine: string, ident: string): string {
  if (engine === 'mariadb') return '`' + ident.replace(/`/g, '``') + '`';
  return '"' + ident.replace(/"/g, '""') + '"';
}

function quoteQualified(engine: string, schema: string, table: string): string {
  if (!schema) return quoteIdent(engine, table);
  return `${quoteIdent(engine, schema)}.${quoteIdent(engine, table)}`;
}

function placeholder(engine: string, index: number): string {
  if (engine === 'mariadb') return '?';
  return `$${index}`;
}

function buildWhere(engine: string, pk: string[], key: Record<string, CellValue>, offset = 0): { sql: string; params: unknown[] } {
  const parts: string[] = [];
  const params: unknown[] = [];
  let idx = offset + 1;
  for (const col of pk) {
    const value = key[col];
    if (value === null || value === undefined) {
      parts.push(`${quoteIdent(engine, col)} IS NULL`);
    } else {
      parts.push(`${quoteIdent(engine, col)} = ${placeholder(engine, idx++)}`);
      params.push(toDbValue(value));
    }
  }
  return { sql: parts.join(' AND '), params };
}

function toDbValue(v: CellValue): unknown {
  // Keep as-is; objects were normalized to JSON strings earlier.
  return v;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(message)), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}
