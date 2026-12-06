import { el } from '../utils/dom.js';
import { mountConnectionModal } from './connectionModal.js';
import { mountObjectTree } from './objectTree.js';
import { mountSqlEditor } from './sqlEditor.js';
import { mountDataGrid } from './dataGrid.js';
import { mountStatusBar } from './statusBar.js';
import { store, hasPendingChanges } from '../store/appStore.js';
import { runCurrentSql, saveChanges, openTable } from './actions.js';

export function mountApp(root: HTMLElement): void {
  root.innerHTML = '';

  const toolbar = el('header', { class: 'toolbar' },
    el('div', { class: 'brand' }, 'SnapSQL'),
    el('div', { class: 'toolbar-actions' },
      el('button', { id: 'btn-new-conn', class: 'btn' }, '+ 연결'),
      el('button', { id: 'btn-disconnect', class: 'btn btn-ghost' }, '연결 해제'),
      el('button', { id: 'btn-refresh-tree', class: 'btn btn-ghost' }, '새로고침'),
      el('span', { class: 'toolbar-sep' }),
      el('button', { id: 'btn-run', class: 'btn btn-primary' }, '실행 (Ctrl+Enter)'),
      el('button', { id: 'btn-add-row', class: 'btn' }, '+ 행'),
      el('button', { id: 'btn-delete-row', class: 'btn btn-danger' }, '선택 행 삭제'),
      el('button', { id: 'btn-save-changes', class: 'btn btn-accent' }, '변경 저장'),
      el('button', { id: 'btn-discard-changes', class: 'btn btn-ghost' }, '변경 취소'),
    ),
    el('div', { class: 'toolbar-right' },
      el('span', { id: 'active-conn-label', class: 'conn-label' }, '연결 없음'),
    ),
  );

  const sidebar = el('aside', { class: 'sidebar' },
    el('div', { class: 'panel-header' }, '연결 / 탐색기'),
    el('div', { id: 'connection-list', class: 'connection-list' }),
    el('div', { class: 'panel-subheader' },
      el('span', {}, '스키마 / 테이블'),
      el('input', { id: 'tree-filter', class: 'input input-sm', placeholder: '테이블 필터...' }),
    ),
    el('div', { id: 'object-tree', class: 'object-tree' }),
  );

  const editorPane = el('section', { class: 'editor-pane' },
    el('div', { class: 'panel-header row' },
      el('span', {}, 'SQL'),
      el('span', { id: 'editor-hint', class: 'muted' }, '선택 영역 또는 커서 위치 문장을 실행합니다'),
    ),
    el('div', { id: 'sql-editor-host', class: 'sql-editor-host' }),
  );

  const gridPane = el('section', { class: 'grid-pane' },
    el('div', { class: 'panel-header row' },
      el('span', { id: 'result-title' }, '결과'),
      el('span', { id: 'result-meta', class: 'muted' }, ''),
    ),
    el('div', { id: 'data-grid-host', class: 'data-grid-host' }),
  );

  const mainSplit = el('div', { class: 'main-split' }, editorPane, gridPane);
  const content = el('div', { class: 'content' }, sidebar, mainSplit);
  const statusBar = el('footer', { id: 'status-bar', class: 'status-bar' });
  const modalHost = el('div', { id: 'modal-host' });

  root.append(toolbar, content, statusBar, modalHost);

  mountConnectionModal(modalHost);
  mountObjectTree(
    document.getElementById('connection-list') as HTMLElement,
    document.getElementById('object-tree') as HTMLElement,
    document.getElementById('tree-filter') as HTMLInputElement,
  );
  mountSqlEditor(document.getElementById('sql-editor-host') as HTMLElement);
  mountDataGrid(document.getElementById('data-grid-host') as HTMLElement);
  mountStatusBar(statusBar);

  (document.getElementById('btn-new-conn') as HTMLButtonElement).onclick = () => {
    window.dispatchEvent(new CustomEvent('snapsql:open-connection-modal'));
  };
  (document.getElementById('btn-disconnect') as HTMLButtonElement).onclick = () => { void disconnectActive(); };
  (document.getElementById('btn-refresh-tree') as HTMLButtonElement).onclick = () => { void refreshTree(); };
  (document.getElementById('btn-run') as HTMLButtonElement).onclick = () => { void runCurrentSql(); };
  (document.getElementById('btn-add-row') as HTMLButtonElement).onclick = () => { window.dispatchEvent(new CustomEvent('snapsql:add-row')); };
  (document.getElementById('btn-delete-row') as HTMLButtonElement).onclick = () => { window.dispatchEvent(new CustomEvent('snapsql:delete-selected-rows')); };
  (document.getElementById('btn-save-changes') as HTMLButtonElement).onclick = () => { void saveChanges(); };
  (document.getElementById('btn-discard-changes') as HTMLButtonElement).onclick = () => {
    store.resetEdits();
    store.set({ status: '변경 사항을 취소했습니다.' });
    window.dispatchEvent(new CustomEvent('snapsql:refresh-grid'));
  };

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void runCurrentSql();
    }
  });

  store.subscribe((s) => {
    const label = document.getElementById('active-conn-label') as HTMLElement;
    const conn = s.connections.find((c) => c.id === s.activeConnectionId);
    label.textContent = conn ? `${conn.name} (${conn.engine})` : '연결 없음';
    label.className = 'conn-label' + (conn ? ' connected' : '');
    (document.getElementById('btn-save-changes') as HTMLButtonElement).disabled = !hasPendingChanges(s);
  });

  void bootstrap();
}

async function bootstrap(): Promise<void> {
  try {
    store.set({ busy: true, status: '프로필 로딩 중...' });
    const [profiles, connections] = await Promise.all([window.snapSql.listProfiles(), window.snapSql.listConnections()]);
    const activeConnectionId = connections[0]?.id ?? null;
    store.set({ profiles, connections, activeConnectionId, status: '준비됨', busy: false });

    // If already connected (or demo mode), auto-load schemas and open a sample table for immediate UI preview.
    if (activeConnectionId) {
      store.set({ busy: true, status: '스키마 로딩 중...' });
      const schemas = await window.snapSql.listSchemas(activeConnectionId);
      store.set({ schemas, busy: false, status: `스키마 ${schemas.length}개 로드됨` });
      const schemaName = schemas.find((s) => s.name === 'public')?.name ?? schemas[0]?.name;
      if (schemaName) {
        const tables = await window.snapSql.listTables(activeConnectionId, schemaName);
        const tableName = tables.find((t) => t.name === 'users')?.name ?? tables[0]?.name;
        if (tableName) {
          await openTable(schemaName, tableName);
          // ensure the schema appears expanded in tree by preloading tables via a refresh-like state
          // tree component keeps its own expanded state; dispatch a hint
          window.dispatchEvent(new CustomEvent('snapsql:demo-opened', { detail: { schema: schemaName } }));
        }
      }
    }
  } catch (err) {
    store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '초기화 실패' });
  }
}

async function refreshTree(): Promise<void> {
  const s = store.get();
  if (!s.activeConnectionId) { store.set({ status: '먼저 연결을 선택하세요.' }); return; }
  try {
    store.set({ busy: true, status: '스키마 새로고침 중...' });
    const schemas = await window.snapSql.listSchemas(s.activeConnectionId);
    store.set({ schemas, busy: false, status: `스키마 ${schemas.length}개 로드됨` });
  } catch (err) {
    store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '스키마 로드 실패' });
  }
}

async function disconnectActive(): Promise<void> {
  const s = store.get();
  if (!s.activeConnectionId) { store.set({ status: '활성 연결이 없습니다.' }); return; }
  try {
    store.set({ busy: true, status: '연결 해제 중...' });
    await window.snapSql.disconnect(s.activeConnectionId);
    const connections = await window.snapSql.listConnections();
    store.set({
      connections,
      activeConnectionId: null,
      schemas: [],
      tables: [],
      selectedSchema: null,
      selectedTable: null,
      tableMeta: null,
      result: null,
      resultSchema: null,
      resultTable: null,
      dirtyEdits: {},
      pendingInserts: [],
      pendingDeletes: new Set(),
      originalRows: {},
      busy: false,
      status: '연결 해제됨',
    });
  } catch (err) {
    store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '연결 해제 실패' });
  }
}
