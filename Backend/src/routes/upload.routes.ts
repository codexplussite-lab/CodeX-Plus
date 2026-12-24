import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { storage } from '../db/storage';
import { requireAdmin } from '../security/adminAuth';
import { optimizeMediaBuffer } from '../utils/imageOptimizer';

const router = Router();

// Canonical Backend/uploads directory (works identically from src/routes and dist/routes)
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const ensureUploadsDir = (): void => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
};

const MIME_EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};

const NORMALIZED_MIMES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/vnd.microsoft.icon': 'image/x-icon',
};

// POST /api/upload (and /api/uploads) - Accept base64 dataUrl image upload and store persistently
export const handleMediaUpload = async (req: Request, res: Response): Promise<void> => {
  try {
    const { dataUrl, filename } = req.body as { dataUrl?: string; filename?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Missing or invalid image dataUrl',
      });
      return;
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
    if (!match) {
      res.status(400).json({
        success: false,
        message: 'Invalid image format. Supported formats: PNG, JPG, WebP, GIF, SVG, ICO.',
      });
      return;
    }

    const rawMimeType = match[1].toLowerCase();
    const base64Data = match[2].replace(/\s+/g, '');
    const ext = MIME_EXTENSIONS[rawMimeType];

    if (!ext) {
      res.status(400).json({
        success: false,
        message: `Unsupported image MIME type: ${rawMimeType}`,
      });
      return;
    }

    const mimeType = NORMALIZED_MIMES[rawMimeType] || rawMimeType;
    const buffer = Buffer.from(base64Data, 'base64');

    if (!buffer || buffer.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Uploaded image payload is empty or corrupted',
      });
      return;
    }

    if (buffer.length > 22 * 1024 * 1024) {
      res.status(413).json({
        success: false,
        message: 'Image exceeds maximum size limit of 22MB',
      });
      return;
    }

    ensureUploadsDir();

    const safeBase = filename
      ? path
          .basename(filename, path.extname(filename))
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 40)
      : 'media';

    const optimized = await optimizeMediaBuffer(buffer, mimeType, {
      maxDimension: 1280,
      quality: 82,
    });

    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const storedName = `${safeBase || 'media'}-${uniqueSuffix}${optimized.ext}`;

    await storage.saveMedia(storedName, optimized.mimeType, optimized.buffer, UPLOADS_DIR);

    res.status(200).json({
      success: true,
      url: `/api/uploads/view?f=${encodeURIComponent(storedName)}`,
      filename: storedName,
      mimeType: optimized.mimeType,
      size: optimized.buffer.length,
    });
  } catch (err) {
    console.error('[Upload Error]', err);
    res.status(500).json({
      success: false,
      message: 'Failed to store uploaded media file',
    });
  }
};

// GET /api/uploads/:filename - Serve uploaded media with explicit image Content-Type & CORP headers
export const handleServeMedia = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawParam = (req.params.filename as string) || (req.query.f as string) || '';
    if (!rawParam) {
      res.status(400).json({ success: false, message: 'Filename is required' });
      return;
    }

    const safeFilename = path.basename(decodeURIComponent(rawParam));
    if (!safeFilename || safeFilename === '.' || safeFilename === '..') {
      res.status(400).json({ success: false, message: 'Invalid filename' });
      return;
    }

    const media = await storage.getMedia(safeFilename, UPLOADS_DIR);
    if (!media) {
      res.status(404).json({
        success: false,
        message: `Media file not found: ${safeFilename}`,
      });
      return;
    }

    if (media.mimeType === 'image/svg+xml') {
      // SVG can carry scripts: never let it execute when opened directly.
      res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    }

    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': media.mimeType,
      'Content-Length': String(media.data.length),
      'Cache-Control': 'public, max-age=2592000, immutable',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Access-Control-Allow-Origin': '*',
    });
    res.status(200).send(media.data);
  } catch (err) {
    console.error('[Serve Media Error]', err);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve media file',
    });
  }
};

router.post('/', requireAdmin, handleMediaUpload);
router.get('/view', handleServeMedia);
router.get('/:filename', handleServeMedia);

export default router;
