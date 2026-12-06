import type { SnapSqlApi } from '../shared/types/ipc.js';
import type { ConnectionProfile, ConnectionSummary } from '../shared/types/connection.js';
import type { SchemaInfo, TableInfo, TableMetadata } from '../shared/types/metadata.js';
import type { QueryResult, SaveChangesRequest, SaveChangesResult } from '../shared/types/query.js';

const now = () => Date.now();

const profiles: ConnectionProfile[] = [
  { id: 'p1', name: 'Local PostgreSQL', engine: 'postgres', host: '127.0.0.1', port: 5432, database: 'shop', username: 'postgres', password: 'postgres', ssh: { enabled: false, host: '', port: 22, username: '', authType: 'password', password: '', privateKeyPath: '', passphrase: '' } },
  { id: 'p2', name: 'Staging MariaDB (SSH)', engine: 'mariadb', host: '10.0.2.15', port: 3306, database: 'analytics', username: 'admin', password: 'admin', ssh: { enabled: true, host: 'bastion.example.com', port: 22, username: 'ubuntu', authType: 'privateKey', password: '', privateKeyPath: 'C:\\Users\\me\\.ssh\\id_rsa', passphrase: '' } },
];

const connections: ConnectionSummary[] = [
  { id: 'c1', name: 'Local PostgreSQL', engine: 'postgres', database: 'shop', host: '127.0.0.1', connected: true },
];

const schemas: SchemaInfo[] = [{ name: 'public' }, { name: 'sales' }];

const tables: Record<string, TableInfo[]> = {
  public: [
    { schema: 'public', name: 'users', type: 'table' },
    { schema: 'public', name: 'orders', type: 'table' },
    { schema: 'public', name: 'products', type: 'table' },
    { schema: 'public', name: 'active_users_v', type: 'view' },
  ],
  sales: [
    { schema: 'sales', name: 'invoices', type: 'table' },
    { schema: 'sales', name: 'monthly_summary', type: 'view' },
  ],
};

const tableMeta: Record<string, TableMetadata> = {
  'public.users': {
    schema: 'public', table: 'users', primaryKey: ['id'],
    columns: [
      { name: 'id', dataType: 'integer', nullable: false, isPrimaryKey: true, defaultValue: "nextval('users_id_seq')", ordinal: 1 },
      { name: 'name', dataType: 'varchar', nullable: false, isPrimaryKey: false, defaultValue: null, ordinal: 2 },
      { name: 'email', dataType: 'varchar', nullable: false, isPrimaryKey: false, defaultValue: null, ordinal: 3 },
      { name: 'role', dataType: 'varchar', nullable: false, isPrimaryKey: false, defaultValue: "'user'", ordinal: 4 },
      { name: 'is_active', dataType: 'boolean', nullable: false, isPrimaryKey: false, defaultValue: 'true', ordinal: 5 },
      { name: 'created_at', dataType: 'timestamp', nullable: false, isPrimaryKey: false, defaultValue: 'now()', ordinal: 6 },
      { name: 'note', dataType: 'text', nullable: true, isPrimaryKey: false, defaultValue: null, ordinal: 7 },
    ],
  },
  'public.orders': {
    schema: 'public', table: 'orders', primaryKey: ['id'],
    columns: [
      { name: 'id', dataType: 'integer', nullable: false, isPrimaryKey: true, defaultValue: null, ordinal: 1 },
      { name: 'user_id', dataType: 'integer', nullable: false, isPrimaryKey: false, defaultValue: null, ordinal: 2 },
      { name: 'amount', dataType: 'numeric', nullable: false, isPrimaryKey: false, defaultValue: null, ordinal: 3 },
      { name: 'status', dataType: 'varchar', nullable: false, isPrimaryKey: false, defaultValue: "'pending'", ordinal: 4 },
      { name: 'ordered_at', dataType: 'timestamp', nullable: false, isPrimaryKey: false, defaultValue: 'now()', ordinal: 5 },
    ],
  },
  'public.products': {
    schema: 'public', table: 'products', primaryKey: ['id'],
    columns: [
      { name: 'id', dataType: 'integer', nullable: false, isPrimaryKey: true, defaultValue: null, ordinal: 1 },
      { name: 'name', dataType: 'varchar', nullable: false, isPrimaryKey: false, defaultValue: null, ordinal: 2 },
      { name: 'price', dataType: 'numeric', nullable: false, isPrimaryKey: false, defaultValue: null, ordinal: 3 },
      { name: 'stock', dataType: 'integer', nullable: false, isPrimaryKey: false, defaultValue: '0', ordinal: 4 },
    ],
  },
};

const rowsByTable: Record<string, Record<string, any>[]> = {
  'public.users': [
    { id: 1, name: '김민수', email: 'minsu@example.com', role: 'admin', is_active: true, created_at: '2026-11-01 09:12:10', note: '초기 관리자' },
    { id: 2, name: 'Lee Hana', email: 'hana@example.com', role: 'user', is_active: true, created_at: '2026-11-03 14:03:22', note: null },
    { id: 3, name: 'Park Joon', email: 'joon@example.com', role: 'user', is_active: false, created_at: '2026-11-10 08:45:00', note: '휴면 계정' },
    { id: 4, name: 'Choi Yuna', email: 'yuna@example.com', role: 'editor', is_active: true, created_at: '2026-11-15 19:30:41', note: null },
    { id: 5, name: '정서연', email: 'seoyeon@example.com', role: 'user', is_active: true, created_at: '2026-11-18 11:20:05', note: '마케팅 팀' },
    { id: 6, name: 'Oh Hyun', email: 'hyun@example.com', role: 'user', is_active: true, created_at: '2026-11-21 16:02:59', note: null },
    { id: 7, name: 'Smith Alex', email: 'alex@example.com', role: 'viewer', is_active: false, created_at: '2026-11-25 07:55:13', note: null },
    { id: 8, name: '윤지호', email: 'jiho@example.com', role: 'user', is_active: true, created_at: '2026-11-28 10:10:10', note: '신규 가입' },
  ],
  'public.orders': [
    { id: 101, user_id: 1, amount: 59000, status: 'paid', ordered_at: '2026-12-01 10:00:00' },
    { id: 102, user_id: 2, amount: 12000, status: 'pending', ordered_at: '2026-12-01 11:20:00' },
    { id: 103, user_id: 5, amount: 33000, status: 'paid', ordered_at: '2026-12-02 09:05:00' },
    { id: 104, user_id: 4, amount: 7800, status: 'cancelled', ordered_at: '2026-12-03 13:40:00' },
  ],
  'public.products': [
    { id: 1, name: 'Keyboard', price: 79000, stock: 12 },
    { id: 2, name: 'Mouse', price: 39000, stock: 34 },
    { id: 3, name: 'Monitor', price: 299000, stock: 7 },
  ],
};

function makeResult(schema: string, table: string): QueryResult {
  const meta = tableMeta[`${schema}.${table}`];
  const rows = (rowsByTable[`${schema}.${table}`] ?? []).map((r) => ({ ...r }));
  const columns = meta ? meta.columns.map((c) => ({ name: c.name, dataType: c.dataType })) : (rows[0] ? Object.keys(rows[0]).map((n) => ({ name: n })) : []);
  return { columns, rows, rowCount: rows.length, durationMs: 12, statementType: 'select' };
}

const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

export function createMockSnapSqlApi(): SnapSqlApi {
  return {
    async listProfiles() { await delay(); return profiles.map((p) => ({ ...p })); },
    async saveProfile(profile) {
      await delay();
      const next = { ...profile, id: profile.id || `p${now()}` };
      const idx = profiles.findIndex((p) => p.id === next.id);
      if (idx >= 0) profiles[idx] = next; else profiles.push(next);
      return profiles.map((p) => ({ ...p }));
    },
    async deleteProfile(profileId) {
      await delay();
      const idx = profiles.findIndex((p) => p.id === profileId);
      if (idx >= 0) profiles.splice(idx, 1);
      return profiles.map((p) => ({ ...p }));
    },
    async connect(profileId) {
      await delay(200);
      const p = profiles.find((x) => x.id === profileId) ?? profiles[0];
      const conn = { id: `c-${p.id}`, name: p.name, engine: p.engine, database: p.database, host: p.host, connected: true };
      const existing = connections.find((c) => c.id === conn.id);
      if (!existing) connections.push(conn);
      return { connectionId: conn.id, profile: conn };
    },
    async disconnect(connectionId) { await delay(); const i = connections.findIndex((c) => c.id === connectionId); if (i >= 0) connections.splice(i, 1); },
    async listConnections() { await delay(); return connections.map((c) => ({ ...c })); },
    async listSchemas() { await delay(); return schemas.map((s) => ({ ...s })); },
    async listTables(_connectionId: string, schema: string) { await delay(); return (tables[schema] ?? []).map((t) => ({ ...t })); },
    async getTableMetadata(_connectionId: string, schema: string, table: string) {
      await delay();
      const meta = tableMeta[`${schema}.${table}`];
      if (meta) return JSON.parse(JSON.stringify(meta));
      // generic fallback
      const res = makeResult(schema, table);
      return {
        schema, table, primaryKey: [],
        columns: res.columns.map((c, i) => ({ name: c.name, dataType: c.dataType ?? 'text', nullable: true, isPrimaryKey: false, defaultValue: null, ordinal: i + 1 })),
      } as TableMetadata;
    },
    async runQuery(_connectionId: string, sql: string) {
      await delay(180);
      const m = sql.match(/from\s+["`]?([\w]+)["`]?\.["`]?([\w]+)["`]?/i) || sql.match(/from\s+["`]?([\w]+)["`]?/i);
      if (m) {
        const schema = m[2] ? m[1] : 'public';
        const table = m[2] ? m[2] : m[1];
        return makeResult(schema, table);
      }
      return { columns: [{ name: 'result' }], rows: [{ result: 1 }], rowCount: 1, durationMs: 3, statementType: 'select' } as QueryResult;
    },
    async previewTable(_connectionId: string, schema: string, table: string) { await delay(150); return makeResult(schema, table); },
    async saveChanges(_req: SaveChangesRequest): Promise<SaveChangesResult> {
      await delay(200);
      return { updated: _req.updates.length, inserted: _req.inserts.length, deleted: _req.deletes.length };
    },
  };
}
