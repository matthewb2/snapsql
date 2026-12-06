import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../src/shared/types/ipc.js';
import type { SnapSqlApi } from '../src/shared/types/ipc.js';
import type { ConnectionProfile } from '../src/shared/types/connection.js';
import type { SaveChangesRequest } from '../src/shared/types/query.js';

const api: SnapSqlApi = {
  listProfiles: () => ipcRenderer.invoke(IPC.listProfiles),
  saveProfile: (profile: ConnectionProfile) => ipcRenderer.invoke(IPC.saveProfile, profile),
  deleteProfile: (profileId: string) => ipcRenderer.invoke(IPC.deleteProfile, profileId),
  connect: (profileId: string) => ipcRenderer.invoke(IPC.connect, profileId),
  disconnect: (connectionId: string) => ipcRenderer.invoke(IPC.disconnect, connectionId),
  listConnections: () => ipcRenderer.invoke(IPC.listConnections),
  listSchemas: (connectionId: string) => ipcRenderer.invoke(IPC.listSchemas, connectionId),
  listTables: (connectionId: string, schema: string) => ipcRenderer.invoke(IPC.listTables, connectionId, schema),
  getTableMetadata: (connectionId: string, schema: string, table: string) => ipcRenderer.invoke(IPC.getTableMetadata, connectionId, schema, table),
  runQuery: (connectionId: string, sql: string) => ipcRenderer.invoke(IPC.runQuery, connectionId, sql),
  previewTable: (connectionId: string, schema: string, table: string, limit: number, offset: number) =>
    ipcRenderer.invoke(IPC.previewTable, connectionId, schema, table, limit, offset),
  saveChanges: (request: SaveChangesRequest) => ipcRenderer.invoke(IPC.saveChanges, request),
};

contextBridge.exposeInMainWorld('snapSql', api);
