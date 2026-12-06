import './styles/main.css';
import { mountApp } from './ui/layout.js';
import { createMockSnapSqlApi } from './mock/snapSqlMock.js';

// 브라우저 단독 실행(vite dev) 시에는 더미 데이터 mock API를 사용해 UI를 바로 확인할 수 있게 합니다.
// Electron 환경에서는 preload가 주입한 window.snapSql을 사용합니다.
if (!window.snapSql) {
  window.snapSql = createMockSnapSqlApi();
  console.info('[SnapSQL] window.snapSql이 없어 mock API로 실행합니다.');
}

const root = document.getElementById('app');
if (!root) throw new Error('#app not found');

mountApp(root);
