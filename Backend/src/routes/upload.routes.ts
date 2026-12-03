import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const router = Router();

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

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
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};

// POST /api/upload - Accept base64 dataUrl image upload and store on disk
router.post('/', (req: Request, res: Response) => {
  try {
    const { dataUrl, filename } = req.body as { dataUrl?: string; filename?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Missing or invalid image dataUrl',
      });
      return;
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      res.status(400).json({
        success: false,
        message: 'Invalid image format. Supported formats: PNG, JPG, WebP, GIF, SVG, ICO.',
      });
      return;
    }

    const mimeType = match[1].toLowerCase();
    const base64Data = match[2];
    const ext = MIME_EXTENSIONS[mimeType];

    if (!ext) {
      res.status(400).json({
        success: false,
        message: `Unsupported image MIME type: ${mimeType}`,
      });
      return;
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > 12 * 1024 * 1024) {
      res.status(413).json({
        success: false,
        message: 'Image exceeds maximum size limit of 12MB',
      });
      return;
    }

    ensureUploadsDir();

    const safeBase = filename
      ? path
          .basename(filename, path.extname(filename))
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .replace(/-+/g, '-')
          .slice(0, 40)
      : 'media';

    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const storedName = `${safeBase || 'media'}-${uniqueSuffix}${ext}`;
    const filePath = path.join(UPLOADS_DIR, storedName);

    fs.writeFileSync(filePath, buffer);

    res.status(200).json({
      success: true,
      url: `/api/uploads/${storedName}`,
      filename: storedName,
      size: buffer.length,
    });
  } catch (err) {
    console.error('[Upload Error]', err);
    res.status(500).json({
      success: false,
      message: 'Failed to store uploaded media file',
    });
  }
});

export default router;
