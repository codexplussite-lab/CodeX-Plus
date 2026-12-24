import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { optimizeMediaBuffer } from '../utils/imageOptimizer';

describe('Server-Side WebP Image Optimizer (sharp)', () => {
  it('compresses large 1800x1200 uncompressed PNG images into sub-100KB WebP files while preserving readability', async () => {
    // Generate a 1800x1200 multi-color gradient PNG (> 250 KB)
    const width = 1800;
    const height = 1200;
    const raw = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 3;
        raw[idx] = (x * 255) / width;
        raw[idx + 1] = (y * 255) / height;
        raw[idx + 2] = ((x + y) * 127) / (width + height);
      }
    }
    const largePng = await sharp(raw, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 0 }).toBuffer();
    expect(largePng.length).toBeGreaterThan(200 * 1024);

    const res = await optimizeMediaBuffer(largePng, 'image/png', {
      maxDimension: 1200,
      quality: 80,
      forceWebp: true,
    });

    expect(res.optimized).toBe(true);
    expect(res.mimeType).toBe('image/webp');
    expect(res.ext).toBe('.webp');
    expect(res.buffer.length).toBeLessThan(100 * 1024);

    const meta = await sharp(res.buffer).metadata();
    expect(meta.width).toBe(1200);
    expect(meta.height).toBe(800);
  });

  it('leaves tiny (< 45 KB) images untouched unless forceWebp is requested', async () => {
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const res = await optimizeMediaBuffer(tinyPng, 'image/png');
    expect(res.optimized).toBe(false);
    expect(res.mimeType).toBe('image/png');
  });
});
