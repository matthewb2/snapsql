import type { DbAdapter } from './DbAdapter.js';
import type { DbEngine } from '../../src/shared/types/connection.js';
import { PostgresAdapter } from './postgres/PostgresAdapter.js';
import { MariaDbAdapter } from './mariadb/MariaDbAdapter.js';
import { H2Adapter } from './h2/H2Adapter.js';

export function createAdapter(engine: DbEngine): DbAdapter {
  switch (engine) {
    case 'postgres':
      return new PostgresAdapter();
    case 'mariadb':
      return new MariaDbAdapter();
    case 'h2':
      return new H2Adapter();
    default:
      throw new Error(`Unsupported engine: ${engine satisfies never}`);
  }
}
