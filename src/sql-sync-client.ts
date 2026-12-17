interface SyncOp {
  seq?: number;
  op: 'put' | 'delete' | 'clear';
  store: string;
  recordId?: string;
  item?: Record<string, unknown>;
  clientUpdatedAt: string;
}

interface BootstrapResponse {
  stores: Record<string, Record<string, unknown>[]>;
  tombstones: Record<string, string[]>;
  serverTime: string;
}

export interface ClaimUserPayload {
  userId: string;
  username: string;
  name: string;
  role: string;
  status?: string;
  credential: string;
  totpSecret?: string;
  twoFactorEnabled?: boolean;
}

export interface PublicDirectoryUser {
  id: string;
  username: string;
  name: string;
  role: string;
  status: string;
  twoFactorEnabled: boolean;
}

const OUTBOX_STORAGE_KEY = 'smp_sql_sync_outbox_v2';
const SERVER_URL_STORAGE_KEY = 'smp_selfhosted_server_url_v1';

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
    };
    STORES?: string[];
    dbGet?: (store: string, key: string) => Promise<Record<string, unknown> | null>;
    dbGetAll?: (store: string) => Promise<Record<string, unknown>[]>;
    dbPut?: (store: string, item: Record<string, unknown>) => Promise<unknown>;
    dbDelete?: (store: string, key: string) => Promise<boolean>;
    dbClear?: (store: string) => Promise<boolean>;
    AppStoreCache?: { invalidate?: (store: string) => void };
    AccountingEngine?: { _suppressHooks?: boolean };
    App?: {
      currentLang?: string;
      currentView?: string;
      navigate?: (view: string, pushHistory?: boolean) => Promise<void>;
      showToast?: (msg: string, type?: string) => void;
    };
    SelfHostedSync?: SelfHostedSyncApi;
    CloudSqlSync?: SelfHostedSyncApi;
  }
}

export interface SelfHostedSyncApi {
  _suppressSync: boolean;
  isStandaloneOffline: () => boolean;
  isAuthenticated: () => boolean;
  getServerUrl: () => string;
  setServerUrl: (rawUrl: string) => { ok: boolean; normalized: string; error?: string };
  testServerConnection: (rawUrl?: string) => Promise<{ ok: boolean; initialized?: boolean; error?: string }>;
  fetchLockScreenDirectory: () => Promise<PublicDirectoryUser[]>;
  claimFirstRunSetup: (params: {
    owner: ClaimUserPayload;
    additionalUsers?: ClaimUserPayload[];
  }) => Promise<boolean>;
  authenticateLogin: (params: {
    userId?: string;
    username?: string;
    credential: string;
    localVerified?: boolean;
    localUser?: Record<string, unknown> | null;
  }) => Promise<{ verified: boolean; offlineFallback: boolean; user?: PublicDirectoryUser }>;
  syncAccountCredential: (params: {
    userId: string;
    username: string;
    name: string;
    role: string;
    status?: string;
    newCredential?: string;
    totpSecret?: string | null;
    twoFactorEnabled?: boolean;
  }) => Promise<void>;
  logout: () => Promise<void>;
  onRecordPut: (store: string, item: Record<string, unknown>) => void;
  onRecordDelete: (store: string, key: string) => void;
  onStoreClear: (store: string) => void;
  onTransactionCommitted: (
    ops: Array<{ op: string; store: string; item?: Record<string, unknown>; key?: string }>,
  ) => void;
  flushOutbox: () => Promise<void>;
  bootstrap: () => Promise<void>;
}

// Strictly in-memory session token (never persisted to localStorage or sessionStorage)
let inMemoryBearerToken: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;
let isBootstrapping = false;
let nextSeq = Date.now();

function normalizeServerUrl(raw: string): { ok: boolean; normalized: string; error?: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { ok: true, normalized: '' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, normalized: '', error: 'URL must start with http:// or https://' };
    }
    const clean = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    return { ok: true, normalized: clean };
  } catch {
    return { ok: false, normalized: '', error: 'Invalid server URL format (e.g. http://192.168.1.50:3000)' };
  }
}

function getStoredServerUrl(): string {
  try {
    const raw = localStorage.getItem(SERVER_URL_STORAGE_KEY) || '';
    const res = normalizeServerUrl(raw);
    return res.ok ? res.normalized : '';
  } catch {
    return '';
  }
}

function isCapacitorOrFileRuntime(): boolean {
  if (typeof window === 'undefined') return true;
  const proto = window.location.protocol;
  if (proto === 'file:' || proto === 'capacitor:' || proto === 'ionic:') {
    return true;
  }
  if (window.Capacitor?.isNativePlatform?.()) {
    return true;
  }
  // Capacitor Android WebView defaults to https://localhost (no port) or http://localhost (no port)
  if (
    window.location.hostname === 'localhost' &&
    !window.location.port &&
    (proto === 'https:' || proto === 'http:')
  ) {
    return true;
  }
  return false;
}

/**
 * Returns:
 * - null when offline-standalone (file:// OR Capacitor APK with no Server URL configured)
 * - "" when served directly by the self-hosted Express server (same-origin)
 * - "https://..." / "http://192.168.x.x:3000" when a custom Server URL is configured
 */
function resolveApiBaseUrl(): string | null {
  if (typeof window === 'undefined') return null;
  if (window.location.protocol === 'file:') return null;

  const customUrl = getStoredServerUrl();
  if (customUrl) return customUrl;

  if (isCapacitorOrFileRuntime()) {
    return null;
  }

  return '';
}

async function apiFetch(path: string, init: RequestInit = {}, overrideBase?: string): Promise<Response> {
  const base = overrideBase !== undefined ? overrideBase : resolveApiBaseUrl();
  if (base === null) {
    throw new Error('Standalone offline mode active');
  }

  const headers = new Headers(init.headers || {});
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryBearerToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryBearerToken}`);
  }

  const response = await fetch(`${base}${path}`, {
    ...init,
    headers,
  });

  if (response.status === 401 && path !== '/api/auth/login') {
    inMemoryBearerToken = null;
  }
  return response;
}

function readOutbox(): SyncOp[] {
  try {
    const raw = localStorage.getItem(OUTBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOutbox(ops: SyncOp[]): void {
  try {
    localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(ops));
  } catch (err) {
    console.warn('Could not persist sync outbox:', err);
  }
}

function enqueueOps(newOps: SyncOp[]): void {
  if (!newOps.length) return;
  // In pure standalone mode (file:// or APK without Server URL), do not accumulate unbounded outbox unless URL is set or hosted
  const base = resolveApiBaseUrl();
  if (base === null) return;

  const queue = readOutbox();
  for (const op of newOps) {
    const stampedOp: SyncOp = { ...op, seq: ++nextSeq };
    if (stampedOp.op === 'clear') {
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].store === stampedOp.store) {
          queue.splice(i, 1);
        }
      }
      queue.push(stampedOp);
      continue;
    }

    const recId = stampedOp.recordId || String(stampedOp.item?.['id'] ?? '');
    if (!recId) continue;

    for (let i = queue.length - 1; i >= 0; i--) {
      const q = queue[i];
      if (q.store === stampedOp.store && q.op !== 'clear' && (q.recordId || String(q.item?.['id'] ?? '')) === recId) {
        queue.splice(i, 1);
      }
    }
    queue.push({ ...stampedOp, recordId: recId });
  }

  writeOutbox(queue);
  scheduleFlush();
}

function scheduleFlush(delayMs = 350): void {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushOutbox();
  }, delayMs);
}

async function flushOutbox(): Promise<void> {
  if (isFlushing) return;
  const base = resolveApiBaseUrl();
  if (base === null || !inMemoryBearerToken) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const queue = readOutbox();
  if (!queue.length) return;

  isFlushing = true;
  try {
    const chunk = queue.slice(0, 500);
    const flushedSeqs = new Set(chunk.map((op, idx) => op.seq ?? `${op.store}:${op.recordId ?? ''}:${idx}`));
    const res = await apiFetch('/api/sync/batch', {
      method: 'POST',
      body: JSON.stringify({ ops: chunk }),
    });
    if (!res.ok) {
      throw new Error(`Sync failed (${res.status})`);
    }
    const latest = readOutbox();
    const remaining = latest.filter((op, idx) => !flushedSeqs.has(op.seq ?? `${op.store}:${op.recordId ?? ''}:${idx}`));
    writeOutbox(remaining);

    if (remaining.length > 0) {
      scheduleFlush(150);
    }
  } catch (err) {
    console.warn('Background SQLite sync deferred (offline/retry on next change):', err);
  } finally {
    isFlushing = false;
  }
}

function parseTimestamp(item: Record<string, unknown> | undefined): number {
  if (!item) return 0;
  const raw = item['updatedAt'] || item['lastUpdated'] || item['timestamp'] || item['createdAt'];
  if (typeof raw !== 'string') return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

async function collectAllLocalAsOps(): Promise<SyncOp[]> {
  if (typeof window.dbGetAll !== 'function') return [];
  const storeList = Array.isArray(window.STORES) ? window.STORES : ['settings', 'categories', 'units', 'users'];
  const ops: SyncOp[] = [];
  const nowIso = new Date().toISOString();

  for (const store of storeList) {
    try {
      const items = (await window.dbGetAll(store)) || [];
      for (const item of items) {
        if (!item || item['id'] === undefined || item['id'] === null) continue;
        ops.push({
          op: 'put',
          store,
          recordId: String(item['id']),
          item,
          clientUpdatedAt: nowIso,
        });
      }
    } catch {
      // skip store
    }
  }
  return ops;
}

async function bootstrapFromServer(): Promise<void> {
  if (isBootstrapping) return;
  const base = resolveApiBaseUrl();
  if (base === null || !inMemoryBearerToken) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  isBootstrapping = true;
  try {
    await flushOutbox();

    const res = await apiFetch('/api/sync/bootstrap');
    if (!res.ok) return;
    const data = (await res.json()) as BootstrapResponse;
    if (!data || !data.stores) return;

    const storeList = Array.isArray(window.STORES) ? window.STORES : Object.keys(data.stores);
    const uploadQueue: SyncOp[] = [];
    let localChanged = false;

    const prevAcctSuppress = window.AccountingEngine?._suppressHooks;
    selfHostedSync._suppressSync = true;
    if (window.AccountingEngine) window.AccountingEngine._suppressHooks = true;

    try {
      for (const store of storeList) {
        if (typeof window.dbGetAll !== 'function' || typeof window.dbPut !== 'function' || typeof window.dbDelete !== 'function') {
          continue;
        }

        const localItems = (await window.dbGetAll(store)) || [];
        const localMap = new Map<string, Record<string, unknown>>();
        for (const item of localItems) {
          if (item && item['id'] !== undefined && item['id'] !== null) {
            localMap.set(String(item['id']), item);
          }
        }

        const serverItems = Array.isArray(data.stores[store]) ? data.stores[store] : [];
        const serverMap = new Map<string, Record<string, unknown>>();
        for (const item of serverItems) {
          if (item && item['id'] !== undefined && item['id'] !== null) {
            serverMap.set(String(item['id']), item);
          }
        }

        const tombstoneSet = new Set<string>(
          Array.isArray(data.tombstones?.[store]) ? data.tombstones[store].map(String) : [],
        );

        for (const deletedId of tombstoneSet) {
          if (localMap.has(deletedId)) {
            await window.dbDelete(store, deletedId);
            localMap.delete(deletedId);
            localChanged = true;
          }
        }

        for (const [recId, serverItem] of serverMap.entries()) {
          const localItem = localMap.get(recId);
          if (!localItem) {
            await window.dbPut(store, serverItem);
            localChanged = true;
          } else {
            const serverTs = parseTimestamp(serverItem);
            const localTs = parseTimestamp(localItem);
            if (serverTs > localTs) {
              await window.dbPut(store, serverItem);
              localChanged = true;
            }
          }
        }

        const nowIso = new Date().toISOString();
        for (const [recId, localItem] of localMap.entries()) {
          if (!serverMap.has(recId) && !tombstoneSet.has(recId)) {
            uploadQueue.push({
              op: 'put',
              store,
              recordId: recId,
              item: localItem,
              clientUpdatedAt: nowIso,
            });
          } else if (serverMap.has(recId)) {
            const serverTs = parseTimestamp(serverMap.get(recId));
            const localTs = parseTimestamp(localItem);
            if (localTs > serverTs) {
              uploadQueue.push({
                op: 'put',
                store,
                recordId: recId,
                item: localItem,
                clientUpdatedAt: nowIso,
              });
            }
          }
        }

        if (window.AppStoreCache?.invalidate) {
          window.AppStoreCache.invalidate(store);
        }
      }
    } finally {
      selfHostedSync._suppressSync = false;
      if (window.AccountingEngine) window.AccountingEngine._suppressHooks = prevAcctSuppress;
    }

    if (uploadQueue.length > 0) {
      for (let i = 0; i < uploadQueue.length; i += 500) {
        const chunk = uploadQueue.slice(i, i + 500);
        await apiFetch('/api/sync/batch', {
          method: 'POST',
          body: JSON.stringify({ ops: chunk }),
        });
      }
    }

    if (localChanged && window.App?.navigate) {
      await window.App.navigate(window.App.currentView || 'dashboard', false);
    }
  } catch (err) {
    console.warn('Self-hosted SQLite bootstrap skipped:', err);
  } finally {
    isBootstrapping = false;
  }
}

async function fetchLockScreenDirectory(): Promise<PublicDirectoryUser[]> {
  const base = resolveApiBaseUrl();
  if (base === null) return [];

  try {
    const res = await apiFetch('/api/auth/users');
    if (!res.ok) return [];
    const data = (await res.json()) as { initialized?: boolean; users?: PublicDirectoryUser[] };
    if (!data?.initialized || !Array.isArray(data.users) || !data.users.length) {
      return [];
    }

    // Merge safe display metadata into local IndexedDB users for lock screen selection
    if (typeof window.dbGet === 'function' && typeof window.dbPut === 'function') {
      selfHostedSync._suppressSync = true;
      try {
        for (const u of data.users) {
          const existing = await window.dbGet('users', u.id);
          if (existing) {
            existing['name'] = u.name;
            existing['username'] = u.username;
            existing['role'] = u.role;
            existing['status'] = u.status;
            await window.dbPut('users', existing);
          } else {
            await window.dbPut('users', {
              id: u.id,
              username: u.username,
              name: u.name,
              role: u.role,
              status: u.status,
              twoFactorEnabled: u.twoFactorEnabled,
              remoteDirectoryStub: true,
              createdAt: new Date().toISOString(),
            });
          }
        }
        window.AppStoreCache?.invalidate?.('users');
      } finally {
        selfHostedSync._suppressSync = false;
      }
    }

    return data.users;
  } catch {
    return [];
  }
}

const selfHostedSync: SelfHostedSyncApi = {
  _suppressSync: false,

  isStandaloneOffline() {
    return resolveApiBaseUrl() === null;
  },

  isAuthenticated() {
    return Boolean(inMemoryBearerToken);
  },

  getServerUrl() {
    return getStoredServerUrl();
  },

  setServerUrl(rawUrl: string) {
    const result = normalizeServerUrl(rawUrl);
    if (!result.ok) return result;
    try {
      if (result.normalized) {
        localStorage.setItem(SERVER_URL_STORAGE_KEY, result.normalized);
      } else {
        localStorage.removeItem(SERVER_URL_STORAGE_KEY);
      }
      inMemoryBearerToken = null;
    } catch (err) {
      return {
        ok: false,
        normalized: '',
        error: err instanceof Error ? err.message : 'Unable to save Server URL',
      };
    }
    return result;
  },

  async testServerConnection(rawUrl?: string) {
    const candidate = rawUrl !== undefined ? normalizeServerUrl(rawUrl) : { ok: true, normalized: resolveApiBaseUrl() ?? '' };
    if (!candidate.ok) {
      return { ok: false, error: candidate.error };
    }
    const baseToTest = rawUrl !== undefined ? candidate.normalized : resolveApiBaseUrl();
    if (baseToTest === null || (rawUrl !== undefined && !candidate.normalized)) {
      return { ok: false, error: 'Enter a valid server URL first (e.g. http://192.168.1.50:3000)' };
    }
    try {
      const res = await fetch(`${baseToTest}/api/health`);
      if (!res.ok) {
        return { ok: false, error: `Server responded with status ${res.status}` };
      }
      const data = (await res.json()) as { status?: string; initialized?: boolean };
      return { ok: data?.status === 'ok', initialized: Boolean(data?.initialized) };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Cannot reach self-hosted server',
      };
    }
  },

  fetchLockScreenDirectory,

  async claimFirstRunSetup({ owner, additionalUsers }) {
    const base = resolveApiBaseUrl();
    if (base === null) return false;
    try {
      const initialOps = await collectAllLocalAsOps();
      const res = await apiFetch('/api/auth/claim-setup', {
        method: 'POST',
        body: JSON.stringify({
          owner,
          additionalUsers: additionalUsers || [],
          initialOps: initialOps.slice(0, 1000),
        }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { ok?: boolean; token?: string };
      if (data?.ok && data.token) {
        inMemoryBearerToken = data.token;
        setTimeout(() => void flushOutbox(), 250);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  async authenticateLogin({ userId, username, credential, localVerified, localUser }) {
    const base = resolveApiBaseUrl();
    if (base === null) {
      return { verified: Boolean(localVerified), offlineFallback: true };
    }

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ userId, username, credential }),
      });

      if (res.ok) {
        const data = (await res.json()) as { token?: string; user?: PublicDirectoryUser };
        if (data?.token) {
          inMemoryBearerToken = data.token;
          setTimeout(() => void bootstrapFromServer(), 200);
          return { verified: true, offlineFallback: false, user: data.user };
        }
      }

      // If server returned 401/400, check whether this is a brand-new uninitialized SQLite server migrating an existing shop
      if (localVerified && localUser) {
        try {
          const statusRes = await apiFetch('/api/auth/status');
          if (statusRes.ok) {
            const statusData = (await statusRes.json()) as { initialized?: boolean };
            if (statusData && statusData.initialized === false) {
              const claimed = await selfHostedSync.claimFirstRunSetup({
                owner: {
                  userId: String(localUser['id'] || userId || 'usr_owner_root'),
                  username: String(localUser['username'] || username || 'admin'),
                  name: String(localUser['name'] || 'Owner'),
                  role: String(localUser['role'] || 'owner'),
                  credential,
                  totpSecret: typeof localUser['twoFactorSecret'] === 'string' ? localUser['twoFactorSecret'] : undefined,
                  twoFactorEnabled: localUser['twoFactorEnabled'] !== false && Boolean(localUser['twoFactorSecret']),
                },
              });
              if (claimed) {
                return { verified: true, offlineFallback: false };
              }
            }
          }
        } catch {
          // ignore probe error
        }
      }

      return { verified: false, offlineFallback: false };
    } catch {
      // Server unreachable / offline -> allow local IndexedDB offline resilience
      return { verified: Boolean(localVerified), offlineFallback: true };
    }
  },

  async syncAccountCredential(params) {
    const base = resolveApiBaseUrl();
    if (base === null || !inMemoryBearerToken) return;
    try {
      await apiFetch('/api/auth/sync-users', {
        method: 'POST',
        body: JSON.stringify({ user: params }),
      });
    } catch (err) {
      console.warn('Account credential sync deferred:', err);
    }
  },

  async logout() {
    const base = resolveApiBaseUrl();
    const tokenSnapshot = inMemoryBearerToken;
    inMemoryBearerToken = null;
    if (base !== null && tokenSnapshot) {
      try {
        await fetch(`${base}/api/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenSnapshot}` },
        });
      } catch {
        // ignore network error during logout
      }
    }
  },

  onRecordPut(store, item) {
    if (!store || !item) return;
    const recordId = String(item['id'] ?? '');
    if (!recordId) return;
    enqueueOps([
      {
        op: 'put',
        store,
        recordId,
        item,
        clientUpdatedAt: new Date().toISOString(),
      },
    ]);
  },

  onRecordDelete(store, key) {
    if (!store || key === undefined || key === null) return;
    enqueueOps([
      {
        op: 'delete',
        store,
        recordId: String(key),
        clientUpdatedAt: new Date().toISOString(),
      },
    ]);
  },

  onStoreClear(store) {
    if (!store) return;
    enqueueOps([
      {
        op: 'clear',
        store,
        clientUpdatedAt: new Date().toISOString(),
      },
    ]);
  },

  onTransactionCommitted(ops) {
    if (!Array.isArray(ops) || !ops.length) return;
    const nowIso = new Date().toISOString();
    const mapped: SyncOp[] = [];
    for (const entry of ops) {
      if (!entry || !entry.store) continue;
      if (entry.op === 'put' && entry.item) {
        const recordId = String(entry.item['id'] ?? '');
        if (recordId) {
          mapped.push({ op: 'put', store: entry.store, recordId, item: entry.item, clientUpdatedAt: nowIso });
        }
      } else if (entry.op === 'delete' && entry.key !== undefined) {
        mapped.push({ op: 'delete', store: entry.store, recordId: String(entry.key), clientUpdatedAt: nowIso });
      } else if (entry.op === 'clear') {
        mapped.push({ op: 'clear', store: entry.store, clientUpdatedAt: nowIso });
      }
    }
    enqueueOps(mapped);
  },

  flushOutbox,
  bootstrap: bootstrapFromServer,
};

if (typeof window !== 'undefined') {
  window.SelfHostedSync = selfHostedSync;
  window.CloudSqlSync = selfHostedSync;

  window.addEventListener('online', () => {
    void flushOutbox();
  });

  // Remove stale Google cloud account UI elements if previously injected
  if (typeof document !== 'undefined') {
    document.getElementById('headerCloudAccountBtn')?.remove();
    document.getElementById('mobileCloudAccountBtn')?.remove();
  }
}
