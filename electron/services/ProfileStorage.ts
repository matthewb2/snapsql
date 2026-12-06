import { app } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { ConnectionProfile } from '../../src/shared/types/connection.js';

type StoreShape = {
  profiles: ConnectionProfile[];
  recentQueries: Record<string, string[]>; // profileId -> queries
};

const EMPTY: StoreShape = { profiles: [], recentQueries: {} };

export class ProfileStorage {
  private filePath: string;

  constructor() {
    this.filePath = path.join(app.getPath('userData'), 'snapsql-profiles.json');
  }

  private async read(): Promise<StoreShape> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      return {
        profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
        recentQueries: parsed.recentQueries && typeof parsed.recentQueries === 'object' ? parsed.recentQueries as Record<string, string[]> : {},
      };
    } catch {
      return { ...EMPTY };
    }
  }

  private async write(data: StoreShape): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  async listProfiles(): Promise<ConnectionProfile[]> {
    const data = await this.read();
    return data.profiles;
  }

  async saveProfile(profile: ConnectionProfile): Promise<ConnectionProfile[]> {
    const data = await this.read();
    const next: ConnectionProfile = { ...profile, id: profile.id || randomUUID() };
    const idx = data.profiles.findIndex((p) => p.id === next.id);
    if (idx >= 0) data.profiles[idx] = next;
    else data.profiles.push(next);
    await this.write(data);
    return data.profiles;
  }

  async deleteProfile(profileId: string): Promise<ConnectionProfile[]> {
    const data = await this.read();
    data.profiles = data.profiles.filter((p) => p.id !== profileId);
    delete data.recentQueries[profileId];
    await this.write(data);
    return data.profiles;
  }

  async getProfile(profileId: string): Promise<ConnectionProfile | undefined> {
    const data = await this.read();
    return data.profiles.find((p) => p.id === profileId);
  }

  async addRecentQuery(profileId: string, sql: string): Promise<void> {
    const trimmed = sql.trim();
    if (!trimmed) return;
    const data = await this.read();
    const list = data.recentQueries[profileId] ?? [];
    const next = [trimmed, ...list.filter((q) => q !== trimmed)].slice(0, 30);
    data.recentQueries[profileId] = next;
    await this.write(data);
  }
}
