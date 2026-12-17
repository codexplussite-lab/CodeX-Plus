import { Router, Request, Response } from 'express';
import { storage } from '../db/storage';
import { requireAdmin } from '../security/adminAuth';

const router = Router();

// GET /api/cms - Retrieve published CMS content
router.get('/', async (_req: Request, res: Response) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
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

  const updated = await storage.updateCmsContent(content);
  console.log(`[CMS] Content updated and published to ${storage.getEngineType()} storage.`);

  res.status(200).json({
    success: true,
    message: 'CMS content published successfully',
    data: updated,
  });
});

export default router;
