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
  latestRev?: number;
  serverTime: string;
}

interface ChangesResponse {
  sinceRev: number;
  latestRev: number;
  serverTime: string;
  puts: Array<{ store: string; recordId: string; item: Record<string, unknown>; rev: number; serverUpdatedAt: string }>;
  deletes: Array<{ store: string; recordId: string; rev: number; serverUpdatedAt: string }>;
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
const LAST_REV_STORAGE_KEY = 'smp_sql_sync_last_rev_v1';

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
      updateHeaderUI?: () => void;
      onRemoteSyncApplied?: (changedStores: string[]) => Promise<void> | void;
      onRemoteSystemReset?: () => Promise<void> | void;
      onAuthSessionExpired?: () => Promise<void> | void;
    };
    SelfHostedSync?: SelfHostedSyncApi;
    CloudSqlSync?: SelfHostedSyncApi;
  }
}

export interface ServerDatabaseStats {
  engine: string;
  dbSizeBytes: number;
  latestRev: number;
  activeRecordsTotal: number;
  tombstonesTotal: number;
  batchesTotal: number;
  usersTotal: number;
  activeUsersTotal: number;
  storeCounts: Record<string, number>;
  connectedClients: number;
  uptimeSeconds: number;
  serverTime: string;
}

export interface SelfHostedSyncApi {
  _suppressSync: boolean;
  isStandaloneOffline: () => boolean;
  isAuthenticated: () => boolean;
  isRealtimeConnected: () => boolean;
  getLastSyncedRev: () => number;
  getPendingOutboxCount: () => number;
  getServerUrl: () => string;
  getPairingUrl: () => string;
  getSyncStatusInfo: () => {
    standaloneOffline: boolean;
    authenticated: boolean;
    realtimeConnected: boolean;
    lastSyncedRev: number;
    pendingOutboxCount: number;
    serverUrl: string;
    pairingUrl: string;
  };
  setServerUrl: (rawUrl: string) => { ok: boolean; normalized: string; error?: string };
  testServerConnection: (rawUrl?: string) => Promise<{ ok: boolean; initialized?: boolean; latestRev?: number; error?: string }>;
  testNetworkThermalPrinter: (host: string, port?: number) => Promise<{ ok: boolean; host?: string; port?: number; error?: string }>;
  sendNetworkThermalPrint: (host: string, port: number, dataBase64: string) => Promise<{ ok: boolean; bytesSent?: number; host?: string; port?: number; error?: string }>;
  fetchServerStats: () => Promise<{ ok: boolean; stats?: ServerDatabaseStats; error?: string }>;
  downloadServerBackup: () => Promise<{ ok: boolean; blob?: Blob; filename?: string; error?: string }>;
  requestFactoryReset: () => Promise<{ ok: boolean; error?: string }>;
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
    currentCredential?: string;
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
  pullChanges: () => Promise<void>;
  syncNow: () => Promise<void>;
  forceFullResync: () => Promise<void>;
}

// Strictly in-memory session token (never persisted to localStorage or sessionStorage)
let inMemoryBearerToken: string | null = null;
let currentSessionRole: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;
let isBootstrapping = false;
let isPullingChanges = false;
let pendingPullAgain = false;
let nextSeq = Date.now();

const WS_CONNECTING = 0;
const WS_OPEN = 1;

const PRIVILEGED_STORES = new Set<string>([
  'users',
  'settings',
  'auditLogs',
  'auditLog',
  'fiscalClosings',
  'accountingMigrations',
]);

function isWsOpen(ws: WebSocket | null): ws is WebSocket {
  if (!ws) return false;
  const openState = typeof WebSocket !== 'undefined' && typeof WebSocket.OPEN === 'number' ? WebSocket.OPEN : WS_OPEN;
  return ws.readyState === openState;
}

function isWsConnectingOrOpen(ws: WebSocket | null): boolean {
  if (!ws) return false;
  const connectingState = typeof WebSocket !== 'undefined' && typeof WebSocket.CONNECTING === 'number' ? WebSocket.CONNECTING : WS_CONNECTING;
  return ws.readyState === connectingState || isWsOpen(ws);
}

function isPrivilegedSessionRole(role: string | null): boolean {
  if (!role) return true; // Defer server-side enforcement if role not yet populated
  const r = role.trim().toLowerCase();
  return r === 'owner' || r === 'admin';
}

const clientId = `cli_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
let syncSocket: WebSocket | null = null;
let socketAuthenticated = false;
let wsReconnectTimer: ReturnType<typeof setTimeout> | null = null;
let wsReconnectAttempt = 0;
let fallbackInterval: ReturnType<typeof setInterval> | null = null;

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

function resolveWebSocketUrl(): string | null {
  const base = resolveApiBaseUrl();
  if (base === null || typeof window === 'undefined') return null;
  if (!base) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws/sync`;
  }
  if (base.startsWith('https://')) {
    return `wss://${base.slice(8)}/ws/sync`;
  }
  if (base.startsWith('http://')) {
    return `ws://${base.slice(7)}/ws/sync`;
  }
  return null;
}

function getRevStorageKey(): string {
  const base = resolveApiBaseUrl() || window.location.origin || 'same';
  return `${LAST_REV_STORAGE_KEY}:${base}`;
}

function getLastSyncedRev(): number {
  try {
    const raw = localStorage.getItem(getRevStorageKey());
    const n = Number(raw || '0');
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function setLastSyncedRev(rev: number): void {
  try {
    const clean = Number.isFinite(rev) && rev >= 0 ? Math.floor(rev) : 0;
    localStorage.setItem(getRevStorageKey(), String(clean));
  } catch {
    // ignore storage quota errors
  }
}

function handleUnauthorizedSession(): void {
  const hadToken = Boolean(inMemoryBearerToken);
  inMemoryBearerToken = null;
  currentSessionRole = null;
  disconnectRealtimeSocket();
  if (hadToken) {
    window.App?.updateHeaderUI?.();
    void window.App?.onAuthSessionExpired?.();
  }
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
    handleUnauthorizedSession();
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

function getPendingOutboxKeySet(): Set<string> {
  const set = new Set<string>();
  for (const op of readOutbox()) {
    if (op.op === 'clear') {
      set.add(`${op.store}:*`);
    } else {
      const recId = op.recordId || String(op.item?.['id'] ?? '');
      if (recId) set.add(`${op.store}:${recId}`);
    }
  }
  return set;
}

function enqueueOps(newOps: SyncOp[]): void {
  if (!newOps.length) return;
  const base = resolveApiBaseUrl();
  if (base === null) return;

  const queue = readOutbox();
  for (const op of newOps) {
    if (!isPrivilegedSessionRole(currentSessionRole) && PRIVILEGED_STORES.has(op.store)) {
      continue;
    }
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
  scheduleFlush(180);
}

function scheduleFlush(delayMs = 180): void {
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
  let shouldPullGap = false;
  try {
    const chunk = queue.slice(0, 500);
    const flushedSeqs = new Set(chunk.map((op, idx) => op.seq ?? `${op.store}:${op.recordId ?? ''}:${idx}`));
    const res = await apiFetch('/api/sync/batch', {
      method: 'POST',
      body: JSON.stringify({ ops: chunk, clientId }),
    });
    if (res.status === 403) {
      // Remove restricted ops that this role cannot mutate so valid sales keep syncing
      const latest = readOutbox();
      const nonRestricted = latest.filter((op) => !PRIVILEGED_STORES.has(op.store) && op.op !== 'clear');
      writeOutbox(nonRestricted);
      console.warn('Sync skipped restricted store mutation for current role.');
      if (nonRestricted.length > 0 && nonRestricted.length !== latest.length) {
        scheduleFlush(180);
      }
      return;
    }
    if (!res.ok) {
      throw new Error(`Sync failed (${res.status})`);
    }
    const result = (await res.json()) as { applied?: number; rev?: number };
    const latest = readOutbox();
    const remaining = latest.filter((op, idx) => !flushedSeqs.has(op.seq ?? `${op.store}:${op.recordId ?? ''}:${idx}`));
    writeOutbox(remaining);

    if (typeof result?.rev === 'number' && result.rev > 0) {
      const prevRev = getLastSyncedRev();
      if (prevRev > 0 && result.rev === prevRev + 1) {
        setLastSyncedRev(result.rev);
      } else if (result.rev > prevRev) {
        // Concurrent edits occurred on the server from another client; pull the delta cleanly
        shouldPullGap = true;
      }
    }

    if (remaining.length > 0) {
      scheduleFlush(120);
    }
  } catch (err) {
    console.warn('Background SQLite sync deferred (offline/retry on next change):', err);
  } finally {
    isFlushing = false;
  }

  if (shouldPullGap) {
    void pullChangesFromServer();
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

async function notifyRemoteChangesApplied(changedStores: string[]): Promise<void> {
  if (!changedStores.length) return;
  if (typeof window.App?.onRemoteSyncApplied === 'function') {
    await window.App.onRemoteSyncApplied(changedStores);
  } else if (window.App?.navigate) {
    await window.App.navigate(window.App.currentView || 'dashboard', false);
  }
}

async function pullChangesFromServer(): Promise<void> {
  const base = resolveApiBaseUrl();
  if (base === null || !inMemoryBearerToken) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const sinceRev = getLastSyncedRev();
  if (sinceRev <= 0) {
    await bootstrapFromServer();
    return;
  }

  if (isPullingChanges || isBootstrapping) {
    pendingPullAgain = true;
    return;
  }

  isPullingChanges = true;
  try {
    const res = await apiFetch(`/api/sync/changes?since=${sinceRev}`);
    if (!res.ok) return;
    const data = (await res.json()) as ChangesResponse;
    if (!data || typeof data.latestRev !== 'number') return;

    if (data.latestRev < sinceRev) {
      // Server database was reset or rolled back; run full bootstrap
      setLastSyncedRev(0);
      isPullingChanges = false;
      await bootstrapFromServer();
      return;
    }

    if (data.puts.length === 0 && data.deletes.length === 0) {
      if (data.latestRev > sinceRev) {
        setLastSyncedRev(data.latestRev);
      }
      return;
    }

    const pendingKeys = getPendingOutboxKeySet();
    const touchedStores = new Set<string>();
    const prevAcctSuppress = window.AccountingEngine?._suppressHooks;
    selfHostedSync._suppressSync = true;
    if (window.AccountingEngine) window.AccountingEngine._suppressHooks = true;

    try {
      for (const del of data.deletes) {
        if (pendingKeys.has(`${del.store}:*`) || pendingKeys.has(`${del.store}:${del.recordId}`)) {
          continue;
        }
        if (typeof window.dbDelete === 'function') {
          await window.dbDelete(del.store, del.recordId);
          touchedStores.add(del.store);
        }
      }

      for (const put of data.puts) {
        if (pendingKeys.has(`${put.store}:*`) || pendingKeys.has(`${put.store}:${put.recordId}`)) {
          continue;
        }
        if (typeof window.dbPut === 'function' && put.item) {
          await window.dbPut(put.store, put.item);
          touchedStores.add(put.store);
        }
      }

      if (window.AppStoreCache?.invalidate) {
        for (const s of touchedStores) {
          window.AppStoreCache.invalidate(s);
        }
      }
    } finally {
      selfHostedSync._suppressSync = false;
      if (window.AccountingEngine) window.AccountingEngine._suppressHooks = prevAcctSuppress;
    }

    setLastSyncedRev(data.latestRev);

    if (touchedStores.size > 0) {
      if (touchedStores.has('users')) {
        void fetchLockScreenDirectory();
      }
      await notifyRemoteChangesApplied(Array.from(touchedStores));
    }
  } catch (err) {
    console.warn('Incremental delta sync skipped:', err);
  } finally {
    isPullingChanges = false;
    if (pendingPullAgain) {
      pendingPullAgain = false;
      setTimeout(() => void pullChangesFromServer(), 60);
    }
  }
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
    const touchedStores = new Set<string>();
    const pendingKeys = getPendingOutboxKeySet();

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
          if (localMap.has(deletedId) && !pendingKeys.has(`${store}:${deletedId}`)) {
            await window.dbDelete(store, deletedId);
            localMap.delete(deletedId);
            touchedStores.add(store);
          }
        }

        for (const [recId, serverItem] of serverMap.entries()) {
          if (pendingKeys.has(`${store}:${recId}`) || pendingKeys.has(`${store}:*`)) continue;
          const localItem = localMap.get(recId);
          if (!localItem) {
            await window.dbPut(store, serverItem);
            touchedStores.add(store);
          } else {
            const serverTs = parseTimestamp(serverItem);
            const localTs = parseTimestamp(localItem);
            if (serverTs > localTs) {
              await window.dbPut(store, serverItem);
              touchedStores.add(store);
            } else if (serverTs === localTs && JSON.stringify(serverItem) !== JSON.stringify(localItem)) {
              // Equal or missing updatedAt timestamps: server wins as authoritative state
              await window.dbPut(store, serverItem);
              touchedStores.add(store);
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

    let finalRev = typeof data.latestRev === 'number' ? data.latestRev : getLastSyncedRev();

    if (uploadQueue.length > 0) {
      for (let i = 0; i < uploadQueue.length; i += 500) {
        const chunk = uploadQueue.slice(i, i + 500);
        const batchRes = await apiFetch('/api/sync/batch', {
          method: 'POST',
          body: JSON.stringify({ ops: chunk, clientId }),
        });
        if (batchRes.ok) {
          const batchData = (await batchRes.json()) as { rev?: number };
          if (typeof batchData?.rev === 'number') {
            finalRev = batchData.rev;
          }
        }
      }
    }

    setLastSyncedRev(finalRev);

    if (touchedStores.size > 0) {
      await notifyRemoteChangesApplied(Array.from(touchedStores));
    }
  } catch (err) {
    console.warn('Self-hosted SQLite bootstrap skipped:', err);
  } finally {
    isBootstrapping = false;
  }
}

function disconnectRealtimeSocket(): void {
  if (wsReconnectTimer) {
    clearTimeout(wsReconnectTimer);
    wsReconnectTimer = null;
  }
  socketAuthenticated = false;
  if (syncSocket) {
    try {
      syncSocket.onopen = null;
      syncSocket.onmessage = null;
      syncSocket.onclose = null;
      syncSocket.onerror = null;
      syncSocket.close();
    } catch {
      // ignore socket close errors
    }
    syncSocket = null;
  }
}

function scheduleSocketReconnect(): void {
  if (wsReconnectTimer) return;
  if (!inMemoryBearerToken || resolveApiBaseUrl() === null) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const delayMs = Math.min(15000, 1000 * Math.pow(2, Math.min(wsReconnectAttempt, 4)));
  wsReconnectAttempt++;
  wsReconnectTimer = setTimeout(() => {
    wsReconnectTimer = null;
    connectRealtimeSocket();
  }, delayMs);
}

function connectRealtimeSocket(): void {
  if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
  const wsUrl = resolveWebSocketUrl();
  if (!wsUrl || !inMemoryBearerToken) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  if (isWsConnectingOrOpen(syncSocket)) {
    return;
  }

  disconnectRealtimeSocket();

  try {
    const ws = new WebSocket(wsUrl);
    syncSocket = ws;

    ws.onopen = () => {
      wsReconnectAttempt = 0;
      if (!inMemoryBearerToken) {
        ws.close();
        return;
      }
      try {
        ws.send(JSON.stringify({ type: 'auth', token: inMemoryBearerToken, clientId }));
      } catch {
        // ignore send error; close handler will reconnect
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data || '')) as {
          type?: string;
          rev?: number;
          latestRev?: number;
          sourceClientId?: string;
        };
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'auth:ok') {
          socketAuthenticated = true;
          window.App?.updateHeaderUI?.();
          const serverRev = Number(msg.latestRev ?? 0);
          const localRev = getLastSyncedRev();
          if (localRev === 0 || serverRev > localRev) {
            void pullChangesFromServer();
          }
          return;
        }

        if (msg.type === 'auth:error') {
          handleUnauthorizedSession();
          return;
        }

        if (msg.type === 'sync:changed') {
          const incomingRev = Number(msg.rev ?? 0);
          const localRev = getLastSyncedRev();
          if (msg.sourceClientId === clientId && incomingRev === localRev) {
            return;
          }
          if (incomingRev > localRev || localRev === 0) {
            void pullChangesFromServer();
          }
          return;
        }

        if (msg.type === 'users:changed') {
          void fetchLockScreenDirectory();
          return;
        }

        if (msg.type === 'system:reset') {
          setLastSyncedRev(0);
          writeOutbox([]);
          void window.App?.onRemoteSystemReset?.();
          return;
        }

        if (msg.type === 'pong') {
          const serverRev = Number(msg.latestRev ?? 0);
          if (serverRev > getLastSyncedRev()) {
            void pullChangesFromServer();
          }
        }
      } catch {
        // ignore invalid frames
      }
    };

    ws.onclose = () => {
      if (syncSocket === ws) {
        syncSocket = null;
      }
      socketAuthenticated = false;
      window.App?.updateHeaderUI?.();
      scheduleSocketReconnect();
    };

    ws.onerror = () => {
      // onclose fires right after onerror and schedules reconnect
    };
  } catch {
    scheduleSocketReconnect();
  }
}

function ensureFallbackHeartbeat(): void {
  if (fallbackInterval) return;
  fallbackInterval = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!inMemoryBearerToken || resolveApiBaseUrl() === null) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    if (isWsOpen(syncSocket) && socketAuthenticated) {
      try {
        syncSocket.send(JSON.stringify({ type: 'ping' }));
      } catch {
        connectRealtimeSocket();
      }
    } else {
      connectRealtimeSocket();
      void pullChangesFromServer();
    }
  }, 12000);
}

async function fetchLockScreenDirectory(): Promise<PublicDirectoryUser[]> {
  const base = resolveApiBaseUrl();
  if (base === null || !inMemoryBearerToken) return [];

  try {
    const res = await apiFetch('/api/auth/users');
    if (!res.ok) return [];
    const data = (await res.json()) as { initialized?: boolean; users?: PublicDirectoryUser[] };
    if (!data?.initialized || !Array.isArray(data.users) || !data.users.length) {
      return [];
    }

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
            existing['twoFactorEnabled'] = u.twoFactorEnabled;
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

  isRealtimeConnected() {
    return Boolean(inMemoryBearerToken && isWsOpen(syncSocket) && socketAuthenticated);
  },

  getLastSyncedRev,

  getPendingOutboxCount() {
    return readOutbox().length;
  },

  getServerUrl() {
    return getStoredServerUrl();
  },

  getPairingUrl() {
    const stored = getStoredServerUrl();
    if (stored) return stored;
    if (typeof window !== 'undefined' && !isCapacitorOrFileRuntime() && window.location.protocol !== 'file:') {
      return window.location.origin;
    }
    return '';
  },

  getSyncStatusInfo() {
    return {
      standaloneOffline: resolveApiBaseUrl() === null,
      authenticated: Boolean(inMemoryBearerToken),
      realtimeConnected: Boolean(inMemoryBearerToken && isWsOpen(syncSocket) && socketAuthenticated),
      lastSyncedRev: getLastSyncedRev(),
      pendingOutboxCount: readOutbox().length,
      serverUrl: getStoredServerUrl(),
      pairingUrl: selfHostedSync.getPairingUrl(),
    };
  },

  setServerUrl(rawUrl: string) {
    const result = normalizeServerUrl(rawUrl);
    if (!result.ok) return result;
    try {
      disconnectRealtimeSocket();
      if (result.normalized) {
        localStorage.setItem(SERVER_URL_STORAGE_KEY, result.normalized);
      } else {
        localStorage.removeItem(SERVER_URL_STORAGE_KEY);
      }
      inMemoryBearerToken = null;
      setLastSyncedRev(0);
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
      const data = (await res.json()) as { status?: string; initialized?: boolean; latestRev?: number };
      return {
        ok: data?.status === 'ok',
        initialized: Boolean(data?.initialized),
        latestRev: typeof data?.latestRev === 'number' ? data.latestRev : undefined,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Cannot reach self-hosted server',
      };
    }
  },

  async fetchServerStats() {
    const base = resolveApiBaseUrl();
    if (base === null || !inMemoryBearerToken) {
      return { ok: false, error: 'Not authenticated with server' };
    }
    try {
      const res = await apiFetch('/api/sync/stats');
      if (!res.ok) {
        return { ok: false, error: `Failed to fetch server stats (${res.status})` };
      }
      const stats = (await res.json()) as ServerDatabaseStats;
      return { ok: true, stats };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to reach server',
      };
    }
  },

  async downloadServerBackup() {
    const base = resolveApiBaseUrl();
    if (base === null || !inMemoryBearerToken) {
      return { ok: false, error: 'Sign in with an online server session first' };
    }
    try {
      const res = await apiFetch('/api/sync/backup');
      if (!res.ok) {
        let msg = `Backup download failed (${res.status})`;
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) msg = errJson.error;
        } catch (err) {
          console.warn('Failed to parse backup error JSON:', err instanceof Error ? err.message : err);
        }
        return { ok: false, error: msg };
      }
      const blob = await res.blob();
      const disp = res.headers.get('Content-Disposition') || '';
      const match = disp.match(/filename="?([^"]+)"?/i);
      const filename = match?.[1] || `ShopManagement_SQLite_Backup_${new Date().toISOString().slice(0, 10)}.sqlite`;
      return { ok: true, blob, filename };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to download backup',
      };
    }
  },

  async requestFactoryReset() {
    const base = resolveApiBaseUrl();
    if (base === null) {
      return { ok: true };
    }
    if (!inMemoryBearerToken) {
      return { ok: false, error: 'Owner authentication is required for server factory reset' };
    }
    try {
      const res = await apiFetch('/api/system/factory-reset', {
        method: 'POST',
        body: JSON.stringify({ confirm: 'FACTORY_RESET' }),
      });
      if (!res.ok) {
        let msg = `Factory reset failed (${res.status})`;
        try {
          const data = (await res.json()) as { error?: string };
          if (data?.error) msg = data.error;
        } catch (err) {
          console.warn('Failed to parse factory reset error JSON:', err instanceof Error ? err.message : err);
        }
        return { ok: false, error: msg };
      }
      setLastSyncedRev(0);
      writeOutbox([]);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to reach server for factory reset',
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
        currentSessionRole = owner.role || 'owner';
        ensureFallbackHeartbeat();
        connectRealtimeSocket();
        setTimeout(() => void flushOutbox(), 200);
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
          currentSessionRole = data.user?.role || null;
          ensureFallbackHeartbeat();
          connectRealtimeSocket();
          setTimeout(() => void selfHostedSync.syncNow(), 120);
          return { verified: true, offlineFallback: false, user: data.user };
        }
      }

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
    currentSessionRole = null;
    disconnectRealtimeSocket();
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
  pullChanges: pullChangesFromServer,
  async syncNow() {
    await flushOutbox();
    await pullChangesFromServer();
    connectRealtimeSocket();
  },
  async forceFullResync() {
    await flushOutbox();
    await bootstrapFromServer();
    connectRealtimeSocket();
  },
  async testNetworkThermalPrinter(host: string, port = 9100) {
    try {
      const res = await apiFetch('/api/printer/network-test', {
        method: 'POST',
        body: JSON.stringify({ host, port }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; host?: string; port?: number; error?: string };
      if (!res.ok || !json.ok) {
        return { ok: false, error: json.error || `HTTP ${res.status}` };
      }
      return { ok: true, host: json.host, port: json.port };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network printer test failed' };
    }
  },
  async sendNetworkThermalPrint(host: string, port: number, dataBase64: string) {
    try {
      const res = await apiFetch('/api/printer/network-print', {
        method: 'POST',
        body: JSON.stringify({ host, port, dataBase64 }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; bytesSent?: number; host?: string; port?: number; error?: string };
      if (!res.ok || !json.ok) {
        return { ok: false, error: json.error || `HTTP ${res.status}` };
      }
      return { ok: true, bytesSent: json.bytesSent, host: json.host, port: json.port };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network print failed' };
    }
  },
};

if (typeof window !== 'undefined') {
  window.SelfHostedSync = selfHostedSync;
  window.CloudSqlSync = selfHostedSync;

  window.addEventListener('online', () => {
    void selfHostedSync.syncNow();
    window.App?.updateHeaderUI?.();
  });

  window.addEventListener('offline', () => {
    disconnectRealtimeSocket();
    window.App?.updateHeaderUI?.();
  });

  window.addEventListener('focus', () => {
    if (inMemoryBearerToken && resolveApiBaseUrl() !== null) {
      connectRealtimeSocket();
      void pullChangesFromServer();
    }
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && inMemoryBearerToken && resolveApiBaseUrl() !== null) {
        connectRealtimeSocket();
        void pullChangesFromServer();
      }
    });

    document.getElementById('headerCloudAccountBtn')?.remove();
    document.getElementById('mobileCloudAccountBtn')?.remove();
  }
}
