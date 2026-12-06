import { store, rowKeyFor, type RowKey } from '../store/appStore.js';
import { displayValue, parseInput, valueEquals } from '../utils/cellCodec.js';
import { GRID_OVERSCAN, ROW_HEIGHT } from '../shared/constants/limits.js';
import type { CellValue } from '../shared/types/query.js';

export function mountDataGrid(host: HTMLElement): void {
  host.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'grid-wrap';
  const header = document.createElement('div');
  header.className = 'grid-header';
  const viewport = document.createElement('div');
  viewport.className = 'grid-viewport';
  const spacer = document.createElement('div');
  spacer.className = 'grid-spacer';
  const rowsLayer = document.createElement('div');
  rowsLayer.className = 'grid-rows';
  spacer.append(rowsLayer);
  viewport.append(spacer);
  wrap.append(header, viewport);
  host.append(wrap);

  let selectedRows = new Set<RowKey>();

  function getColumns(): string[] {
    const s = store.get();
    if (s.result?.columns?.length) return s.result.columns.map((c) => c.name);
    // fall back to meta columns
    if (s.tableMeta?.columns?.length) return s.tableMeta.columns.map((c) => c.name);
    return [];
  }

  function getAllRows(): { key: RowKey; row: Record<string, CellValue>; isNew: boolean; isDeleted: boolean }[] {
    const s = store.get();
    const cols = getColumns();
    const out: { key: RowKey; row: Record<string, CellValue>; isNew: boolean; isDeleted: boolean }[] = [];
    const base = s.result?.rows ?? [];
    base.forEach((row, i) => {
      const key = rowKeyFor(row, s.tableMeta, i);
      const merged = { ...row, ...(s.dirtyEdits[key] ?? {}) };
      out.push({ key, row: merged, isNew: false, isDeleted: s.pendingDeletes.has(key) });
    });
    for (const ins of s.pendingInserts) {
      const row: Record<string, CellValue> = {};
      for (const c of cols) row[c] = ins.values[c] ?? null;
      // also include any extra cols
      for (const [k, v] of Object.entries(ins.values)) if (!(k in row)) row[k] = v;
      out.push({ key: ins.tempId, row, isNew: true, isDeleted: false });
    }
    return out;
  }

  function isEditable(): boolean {
    const s = store.get();
    return !!(s.activeConnectionId && s.resultSchema && s.resultTable && s.tableMeta && s.result);
  }

  function render() {
    const s = store.get();
    const cols = getColumns();
    const allRows = getAllRows();
    const total = allRows.length;
    const editable = isEditable();

    // header
    header.innerHTML = '';
    const headerRow = document.createElement('div');
    headerRow.className = 'grid-row grid-row-header';
    headerRow.style.gridTemplateColumns = gridTemplate(cols.length);
    headerRow.append(cellEl('#', 'grid-cell grid-cell-header grid-cell-idx'));
    for (const col of cols) {
      const metaCol = s.tableMeta?.columns.find((c) => c.name === col);
      const marks = metaCol?.isPrimaryKey ? ' 🔑' : '';
      headerRow.append(cellEl(col + marks, 'grid-cell grid-cell-header', col));
    }
    header.append(headerRow);

    // spacer height
    spacer.style.height = `${total * ROW_HEIGHT}px`;
    rowsLayer.style.height = `${total * ROW_HEIGHT}px`;

    const scrollTop = viewport.scrollTop;
    const viewH = viewport.clientHeight || 400;
    const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - GRID_OVERSCAN);
    const end = Math.min(total, Math.ceil((scrollTop + viewH) / ROW_HEIGHT) + GRID_OVERSCAN);

    rowsLayer.innerHTML = '';
    for (let i = start; i < end; i++) {
      const item = allRows[i];
      const rowEl = document.createElement('div');
      rowEl.className = 'grid-row grid-row-data';
      if (selectedRows.has(item.key)) rowEl.classList.add('selected');
      if (item.isDeleted) rowEl.classList.add('deleted');
      if (item.isNew) rowEl.classList.add('new-row');
      if (s.dirtyEdits[item.key] && Object.keys(s.dirtyEdits[item.key]).length > 0) rowEl.classList.add('dirty');
      rowEl.style.gridTemplateColumns = gridTemplate(cols.length);
      rowEl.style.transform = `translateY(${i * ROW_HEIGHT}px)`;
      rowEl.dataset.key = item.key;

      const idxCell = cellEl(String(i + 1), 'grid-cell grid-cell-idx');
      idxCell.onclick = (e) => {
        if (e.ctrlKey || e.metaKey) {
          if (selectedRows.has(item.key)) selectedRows.delete(item.key); else selectedRows.add(item.key);
        } else {
          selectedRows = new Set([item.key]);
        }
        render();
      };
      rowEl.append(idxCell);

      for (const col of cols) {
        const value = item.row[col] ?? null;
        const isDirtyCell = !!s.dirtyEdits[item.key] && col in (s.dirtyEdits[item.key] ?? {});
        const c = cellEl(displayValue(value), 'grid-cell' + (value === null ? ' null' : '') + (isDirtyCell ? ' dirty-cell' : ''));
        c.title = displayValue(value);
        c.dataset.col = col;
        if (editable && !item.isDeleted) {
          c.ondblclick = () => beginEdit(c, item.key, col, value);
        }
        rowEl.append(c);
      }

      rowsLayer.append(rowEl);
    }

    // meta
    const metaEl = document.getElementById('result-meta');
    if (metaEl) {
      const parts: string[] = [];
      parts.push(`${total}행`);
      if (s.result) parts.push(`${s.result.durationMs}ms`);
      if (s.resultSchema && s.resultTable) parts.push(`${s.resultSchema}.${s.resultTable}`);
      if (s.tableMeta) parts.push(s.tableMeta.primaryKey.length ? `PK: ${s.tableMeta.primaryKey.join(', ')}` : 'PK 없음(읽기 전용 편집)');
      const dirtyCount = Object.keys(s.dirtyEdits).length + s.pendingInserts.length + s.pendingDeletes.size;
      if (dirtyCount > 0) parts.push(`미저장 변경 ${dirtyCount}건`);
      metaEl.textContent = parts.join(' · ');
    }
    const titleEl = document.getElementById('result-title');
    if (titleEl) titleEl.textContent = s.resultSchema && s.resultTable ? `결과 — ${s.resultSchema}.${s.resultTable}` : '결과';

    if (cols.length === 0) {
      rowsLayer.innerHTML = '<div class="grid-empty">쿼리를 실행하거나 왼쪽 트리에서 테이블을 선택하세요.</div>';
    } else if (total === 0) {
      rowsLayer.innerHTML = '<div class="grid-empty">결과가 없습니다.</div>';
    }
    header.scrollLeft = viewport.scrollLeft;
  }

  function beginEdit(cell: HTMLElement, rowKey: RowKey, col: string, originalValue: CellValue) {
    if (cell.querySelector('input')) return;
    const s = store.get();
    const current = (s.dirtyEdits[rowKey] && col in s.dirtyEdits[rowKey]) ? s.dirtyEdits[rowKey][col] : originalValue;
    const input = document.createElement('input');
    input.className = 'cell-input';
    input.value = current === null ? '' : String(current);
    // show NULL hint via placeholder
    input.placeholder = 'NULL';
    let composing = false;
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; });

    const commit = () => {
      const raw = input.value;
      // empty string becomes NULL when original was null and user cleared; or if user typed NULL
      let next: CellValue;
      if (raw === '' && originalValue === null) next = null;
      else if (raw === '' && current === null) next = null;
      else next = parseInput(raw, originalValue);
      // If user left empty and original was not null, treat empty string as '' (or NULL via explicit NULL)
      // Special case: empty input on a previously null cell stays null.
      if (raw === '' && originalValue !== null && !(rowKey in (store.get().dirtyEdits) && col in (store.get().dirtyEdits[rowKey] ?? {}))) {
        // keep empty string as empty string; user can type NULL explicitly
        next = '';
        // but if original was numeric/bool, parseInput handled; for string original '' is fine
        if (typeof originalValue === 'number' || typeof originalValue === 'boolean') next = parseInput(raw, originalValue);
      }

      const baseRow = store.get().originalRows[rowKey] ?? {};
      const baseValue = col in baseRow ? baseRow[col] : originalValue;
      const st = store.get();
      const editsForRow = { ...(st.dirtyEdits[rowKey] ?? {}) };
      if (valueEquals(next, baseValue)) {
        delete editsForRow[col];
      } else {
        editsForRow[col] = next;
      }
      const dirtyEdits = { ...st.dirtyEdits };
      if (Object.keys(editsForRow).length === 0) delete dirtyEdits[rowKey];
      else dirtyEdits[rowKey] = editsForRow;
      store.set({ dirtyEdits, status: '셀 편집됨 (저장 전)' });
      render();
    };

    const cancel = () => { render(); };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !composing) { e.preventDefault(); commit(); }
      else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    });
    input.addEventListener('blur', () => {
      // commit on blur (unless replaced)
      if (cell.contains(input)) commit();
    });

    cell.innerHTML = '';
    cell.append(input);
    input.focus();
    input.select();
  }

  viewport.addEventListener('scroll', () => {
    header.scrollLeft = viewport.scrollLeft;
    render();
  });

  store.subscribe(() => {
    // Avoid redundant renders? just render; it's cheap for visible rows.
    render();
  });

  window.addEventListener('snapsql:refresh-grid', () => render());

  window.addEventListener('snapsql:add-row', () => {
    const s = store.get();
    if (!s.resultSchema || !s.resultTable || !s.tableMeta) {
      store.set({ status: '테이블 미리보기 상태에서만 행을 추가할 수 있습니다.' });
      return;
    }
    const cols = getColumns();
    const values: Record<string, CellValue> = {};
    for (const c of cols) values[c] = null;
    const tempId = `new:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    store.set({
      pendingInserts: [...s.pendingInserts, { tempId, values }],
      status: '새 행이 추가되었습니다. 값을 입력한 뒤 저장하세요.',
    });
    // scroll to bottom on next render
    requestAnimationFrame(() => { viewport.scrollTop = viewport.scrollHeight; });
  });

  window.addEventListener('snapsql:delete-selected-rows', () => {
    const s = store.get();
    if (!s.resultSchema || !s.resultTable || !s.tableMeta) {
      store.set({ status: '테이블 미리보기 상태에서만 행을 삭제할 수 있습니다.' });
      return;
    }
    if (selectedRows.size === 0) { store.set({ status: '삭제할 행을 선택하세요 (행 번호 클릭).' }); return; }
    const nextDeletes = new Set(s.pendingDeletes);
    const nextInserts = s.pendingInserts.filter((ins) => {
      if (selectedRows.has(ins.tempId)) return false;
      return true;
    });
    for (const key of selectedRows) {
      if (key.startsWith('new:')) continue;
      nextDeletes.add(key);
    }
    selectedRows = new Set();
    store.set({ pendingDeletes: nextDeletes, pendingInserts: nextInserts, status: '행 삭제가 표시되었습니다. 저장하면 반영됩니다.' });
  });

  render();
}

function gridTemplate(colCount: number): string {
  return `48px ${Array(colCount).fill('minmax(120px, 180px)').join(' ')}`;
}

function cellEl(text: string, className: string, title?: string): HTMLElement {
  const d = document.createElement('div');
  d.className = className;
  d.textContent = text;
  if (title) d.title = title;
  return d;
}
