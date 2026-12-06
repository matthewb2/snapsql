import { store } from '../store/appStore.js';

export function mountSqlEditor(host: HTMLElement): void {
  host.innerHTML = '';
  const ta = document.createElement('textarea');
  ta.id = 'sql-input';
  ta.className = 'sql-input';
  ta.spellcheck = false;
  ta.value = store.get().queryText;
  ta.placeholder = 'SELECT * FROM ...';
  host.append(ta);

  ta.addEventListener('input', () => {
    store.set({ queryText: ta.value });
  });

  // Tab inserts spaces
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      ta.value = ta.value.substring(0, start) + '  ' + ta.value.substring(end);
      ta.selectionStart = ta.selectionEnd = start + 2;
      store.set({ queryText: ta.value });
    }
  });

  // keep in sync when actions update queryText (e.g. openTable)
  store.subscribe((s) => {
    if (document.activeElement !== ta && ta.value !== s.queryText) {
      ta.value = s.queryText;
    }
  });
}
