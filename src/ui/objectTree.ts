import { el, clear } from '../utils/dom.js';
import { store } from '../store/appStore.js';
import { openTable } from './actions.js';
import type { SchemaInfo, TableInfo } from '../shared/types/metadata.js';

export function mountObjectTree(
  connListHost: HTMLElement,
  treeHost: HTMLElement,
  filterInput: HTMLInputElement,
): void {
  let tablesBySchema: Record<string, TableInfo[]> = {};
  let expandedSchemas = new Set<string>();
  let filter = '';
  let lastConnId: string | null = null;
  let lastSchemasRef: SchemaInfo[] | null = null;
  let lastAutoOpenSchema: string | null = null;

  filterInput.addEventListener('input', () => {
    filter = filterInput.value.trim().toLowerCase();
    renderTree();
  });

  store.subscribe((s) => {
    if (s.activeConnectionId !== lastConnId) {
      lastConnId = s.activeConnectionId;
      tablesBySchema = {};
      expandedSchemas = new Set();
      lastSchemasRef = null;
      lastAutoOpenSchema = null;
    }
    // when schemas list object changes (refresh), clear table cache
    if (s.schemas !== lastSchemasRef) {
      lastSchemasRef = s.schemas;
      tablesBySchema = {};
      expandedSchemas = new Set();
      lastAutoOpenSchema = null;
    }
    renderConnections();
    renderTree();

    // Auto-expand selected schema (e.g. demo/bootstrap opened a table)
    if (s.selectedSchema && s.activeConnectionId && s.selectedSchema !== lastAutoOpenSchema) {
      lastAutoOpenSchema = s.selectedSchema;
      void ensureSchemaLoaded(s.activeConnectionId, s.selectedSchema);
    }
  });

  function renderConnections() {
    const s = store.get();
    clear(connListHost);
    if (s.profiles.length === 0) {
      connListHost.append(el('div', { class: 'muted small' }, '저장된 연결이 없습니다. "+ 연결"로 추가하세요.'));
      return;
    }
    for (const p of s.profiles) {
      const isActiveConn = s.connections.some((c) => c.id === s.activeConnectionId && c.name === p.name && c.engine === p.engine);
      const isConnected = s.connections.some((c) => c.name === p.name && c.engine === p.engine);
      const item = el('div', { class: 'conn-item' + (isActiveConn ? ' active' : '') },
        el('span', { class: 'conn-dot' + (isConnected ? ' on' : '') }),
        el('span', { class: 'conn-name' }, p.name),
        el('span', { class: 'conn-engine' }, p.engine),
      );
      item.onclick = async () => {
        // If there's an active connection for this profile, select it; else connect.
        const existing = s.connections.find((c) => c.name === p.name && c.engine === p.engine && c.database === p.database);
        if (existing) {
          store.set({ activeConnectionId: existing.id, status: `${existing.name} 선택됨` });
          await loadSchemas(existing.id);
        } else {
          try {
            store.set({ busy: true, status: '연결 중...', error: null });
            const res = await window.snapSql.connect(p.id);
            const connections = await window.snapSql.listConnections();
            store.set({ connections, activeConnectionId: res.connectionId, busy: false, status: `${res.profile.name} 연결됨` });
            await loadSchemas(res.connectionId);
          } catch (err) {
            store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '연결 실패' });
          }
        }
      };
      connListHost.append(item);
    }
  }

  async function loadSchemas(connectionId: string) {
    try {
      store.set({ busy: true, status: '스키마 로딩 중...' });
      const schemas = await window.snapSql.listSchemas(connectionId);
      tablesBySchema = {};
      expandedSchemas = new Set();
      store.set({ schemas, tables: [], selectedSchema: null, selectedTable: null, busy: false, status: `스키마 ${schemas.length}개` });
      renderTree();
    } catch (err) {
      store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '스키마 로드 실패' });
    }
  }

  async function ensureSchemaLoaded(connectionId: string, schemaName: string) {
    expandedSchemas.add(schemaName);
    if (!tablesBySchema[schemaName]) {
      try {
        const tables = await window.snapSql.listTables(connectionId, schemaName);
        tablesBySchema[schemaName] = tables;
      } catch {
        // ignore; tree will show empty/loading state
      }
    }
    renderTree();
  }

  async function toggleSchema(schema: SchemaInfo) {
    if (expandedSchemas.has(schema.name)) {
      expandedSchemas.delete(schema.name);
      renderTree();
      return;
    }
    expandedSchemas.add(schema.name);
    const s = store.get();
    if (!s.activeConnectionId) return;
    if (!tablesBySchema[schema.name]) {
      try {
        store.set({ busy: true, status: `${schema.name} 테이블 로딩 중...` });
        const tables = await window.snapSql.listTables(s.activeConnectionId, schema.name);
        tablesBySchema[schema.name] = tables;
        store.set({ busy: false, status: `${schema.name}: 테이블 ${tables.length}개` });
      } catch (err) {
        store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '테이블 로드 실패' });
        expandedSchemas.delete(schema.name);
      }
    }
    renderTree();
  }

  function renderTree() {
    const s = store.get();
    clear(treeHost);
    if (!s.activeConnectionId) {
      treeHost.append(el('div', { class: 'muted small' }, '연결을 선택하면 스키마가 표시됩니다.'));
      return;
    }
    if (s.schemas.length === 0) {
      treeHost.append(el('div', { class: 'muted small' }, '스키마가 없습니다. 새로고침을 눌러보세요.'));
      return;
    }

    for (const schema of s.schemas) {
      const tables = tablesBySchema[schema.name] ?? [];
      const filtered = filter ? tables.filter((t) => t.name.toLowerCase().includes(filter) || schema.name.toLowerCase().includes(filter)) : tables;
      // When filtering, hide schemas with no match unless schema name matches.
      if (filter && filtered.length === 0 && !schema.name.toLowerCase().includes(filter)) continue;

      const expanded = expandedSchemas.has(schema.name) || (filter.length > 0 && filtered.length > 0);
      const schemaNode = el('div', { class: 'tree-schema' },
        el('div', { class: 'tree-schema-row' + (s.selectedSchema === schema.name ? ' selected' : '') },
          el('span', { class: 'twisty' }, expanded ? '▾' : '▸'),
          el('span', { class: 'schema-name' }, schema.name),
          el('span', { class: 'muted small' }, tables.length ? ` (${tables.length})` : ''),
        ),
      );
      (schemaNode.firstChild as HTMLElement).onclick = () => { void toggleSchema(schema); };
      treeHost.append(schemaNode);

      if (expanded) {
        const list = el('div', { class: 'tree-tables' });
        const show = filter ? filtered : tables;
        if (show.length === 0) {
          list.append(el('div', { class: 'muted small tree-empty' }, tablesBySchema[schema.name] ? '(테이블 없음)' : '로딩 중...'));
        }
        for (const t of show) {
          const row = el('div', { class: 'tree-table-row' + (s.selectedTable === t.name && s.selectedSchema === schema.name ? ' selected' : '') },
            el('span', { class: 'table-icon' }, t.type === 'view' ? '👁' : '▦'),
            el('span', { class: 'table-name' }, t.name),
          );
          row.onclick = () => { void openTable(schema.name, t.name); };
          list.append(row);
        }
        treeHost.append(list);
      }
    }
  }
}
