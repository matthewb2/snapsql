import type { ConnectionProfile, ConnectionSummary, ConnectResult } from './connection.js';
import type { SchemaInfo, TableInfo, TableMetadata } from './metadata.js';
import type { QueryResult, SaveChangesRequest, SaveChangesResult } from './query.js';

export interface SnapSqlApi {
  listProfiles(): Promise<ConnectionProfile[]>;
  saveProfile(profile: ConnectionProfile): Promise<ConnectionProfile[]>;
  deleteProfile(profileId: string): Promise<ConnectionProfile[]>;
  connect(profileId: string): Promise<ConnectResult>;
  disconnect(connectionId: string): Promise<void>;
  listConnections(): Promise<ConnectionSummary[]>;
  listSchemas(connectionId: string): Promise<SchemaInfo[]>;
  listTables(connectionId: string, schema: string): Promise<TableInfo[]>;
  getTableMetadata(connectionId: string, schema: string, table: string): Promise<TableMetadata>;
  runQuery(connectionId: string, sql: string): Promise<QueryResult>;
  previewTable(connectionId: string, schema: string, table: string, limit: number, offset: number): Promise<QueryResult>;
  saveChanges(request: SaveChangesRequest): Promise<SaveChangesResult>;
}

export const IPC = {
  listProfiles: 'db:listProfiles',
  saveProfile: 'db:saveProfile',
  deleteProfile: 'db:deleteProfile',
  connect: 'db:connect',
  disconnect: 'db:disconnect',
  listConnections: 'db:listConnections',
  listSchemas: 'db:listSchemas',
  listTables: 'db:listTables',
  getTableMetadata: 'db:getTableMetadata',
  runQuery: 'db:runQuery',
  previewTable: 'db:previewTable',
  saveChanges: 'db:saveChanges',
} as const;

export type IpcChannel = (typeof IPC)[keyof typeof IPC];
