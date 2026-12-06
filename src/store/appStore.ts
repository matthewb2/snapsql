import type { ConnectionProfile, ConnectionSummary } from '../shared/types/connection.js';
import type { SchemaInfo, TableInfo, TableMetadata } from '../shared/types/metadata.js';
import type { CellValue, QueryResult } from '../shared/types/query.js';

export type RowKey = string; // stable key: JSON of PK values or __row_<index>

export interface PendingInsert {
  tempId: string;
  values: Record<string, CellValue>;
}

export interface AppState {
  profiles: ConnectionProfile[];
  connections: ConnectionSummary[];
  activeConnectionId: string | null;
  schemas: SchemaInfo[];
  selectedSchema: string | null;
  tables: TableInfo[];
  selectedTable: string | null;
  tableMeta: TableMetadata | null;
  queryText: string;
  result: QueryResult | null;
  resultSchema: string | null;
  resultTable: string | null;
  // editing state for current result
  dirtyEdits: Record<string, Record<string, CellValue>>; // rowKey -> col -> value
  pendingInserts: PendingInsert[];
  pendingDeletes: Set<RowKey>;
  originalRows: Record<RowKey, Record<string, CellValue>>;
  busy: boolean;
  status: string;
  error: string | null;
}

type Listener = (state: AppState) => void;

function initialState(): AppState {
  return {
    profiles: [],
    connections: [],
    activeConnectionId: null,
    schemas: [],
    selectedSchema: null,
    tables: [],
    selectedTable: null,
    tableMeta: null,
    queryText: 'SELECT 1;',
    result: null,
    resultSchema: null,
    resultTable: null,
    dirtyEdits: {},
    pendingInserts: [],
    pendingDeletes: new Set(),
    originalRows: {},
    busy: false,
    status: '준비됨',
    error: null,
  };
}

class Store {
  private state: AppState = initialState();
  private listeners = new Set<Listener>();

  get(): AppState { return this.state; }

  set(patch: Partial<AppState>): void {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  update(fn: (s: AppState) => Partial<AppState>): void {
    this.set(fn(this.state));
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  resetEdits(): void {
    this.set({ dirtyEdits: {}, pendingInserts: [], pendingDeletes: new Set<RowKey>() });
  }
}

export const store = new Store();

export function rowKeyFor(row: Record<string, CellValue>, meta: TableMetadata | null, index: number): RowKey {
  if (meta && meta.primaryKey.length > 0) {
    const obj: Record<string, CellValue> = {};
    for (const pk of meta.primaryKey) obj[pk] = row[pk] ?? null;
    return 'pk:' + JSON.stringify(obj);
  }
  return `row:${index}`;
}

export function hasPendingChanges(s: AppState): boolean {
  return Object.keys(s.dirtyEdits).length > 0 || s.pendingInserts.length > 0 || s.pendingDeletes.size > 0;
}
