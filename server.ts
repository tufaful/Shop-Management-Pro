import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import net from 'node:net';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ALLOWED_STORES,
  applySyncBatch,
  checkAndRecordLoginAttempt,
  checkSyncOpsAuthorization,
  claimFirstRunSetup,
  clearLoginAttempt,
  countAuthUsers,
  createSqliteBackupBuffer,
  findAuthUser,
  getBootstrapData,
  getChangesSince,
  getLatestRevision,
  getServerDatabaseStats,
  getSqliteDb,
  isPrivilegedRole,
  listPublicUsers,
  pruneExpiredSecurityRecords,
  resetSqliteDatabase,
  upsertAuthUser,
  verifyPassword,
  verifyTotp,
  type ClaimUserInput,
  type SyncOperation,
} from './src/db/sqliteStore.ts';
import {
  extractBearerToken,
  issueSessionToken,
  requireAuth,
  revokeSessionToken,
  verifySessionToken,
  type AuthRequest,
} from './src/middleware/selfAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Initialize SQLite database file and schema on startup
getSqliteDb();

app.set('trust proxy', 1);

// Frame-safe HTTP security headers (preserves embedded preview iframe and LAN sync)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Route-scoped payload limits: 20mb only for large sync payloads, 1mb default everywhere else
const syncJsonParser = express.json({ limit: '20mb' });
app.use(['/api/sync/batch', '/api/auth/sync-users'], syncJsonParser);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Origin allowlist for self-hosted web, LAN, and Capacitor Android APK (no wildcard CORS)
const STATIC_ALLOWED_ORIGINS = new Set<string>([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
]);

function getConfiguredOrigins(): Set<string> {
  const raw = (process.env.ALLOWED_ORIGINS || '').trim();
  const extra = new Set<string>(STATIC_ALLOWED_ORIGINS);
  if (raw) {
    for (const part of raw.split(',')) {
      const clean = part.trim().replace(/\/+$/, '');
      if (clean) extra.add(clean);
    }
  }
  return extra;
}

function isOriginAllowed(req: Request, origin: string): boolean {
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (getConfiguredOrigins().has(cleanOrigin)) return true;

  try {
    const parsedOrigin = new URL(cleanOrigin);
    const fwdHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (fwdHost && parsedOrigin.host === fwdHost) {
      return true;
    }
    // Allow local LAN origins on port 3000 or private LAN hostnames for self-hosted shop counters
    const hostname = parsedOrigin.hostname;
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
      hostname.endsWith('.local')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(req, origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// SQLite-backed login rate limiter (brute-force protection that persists across restarts)
function checkLoginRateLimit(key: string): boolean {
  return checkAndRecordLoginAttempt(key, 25, 5 * 60 * 1000);
}

// Periodically prune expired revoked session tokens and rate-limit buckets
const securityCleanupInterval = setInterval(() => {
  pruneExpiredSecurityRecords();
}, 15 * 60 * 1000);
securityCleanupInterval.unref();

function sanitizeSyncOps(rawOps: unknown): SyncOperation[] {
  if (!Array.isArray(rawOps)) return [];
  const sanitizedOps: SyncOperation[] = [];
  for (const raw of rawOps) {
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as Record<string, unknown>;
    const op = entry['op'];
    const store = entry['store'];
    if (
      (op === 'put' || op === 'delete' || op === 'clear') &&
      typeof store === 'string' &&
      ALLOWED_STORES.has(store)
    ) {
      sanitizedOps.push({
        op,
        store,
        recordId: typeof entry['recordId'] === 'string' ? entry['recordId'] : undefined,
        item:
          entry['item'] && typeof entry['item'] === 'object' && !Array.isArray(entry['item'])
            ? (entry['item'] as Record<string, unknown>)
            : undefined,
        clientUpdatedAt:
          typeof entry['clientUpdatedAt'] === 'string' ? entry['clientUpdatedAt'] : undefined,
      });
    }
  }
  return sanitizedOps;
}

interface SyncSocket extends WebSocket {
  isAlive?: boolean;
  authenticated?: boolean;
  userId?: string;
  clientId?: string;
}

const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });

function broadcastSyncEvent(payload: Record<string, unknown>): void {
  const message = JSON.stringify(payload);
  for (const client of wss.clients) {
    const wsClient = client as SyncSocket;
    if (wsClient.authenticated && wsClient.readyState === WebSocket.OPEN) {
      try {
        wsClient.send(message);
      } catch {
        // ignore transient broken pipe; heartbeat will reap dead client
      }
    }
  }
}

app.get('/healthz', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    engine: 'sqlite',
    initialized: countAuthUsers() > 0,
    latestRev: getLatestRevision(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/auth/status', (_req: Request, res: Response) => {
  const userCount = countAuthUsers();
  res.status(200).json({
    initialized: userCount > 0,
    userCount,
    engine: 'sqlite',
  });
});

// Factory reset endpoint: strictly owner/admin authenticated with explicit confirmation
app.post('/api/system/factory-reset', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const requester = req.user!;
    if (!isPrivilegedRole(requester.role)) {
      res.status(403).json({ error: 'Only owners or admins can perform a factory reset' });
      return;
    }
    const confirmToken = String((req.body as { confirm?: unknown })?.confirm || '').trim();
    if (confirmToken !== 'FACTORY_RESET') {
      res.status(400).json({ error: 'Explicit FACTORY_RESET confirmation required' });
      return;
    }
    resetSqliteDatabase();
    getSqliteDb();
    broadcastSyncEvent({
      type: 'system:reset',
      rev: 0,
      serverTime: new Date().toISOString(),
    });
    res.status(200).json({
      success: true,
      message: 'Factory reset completed successfully. Backend initialized to zero state.',
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to reset database: ' + (err?.message || err) });
  }
});

// Authenticated user directory: never exposes accounts to unauthenticated callers
app.get('/api/auth/users', requireAuth, (req: AuthRequest, res: Response) => {
  const users = listPublicUsers();
  const requester = req.user!;
  const visibleUsers = isPrivilegedRole(requester.role)
    ? users
    : users.filter((u) => u.id === requester.userId);
  res.status(200).json({
    initialized: users.length > 0,
    users: visibleUsers,
  });
});

// First-run setup claim (atomic one-time initialization when 0 users exist, or authenticated owner update)
app.post('/api/auth/claim-setup', (req: Request, res: Response) => {
  try {
    const body = req.body as {
      owner?: {
        userId?: string;
        username?: string;
        name?: string;
        role?: string;
        credential?: string;
        totpSecret?: string;
        twoFactorEnabled?: boolean;
      };
      additionalUsers?: Array<{
        userId?: string;
        username?: string;
        name?: string;
        role?: string;
        status?: string;
        credential?: string;
        totpSecret?: string;
        twoFactorEnabled?: boolean;
      }>;
      initialOps?: unknown;
    };

    if (
      !body?.owner ||
      typeof body.owner.username !== 'string' ||
      typeof body.owner.credential !== 'string' ||
      !body.owner.username.trim() ||
      body.owner.credential.trim().length < 4
    ) {
      res.status(400).json({ error: 'Valid owner username and credential (minimum 4 characters) are required' });
      return;
    }

    const existingCount = countAuthUsers();
    let isAuthenticatedOwner = false;
    if (existingCount > 0) {
      const token = extractBearerToken(req);
      const verified = token ? verifySessionToken(token) : null;
      if (!verified || (verified.role !== 'owner' && verified.role !== 'admin')) {
        res.status(409).json({ error: 'Server is already initialized. Please sign in.' });
        return;
      }
      isAuthenticatedOwner = true;
    }

    const requestedOwnerRole = typeof body.owner.role === 'string' ? body.owner.role.trim().toLowerCase() : 'owner';
    const safeOwnerRole = requestedOwnerRole === 'admin' ? 'admin' : 'owner';

    const ownerInput: ClaimUserInput = {
      userId: String(body.owner.userId || 'usr_owner_root').trim(),
      username: body.owner.username.trim().toLowerCase(),
      name: typeof body.owner.name === 'string' && body.owner.name.trim() ? body.owner.name.trim() : 'Owner',
      role: safeOwnerRole,
      status: 'active',
      credential: body.owner.credential.trim(),
      totpSecret: typeof body.owner.totpSecret === 'string' ? body.owner.totpSecret : undefined,
      twoFactorEnabled: Boolean(body.owner.twoFactorEnabled),
    };

    const extraUsers: ClaimUserInput[] = [];
    if (Array.isArray(body.additionalUsers)) {
      for (const u of body.additionalUsers) {
        if (!u || !u.username || !u.credential) continue;
        extraUsers.push({
          userId: String(u.userId || `usr_${Date.now()}`).trim(),
          username: String(u.username).trim().toLowerCase(),
          name: String(u.name || u.username).trim(),
          role: String(u.role || 'cashier').trim(),
          status: String(u.status || 'active').trim(),
          credential: String(u.credential).trim(),
          totpSecret: u.totpSecret ? String(u.totpSecret) : undefined,
          twoFactorEnabled: Boolean(u.twoFactorEnabled),
        });
      }
    }

    const initialOps = sanitizeSyncOps(body.initialOps).slice(0, 1000);
    const result = claimFirstRunSetup({
      owner: ownerInput,
      additionalUsers: extraUsers,
      initialOps,
      allowOverwriteIfAuthenticatedAdmin: isAuthenticatedOwner,
    });

    const token = issueSessionToken({
      id: result.owner.id,
      username: result.owner.username,
      role: result.owner.role,
    });

    broadcastSyncEvent({
      type: 'users:changed',
      serverTime: new Date().toISOString(),
    });

    res.status(200).json({
      ok: true,
      token,
      user: result.owner,
      usersCount: result.usersCount,
    });
  } catch (error: unknown) {
    const status = (error as { statusCode?: number })?.statusCode || 500;
    const message = error instanceof Error ? error.message : 'Failed to claim setup';
    res.status(status).json({ error: message });
  }
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const body = req.body as {
      userId?: string;
      username?: string;
      credential?: string;
    };

    const credential = typeof body?.credential === 'string' ? body.credential.trim() : '';
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';

    if (!credential || (!userId && !username)) {
      res.status(400).json({ error: 'Account identifier and PIN/Password are required' });
      return;
    }

    const clientIp = req.ip || 'local';
    const ipRateKey = `ip:${clientIp}`;
    const rateKey = `${clientIp}:${userId || username}`;
    if (!checkAndRecordLoginAttempt(ipRateKey, 60, 5 * 60 * 1000) || !checkLoginRateLimit(rateKey)) {
      res.status(429).json({ error: 'Too many failed login attempts. Please wait a few minutes.' });
      return;
    }

    const user = findAuthUser(userId || undefined, username || undefined);
    if (!user || user.status !== 'active') {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const passwordMatched = verifyPassword(credential, user.password_salt, user.password_hash);
    const totpMatched =
      !passwordMatched &&
      user.two_factor_enabled === 1 &&
      verifyTotp(user.totp_secret, credential);

    if (!passwordMatched && !totpMatched) {
      res.status(401).json({ error: 'Invalid PIN, Password, or 2FA OTP' });
      return;
    }

    // Clear rate-limit bucket on successful login
    clearLoginAttempt(rateKey);

    const token = issueSessionToken({
      id: user.user_id,
      username: user.username,
      role: user.role,
    });

    res.status(200).json({
      token,
      user: {
        id: user.user_id,
        username: user.username,
        name: user.name,
        role: user.role,
        status: user.status,
        twoFactorEnabled: user.two_factor_enabled === 1,
      },
    });
  } catch (error: unknown) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Authentication service error' });
  }
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    revokeSessionToken(token);
  }
  res.status(200).json({ ok: true });
});

app.post('/api/auth/sync-users', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as {
      user?: {
        userId?: string;
        username?: string;
        name?: string;
        role?: string;
        status?: string;
        currentCredential?: string;
        newCredential?: string;
        totpSecret?: string | null;
        twoFactorEnabled?: boolean;
      };
    };

    const u = body?.user;
    if (
      !u ||
      typeof u.userId !== 'string' ||
      typeof u.username !== 'string' ||
      typeof u.name !== 'string' ||
      !u.userId.trim() ||
      !u.username.trim() ||
      !u.name.trim()
    ) {
      res.status(400).json({ error: 'Invalid user payload' });
      return;
    }

    const requester = req.user!;
    const isAdminOrOwner = isPrivilegedRole(requester.role);
    const isSelf = requester.userId === u.userId;

    if (!isAdminOrOwner && !isSelf) {
      res.status(403).json({ error: 'Only owners or admins can manage other user accounts' });
      return;
    }

    const cleanNewCred = typeof u.newCredential === 'string' && u.newCredential.trim() ? u.newCredential.trim() : undefined;
    if (cleanNewCred && cleanNewCred.length < 4) {
      res.status(400).json({ error: 'New PIN/Password must be at least 4 characters long' });
      return;
    }

    const changingSecurityFields =
      Boolean(cleanNewCred) ||
      u.totpSecret !== undefined ||
      u.twoFactorEnabled !== undefined;

    if (!isAdminOrOwner && isSelf && changingSecurityFields) {
      const currentCred = typeof u.currentCredential === 'string' ? u.currentCredential.trim() : '';
      const existingRow = findAuthUser(requester.userId, requester.username);
      if (!existingRow || !currentCred) {
        res.status(403).json({ error: 'Current PIN/Password or OTP is required to change security settings' });
        return;
      }
      const passOk = verifyPassword(currentCred, existingRow.password_salt, existingRow.password_hash);
      const otpOk = !passOk && existingRow.two_factor_enabled === 1 && verifyTotp(existingRow.totp_secret, currentCred);
      if (!passOk && !otpOk) {
        res.status(403).json({ error: 'Current credential verification failed' });
        return;
      }
    }

    const saved = upsertAuthUser({
      userId: String(u.userId).trim(),
      username: String(u.username).trim().toLowerCase(),
      name: String(u.name).trim(),
      role: isAdminOrOwner ? String(u.role || 'cashier').trim() : requester.role,
      status: isAdminOrOwner ? String(u.status || 'active').trim() : 'active',
      newCredential: cleanNewCred,
      totpSecret: u.totpSecret,
      twoFactorEnabled: u.twoFactorEnabled,
    });

    broadcastSyncEvent({
      type: 'users:changed',
      serverTime: new Date().toISOString(),
    });

    res.status(200).json({ ok: true, user: saved });
  } catch (error: unknown) {
    const status = (error as { statusCode?: number })?.statusCode || 500;
    const message = error instanceof Error ? error.message : 'Failed to update account';
    res.status(status).json({ error: message });
  }
});

app.get('/api/sync/bootstrap', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const data = getBootstrapData(req.user!.role, req.user!.userId);
    res.status(200).json(data);
  } catch (error: unknown) {
    console.error('Bootstrap sync route failed:', error);
    const message = error instanceof Error ? error.message : 'Failed to load store data';
    res.status(500).json({ error: message });
  }
});

app.get('/api/sync/changes', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const rawSince = Number(req.query['since'] ?? 0);
    const sinceRev = Number.isFinite(rawSince) && rawSince >= 0 ? Math.floor(rawSince) : 0;
    const data = getChangesSince(sinceRev, req.user!.role, req.user!.userId);
    res.status(200).json(data);
  } catch (error: unknown) {
    console.error('Changes sync route failed:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch store changes';
    res.status(500).json({ error: message });
  }
});

app.get('/api/sync/stats', requireAuth, (_req: AuthRequest, res: Response) => {
  try {
    const stats = getServerDatabaseStats();
    let connectedClients = 0;
    for (const client of wss.clients) {
      const wsClient = client as SyncSocket;
      if (wsClient.authenticated && wsClient.readyState === WebSocket.OPEN) {
        connectedClients++;
      }
    }
    res.status(200).json({
      ...stats,
      connectedClients,
      uptimeSeconds: Math.floor(process.uptime()),
    });
  } catch (error: unknown) {
    console.error('Stats route failed:', error);
    const message = error instanceof Error ? error.message : 'Failed to read database statistics';
    res.status(500).json({ error: message });
  }
});

app.get('/api/sync/backup', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const requester = req.user!;
    if (requester.role !== 'owner' && requester.role !== 'admin') {
      res.status(403).json({ error: 'Only owners or admins can download server database backups' });
      return;
    }
    const buf = createSqliteBackupBuffer();
    const dateSlug = new Date().toISOString().slice(0, 10);
    const fileName = `ShopManagement_SQLite_Backup_${dateSlug}.sqlite`;
    res.setHeader('Content-Type', 'application/vnd.sqlite3');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(buf);
  } catch (error: unknown) {
    console.error('Database backup export failed:', error);
    const message = error instanceof Error ? error.message : 'Failed to create database backup';
    res.status(500).json({ error: message });
  }
});

app.post('/api/sync/batch', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as { ops?: unknown; clientId?: unknown };
    if (!body || !Array.isArray(body.ops)) {
      res.status(400).json({ error: 'Invalid sync payload: ops array required' });
      return;
    }
    if (body.ops.length > 2500) {
      res.status(400).json({ error: 'Batch size exceeds limit (2500 ops max)' });
      return;
    }

    const sanitizedOps = sanitizeSyncOps(body.ops);
    const authCheck = checkSyncOpsAuthorization(sanitizedOps, req.user!.role);
    if (!authCheck.allowed) {
      res.status(403).json({
        error: `Insufficient permissions to ${authCheck.blockedOp} store '${authCheck.blockedStore}'`,
      });
      return;
    }
    const result = applySyncBatch(req.user!.userId, sanitizedOps);
    const sourceClientId =
      typeof body.clientId === 'string' && body.clientId.trim().length <= 64
        ? body.clientId.trim()
        : undefined;

    if (result.applied > 0) {
      broadcastSyncEvent({
        type: 'sync:changed',
        rev: result.rev,
        changedStores: result.changedStores,
        sourceClientId,
        actorUserId: req.user!.userId,
        serverTime: result.serverTime,
      });
    }

    res.status(200).json(result);
  } catch (error: unknown) {
    console.error('Batch sync route failed:', error);
    const message = error instanceof Error ? error.message : 'Failed to save store data';
    res.status(500).json({ error: message });
  }
});

// ============================================================================
// LAN / Network Thermal Printer Relay (RAW TCP / JetDirect 9100-9109)
// Enables ESC/POS printing from any browser, Safari, Firefox, mobile, or HTTP LAN origin.
// Strictly restricted to private RFC1918 LAN IPv4 addresses or ALLOWED_PRINTER_HOSTS.
// ============================================================================
const MAX_THERMAL_PAYLOAD_BYTES = 512 * 1024; // 512 KB max per print job
const MIN_PRINTER_PORT = 9100;
const MAX_PRINTER_PORT = 9109;

function getAllowedPrinterHosts(): Set<string> {
  const raw = (process.env.ALLOWED_PRINTER_HOSTS || '').trim();
  const out = new Set<string>();
  if (raw) {
    for (const part of raw.split(',')) {
      const clean = part.trim().toLowerCase();
      if (clean) out.add(clean);
    }
  }
  return out;
}

function isPrivateLanIpv4(host: string): boolean {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  const nums: number[] = [];
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    if (!Number.isInteger(n) || n < 0 || n > 255) return false;
    nums.push(n);
  }
  const [a, b] = nums;
  // Allow only RFC1918 private LAN subnets (block loopback 127.x, link-local/metadata 169.254.x, 0.x, multicast, public IPs)
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function validateNetworkPrinterTarget(
  rawHost: unknown,
  rawPort: unknown,
): { ok: true; host: string; port: number } | { ok: false; error: string } {
  if (typeof rawHost !== 'string') {
    return { ok: false, error: 'Printer IP address is required.' };
  }
  const host = rawHost.trim().toLowerCase();
  if (!host || host.length > 128) {
    return { ok: false, error: 'Invalid printer IP address.' };
  }

  const allowedExtras = getAllowedPrinterHosts();
  const isIpV4 = net.isIPv4(host);
  if (isIpV4) {
    if (!isPrivateLanIpv4(host) && !allowedExtras.has(host)) {
      return {
        ok: false,
        error: 'Only private LAN IPv4 addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x) are allowed.',
      };
    }
  } else if (!allowedExtras.has(host)) {
    return {
      ok: false,
      error: 'Enter a valid private LAN IPv4 printer address (e.g. 192.168.1.200).',
    };
  }

  const portNum = rawPort === undefined || rawPort === null || rawPort === '' ? 9100 : Number(rawPort);
  if (!Number.isInteger(portNum) || portNum < MIN_PRINTER_PORT || portNum > MAX_PRINTER_PORT) {
    return {
      ok: false,
      error: `Printer TCP port must be between ${MIN_PRINTER_PORT} and ${MAX_PRINTER_PORT} (default 9100).`,
    };
  }
  return { ok: true, host, port: portNum };
}

function sendRawTcpToPrinter(host: string, port: number, payload: Buffer | null, timeoutMs = 4500): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {
        // ignore socket cleanup error
      }
      if (err) reject(err);
      else resolve();
    };

    socket.setTimeout(timeoutMs);
    socket.on('timeout', () => finish(new Error('Printer connection timed out. Check printer power, IP, and network.')));
    socket.on('error', (err) => finish(err instanceof Error ? err : new Error('Failed to reach thermal printer.')));

    socket.connect(port, host, () => {
      if (!payload || payload.length === 0) {
        socket.end();
        finish();
        return;
      }
      socket.write(payload, (writeErr) => {
        if (writeErr) {
          finish(writeErr instanceof Error ? writeErr : new Error('Failed to send data to printer.'));
          return;
        }
        socket.end(() => finish());
      });
    });
  });
}

app.post('/api/printer/network-test', requireAuth, async (req: AuthRequest, res: Response) => {
  const target = validateNetworkPrinterTarget(req.body?.host, req.body?.port);
  if (!target.ok) {
    res.status(400).json({ ok: false, error: target.error });
    return;
  }
  try {
    await sendRawTcpToPrinter(target.host, target.port, null, 2500);
    res.status(200).json({ ok: true, host: target.host, port: target.port });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to connect to network printer.';
    console.warn('Network printer test failed:', target.host, target.port, message);
    res.status(502).json({ ok: false, error: message });
  }
});

app.post('/api/printer/network-print', requireAuth, async (req: AuthRequest, res: Response) => {
  const target = validateNetworkPrinterTarget(req.body?.host, req.body?.port);
  if (!target.ok) {
    res.status(400).json({ ok: false, error: target.error });
    return;
  }

  const rawBase64 = req.body?.dataBase64;
  if (typeof rawBase64 !== 'string' || !rawBase64.trim()) {
    res.status(400).json({ ok: false, error: 'Print payload is required.' });
    return;
  }
  const cleanB64 = rawBase64.trim();
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(cleanB64)) {
    res.status(400).json({ ok: false, error: 'Invalid base64 print payload.' });
    return;
  }
  const payload = Buffer.from(cleanB64, 'base64');
  if (payload.length === 0) {
    res.status(400).json({ ok: false, error: 'Empty print payload.' });
    return;
  }
  if (payload.length > MAX_THERMAL_PAYLOAD_BYTES) {
    res.status(413).json({ ok: false, error: 'Print payload exceeds maximum size (512 KB).' });
    return;
  }

  try {
    await sendRawTcpToPrinter(target.host, target.port, payload, 5000);
    res.status(200).json({ ok: true, bytesSent: payload.length, host: target.host, port: target.port });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send print job to network printer.';
    console.warn('Network printer job failed:', target.host, target.port, message);
    res.status(502).json({ ok: false, error: message });
  }
});

const distPath = path.resolve(__dirname, 'dist');
const indexPath = path.join(distPath, 'index.html');

async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  // Ensure Service Worker always receives proper MIME and no-cache headers
  app.use('/sw.js', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    next();
  });

  const STATIC_ASSET_EXT_RE = /\.(?:js|mjs|cjs|ts|tsx|css|map|json|webmanifest|svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|eot)$/i;

  if (!isDev && fs.existsSync(distPath)) {
    app.use(
      express.static(distPath, {
        maxAge: '1d',
        index: 'index.html',
      }),
    );

    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/assets/') || req.path.startsWith('/src/') || STATIC_ASSET_EXT_RE.test(req.path)) {
        res.status(404).type('text/plain').send('Asset not found.');
        return;
      }
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    const publicDir = path.resolve(__dirname, 'public');
    // Serve public/ directly so newly created static files work when Vite watch is disabled
    app.use(express.static(publicDir, { index: false }));
    // Never let Vite's SPA fallback return index.html (200 text/html) for stale production /assets/* bundles
    // or missing nested JS/CSS files like /sales/app-core.js (causes "Unexpected token '<'")
    app.use((req: Request, res: Response, next: NextFunction) => {
      const reqPath = (req.path || '/');
      if (reqPath.startsWith('/assets/')) {
        res.status(404).type('text/plain').send('Asset not found.');
        return;
      }
      if (STATIC_ASSET_EXT_RE.test(reqPath) && !reqPath.startsWith('/src/') && !reqPath.startsWith('/@') && !reqPath.startsWith('/node_modules/')) {
        const candidate = path.resolve(publicDir, '.' + reqPath);
        if (!candidate.startsWith(publicDir + path.sep) || !fs.existsSync(candidate)) {
          res.status(404).type('text/plain').send('Asset not found.');
          return;
        }
      }
      next();
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`Self-hosted server running at http://${HOST}:${PORT}`);
  });

  wss.on('connection', (socket: WebSocket) => {
    const wsClient = socket as SyncSocket;
    wsClient.isAlive = true;
    wsClient.authenticated = false;

    const authTimer = setTimeout(() => {
      if (!wsClient.authenticated && wsClient.readyState === WebSocket.OPEN) {
        try {
          wsClient.send(JSON.stringify({ type: 'auth:error', error: 'Authentication timeout' }));
        } catch (err) {
          console.warn('WebSocket auth timeout notify failed:', err instanceof Error ? err.message : err);
        }
        wsClient.close(4001, 'Authentication timeout');
      }
    }, 6000);

    wsClient.on('pong', () => {
      wsClient.isAlive = true;
    });

    wsClient.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw || '')) as {
          type?: string;
          token?: string;
          clientId?: string;
        };
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'auth') {
          const verified = typeof msg.token === 'string' ? verifySessionToken(msg.token) : null;
          if (!verified) {
            try {
              wsClient.send(JSON.stringify({ type: 'auth:error', error: 'Invalid or expired session token' }));
            } catch (err) {
              console.warn('WebSocket auth error notify failed:', err instanceof Error ? err.message : err);
            }
            wsClient.close(4001, 'Invalid session token');
            return;
          }
          clearTimeout(authTimer);
          wsClient.authenticated = true;
          wsClient.userId = verified.sub;
          wsClient.clientId = typeof msg.clientId === 'string' ? msg.clientId.slice(0, 64) : '';
          wsClient.send(
            JSON.stringify({
              type: 'auth:ok',
              latestRev: getLatestRevision(),
              serverTime: new Date().toISOString(),
            }),
          );
          return;
        }

        if (!wsClient.authenticated) return;

        if (msg.type === 'ping') {
          wsClient.send(
            JSON.stringify({
              type: 'pong',
              latestRev: getLatestRevision(),
              serverTime: new Date().toISOString(),
            }),
          );
        }
      } catch {
        // ignore malformed JSON frames
      }
    });

    wsClient.on('close', () => {
      clearTimeout(authTimer);
    });
  });

  const wsHeartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      const wsClient = client as SyncSocket;
      if (wsClient.isAlive === false) {
        wsClient.terminate();
        continue;
      }
      wsClient.isAlive = false;
      try {
        wsClient.ping();
      } catch {
        wsClient.terminate();
      }
    }
  }, 25000);
  wsHeartbeatInterval.unref();

  server.on('upgrade', (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (reqUrl.pathname !== '/ws/sync') {
        socket.destroy();
        return;
      }
      const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
      if (origin && !isOriginAllowed(req as unknown as Request, origin)) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } catch {
      socket.destroy();
    }
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}. Gracefully shutting down...`);
    clearInterval(wsHeartbeatInterval);
    for (const client of wss.clients) {
      try {
        client.close(1001, 'Server shutting down');
      } catch (err) {
        console.warn('WebSocket shutdown close failed:', err instanceof Error ? err.message : err);
      }
    }
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('Forcefully terminating server.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Fatal error during server startup:', err);
  process.exit(1);
});
