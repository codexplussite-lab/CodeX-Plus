import { Request, Response } from 'express';
import { z } from 'zod';
import { config } from '../config/env';
import {
  getAdminPassword,
  isAdminPasswordConfigured,
  issueAdminToken,
  readBearerToken,
  safeEqual,
  verifyAdminToken,
} from '../security/adminAuth';

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || val === 'admin' || z.string().email().safeParse(val).success,
        { message: 'Please enter a valid administrator email or username' }
      ),
    username: z.string().trim().optional(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    rememberMe: z.boolean().optional().default(false),
  })
  .refine((data) => !!(data.email || data.username), {
    message: 'Email or username is required',
    path: ['email'],
  });

// Administrator identities. The password is never stored in code: it comes from ADMIN_PASSWORD.
const ADMIN_ACCOUNTS = [
  {
    email: config.adminEmail.toLowerCase(),
    name: 'CodeXplus Lead Architect',
    role: 'Principal Administrator',
  },
  {
    email: 'admin@codexplus.site',
    name: 'CodeXplus Studio Admin',
    role: 'Super Administrator',
  },
];

const ADMIN_PERMISSIONS = ['cms:read', 'cms:write', 'inquiries:manage', 'bookings:manage', 'telemetry:read'];

// Simple in-memory brute-force guard: max attempts per client IP per window.
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 10;
const failedLogins = new Map<string, { count: number; firstAt: number }>();

const isLockedOut = (ip: string): boolean => {
  const entry = failedLogins.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.firstAt > LOGIN_WINDOW_MS) {
    failedLogins.delete(ip);
    return false;
  }
  return entry.count >= LOGIN_MAX_FAILURES;
};

const recordFailure = (ip: string): void => {
  const now = Date.now();
  if (failedLogins.size > 1000) {
    for (const [k, v] of failedLogins.entries()) {
      if (now - v.firstAt > LOGIN_WINDOW_MS) failedLogins.delete(k);
    }
    if (failedLogins.size > 2000) failedLogins.clear();
  }
  const entry = failedLogins.get(ip);
  if (!entry || now - entry.firstAt > LOGIN_WINDOW_MS) {
    failedLogins.set(ip, { count: 1, firstAt: now });
  } else {
    entry.count += 1;
  }
};

export const resetLoginThrottle = (): void => {
  failedLogins.clear();
};

export const handleAdminLogin = async (req: Request, res: Response): Promise<void> => {
  const { email, username, password, rememberMe } = req.body;
  const clientIp = req.ip || 'unknown';

  if (!isAdminPasswordConfigured()) {
    console.error('[Admin Auth] ADMIN_PASSWORD is not set on the server. Admin login is disabled.');
    res.status(503).json({
      success: false,
      message: 'Admin login is not configured on the server (ADMIN_PASSWORD missing).',
    });
    return;
  }

  if (isLockedOut(clientIp)) {
    res.status(429).json({
      success: false,
      message: 'Too many failed login attempts. Please try again in 15 minutes.',
    });
    return;
  }

  const rawId = String(email || username || '').trim().toLowerCase();
  const normalizedEmail = rawId === 'admin' ? 'admin@codexplus.site' : rawId;
  const account = ADMIN_ACCOUNTS.find((a) => a.email === normalizedEmail);
  const passwordOk = safeEqual(String(password || ''), getAdminPassword());

  if (!account || !passwordOk) {
    recordFailure(clientIp);
    res.status(401).json({
      success: false,
      message: 'Invalid administrator credentials or unauthorized access key.',
    });
    return;
  }

  failedLogins.delete(clientIp);

  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const token = issueAdminToken(account.email, ttlMs);
  const expiresIn = rememberMe ? '30d' : '24h';

  console.log(`[Admin Auth] Successful login for ${account.email}`);

  const user = {
    email: account.email,
    name: account.name,
    role: account.role,
    type: 'admin' as const,
  };

  res.status(200).json({
    success: true,
    message: 'Authentication successful. Access granted.',
    token,
    expiresIn,
    user: {
      ...user,
      lastLogin: new Date().toISOString(),
      permissions: ADMIN_PERMISSIONS,
    },
    data: { token, expiresIn, user },
  });
};

export const handleVerifySession = async (req: Request, res: Response): Promise<void> => {
  const session = verifyAdminToken(readBearerToken(req));
  if (!session) {
    res.status(401).json({
      success: false,
      message: 'No valid administrative session token provided.',
    });
    return;
  }

  const account = ADMIN_ACCOUNTS.find((a) => a.email === session.email);
  res.status(200).json({
    success: true,
    valid: true,
    user: {
      email: session.email,
      name: account?.name || 'CodeXplus Administrator',
      role: account?.role || 'Administrator',
    },
    expiresAt: new Date(session.exp).toISOString(),
  });
};
