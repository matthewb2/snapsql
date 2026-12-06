import { ipcMain } from 'electron';
import { IPC } from '../../src/shared/types/ipc.js';
import type { SaveChangesRequest } from '../../src/shared/types/query.js';
import type { ConnectionProfile } from '../../src/shared/types/connection.js';
import { ProfileStorage } from '../services/ProfileStorage.js';
import { ConnectionManager } from '../services/ConnectionManager.js';
import { MetadataCache } from '../services/MetadataCache.js';
import { QueryExecutor } from '../services/QueryExecutor.js';

export function registerDbIpc(deps: {
  storage: ProfileStorage;
  conns: ConnectionManager;
  cache: MetadataCache;
  executor: QueryExecutor;
}) {
  const { storage, conns, cache, executor } = deps;

  ipcMain.handle(IPC.listProfiles, async () => storage.listProfiles());
  ipcMain.handle(IPC.saveProfile, async (_e, profile: ConnectionProfile) => storage.saveProfile(profile));
  ipcMain.handle(IPC.deleteProfile, async (_e, profileId: string) => storage.deleteProfile(profileId));

  ipcMain.handle(IPC.connect, async (_e, profileId: string) => {
    const profile = await storage.getProfile(profileId);
    if (!profile) throw new Error('저장된 접속 프로필을 찾을 수 없습니다.');
    return await conns.connect(profile);
  });

  ipcMain.handle(IPC.disconnect, async (_e, connectionId: string) => {
    await conns.disconnect(connectionId);
    cache.clearConnection(connectionId);
  });

  ipcMain.handle(IPC.listConnections, async () => conns.listConnections());

  ipcMain.handle(IPC.listSchemas, async (_e, connectionId: string) => {
    const cached = cache.getSchemas(connectionId);
    if (cached) return cached;
    const adapter = conns.getAdapter(connectionId);
    const schemas = await adapter.listSchemas();
    cache.setSchemas(connectionId, schemas);
    return schemas;
  });

  ipcMain.handle(IPC.listTables, async (_e, connectionId: string, schema: string) => {
    const cached = cache.getTables(connectionId, schema);
    if (cached) return cached;
    const adapter = conns.getAdapter(connectionId);
    const tables = await adapter.listTables(schema);
    cache.setTables(connectionId, schema, tables);
    return tables;
  });

  ipcMain.handle(IPC.getTableMetadata, async (_e, connectionId: string, schema: string, table: string) => {
    return await executor.getTableMetadata(connectionId, schema, table);
  });

  ipcMain.handle(IPC.runQuery, async (_e, connectionId: string, sql: string) => {
    const result = await executor.runQuery(connectionId, sql);
    // best-effort recent query tracking
    try {
      const profile = conns.getProfile(connectionId);
      await storage.addRecentQuery(profile.id, sql);
    } catch { /* ignore */ }
    return result;
  });

  ipcMain.handle(IPC.previewTable, async (_e, connectionId: string, schema: string, table: string, limit: number, offset: number) => {
    return await executor.previewTable(connectionId, schema, table, limit, offset);
  });

  ipcMain.handle(IPC.saveChanges, async (_e, request: SaveChangesRequest) => {
    return await executor.saveChanges(request);
  });
}
