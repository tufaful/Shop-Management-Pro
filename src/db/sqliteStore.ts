import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const ALLOWED_STORES = new Set<string>([
  'users',
  'products',
  'categories',
  'sales',
  'saleItems',
  'purchases',
  'purchaseItems',
  'customers',
  'suppliers',
  'customerPayments',
  'supplierPayments',
  'income',
  'expenses',
  'stockMovements',
  'invoices',
  'settings',
  'auditLogs',
  'auditLog',
  'units',
  'cashClosings',
  'heldCarts',
  'salesReturns',
  'purchaseReturns',
  'capital',
  'recurringTransactions',
  'batches',
  'recycleBin',
  'fiscalClosings',
  'vat_ledger',
  'bankAccounts',
  'bankTransactions',
  'emiPlans',
  'staffAttendance',
  'staffPayroll',
  'staffLeaves',
  'staffLoans',
  'deliveries',
  'warrantyClaims',
  'quotations',
  'purchaseOrders',
  'stockAudits',
  'damageWriteOffs',
  'chequeRegister',
  'discountCoupons',
  'fixedAssets',
  'chartOfAccounts',
  'journalEntries',
  'generalLedger',
  'accountingMigrations',
]);

export interface SyncOperation {
  op: 'put' | 'delete' | 'clear';
  store: string;
  recordId?: string;
  item?: Record<string, unknown>;
  clientUpdatedAt?: string;
}

export interface AuthUserRow {
  user_id: string;
  username: string;
  name: string;
  role: string;
  status: string;
  password_salt: string;
  password_hash: string;
  totp_secret: string | null;
  two_factor_enabled: number;
  created_at: string;
  updated_at: string;
}

export interface PublicAuthUser {
  id: string;
  username: string;
  name: string;
  role: string;
  status: string;
  twoFactorEnabled: boolean;
}

export interface ClaimUserInput {
  userId: string;
  username: string;
  name: string;
  role: string;
  status?: string;
  credential: string;
  totpSecret?: string;
  twoFactorEnabled?: boolean;
}

function resolveDatabasePath(): string {
  const rawPath = (process.env.SQLITE_DB_PATH || '').trim() || './data/shop_management.sqlite';
  const resolved = path.resolve(process.cwd(), rawPath);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });
  return resolved;
}

let dbInstance: DatabaseSync | null = null;

export function resetSqliteDatabase(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch (e) {
      console.warn('Error closing sqlite instance during reset:', e);
    }
    dbInstance = null;
  }
  const dbPath = resolveDatabasePath();
  for (const targetPath of [dbPath, dbPath + '-wal', dbPath + '-shm']) {
    try {
      if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
    } catch (err) {
      console.error(`Failed to remove SQLite file during reset (${targetPath}):`, err);
    }
  }
}

export function getSqliteDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dbPath = resolveDatabasePath();
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS auth_users (
      user_id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      totp_secret TEXT,
      two_factor_enabled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shop_records (
      store_name TEXT NOT NULL,
      record_id TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      client_updated_at TEXT NOT NULL,
      server_updated_at TEXT NOT NULL,
      PRIMARY KEY (store_name, record_id)
    );

    CREATE INDEX IF NOT EXISTS idx_shop_records_store_deleted
      ON shop_records (store_name, deleted);

    CREATE TABLE IF NOT EXISTS sync_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id TEXT NOT NULL,
      ops_count INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS revoked_sessions (
      jti TEXT PRIMARY KEY,
      exp_sec INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_revoked_sessions_exp
      ON revoked_sessions (exp_sec);

    CREATE TABLE IF NOT EXISTS login_rate_limits (
      bucket_key TEXT PRIMARY KEY,
      attempt_count INTEGER NOT NULL,
      reset_at_ms INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_login_rate_limits_reset
      ON login_rate_limits (reset_at_ms);
  `);

  // Safe schema migration for existing SQLite databases: add monotonic revision column `rev`
  const cols = db.prepare('PRAGMA table_info(shop_records)').all() as unknown as Array<{ name: string }>;
  const hasRevCol = cols.some((c) => c.name === 'rev');
  if (!hasRevCol) {
    db.exec(`
      ALTER TABLE shop_records ADD COLUMN rev INTEGER NOT NULL DEFAULT 0;
      UPDATE shop_records SET rev = 1 WHERE rev = 0;
    `);
  }
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_shop_records_rev ON shop_records (rev);
  `);

  const revMeta = db.prepare("SELECT value FROM sync_meta WHERE key = 'latest_rev'").get() as { value?: string } | undefined;
  if (!revMeta) {
    const maxRow = db.prepare('SELECT COALESCE(MAX(rev), 0) AS max_rev FROM shop_records').get() as { max_rev?: number } | undefined;
    const initialRev = Number(maxRow?.max_rev ?? 0);
    db.prepare("INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('latest_rev', ?)").run(String(initialRev));
  }

  dbInstance = db;
  return db;
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64);
  return { salt, hash: derived.toString('hex') };
}

export function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  if (!password || !salt || !expectedHex) return false;
  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const actualBuf = crypto.scryptSync(String(password), salt, 64);
    if (expectedBuf.length !== actualBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}

function base32ToBuffer(base32: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = alphabet.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function verifyTotp(secretBase32: string | null | undefined, code: string): boolean {
  const cleanCode = String(code || '').replace(/\s+/g, '');
  if (!secretBase32 || !/^\d{6}$/.test(cleanCode)) return false;

  try {
    const key = base32ToBuffer(secretBase32);
    if (!key.length) return false;

    const currentCounter = Math.floor(Date.now() / 1000 / 30);
    for (let offset = -1; offset <= 1; offset++) {
      const counter = currentCounter + offset;
      const buf = Buffer.alloc(8);
      buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
      buf.writeUInt32BE(counter >>> 0, 4);

      const digest = crypto.createHmac('sha1', key).update(buf).digest();
      const pos = digest[digest.length - 1] & 0x0f;
      const binary =
        ((digest[pos] & 0x7f) << 24) |
        ((digest[pos + 1] & 0xff) << 16) |
        ((digest[pos + 2] & 0xff) << 8) |
        (digest[pos + 3] & 0xff);
      const otp = String(binary % 1_000_000).padStart(6, '0');
      if (crypto.timingSafeEqual(Buffer.from(otp), Buffer.from(cleanCode))) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function countAuthUsers(): number {
  const db = getSqliteDb();
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM auth_users').get() as { cnt: number } | undefined;
  return Number(row?.cnt ?? 0);
}

export function isPrivilegedRole(role: string | undefined): boolean {
  const r = String(role || '').trim().toLowerCase();
  return r === 'owner' || r === 'admin';
}

export const PRIVILEGED_WRITE_STORES = new Set<string>([
  'users',
  'settings',
  'auditLogs',
  'auditLog',
  'fiscalClosings',
  'accountingMigrations',
]);

export const PROTECTED_CLEAR_STORES = new Set<string>([
  'users',
  'settings',
  'auditLogs',
  'auditLog',
  'fiscalClosings',
  'accountingMigrations',
  'sales',
  'saleItems',
  'purchases',
  'purchaseItems',
  'customers',
  'suppliers',
  'customerPayments',
  'supplierPayments',
  'journalEntries',
  'generalLedger',
  'chartOfAccounts',
  'bankAccounts',
  'bankTransactions',
  'cashClosings',
  'invoices',
  'income',
  'expenses',
  'capital',
  'fixedAssets',
  'emiPlans',
  'vat_ledger',
  'staffPayroll',
  'staffAttendance',
  'staffLeaves',
  'staffLoans',
]);

const SENSITIVE_USER_FIELDS = [
  'passwordHash',
  'twoFactorSecret',
  'pin',
  'hashedPin',
  'pinSalt',
  'masterRecoveryKey',
];

const SENSITIVE_SETTINGS_FIELDS = [
  'hashedPin',
  'pinSalt',
  'masterRecoveryKey',
];

export function sanitizeRecordForRole(
  storeName: string,
  item: Record<string, unknown>,
  viewerRole?: string,
  viewerUserId?: string,
): Record<string, unknown> {
  if (!item || typeof item !== 'object') return item;
  if (isPrivilegedRole(viewerRole)) return item;

  if (storeName === 'users') {
    const recId = String(item['id'] ?? '');
    const copy: Record<string, unknown> = { ...item };
    // Never expose other users' password hashes or 2FA secrets to lower-privileged roles
    if (!viewerUserId || recId !== viewerUserId) {
      for (const f of SENSITIVE_USER_FIELDS) {
        if (f in copy) delete copy[f];
      }
    } else {
      // Even for self, remove legacy plaintext pin & master recovery key
      delete copy['pin'];
      delete copy['masterRecoveryKey'];
    }
    return copy;
  }

  if (storeName === 'settings') {
    const copy: Record<string, unknown> = { ...item };
    for (const f of SENSITIVE_SETTINGS_FIELDS) {
      if (f in copy) delete copy[f];
    }
    return copy;
  }

  return item;
}

export function checkSyncOpsAuthorization(
  ops: SyncOperation[],
  viewerRole: string,
): { allowed: boolean; blockedStore?: string; blockedOp?: string } {
  if (isPrivilegedRole(viewerRole)) {
    return { allowed: true };
  }
  for (const op of ops) {
    if (PRIVILEGED_WRITE_STORES.has(op.store)) {
      return { allowed: false, blockedStore: op.store, blockedOp: op.op };
    }
    if (op.op === 'clear' && PROTECTED_CLEAR_STORES.has(op.store)) {
      return { allowed: false, blockedStore: op.store, blockedOp: op.op };
    }
  }
  return { allowed: true };
}

export function revokeTokenInDb(jti: string, expSec: number): void {
  if (!jti) return;
  const db = getSqliteDb();
  db.prepare(
    'INSERT OR REPLACE INTO revoked_sessions (jti, exp_sec) VALUES (?, ?)',
  ).run(jti, Math.floor(expSec));
}

export function isTokenRevokedInDb(jti: string): boolean {
  if (!jti) return true;
  const db = getSqliteDb();
  const row = db
    .prepare('SELECT exp_sec FROM revoked_sessions WHERE jti = ? LIMIT 1')
    .get(jti) as { exp_sec?: number } | undefined;
  return Boolean(row);
}

export function checkAndRecordLoginAttempt(
  bucketKey: string,
  maxAttempts = 25,
  windowMs = 5 * 60 * 1000,
): boolean {
  const db = getSqliteDb();
  const now = Date.now();
  const existing = db
    .prepare('SELECT attempt_count, reset_at_ms FROM login_rate_limits WHERE bucket_key = ? LIMIT 1')
    .get(bucketKey) as { attempt_count: number; reset_at_ms: number } | undefined;

  if (!existing || Number(existing.reset_at_ms) <= now) {
    db.prepare(
      'INSERT OR REPLACE INTO login_rate_limits (bucket_key, attempt_count, reset_at_ms) VALUES (?, 1, ?)',
    ).run(bucketKey, now + windowMs);
    return true;
  }

  const nextCount = Number(existing.attempt_count) + 1;
  if (Number(existing.attempt_count) >= maxAttempts) {
    return false;
  }

  db.prepare('UPDATE login_rate_limits SET attempt_count = ? WHERE bucket_key = ?').run(
    nextCount,
    bucketKey,
  );
  return true;
}

export function clearLoginAttempt(bucketKey: string): void {
  const db = getSqliteDb();
  db.prepare('DELETE FROM login_rate_limits WHERE bucket_key = ?').run(bucketKey);
}

export function pruneExpiredSecurityRecords(): void {
  const db = getSqliteDb();
  const nowSec = Math.floor(Date.now() / 1000);
  const nowMs = Date.now();
  try {
    db.prepare('DELETE FROM revoked_sessions WHERE exp_sec <= ?').run(nowSec);
    db.prepare('DELETE FROM login_rate_limits WHERE reset_at_ms <= ?').run(nowMs);
  } catch {
    // ignore cleanup error
  }
}

export function listPublicUsers(): PublicAuthUser[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT user_id, username, name, role, status, two_factor_enabled
       FROM auth_users
       ORDER BY CASE WHEN role = 'owner' THEN 0 WHEN role = 'admin' THEN 1 ELSE 2 END, created_at ASC`,
    )
    .all() as unknown as Array<{
    user_id: string;
    username: string;
    name: string;
    role: string;
    status: string;
    two_factor_enabled: number;
  }>;

  return rows.map((r) => ({
    id: r.user_id,
    username: r.username,
    name: r.name,
    role: r.role,
    status: r.status,
    twoFactorEnabled: r.two_factor_enabled === 1,
  }));
}

export function findAuthUser(userId?: string, username?: string): AuthUserRow | null {
  const db = getSqliteDb();
  if (userId) {
    const byId = db
      .prepare('SELECT * FROM auth_users WHERE user_id = ? LIMIT 1')
      .get(userId) as unknown as AuthUserRow | undefined;
    if (byId) return byId;
  }
  if (username) {
    const normalized = username.trim().toLowerCase();
    const byName = db
      .prepare('SELECT * FROM auth_users WHERE LOWER(username) = ? LIMIT 1')
      .get(normalized) as unknown as AuthUserRow | undefined;
    if (byName) return byName;
  }
  return null;
}

function getLatestRevFromDb(db: DatabaseSync): number {
  const row = db.prepare("SELECT value FROM sync_meta WHERE key = 'latest_rev'").get() as { value?: string } | undefined;
  if (row && row.value !== undefined) {
    const parsed = Number(row.value);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  const maxRow = db.prepare('SELECT COALESCE(MAX(rev), 0) AS max_rev FROM shop_records').get() as { max_rev?: number } | undefined;
  return Number(maxRow?.max_rev ?? 0);
}

function executeSyncOpsOnOpenTx(
  db: DatabaseSync,
  actorUserId: string,
  ops: SyncOperation[],
): { applied: number; rev: number; changedStores: string[] } {
  const currentRev = getLatestRevFromDb(db);
  if (!ops.length) return { applied: 0, rev: currentRev, changedStores: [] };

  const nextRev = currentRev + 1;
  const nowIso = new Date().toISOString();
  const upsertStmt = db.prepare(
    `INSERT INTO shop_records (store_name, record_id, payload_json, deleted, client_updated_at, server_updated_at, rev)
     VALUES (?, ?, ?, 0, ?, ?, ?)
     ON CONFLICT (store_name, record_id) DO UPDATE SET
       payload_json = excluded.payload_json,
       deleted = 0,
       client_updated_at = excluded.client_updated_at,
       server_updated_at = excluded.server_updated_at,
       rev = excluded.rev`,
  );
  const deleteStmt = db.prepare(
    `INSERT INTO shop_records (store_name, record_id, payload_json, deleted, client_updated_at, server_updated_at, rev)
     VALUES (?, ?, '{}', 1, ?, ?, ?)
     ON CONFLICT (store_name, record_id) DO UPDATE SET
       payload_json = '{}',
       deleted = 1,
       client_updated_at = excluded.client_updated_at,
       server_updated_at = excluded.server_updated_at,
       rev = excluded.rev`,
  );
  const clearStmt = db.prepare(
    `UPDATE shop_records
     SET payload_json = '{}', deleted = 1, client_updated_at = ?, server_updated_at = ?, rev = ?
     WHERE store_name = ? AND deleted = 0`,
  );

  let appliedCount = 0;
  const changedStoreSet = new Set<string>();

  for (const op of ops) {
    if (!op || !ALLOWED_STORES.has(op.store)) continue;
    const clientTs = op.clientUpdatedAt || nowIso;

    if (op.op === 'put' && op.item && typeof op.item === 'object') {
      const recId = String(op.recordId || op.item['id'] || '').trim();
      if (!recId) continue;
      upsertStmt.run(op.store, recId, JSON.stringify(op.item), clientTs, nowIso, nextRev);
      changedStoreSet.add(op.store);
      appliedCount++;
    } else if (op.op === 'delete' && op.recordId) {
      deleteStmt.run(op.store, String(op.recordId), clientTs, nowIso, nextRev);
      changedStoreSet.add(op.store);
      appliedCount++;
    } else if (op.op === 'clear') {
      clearStmt.run(clientTs, nowIso, nextRev, op.store);
      changedStoreSet.add(op.store);
      appliedCount++;
    }
  }

  let finalRev = currentRev;
  if (appliedCount > 0) {
    finalRev = nextRev;
    db.prepare("INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('latest_rev', ?)").run(String(finalRev));
    db.prepare('INSERT INTO sync_batches (actor_user_id, ops_count, created_at) VALUES (?, ?, ?)').run(
      actorUserId,
      appliedCount,
      nowIso,
    );
  }

  return {
    applied: appliedCount,
    rev: finalRev,
    changedStores: Array.from(changedStoreSet),
  };
}

export function claimFirstRunSetup(params: {
  owner: ClaimUserInput;
  additionalUsers?: ClaimUserInput[];
  initialOps?: SyncOperation[];
  allowOverwriteIfAuthenticatedAdmin?: boolean;
}): { claimed: boolean; owner: PublicAuthUser; usersCount: number } {
  const db = getSqliteDb();
  const nowIso = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM auth_users').get() as { cnt: number };
    const existingCount = Number(countRow?.cnt ?? 0);

    if (existingCount > 0 && !params.allowOverwriteIfAuthenticatedAdmin) {
      db.exec('ROLLBACK');
      throw Object.assign(new Error('Server already initialized'), { statusCode: 409 });
    }

    const insertUserStmt = db.prepare(
      `INSERT INTO auth_users (
         user_id, username, name, role, status,
         password_salt, password_hash, totp_secret, two_factor_enabled,
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id) DO UPDATE SET
         username = excluded.username,
         name = excluded.name,
         role = excluded.role,
         status = excluded.status,
         password_salt = excluded.password_salt,
         password_hash = excluded.password_hash,
         totp_secret = excluded.totp_secret,
         two_factor_enabled = excluded.two_factor_enabled,
         updated_at = excluded.updated_at`,
    );

    const allToInsert = [params.owner, ...(params.additionalUsers ?? [])];
    for (const u of allToInsert) {
      const cleanId = String(u.userId || '').trim();
      const cleanUsername = String(u.username || '').trim().toLowerCase();
      if (!cleanId || !cleanUsername || !u.credential) continue;
      const { salt, hash } = hashPassword(u.credential);
      insertUserStmt.run(
        cleanId,
        cleanUsername,
        String(u.name || cleanUsername).trim(),
        String(u.role || 'cashier').trim(),
        String(u.status || 'active').trim(),
        salt,
        hash,
        u.totpSecret ? String(u.totpSecret) : null,
        u.twoFactorEnabled ? 1 : 0,
        nowIso,
        nowIso,
      );
    }

    if (params.initialOps && params.initialOps.length > 0) {
      executeSyncOpsOnOpenTx(db, params.owner.userId, params.initialOps);
    }

    const finalCount = Number(
      (db.prepare('SELECT COUNT(*) AS cnt FROM auth_users').get() as { cnt: number }).cnt ?? 0,
    );
    db.exec('COMMIT');

    return {
      claimed: true,
      owner: {
        id: params.owner.userId,
        username: params.owner.username.trim().toLowerCase(),
        name: params.owner.name,
        role: params.owner.role || 'owner',
        status: params.owner.status || 'active',
        twoFactorEnabled: Boolean(params.owner.twoFactorEnabled),
      },
      usersCount: finalCount,
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // already rolled back
    }
    throw err;
  }
}

export function upsertAuthUser(input: {
  userId: string;
  username: string;
  name: string;
  role: string;
  status?: string;
  newCredential?: string;
  totpSecret?: string | null;
  twoFactorEnabled?: boolean;
}): PublicAuthUser {
  const db = getSqliteDb();
  const nowIso = new Date().toISOString();
  const existing = db
    .prepare('SELECT * FROM auth_users WHERE user_id = ? LIMIT 1')
    .get(input.userId) as unknown as AuthUserRow | undefined;

  if (!existing && !input.newCredential) {
    throw Object.assign(new Error('Password/PIN required when creating a new user'), { statusCode: 400 });
  }

  let salt = existing?.password_salt ?? '';
  let hash = existing?.password_hash ?? '';
  if (input.newCredential && input.newCredential.trim().length > 0) {
    const generated = hashPassword(input.newCredential.trim());
    salt = generated.salt;
    hash = generated.hash;
  }

  const nextTotp =
    input.totpSecret !== undefined ? input.totpSecret : (existing?.totp_secret ?? null);
  const next2FA =
    input.twoFactorEnabled !== undefined
      ? input.twoFactorEnabled
        ? 1
        : 0
      : (existing?.two_factor_enabled ?? 0);

  db.prepare(
    `INSERT INTO auth_users (
       user_id, username, name, role, status,
       password_salt, password_hash, totp_secret, two_factor_enabled,
       created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET
       username = excluded.username,
       name = excluded.name,
       role = excluded.role,
       status = excluded.status,
       password_salt = excluded.password_salt,
       password_hash = excluded.password_hash,
       totp_secret = excluded.totp_secret,
       two_factor_enabled = excluded.two_factor_enabled,
       updated_at = excluded.updated_at`,
  ).run(
    input.userId,
    input.username.trim().toLowerCase(),
    input.name.trim(),
    input.role.trim(),
    (input.status || 'active').trim(),
    salt,
    hash,
    nextTotp,
    next2FA,
    existing?.created_at ?? nowIso,
    nowIso,
  );

  return {
    id: input.userId,
    username: input.username.trim().toLowerCase(),
    name: input.name.trim(),
    role: input.role.trim(),
    status: (input.status || 'active').trim(),
    twoFactorEnabled: next2FA === 1,
  };
}

export function getLatestRevision(): number {
  const db = getSqliteDb();
  return getLatestRevFromDb(db);
}

export function applySyncBatch(
  actorUserId: string,
  ops: SyncOperation[],
): { ok: true; applied: number; rev: number; changedStores: string[]; serverTime: string } {
  const db = getSqliteDb();
  const serverTime = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    const result = executeSyncOpsOnOpenTx(db, actorUserId, ops);
    db.exec('COMMIT');
    return {
      ok: true,
      applied: result.applied,
      rev: result.rev,
      changedStores: result.changedStores,
      serverTime,
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}

export function getBootstrapData(
  viewerRole?: string,
  viewerUserId?: string,
): {
  stores: Record<string, Record<string, unknown>[]>;
  tombstones: Record<string, string[]>;
  latestRev: number;
  serverTime: string;
} {
  const db = getSqliteDb();
  const latestRev = getLatestRevFromDb(db);
  const rows = db
    .prepare('SELECT store_name, record_id, payload_json, deleted FROM shop_records')
    .all() as unknown as Array<{
    store_name: string;
    record_id: string;
    payload_json: string;
    deleted: number;
  }>;

  const stores: Record<string, Record<string, unknown>[]> = {};
  const tombstones: Record<string, string[]> = {};

  for (const row of rows) {
    if (!ALLOWED_STORES.has(row.store_name)) continue;
    if (row.deleted === 1) {
      if (!tombstones[row.store_name]) tombstones[row.store_name] = [];
      tombstones[row.store_name].push(row.record_id);
    } else {
      try {
        const parsed = JSON.parse(row.payload_json) as Record<string, unknown>;
        const safeItem = sanitizeRecordForRole(row.store_name, parsed, viewerRole, viewerUserId);
        if (!stores[row.store_name]) stores[row.store_name] = [];
        stores[row.store_name].push(safeItem);
      } catch {
        // skip corrupted row
      }
    }
  }

  return {
    stores,
    tombstones,
    latestRev,
    serverTime: new Date().toISOString(),
  };
}

export function getChangesSince(
  sinceRev: number,
  viewerRole?: string,
  viewerUserId?: string,
): {
  sinceRev: number;
  latestRev: number;
  serverTime: string;
  puts: Array<{ store: string; recordId: string; item: Record<string, unknown>; rev: number; serverUpdatedAt: string }>;
  deletes: Array<{ store: string; recordId: string; rev: number; serverUpdatedAt: string }>;
} {
  const db = getSqliteDb();
  const cleanSince = Number.isFinite(sinceRev) && sinceRev >= 0 ? Math.floor(sinceRev) : 0;
  const latestRev = getLatestRevFromDb(db);
  const serverTime = new Date().toISOString();

  if (cleanSince >= latestRev) {
    return { sinceRev: cleanSince, latestRev, serverTime, puts: [], deletes: [] };
  }

  const rows = db
    .prepare(
      `SELECT store_name, record_id, payload_json, deleted, server_updated_at, rev
       FROM shop_records
       WHERE rev > ?
       ORDER BY rev ASC`,
    )
    .all(cleanSince) as unknown as Array<{
    store_name: string;
    record_id: string;
    payload_json: string;
    deleted: number;
    server_updated_at: string;
    rev: number;
  }>;

  const puts: Array<{ store: string; recordId: string; item: Record<string, unknown>; rev: number; serverUpdatedAt: string }> = [];
  const deletes: Array<{ store: string; recordId: string; rev: number; serverUpdatedAt: string }> = [];

  for (const row of rows) {
    if (!ALLOWED_STORES.has(row.store_name)) continue;
    if (row.deleted === 1) {
      deletes.push({
        store: row.store_name,
        recordId: row.record_id,
        rev: Number(row.rev),
        serverUpdatedAt: row.server_updated_at,
      });
    } else {
      try {
        const parsed = JSON.parse(row.payload_json) as Record<string, unknown>;
        const safeItem = sanitizeRecordForRole(row.store_name, parsed, viewerRole, viewerUserId);
        puts.push({
          store: row.store_name,
          recordId: row.record_id,
          item: safeItem,
          rev: Number(row.rev),
          serverUpdatedAt: row.server_updated_at,
        });
      } catch {
        // skip corrupted row
      }
    }
  }

  return {
    sinceRev: cleanSince,
    latestRev,
    serverTime,
    puts,
    deletes,
  };
}

export function getServerDatabaseStats(): {
  engine: string;
  dbSizeBytes: number;
  latestRev: number;
  activeRecordsTotal: number;
  tombstonesTotal: number;
  batchesTotal: number;
  usersTotal: number;
  activeUsersTotal: number;
  storeCounts: Record<string, number>;
  serverTime: string;
} {
  const db = getSqliteDb();
  const dbPath = resolveDatabasePath();

  let dbSizeBytes = 0;
  for (const suffix of ['', '-wal', '-shm']) {
    try {
      const target = dbPath + suffix;
      if (fs.existsSync(target)) {
        dbSizeBytes += fs.statSync(target).size;
      }
    } catch {
      // ignore stat errors
    }
  }

  const latestRev = getLatestRevFromDb(db);
  const storeRows = db
    .prepare(
      `SELECT store_name, deleted, COUNT(*) AS cnt
       FROM shop_records
       GROUP BY store_name, deleted`,
    )
    .all() as unknown as Array<{ store_name: string; deleted: number; cnt: number }>;

  let activeRecordsTotal = 0;
  let tombstonesTotal = 0;
  const storeCounts: Record<string, number> = {};

  for (const row of storeRows) {
    if (!ALLOWED_STORES.has(row.store_name)) continue;
    const count = Number(row.cnt ?? 0);
    if (row.deleted === 1) {
      tombstonesTotal += count;
    } else {
      activeRecordsTotal += count;
      storeCounts[row.store_name] = count;
    }
  }

  const batchRow = db.prepare('SELECT COUNT(*) AS cnt FROM sync_batches').get() as { cnt?: number } | undefined;
  const usersRow = db
    .prepare(
      `SELECT COUNT(*) AS total_cnt,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_cnt
       FROM auth_users`,
    )
    .get() as { total_cnt?: number; active_cnt?: number } | undefined;

  return {
    engine: 'SQLite (WAL)',
    dbSizeBytes,
    latestRev,
    activeRecordsTotal,
    tombstonesTotal,
    batchesTotal: Number(batchRow?.cnt ?? 0),
    usersTotal: Number(usersRow?.total_cnt ?? 0),
    activeUsersTotal: Number(usersRow?.active_cnt ?? 0),
    storeCounts,
    serverTime: new Date().toISOString(),
  };
}

export function createSqliteBackupBuffer(): Buffer {
  const db = getSqliteDb();
  const tmpRoot = path.resolve(os.tmpdir());
  const fileName = `smp_backup_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.sqlite`;
  const tmpPath = path.resolve(tmpRoot, fileName);

  if (!tmpPath.startsWith(tmpRoot + path.sep)) {
    throw new Error('Invalid temporary backup path');
  }

  try {
    try {
      db.prepare('VACUUM INTO ?').run(tmpPath);
      if (fs.existsSync(tmpPath)) {
        return fs.readFileSync(tmpPath);
      }
    } catch {
      // Fallback: checkpoint WAL and read primary sqlite database file directly
      db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      const dbPath = resolveDatabasePath();
      return fs.readFileSync(dbPath);
    }
    const dbPath = resolveDatabasePath();
    return fs.readFileSync(dbPath);
  } finally {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
  }
}
