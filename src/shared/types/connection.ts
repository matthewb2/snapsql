export type DbEngine = 'postgres' | 'mariadb' | 'h2';

export interface SshConfig {
  enabled: boolean;
  host: string;
  port: number;
  username: string;
  authType: 'password' | 'privateKey';
  password?: string;
  privateKeyPath?: string;
  passphrase?: string;
}

export interface ConnectionProfile {
  id: string;
  name: string;
  engine: DbEngine;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  /** Optional for H2 file/embedded modes. */
  filePath?: string;
  /** Optional SSH tunnel settings for remote connections. */
  ssh?: SshConfig;
}

export interface ConnectionSummary {
  id: string;
  name: string;
  engine: DbEngine;
  database: string;
  host: string;
  connected: boolean;
}

export interface ConnectResult {
  connectionId: string;
  profile: ConnectionSummary;
}
