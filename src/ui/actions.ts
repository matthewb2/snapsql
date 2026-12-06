import { store, rowKeyFor, hasPendingChanges } from '../store/appStore.js';
import { extractSql } from '../utils/extractSql.js';
import { DEFAULT_QUERY_LIMIT } from '../shared/constants/limits.js';
import type { CellValue } from '../shared/types/query.js';

export async function runCurrentSql(): Promise<void> {
  const s = store.get();
  if (!s.activeConnectionId) { store.set({ status: '먼저 연결을 선택하세요.' }); return; }
  const textarea = document.getElementById('sql-input') as HTMLTextAreaElement | null;
  const text = textarea?.value ?? s.queryText;
  const start = textarea?.selectionStart ?? 0;
  const end = textarea?.selectionEnd ?? 0;
  const sql = extractSql(text, start, end);
  if (!sql) { store.set({ status: '실행할 SQL이 없습니다.' }); return; }
  try {
    store.set({ busy: true, status: '쿼리 실행 중...', error: null });
    const result = await window.snapSql.runQuery(s.activeConnectionId, sql);
    const originalRows: Record<string, Record<string, CellValue>> = {};
    result.rows.forEach((row, i) => { originalRows[rowKeyFor(row, null, i)] = { ...row }; });
    store.set({
      result,
      busy: false,
      status: `완료: ${result.rowCount}행, ${result.durationMs}ms`,
      dirtyEdits: {},
      pendingInserts: [],
      pendingDeletes: new Set(),
      originalRows,
      resultSchema: null,
      resultTable: null,
      tableMeta: null,
    });
  } catch (err) {
    store.set({ busy: false, error: messageOf(err), status: '쿼리 실패' });
  }
}

export async function openTable(schema: string, table: string): Promise<void> {
  const s = store.get();
  if (!s.activeConnectionId) return;
  try {
    store.set({ busy: true, status: `${schema}.${table} 로딩 중...`, error: null });
    const [meta, result] = await Promise.all([
      window.snapSql.getTableMetadata(s.activeConnectionId, schema, table),
      window.snapSql.previewTable(s.activeConnectionId, schema, table, DEFAULT_QUERY_LIMIT, 0),
    ]);
    const originalRows: Record<string, Record<string, CellValue>> = {};
    result.rows.forEach((row, i) => { originalRows[rowKeyFor(row, meta, i)] = { ...row }; });
    store.set({
      selectedSchema: schema,
      selectedTable: table,
      tableMeta: meta,
      result,
      resultSchema: schema,
      resultTable: table,
      dirtyEdits: {},
      pendingInserts: [],
      pendingDeletes: new Set(),
      originalRows,
      busy: false,
      status: `${schema}.${table} — ${result.rowCount}행 로드 (${result.durationMs}ms)`,
      queryText: `SELECT * FROM ${quoteForDisplay(schema, table)} LIMIT ${DEFAULT_QUERY_LIMIT};`,
    });
    const ta = document.getElementById('sql-input') as HTMLTextAreaElement | null;
    if (ta) ta.value = store.get().queryText;
  } catch (err) {
    store.set({ busy: false, error: messageOf(err), status: '테이블 로드 실패' });
  }
}

export async function saveChanges(): Promise<void> {
  const s = store.get();
  if (!s.activeConnectionId || !s.resultSchema || !s.resultTable || !s.tableMeta) {
    store.set({ status: '테이블 미리보기 상태에서만 변경 저장이 가능합니다. (테이블을 트리에서 열어주세요)' });
    return;
  }
  if (!hasPendingChanges(s)) { store.set({ status: '저장할 변경 사항이 없습니다.' }); return; }
  const pk = s.tableMeta.primaryKey;
  if (pk.length === 0 && (Object.keys(s.dirtyEdits).length > 0 || s.pendingDeletes.size > 0)) {
    store.set({ status: 'PK가 없는 테이블은 수정/삭제 저장을 지원하지 않습니다.' });
    return;
  }
  try {
    store.set({ busy: true, status: '변경 저장 중...', error: null });
    const updates = Object.entries(s.dirtyEdits)
      .filter(([key]) => !s.pendingDeletes.has(key) && !key.startsWith('new:'))
      .map(([key, values]) => {
        const original = s.originalRows[key] ?? {};
        const keyObj: Record<string, CellValue> = {};
        for (const k of pk) keyObj[k] = original[k] ?? null;
        return { key: keyObj, values };
      });
    const deletes = [...s.pendingDeletes]
      .filter((key) => !key.startsWith('new:'))
      .map((key) => {
        const original = s.originalRows[key] ?? {};
        const keyObj: Record<string, CellValue> = {};
        for (const k of pk) keyObj[k] = original[k] ?? null;
        return { key: keyObj };
      });
    const inserts = s.pendingInserts.map((ins) => ({ values: ins.values }));
    const res = await window.snapSql.saveChanges({
      connectionId: s.activeConnectionId,
      schema: s.resultSchema,
      table: s.resultTable,
      primaryKey: pk,
      updates,
      inserts,
      deletes,
    });
    store.set({ status: `저장 완료: 수정 ${res.updated}, 추가 ${res.inserted}, 삭제 ${res.deleted}` });
    await openTable(s.resultSchema, s.resultTable);
  } catch (err) {
    store.set({ busy: false, error: messageOf(err), status: '저장 실패' });
  }
}

function quoteForDisplay(schema: string, table: string): string {
  if (!schema) return `"${table}"`;
  return `"${schema}"."${table}"`;
}

function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
