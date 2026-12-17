import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';

const TOKEN_PREFIX = 'cx_sec_';

export const getAdminPassword = (): string => process.env.ADMIN_PASSWORD || '';

export const isAdminPasswordConfigured = (): boolean => getAdminPassword().length >= 8;

// Signing key: ADMIN_SESSION_SECRET if set, otherwise derived from ADMIN_PASSWORD
// (so sessions survive restarts and are invalidated when the password changes).
const getSigningKey = (): Buffer => {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  const material = explicit && explicit.length >= 16 ? explicit : `cx-session:${getAdminPassword()}`;
  return crypto.createHash('sha256').update(material).digest();
};

const sign = (payload: string): string =>
  crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');

// Constant-time string comparison (hashes both sides so lengths never leak).
export const safeEqual = (a: string, b: string): boolean => {
  if (!a || !b) return false;
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
};

export interface AdminSession {
  email: string;
  exp: number;
}

export const issueAdminToken = (email: string, ttlMs: number): string => {
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + ttlMs })).toString('base64url');
  return `${TOKEN_PREFIX}${payload}.${sign(payload)}`;
};

export const verifyAdminToken = (token: string | null | undefined): AdminSession | null => {
  if (!token || !isAdminPasswordConfigured() || !token.startsWith(TOKEN_PREFIX)) return null;
  const body = token.slice(TOKEN_PREFIX.length);
  const dot = body.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = body.slice(0, dot);
  const signature = body.slice(dot + 1);
  if (!safeEqual(signature, sign(payload))) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AdminSession;
    if (typeof session.email !== 'string' || typeof session.exp !== 'number') return null;
    if (session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
};

export const readBearerToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
};

// Middleware: only requests carrying a valid admin session token pass.
export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  const session = verifyAdminToken(readBearerToken(req));
  if (!session) {
    res.status(401).json({
      success: false,
      message: 'Administrator authentication required.',
    });
    return;
  }
  res.locals.admin = session;
  next();
};
