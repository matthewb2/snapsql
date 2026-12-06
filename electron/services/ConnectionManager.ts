import { randomUUID } from 'node:crypto';
import type { DbAdapter } from '../adapters/DbAdapter.js';
import { createAdapter } from '../adapters/AdapterFactory.js';
import type { ConnectionProfile, ConnectionSummary, ConnectResult } from '../../src/shared/types/connection.js';

type ConnEntry = {
  id: string;
  profile: ConnectionProfile;
  adapter: DbAdapter;
};

export class ConnectionManager {
  private conns = new Map<string, ConnEntry>();

  async connect(profile: ConnectionProfile): Promise<ConnectResult> {
    const adapter = createAdapter(profile.engine);
    await adapter.connect(profile);
    const id = randomUUID();
    this.conns.set(id, { id, profile, adapter });
    return { connectionId: id, profile: this.toSummary(id, profile, true) };
  }

  async disconnect(connectionId: string): Promise<void> {
    const entry = this.conns.get(connectionId);
    if (!entry) return;
    this.conns.delete(connectionId);
    await entry.adapter.disconnect();
  }

  async disconnectAll(): Promise<void> {
    const ids = [...this.conns.keys()];
    await Promise.allSettled(ids.map((id) => this.disconnect(id)));
  }

  getAdapter(connectionId: string): DbAdapter {
    const entry = this.conns.get(connectionId);
    if (!entry) throw new Error(`Connection not found: ${connectionId}`);
    return entry.adapter;
  }

  getProfile(connectionId: string): ConnectionProfile {
    const entry = this.conns.get(connectionId);
    if (!entry) throw new Error(`Connection not found: ${connectionId}`);
    return entry.profile;
  }

  listConnections(): ConnectionSummary[] {
    return [...this.conns.values()].map((e) => this.toSummary(e.id, e.profile, true));
  }

  private toSummary(id: string, profile: ConnectionProfile, connected: boolean): ConnectionSummary {
    return { id, name: profile.name, engine: profile.engine, database: profile.database, host: profile.host, connected };
  }
}
