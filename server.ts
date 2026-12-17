import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import {
  ALLOWED_STORES,
  applySyncBatch,
  claimFirstRunSetup,
  countAuthUsers,
  findAuthUser,
  getBootstrapData,
  getSqliteDb,
  listPublicUsers,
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
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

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
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// Simple in-memory login rate limiter (brute-force protection)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 25) {
    return false;
  }
  entry.count += 1;
  return true;
}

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

app.get('/healthz', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    engine: 'sqlite',
    initialized: countAuthUsers() > 0,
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

// Factory reset endpoint: clears backend SQLite database for clean zero-state initialization
app.post('/api/system/factory-reset', (_req: Request, res: Response) => {
  try {
    resetSqliteDatabase();
    res.status(200).json({
      success: true,
      message: 'Factory reset completed successfully. Backend initialized to zero state.',
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to reset database: ' + (err?.message || err) });
  }
});

// Public lock-screen directory: only non-sensitive display labels, never hashes or 2FA secrets
app.get('/api/auth/users', (_req: Request, res: Response) => {
  const users = listPublicUsers();
  res.status(200).json({
    initialized: users.length > 0,
    users,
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

    if (!body?.owner?.username || !body.owner.credential || String(body.owner.credential).trim().length < 2) {
      res.status(400).json({ error: 'Valid owner username and credential are required' });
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

    const ownerInput: ClaimUserInput = {
      userId: String(body.owner.userId || 'usr_owner_root').trim(),
      username: String(body.owner.username).trim().toLowerCase(),
      name: String(body.owner.name || 'Owner').trim(),
      role: String(body.owner.role || 'owner').trim(),
      status: 'active',
      credential: String(body.owner.credential).trim(),
      totpSecret: body.owner.totpSecret ? String(body.owner.totpSecret) : undefined,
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

    const rateKey = `${req.ip || 'local'}:${userId || username}`;
    if (!checkLoginRateLimit(rateKey)) {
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
    loginAttempts.delete(rateKey);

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
        newCredential?: string;
        totpSecret?: string | null;
        twoFactorEnabled?: boolean;
      };
    };

    const u = body?.user;
    if (!u || !u.userId || !u.username || !u.name) {
      res.status(400).json({ error: 'Invalid user payload' });
      return;
    }

    const requester = req.user!;
    const isAdminOrOwner = requester.role === 'owner' || requester.role === 'admin';
    const isSelf = requester.userId === u.userId;

    if (!isAdminOrOwner && !isSelf) {
      res.status(403).json({ error: 'Only owners or admins can manage other user accounts' });
      return;
    }

    const saved = upsertAuthUser({
      userId: String(u.userId).trim(),
      username: String(u.username).trim().toLowerCase(),
      name: String(u.name).trim(),
      role: isAdminOrOwner ? String(u.role || 'cashier').trim() : requester.role,
      status: isAdminOrOwner ? String(u.status || 'active').trim() : 'active',
      newCredential: typeof u.newCredential === 'string' && u.newCredential.trim() ? u.newCredential.trim() : undefined,
      totpSecret: u.totpSecret,
      twoFactorEnabled: u.twoFactorEnabled,
    });

    res.status(200).json({ ok: true, user: saved });
  } catch (error: unknown) {
    const status = (error as { statusCode?: number })?.statusCode || 500;
    const message = error instanceof Error ? error.message : 'Failed to update account';
    res.status(status).json({ error: message });
  }
});

app.get('/api/sync/bootstrap', requireAuth, (_req: AuthRequest, res: Response) => {
  try {
    const data = getBootstrapData();
    res.status(200).json(data);
  } catch (error: unknown) {
    console.error('Bootstrap sync route failed:', error);
    const message = error instanceof Error ? error.message : 'Failed to load store data';
    res.status(500).json({ error: message });
  }
});

app.post('/api/sync/batch', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as { ops?: unknown };
    if (!body || !Array.isArray(body.ops)) {
      res.status(400).json({ error: 'Invalid sync payload: ops array required' });
      return;
    }
    if (body.ops.length > 2500) {
      res.status(400).json({ error: 'Batch size exceeds limit (2500 ops max)' });
      return;
    }

    const sanitizedOps = sanitizeSyncOps(body.ops);
    const result = applySyncBatch(req.user!.userId, sanitizedOps);
    res.status(200).json(result);
  } catch (error: unknown) {
    console.error('Batch sync route failed:', error);
    const message = error instanceof Error ? error.message : 'Failed to save store data';
    res.status(500).json({ error: message });
  }
});

const distPath = path.resolve(__dirname, 'dist');
const indexPath = path.join(distPath, 'index.html');

async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (!isDev && fs.existsSync(distPath)) {
    app.use(
      express.static(distPath, {
        maxAge: '1d',
        index: 'index.html',
      }),
    );

    app.get('*', (_req: Request, res: Response) => {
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
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`Self-hosted server running at http://${HOST}:${PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}. Gracefully shutting down...`);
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
