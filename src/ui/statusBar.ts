import { store, hasPendingChanges } from '../store/appStore.js';

export function mountStatusBar(host: HTMLElement): void {
  function render() {
    const s = store.get();
    host.innerHTML = '';
    const left = document.createElement('div');
    left.className = 'status-left';
    left.textContent = s.status;

    const right = document.createElement('div');
    right.className = 'status-right';
    const parts: string[] = [];
    if (s.busy) parts.push('작업 중...');
    if (hasPendingChanges(s)) parts.push('미저장 변경 있음');
    if (s.error) parts.push(`오류: ${s.error}`);
    right.textContent = parts.join(' | ');
    right.title = s.error ?? '';

    host.append(left, right);
    host.classList.toggle('error', !!s.error);
    host.classList.toggle('busy', s.busy);
  }

  store.subscribe(render);
  render();
}
