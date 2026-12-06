export type CellValue = string | number | boolean | null;

export interface QueryColumn {
  name: string;
  dataType?: string;
}

export interface QueryResult {
  columns: QueryColumn[];
  rows: Record<string, CellValue>[];
  rowCount: number;
  durationMs: number;
  /** Statement type hint for UI (select/insert/update/delete/ddl/other). */
  statementType: string;
}

export interface QueryError {
  message: string;
  code?: string;
}

export interface RowChange {
  key: Record<string, CellValue>;
  values: Record<string, CellValue>;
}

export interface RowInsert {
  values: Record<string, CellValue>;
}

export interface RowDelete {
  key: Record<string, CellValue>;
}

export interface SaveChangesRequest {
  connectionId: string;
  schema: string;
  table: string;
  primaryKey: string[];
  updates: RowChange[];
  inserts: RowInsert[];
  deletes: RowDelete[];
}

export interface SaveChangesResult {
  updated: number;
  inserted: number;
  deleted: number;
}
