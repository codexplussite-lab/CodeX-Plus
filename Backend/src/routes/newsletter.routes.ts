import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from '../db/storage';
import { requireAdmin } from '../security/adminAuth';
import { createRateLimiter } from '../middlewares/rateLimit';

const router = Router();
const newsletterLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });
const emailSchema = z.string().trim().email().max(254);

router.post('/', newsletterLimiter, async (req: Request, res: Response) => {
  const { email, honeypot } = req.body as { email?: string; honeypot?: string };
  if (honeypot && typeof honeypot === 'string' && honeypot.trim().length > 0) {
    res.status(200).json({ success: true, message: 'Subscribed successfully' });
    return;
  }
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: 'Valid email is required' });
    return;
  }
  const result = await storage.addSubscription(parsed.data);
  res.status(result.isNew ? 201 : 200).json({
    success: true,
    message: result.isNew ? 'Subscribed successfully' : 'Already subscribed',
    data: result.subscription,
  });
});

router.get('/', requireAdmin, async (_req: Request, res: Response) => {
  const subscriptions = await storage.getSubscriptions();
  res.status(200).json({
    success: true,
    count: Array.isArray(subscriptions) ? subscriptions.length : 0,
    data: subscriptions,
  });
});

router.delete('/:id', requireAdmin, async (req: Request, res: Response) => {
  const deleted = await storage.deleteSubscription(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: `Subscription '${req.params.id}' not found` });
    return;
  }
  res.status(200).json({ success: true, message: 'Subscriber deleted successfully' });
});

export default router;
