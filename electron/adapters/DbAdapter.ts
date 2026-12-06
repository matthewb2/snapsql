import type { ConnectionProfile } from '../../src/shared/types/connection.js';
import type { ColumnInfo, SchemaInfo, TableInfo } from '../../src/shared/types/metadata.js';
import type { QueryResult } from '../../src/shared/types/query.js';

export interface DbAdapter {
  connect(profile: ConnectionProfile): Promise<void>;
  disconnect(): Promise<void>;
  listSchemas(): Promise<SchemaInfo[]>;
  listTables(schema: string): Promise<TableInfo[]>;
  listColumns(schema: string, table: string): Promise<ColumnInfo[]>;
  query(sql: string, params?: unknown[]): Promise<QueryResult>;
  /** Run multiple statements in a transaction. */
  transaction<T>(fn: (run: (sql: string, params?: unknown[]) => Promise<QueryResult>) => Promise<T>): Promise<T>;
}
