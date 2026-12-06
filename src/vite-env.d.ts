/// <reference types="vite/client" />

import type { SnapSqlApi } from './shared/types/ipc.js';

declare global {
  interface Window {
    snapSql: SnapSqlApi;
  }
}
