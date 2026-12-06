import { el, clear } from '../utils/dom.js';
import { store } from '../store/appStore.js';
import type { ConnectionProfile, DbEngine, SshConfig } from '../shared/types/connection.js';

type Tab = 'general' | 'ssh';

function defaultSsh(): SshConfig {
  return {
    enabled: false,
    host: '',
    port: 22,
    username: '',
    authType: 'password',
    password: '',
    privateKeyPath: '',
    passphrase: '',
  };
}

function emptyProfile(): ConnectionProfile {
  return {
    id: '',
    name: 'New Connection',
    engine: 'postgres',
    host: '127.0.0.1',
    port: 5432,
    database: '',
    username: '',
    password: '',
    ssh: defaultSsh(),
  };
}

function normalizeProfile(p: ConnectionProfile): ConnectionProfile {
  return { ...emptyProfile(), ...p, ssh: { ...defaultSsh(), ...(p.ssh ?? {}) } };
}

export function mountConnectionModal(host: HTMLElement): void {
  let activeTab: Tab = 'general';
  let current: ConnectionProfile = emptyProfile();

  function render(open: boolean, editing?: ConnectionProfile) {
    if (editing) current = normalizeProfile(editing);
    if (!open) { clear(host); return; }

    const profile = current;
    clear(host);
    const overlay = el('div', { class: 'modal-overlay' });
    const modal = el('div', { class: 'modal' },
      el('div', { class: 'modal-header' },
        el('h2', {}, profile.id ? '연결 편집' : '새 연결'),
        el('button', { class: 'btn btn-ghost', id: 'modal-close' }, '닫기'),
      ),
      el('div', { class: 'modal-tabs' },
        tabBtn('general', '일반', activeTab === 'general'),
        tabBtn('ssh', '원격 (SSH)', activeTab === 'ssh'),
      ),
      el('div', { class: 'modal-body' },
        activeTab === 'general' ? renderGeneral(profile) : renderSsh(profile),
      ),
      el('div', { class: 'modal-footer' },
        el('div', { class: 'modal-footer-left' },
          profile.ssh?.enabled ? el('span', { class: 'ssh-badge' }, 'SSH 터널 사용') : el('span', { class: 'muted small' }, '직접 연결')
        ),
        el('div', { class: 'modal-footer-actions' },
          el('button', { class: 'btn', id: 'modal-save' }, '저장'),
          el('button', { class: 'btn btn-primary', id: 'modal-save-connect' }, '저장 후 연결'),
        ),
      ),
      el('div', { class: 'modal-section' },
        el('div', { class: 'panel-subheader' }, '저장된 프로필'),
        el('div', { id: 'profile-list', class: 'profile-list' }),
      ),
    );
    overlay.append(modal);
    host.append(overlay);

    (modal.querySelector('#modal-close') as HTMLButtonElement).onclick = () => render(false);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) render(false); });

    modal.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.onclick = () => {
        collectIntoCurrent(modal);
        activeTab = (btn.dataset.tab as Tab) ?? 'general';
        render(true, current);
      };
    });

    const sshEnabled = modal.querySelector('#f-ssh-enabled') as HTMLInputElement | null;
    if (sshEnabled) {
      sshEnabled.onchange = () => {
        collectIntoCurrent(modal);
        render(true, current);
      };
    }
    const authType = modal.querySelector('#f-ssh-auth') as HTMLSelectElement | null;
    if (authType) {
      authType.onchange = () => {
        collectIntoCurrent(modal);
        render(true, current);
      };
    }

    (modal.querySelector('#modal-save') as HTMLButtonElement).onclick = async () => {
      collectIntoCurrent(modal);
      const saved = await saveOnly(current);
      // keep current id if it was newly assigned
      const match = saved.find((x) => x.id === current.id) ?? findMatching(saved, current);
      if (match) current = normalizeProfile(match);
      render(true, current);
    };
    (modal.querySelector('#modal-save-connect') as HTMLButtonElement).onclick = async () => {
      collectIntoCurrent(modal);
      const saved = await saveOnly(current);
      const match = saved.find((x) => x.id === current.id) ?? findMatching(saved, current) ?? saved[saved.length - 1];
      if (match) await connectProfile(match.id);
      render(false);
    };

    renderProfileList(modal.querySelector('#profile-list') as HTMLElement, (p) => {
      activeTab = 'general';
      render(true, p);
    });
  }

  window.addEventListener('snapsql:open-connection-modal', () => {
    activeTab = 'general';
    current = emptyProfile();
    render(true, current);
  });

  function renderGeneral(profile: ConnectionProfile): HTMLElement {
    return el('div', { class: 'form-grid' },
      label('이름', input('f-name', profile.name)),
      label('엔진', selectEngine('f-engine', profile.engine)),
      label('Host', input('f-host', profile.host)),
      label('Port', input('f-port', String(profile.port), 'number')),
      label('Database', input('f-db', profile.database)),
      label('Username', input('f-user', profile.username)),
      label('Password', input('f-pass', profile.password, 'password')),
      label('H2 File Path (옵션)', input('f-file', profile.filePath ?? '')),
      el('div', { class: 'field field-span-2' },
        el('div', { class: 'hint-box' },
          '원격 DB에 직접 접근할 수 없을 때는 상단 "원격 (SSH)" 탭에서 SSH 터널 설정을 추가하세요.'),
      ),
    );
  }

  function renderSsh(profile: ConnectionProfile): HTMLElement {
    const ssh = profile.ssh ?? defaultSsh();
    const enabled = !!ssh.enabled;
    const auth = ssh.authType ?? 'password';
    return el('div', { class: 'ssh-form' },
      el('div', { class: 'ssh-toggle-row' },
        (() => {
          const cb = el('input', { id: 'f-ssh-enabled', type: 'checkbox' }) as HTMLInputElement;
          cb.checked = enabled;
          return cb;
        })(),
        el('label', { for: 'f-ssh-enabled', class: 'ssh-toggle-label' }, 'SSH 터널 사용'),
        el('span', { class: 'muted small' }, 'SSH 서버를 통해 원격 DB로 안전하게 접속합니다.'),
      ),
      el('div', { class: 'form-grid' + (enabled ? '' : ' is-disabled') },
        label('SSH Host', input('f-ssh-host', ssh.host, 'text', !enabled, '예: bastion.example.com')),
        label('SSH Port', input('f-ssh-port', String(ssh.port ?? 22), 'number', !enabled)),
        label('SSH Username', input('f-ssh-user', ssh.username, 'text', !enabled, '예: ubuntu')),
        label('인증 방식', selectAuth('f-ssh-auth', auth, !enabled)),
        ...(auth === 'privateKey'
          ? [
              label('Private Key 경로', input('f-ssh-key', ssh.privateKeyPath ?? '', 'text', !enabled, '예: C:\\Users\\me\\.ssh\\id_rsa')),
              label('Passphrase (옵션)', input('f-ssh-passphrase', ssh.passphrase ?? '', 'password', !enabled)),
            ]
          : [
              label('SSH Password', input('f-ssh-password', ssh.password ?? '', 'password', !enabled)),
            ]),
      ),
      el('div', { class: 'hint-box' },
        el('strong', {}, '연결 흐름: '),
        'SnapSQL → SSH 서버(', ssh.host || 'host', ':', String(ssh.port || 22), ') → DB(', profile.host || 'db-host', ':', String(profile.port || ''), ')',
      ),
      !enabled ? el('div', { class: 'muted small' }, 'SSH 터널을 사용하려면 위 체크박스를 켜세요.') : el('div', {}),
    );
  }

  function collectIntoCurrent(modal: HTMLElement) {
    const get = (id: string) => (modal.querySelector('#' + id) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '';
    const checked = (id: string) => !!(modal.querySelector('#' + id) as HTMLInputElement | null)?.checked;

    // general tab fields may be absent if currently on ssh tab; preserve existing
    const name = modal.querySelector('#f-name') ? get('f-name').trim() || 'Unnamed' : current.name;
    const engine = (modal.querySelector('#f-engine') ? get('f-engine') : current.engine) as DbEngine;
    const host = modal.querySelector('#f-host') ? get('f-host').trim() : current.host;
    const port = modal.querySelector('#f-port') ? (Number(get('f-port')) || 0) : current.port;
    const database = modal.querySelector('#f-db') ? get('f-db').trim() : current.database;
    const username = modal.querySelector('#f-user') ? get('f-user') : current.username;
    const password = modal.querySelector('#f-pass') ? get('f-pass') : current.password;
    const filePath = modal.querySelector('#f-file') ? (get('f-file').trim() || undefined) : current.filePath;

    const prevSsh = current.ssh ?? defaultSsh();
    const sshEnabledPresent = !!modal.querySelector('#f-ssh-enabled');
    const ssh: SshConfig = {
      enabled: sshEnabledPresent ? checked('f-ssh-enabled') : prevSsh.enabled,
      host: modal.querySelector('#f-ssh-host') ? get('f-ssh-host').trim() : prevSsh.host,
      port: modal.querySelector('#f-ssh-port') ? (Number(get('f-ssh-port')) || 22) : prevSsh.port,
      username: modal.querySelector('#f-ssh-user') ? get('f-ssh-user').trim() : prevSsh.username,
      authType: (modal.querySelector('#f-ssh-auth') ? get('f-ssh-auth') : prevSsh.authType) as SshConfig['authType'],
      password: modal.querySelector('#f-ssh-password') ? get('f-ssh-password') : prevSsh.password,
      privateKeyPath: modal.querySelector('#f-ssh-key') ? get('f-ssh-key').trim() : prevSsh.privateKeyPath,
      passphrase: modal.querySelector('#f-ssh-passphrase') ? get('f-ssh-passphrase') : prevSsh.passphrase,
    };

    current = { ...current, name, engine, host, port, database, username, password, filePath, ssh };
  }

  async function saveOnly(profile: ConnectionProfile): Promise<ConnectionProfile[]> {
    try {
      store.set({ busy: true, status: '프로필 저장 중...', error: null });
      const profiles = await window.snapSql.saveProfile(profile);
      store.set({ profiles, busy: false, status: '프로필 저장됨' });
      return profiles;
    } catch (err) {
      store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '프로필 저장 실패' });
      return store.get().profiles;
    }
  }

  async function connectProfile(profileId: string): Promise<void> {
    try {
      store.set({ busy: true, status: '연결 중...', error: null });
      const res = await window.snapSql.connect(profileId);
      const connections = await window.snapSql.listConnections();
      store.set({ connections, activeConnectionId: res.connectionId, busy: false, status: `${res.profile.name} 연결됨` });
      const schemas = await window.snapSql.listSchemas(res.connectionId);
      store.set({ schemas, selectedSchema: null, tables: [], selectedTable: null });
    } catch (err) {
      store.set({ busy: false, error: err instanceof Error ? err.message : String(err), status: '연결 실패' });
    }
  }

  function renderProfileList(container: HTMLElement, onEdit: (p: ConnectionProfile) => void) {
    const profiles = store.get().profiles;
    clear(container);
    if (profiles.length === 0) {
      container.append(el('div', { class: 'muted' }, '저장된 프로필이 없습니다.'));
      return;
    }
    for (const p of profiles) {
      const sshMark = p.ssh?.enabled ? ' · SSH' : '';
      const row = el('div', { class: 'profile-row' },
        el('div', { class: 'profile-main' },
          el('div', { class: 'profile-name' }, p.name),
          el('div', { class: 'profile-meta' }, `${p.engine} · ${p.host}:${p.port} · ${p.database}${sshMark}`),
        ),
        el('div', { class: 'profile-actions' },
          btn('연결', 'btn btn-sm btn-primary', async () => { await connectProfile(p.id); render(false); }),
          btn('편집', 'btn btn-sm', () => onEdit(normalizeProfile(p))),
          btn('삭제', 'btn btn-sm btn-danger', async () => {
            if (!confirm(`프로필 "${p.name}"을 삭제할까요?`)) return;
            const profiles = await window.snapSql.deleteProfile(p.id);
            store.set({ profiles });
            renderProfileList(container, onEdit);
          }),
        ),
      );
      container.append(row);
    }
  }
}

function tabBtn(tab: Tab, label: string, active: boolean): HTMLButtonElement {
  const b = el('button', { class: 'tab-btn' + (active ? ' active' : ''), type: 'button' }, label) as HTMLButtonElement;
  b.dataset.tab = tab;
  return b;
}

function label(text: string, control: HTMLElement): HTMLElement {
  return el('label', { class: 'field' }, el('span', { class: 'field-label' }, text), control);
}
function input(id: string, value: string, type = 'text', disabled = false, placeholder = ''): HTMLInputElement {
  const i = el('input', { class: 'input', id, type, placeholder }) as HTMLInputElement;
  i.value = value;
  i.disabled = disabled;
  return i;
}
function selectEngine(id: string, value: DbEngine): HTMLSelectElement {
  const s = el('select', { class: 'input', id }) as HTMLSelectElement;
  for (const opt of [
    { v: 'postgres', label: 'PostgreSQL' },
    { v: 'mariadb', label: 'MariaDB' },
    { v: 'h2', label: 'H2 (PG server mode)' },
  ]) {
    const o = el('option', { value: opt.v }, opt.label) as HTMLOptionElement;
    if (opt.v === value) o.selected = true;
    s.append(o);
  }
  return s;
}
function selectAuth(id: string, value: SshConfig['authType'], disabled = false): HTMLSelectElement {
  const s = el('select', { class: 'input', id }) as HTMLSelectElement;
  s.disabled = disabled;
  for (const opt of [
    { v: 'password', label: 'Password' },
    { v: 'privateKey', label: 'Private Key' },
  ]) {
    const o = el('option', { value: opt.v }, opt.label) as HTMLOptionElement;
    if (opt.v === value) o.selected = true;
    s.append(o);
  }
  return s;
}
function btn(text: string, cls: string, onClick: () => void | Promise<void>): HTMLButtonElement {
  const b = el('button', { class: cls }, text) as HTMLButtonElement;
  b.onclick = () => { void onClick(); };
  return b;
}
function findMatching(list: ConnectionProfile[], p: ConnectionProfile): ConnectionProfile | undefined {
  return list.find((x) => x.name === p.name && x.engine === p.engine && x.host === p.host && x.database === p.database && x.port === p.port);
}
