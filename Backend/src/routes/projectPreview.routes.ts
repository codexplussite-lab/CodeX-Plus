import { Router, Request, Response } from 'express';
import dns from 'dns';
import net from 'net';
import crypto from 'crypto';
import { requireAdmin } from '../security/adminAuth';
import { storage } from '../db/storage';
import { UPLOADS_DIR } from './upload.routes';
import { optimizeMediaBuffer } from '../utils/imageOptimizer';

const router = Router();

const MAX_HTML_BYTES = 1.5 * 1024 * 1024;
const MAX_IMAGE_BYTES = 18 * 1024 * 1024;

function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (!clean) return true;

  if (clean.startsWith('::ffff:')) {
    const v4Part = clean.slice('::ffff:'.length);
    if (net.isIPv4(v4Part)) return isPrivateOrReservedIp(v4Part);
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true;
    if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
      return true;
    }
    return false;
  }

  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    parsed = new URL(withProtocol);
  } catch {
    throw new Error('Invalid URL format. Example: https://example.com');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0'
  ) {
    throw new Error('Local or internal hostnames are not permitted.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private or reserved IP addresses are not permitted.');
    }
    return parsed;
  }

  const records = await dns.promises.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`Could not resolve domain: ${host}`);
  }
  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('Target domain resolves to a private network address.');
    }
  }

  return parsed;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;|&#8211;/gi, '–')
    .replace(/&mdash;|&#8212;/gi, '—')
    .replace(/&bull;|&#8226;/gi, '•')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '));
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m: RegExpExecArray | null;
  while ((m = attrRegex.exec(tag)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[key] = decodeHtmlEntities(val);
  }
  return attrs;
}

export function extractHtmlMetadata(html: string, pageUrl: URL) {
  const metaMap: Record<string, string> = {};
  const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of metaTags) {
    const attrs = parseAttributes(tag);
    const key = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase().trim();
    const content = (attrs.content || '').trim();
    if (key && content && !metaMap[key]) {
      metaMap[key] = content;
    }
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitleTag = titleMatch ? stripTags(titleMatch[1]) : '';

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const firstH1 = h1Match ? stripTags(h1Match[1]) : '';

  let firstParagraph = '';
  const pMatches = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) || [];
  for (const pTag of pMatches) {
    const txt = stripTags(pTag);
    if (txt.length >= 45) {
      firstParagraph = txt;
      break;
    }
  }

  const rawTitle =
    metaMap['og:title'] ||
    metaMap['twitter:title'] ||
    rawTitleTag ||
    firstH1 ||
    pageUrl.hostname.replace(/^www\./i, '');

  const hostBrand = pageUrl.hostname
    .replace(/^www\./i, '')
    .split('.')[0]
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const titleParts = rawTitle
    .split(/\s*(?:\||–|—| - | · |:)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const GENERIC_PAGE_TITLES = new Set(['home', 'welcome', 'index', 'homepage', 'untitled', 'main']);

  let siteName =
    metaMap['og:site_name'] ||
    metaMap['application-name'] ||
    metaMap['author'] ||
    metaMap['publisher'] ||
    '';

  if (siteName && GENERIC_PAGE_TITLES.has(siteName.trim().toLowerCase())) {
    siteName = '';
  }

  const nonGenericParts = titleParts.filter((p) => !GENERIC_PAGE_TITLES.has(p.toLowerCase()));

  if (!siteName && nonGenericParts.length >= 2) {
    const first = nonGenericParts[0];
    const last = nonGenericParts[nonGenericParts.length - 1];
    siteName = first.length <= 34 ? first : last.length <= 34 ? last : hostBrand;
  }
  if (!siteName) {
    siteName = hostBrand;
  }

  const candidateTitle =
    nonGenericParts.length >= 1 && nonGenericParts[0].length >= 3 && nonGenericParts[0].length <= 55
      ? nonGenericParts[0]
      : siteName || hostBrand;

  const projectTitle = GENERIC_PAGE_TITLES.has(candidateTitle.trim().toLowerCase())
    ? hostBrand
    : candidateTitle;

  const taglinePart =
    titleParts.length >= 2
      ? titleParts.find((p) => p.toLowerCase() !== projectTitle.toLowerCase()) || ''
      : '';

  const description = (
    metaMap['og:description'] ||
    metaMap['description'] ||
    metaMap['twitter:description'] ||
    firstParagraph ||
    `${projectTitle} — custom digital platform engineered and deployed for ${siteName}.`
  ).slice(0, 360);

  // Detect tech stack & category from HTML signals and copy
  const lowerHtml = html.slice(0, 120000).toLowerCase();
  const combinedCopy = `${rawTitle} ${description} ${metaMap['keywords'] || ''}`.toLowerCase();

  const stack: string[] = [];
  if (lowerHtml.includes('/_next/') || lowerHtml.includes('__next')) stack.push('Next.js');
  else if (lowerHtml.includes('/_nuxt/') || lowerHtml.includes('__nuxt')) stack.push('Nuxt');
  else if (lowerHtml.includes('wp-content') || lowerHtml.includes('wordpress')) stack.push('WordPress');
  else if (lowerHtml.includes('cdn.shopify.com') || lowerHtml.includes('shopify')) stack.push('Shopify');
  else if (lowerHtml.includes('webflow')) stack.push('Webflow');
  else stack.push('React');

  if (lowerHtml.includes('tailwind') || lowerHtml.includes('scroll-smooth')) stack.push('Tailwind CSS');
  if (/\b(ai|llm|gpt|agent|rag|machine learning|neural|automation|chatbot)\b/i.test(combinedCopy)) {
    stack.push('AI / LLM Automation');
  }
  if (/\b(ecommerce|shop|cart|checkout|store|sourcing|catalog|product)\b/i.test(combinedCopy)) {
    stack.push('E-Commerce & Catalog');
  }
  stack.push('Responsive UI/UX', 'Technical SEO');

  let category = 'Development';
  if (/\b(ai|llm|gpt|multi-agent|autonomous|machine learning|neural)\b/i.test(combinedCopy)) {
    category = 'AI Systems';
  } else if (/\b(3d|webgl|three\.js|motion|animation|video production)\b/i.test(combinedCopy)) {
    category = 'Motion & 3D';
  } else if (/\b(seo|geo|aeo|search engine|organic traffic)\b/i.test(combinedCopy)) {
    category = 'SEO / GEO';
  } else if (/\b(brand identity|branding studio|logo design|visual identity)\b/i.test(combinedCopy)) {
    category = 'Visual Identity';
  }

  let role = 'Full-Stack Web Platform & UI/UX';
  if (category === 'AI Systems') {
    role = 'AI Systems Architecture & Web Platform';
  } else if (stack.includes('Next.js')) {
    role = taglinePart && taglinePart.length <= 48
      ? `Next.js Web Platform — ${taglinePart}`
      : 'Next.js Full-Stack Web Platform & UI/UX';
  } else if (stack.includes('Shopify')) {
    role = 'Custom E-Commerce Storefront & Conversion UX';
  } else if (taglinePart && taglinePart.length <= 52) {
    role = `Custom Web Platform — ${taglinePart}`;
  }

  // Candidate images in priority order: og:image -> twitter:image -> Next.js preloaded hero image -> first large <img>
  const imageCandidates: string[] = [];
  const pushCandidate = (raw?: string) => {
    if (!raw) return;
    const cleaned = raw.trim();
    if (!cleaned || cleaned.startsWith('data:')) return;
    try {
      const abs = new URL(cleaned, pageUrl.origin).toString();
      if (/^https?:\/\//i.test(abs) && !imageCandidates.includes(abs)) {
        imageCandidates.push(abs);
      }
    } catch {
      // ignore invalid relative URL
    }
  };

  pushCandidate(metaMap['og:image:secure_url']);
  pushCandidate(metaMap['og:image']);
  pushCandidate(metaMap['twitter:image']);
  pushCandidate(metaMap['twitter:image:src']);

  // Check preloaded hero images (e.g. Next.js <link rel="preload" as="image" imageSrcSet="/_next/image?url=%2Fimages%2F8.webp&w=1200&q=75 ...">)
  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  for (const lTag of linkTags) {
    const attrs = parseAttributes(lTag);
    if ((attrs.as || '').toLowerCase() === 'image') {
      if (attrs.href && !/logo|icon|favicon/i.test(attrs.href)) {
        pushCandidate(attrs.href);
      }
      const srcset = attrs.imagesrcset || attrs.srcset || '';
      if (srcset && !/logo|icon|favicon/i.test(srcset)) {
        const entries = srcset
          .split(',')
          .map((s) => s.trim().split(/\s+/)[0])
          .filter(Boolean);
        const largest = entries[entries.length - 1];
        if (largest) pushCandidate(largest);
      }
    }
  }

  return {
    title: projectTitle,
    client: siteName,
    category,
    year: String(new Date().getFullYear()),
    role,
    desc: description,
    stack: Array.from(new Set(stack)).slice(0, 5),
    url: pageUrl.toString(),
    imageCandidates,
  };
}

async function fetchValidImageBuffer(imageUrl: string): Promise<{ buffer: Buffer; mimeType: string; ext: string } | null> {
  try {
    const safeUrl = await assertSafePublicUrl(imageUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(safeUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'image/avif,image/webp,image/apng,image/png,image/jpeg,image/*,*/*;q=0.8',
      },
      redirect: 'follow',
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const contentType = String(res.headers.get('content-type') || '').toLowerCase().split(';')[0].trim();
    if (!contentType.startsWith('image/') || contentType === 'image/svg+xml' || contentType.includes('icon')) {
      return null;
    }

    const arrayBuf = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    // Reject broken/1x1 tracking pixels or tiny < 4 KB placeholders (like 114-byte broken og-image.jpg files!)
    if (buffer.length < 4096 || buffer.length > MAX_IMAGE_BYTES) {
      return null;
    }

    const extMap: Record<string, string> = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/webp': '.webp',
      'image/avif': '.avif',
      'image/gif': '.gif',
    };
    const ext = extMap[contentType] || '.png';
    return {
      buffer,
      mimeType: contentType === 'image/jpg' ? 'image/jpeg' : contentType,
      ext,
    };
  } catch {
    return null;
  }
}

async function captureLiveWebsiteScreenshot(targetUrl: string): Promise<{ buffer: Buffer; mimeType: string; ext: string } | null> {
  // Primary: Microlink headless Chromium viewport capture
  try {
    const apiEndpoint = `https://api.microlink.io/?url=${encodeURIComponent(targetUrl)}&screenshot=true&meta=false&viewport.width=1440&viewport.height=1080`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    const res = await fetch(apiEndpoint, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { status?: string; data?: { screenshot?: { url?: string } } };
      const shotUrl = json?.data?.screenshot?.url;
      if (shotUrl && typeof shotUrl === 'string') {
        const media = await fetchValidImageBuffer(shotUrl);
        if (media) return media;
      }
    }
  } catch {
    // continue to secondary screenshot fallback
  }

  // Secondary fallback (when Microlink hits burst quota during rapid bulk pastes): WordPress mShots headless Chromium capture
  try {
    const mshotUrl = `https://s.wordpress.com/mshots/v1/${encodeURIComponent(targetUrl)}?w=1280&h=960`;
    // mShots generates on first hit (returns 307 to placeholder GIF) and serves real JPEG within ~3.5s
    await fetch(mshotUrl, { redirect: 'manual' }).catch(() => null);
    await new Promise((r) => setTimeout(r, 3800));
    const shot = await fetchValidImageBuffer(mshotUrl);
    if (shot && shot.mimeType !== 'image/gif') {
      return shot;
    }
  } catch {
    // ignore
  }

  return null;
}

// POST /api/project-preview - Auto-fetch live website metadata & screenshot/cover image for Admin Portfolio
router.post('/', requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const rawUrl = String((req.body as { url?: string })?.url || '').trim();
    if (!rawUrl) {
      res.status(400).json({ success: false, message: 'Please enter a valid website URL.' });
      return;
    }

    const safeUrl = await assertSafePublicUrl(rawUrl);

    let html = '';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 11000);
      const pageRes = await fetch(safeUrl.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
      });
      clearTimeout(timer);

      if (pageRes.ok) {
        const buf = Buffer.from(await pageRes.arrayBuffer());
        html = buf.subarray(0, MAX_HTML_BYTES).toString('utf8');
      }
    } catch {
      // Even if direct HTML fetch times out or blocks bots, we can still derive domain title + capture live screenshot
    }

    const extracted = extractHtmlMetadata(html, safeUrl);

    // 1. Prefer a crisp live viewport screenshot of the actual deployed site so the portfolio card always shows the real website UI!
    // 2. If screenshot service is rate-limited/unavailable, fall back to verified non-empty og:image / hero image candidates.
    let resolvedMedia = await captureLiveWebsiteScreenshot(safeUrl.toString());
    if (!resolvedMedia) {
      for (const candidate of extracted.imageCandidates) {
        resolvedMedia = await fetchValidImageBuffer(candidate);
        if (resolvedMedia) break;
      }
    }

    let savedImageUrl = '';
    if (resolvedMedia) {
      const optimized = await optimizeMediaBuffer(resolvedMedia.buffer, resolvedMedia.mimeType, {
        maxDimension: 1200,
        quality: 80,
        forceWebp: true,
      });
      const slugHost = safeUrl.hostname
        .replace(/^www\./i, '')
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 32);
      const storedName = `project-${slugHost || 'site'}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${optimized.ext}`;
      await storage.saveMedia(storedName, optimized.mimeType, optimized.buffer, UPLOADS_DIR);
      savedImageUrl = `/api/uploads/view?f=${encodeURIComponent(storedName)}`;
    }

    res.status(200).json({
      success: true,
      data: {
        title: extracted.title,
        client: extracted.client,
        category: extracted.category,
        year: extracted.year,
        role: extracted.role,
        desc: extracted.desc,
        stack: extracted.stack,
        url: extracted.url,
        link: extracted.url,
        image: savedImageUrl,
      },
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      message: err?.message || 'Unable to fetch project details from that URL.',
    });
  }
});

export default router;
