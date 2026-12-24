import sharp from 'sharp';

export interface OptimizeMediaOptions {
  maxDimension?: number;
  quality?: number;
  forceWebp?: boolean;
  squareBox?: boolean;
}

const SKIP_OPTIMIZE_MIMES = new Set([
  'image/svg+xml',
  'image/gif',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

/**
 * High-speed server-side image optimizer powered by libvips (`sharp`):
 * - Converts bloated 2MB–10MB PNG/JPEG uploads & Microlink screenshots into crisp ~35–95 KB WebP files.
 * - Preserves full alpha transparency (for logos & UI cards) and EXIF orientation.
 * - Automatically leaves tiny files (< 45 KB) and vector/icon formats untouched so tests & tiny assets stay exact.
 */
export async function optimizeMediaBuffer(
  buffer: Buffer,
  mimeType: string,
  options: OptimizeMediaOptions = {}
): Promise<{ buffer: Buffer; mimeType: string; ext: string; optimized: boolean }> {
  const cleanMime = String(mimeType || '').toLowerCase().trim();
  const defaultExtMap: Record<string, string> = {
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
  const fallbackExt = defaultExtMap[cleanMime] || '.webp';

  if (!buffer || buffer.length === 0 || SKIP_OPTIMIZE_MIMES.has(cleanMime)) {
    return { buffer, mimeType: cleanMime, ext: fallbackExt, optimized: false };
  }

  const maxDimension = options.maxDimension || 1280;
  const quality = options.quality || 80;
  const forceWebp = options.forceWebp ?? false;

  // Skip tiny already-optimized images (< 45 KB) unless forceWebp or squareBox was explicitly requested
  if (!forceWebp && !options.squareBox && buffer.length < 45 * 1024) {
    return { buffer, mimeType: cleanMime, ext: fallbackExt, optimized: false };
  }

  try {
    let pipeline = sharp(buffer, { failOn: 'none' }).rotate();
    const meta = await pipeline.metadata();

    if (options.squareBox) {
      pipeline = pipeline.resize({
        width: maxDimension,
        height: maxDimension,
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      });
    } else if ((meta.width && meta.width > maxDimension) || (meta.height && meta.height > maxDimension)) {
      pipeline = pipeline.resize({
        width: maxDimension,
        height: maxDimension,
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    const webpBuf = await pipeline
      .webp({
        quality,
        alphaQuality: 90,
        effort: 4,
      })
      .toBuffer();

    if (forceWebp || options.squareBox || webpBuf.length < buffer.length * 0.92) {
      return {
        buffer: webpBuf,
        mimeType: 'image/webp',
        ext: '.webp',
        optimized: true,
      };
    }
  } catch {
    // Graceful fallback to original buffer if non-standard image stream
  }

  return { buffer, mimeType: cleanMime, ext: fallbackExt, optimized: false };
}
