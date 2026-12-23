import { Request, Response, NextFunction, RequestHandler } from 'express';
import { config } from '../config/env';

interface Bucket {
  count: number;
  resetAt: number;
}

export const createRateLimiter = (options?: {
  windowMs?: number;
  max?: number;
  message?: string;
}): RequestHandler => {
  const windowMs = options?.windowMs ?? config.rateLimitWindowMs ?? 15 * 60 * 1000;
  const max = options?.max ?? config.rateLimitMaxRequests ?? 60;
  const message = options?.message ?? 'Too many requests from this IP, please try again shortly.';
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (config.nodeEnv === 'test') {
      next();
      return;
    }

    const now = Date.now();
    if (buckets.size > 2000) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k);
      }
      if (buckets.size > 4000) buckets.clear();
    }

    const key = String(req.ip || req.socket.remoteAddress || 'unknown').slice(0, 96);
    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    existing.count += 1;
    if (existing.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        success: false,
        message,
      });
      return;
    }

    next();
  };
};
