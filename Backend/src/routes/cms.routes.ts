import path from 'path';
import { Router, Request, Response } from 'express';
import { storage } from '../db/storage';
import { requireAdmin } from '../security/adminAuth';
import { syncSeoFilesToDisk } from '../seo/seoRenderer';

const router = Router();

const ALLOWED_CMS_TOP_KEYS = new Set([
  'brand',
  'hero',
  'nav',
  'searches',
  'about',
  'marqueeLines',
  'primaryMarquee',
  'services',
  'projects',
  'faqs',
  'team',
  'teamPrinciples',
  'testimonials',
  'posts',
  'partners',
  'clientLogos',
  'paymentPolicy',
  'privacyPolicy',
  'labels',
  'theme',
  'settings',
  'contact',
  'footer',
]);

// GET /api/cms - Retrieve published CMS content
router.get('/', async (_req: Request, res: Response) => {
  res.set({
    'Cache-Control': 'no-cache, must-revalidate',
  });
  const content = await storage.getCmsContent();
  res.status(200).json({
    success: true,
    data: content,
  });
});

// PUT /api/cms - Update & publish CMS content
router.put('/', requireAdmin, async (req: Request, res: Response) => {
  const content = req.body as Record<string, unknown>;
  if (!content || typeof content !== 'object' || Array.isArray(content) || Object.keys(content).length === 0) {
    res.status(400).json({
      success: false,
      message: 'Invalid CMS payload provided',
    });
    return;
  }

  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(content)) {
    if (ALLOWED_CMS_TOP_KEYS.has(k) && v !== undefined) {
      sanitized[k] = v;
    }
  }

  if (Object.keys(sanitized).length === 0) {
    res.status(400).json({
      success: false,
      message: 'CMS payload contained no recognized sections',
    });
    return;
  }

  const updated = await storage.updateCmsContent(sanitized);
  void syncSeoFilesToDisk(path.resolve(__dirname, '../../../Frontend/dist'));
  console.log(`[CMS] Content updated and published to ${storage.getEngineType()} storage.`);

  res.status(200).json({
    success: true,
    message: 'CMS content published successfully',
    data: updated,
  });
});

export default router;
