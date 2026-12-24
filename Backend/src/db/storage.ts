import fs from 'fs';
import path from 'path';
import { ContactInquiry, BookingRequest, NewsletterSubscription } from '../types';
import {
  isPostgresConnected,
  pgAddInquiry,
  pgGetInquiries,
  pgUpdateInquiryStatus,
  pgDeleteInquiry,
  pgAddBooking,
  pgGetBookings,
  pgUpdateBookingStatus,
  pgDeleteBooking,
  pgGetCmsContent,
  pgUpdateCmsContent,
  pgAddSubscription,
  pgGetSubscriptions,
  pgDeleteSubscription,
  pgSaveMediaUpload,
  pgGetMediaUpload,
} from './postgres';
import crypto from 'crypto';
import { optimizeMediaBuffer } from '../utils/imageOptimizer';

interface DatabaseSchema {
  inquiries: ContactInquiry[];
  bookings: BookingRequest[];
  subscriptions: NewsletterSubscription[];
  cmsContent?: Record<string, unknown>;
}

const DB_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DB_DIR, 'db.json');

class StorageEngine {
  private data: DatabaseSchema;
  private cmsCache: { data: Record<string, unknown>; expiresAt: number } | null = null;
  private mediaRamCache = new Map<string, { mimeType: string; data: Buffer }>();
  private static readonly CMS_CACHE_TTL_MS = 60_000;
  private static readonly MAX_MEDIA_RAM_ENTRIES = 80;

  private putMediaRamCache(filename: string, entry: { mimeType: string; data: Buffer }): void {
    if (entry.data.length > 4 * 1024 * 1024) return;
    if (this.mediaRamCache.has(filename)) {
      this.mediaRamCache.delete(filename);
    } else if (this.mediaRamCache.size >= StorageEngine.MAX_MEDIA_RAM_ENTRIES) {
      const oldestKey = this.mediaRamCache.keys().next().value;
      if (oldestKey) this.mediaRamCache.delete(oldestKey);
    }
    this.mediaRamCache.set(filename, entry);
  }

  constructor() {
    this.ensureDatabase();
    this.data = this.readFromDisk();
  }

  private ensureDatabase(): void {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const defaultState: DatabaseSchema = {
        inquiries: [],
        bookings: [],
        subscriptions: [],
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultState, null, 2), 'utf-8');
    }
  }

  private readFromDisk(): DatabaseSchema {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        inquiries: Array.isArray(parsed.inquiries)
          ? parsed.inquiries.filter((i: ContactInquiry) => !String(i.id || '').startsWith('inq_demo_'))
          : [],
        bookings: Array.isArray(parsed.bookings)
          ? parsed.bookings.filter((b: BookingRequest) => !String(b.id || '').startsWith('book_demo_'))
          : [],
        subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
        cmsContent: parsed.cmsContent && typeof parsed.cmsContent === 'object' ? parsed.cmsContent : undefined,
      };
    } catch {
      return {
        inquiries: [],
        bookings: [],
        subscriptions: [],
      };
    }
  }

  private flushToDisk(): void {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to flush storage to disk:', err);
    }
  }

  public getEngineType(): 'postgresql' | 'json_file' {
    return isPostgresConnected() ? 'postgresql' : 'json_file';
  }

  // --- Inquiries ---
  public async addInquiry(
    inquiry: Omit<ContactInquiry, 'id' | 'createdAt' | 'status'>
  ): Promise<ContactInquiry> {
    if (isPostgresConnected()) {
      try {
        return await pgAddInquiry(inquiry);
      } catch (err) {
        console.error('[PostgreSQL Error: addInquiry] falling back to disk:', err);
      }
    }

    const record: ContactInquiry = {
      ...inquiry,
      status: 'new',
      id: `inq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    this.data.inquiries.unshift(record);
    this.flushToDisk();
    return record;
  }

  public async getInquiries(): Promise<ContactInquiry[]> {
    if (isPostgresConnected()) {
      try {
        return await pgGetInquiries();
      } catch (err) {
        console.error('[PostgreSQL Error: getInquiries] falling back to disk:', err);
      }
    }
    return this.data.inquiries;
  }

  public async updateInquiryStatus(
    id: string,
    status: ContactInquiry['status']
  ): Promise<ContactInquiry | null> {
    if (isPostgresConnected()) {
      try {
        return await pgUpdateInquiryStatus(id, status);
      } catch (err) {
        console.error('[PostgreSQL Error: updateInquiryStatus] falling back to disk:', err);
      }
    }

    const inquiry = this.data.inquiries.find((inq) => inq.id === id);
    if (!inquiry) return null;
    inquiry.status = status;
    this.flushToDisk();
    return inquiry;
  }

  public async deleteInquiry(id: string): Promise<boolean> {
    if (isPostgresConnected()) {
      try {
        return await pgDeleteInquiry(id);
      } catch (err) {
        console.error('[PostgreSQL Error: deleteInquiry] falling back to disk:', err);
      }
    }

    const index = this.data.inquiries.findIndex((inq) => inq.id === id);
    if (index === -1) return false;
    this.data.inquiries.splice(index, 1);
    this.flushToDisk();
    return true;
  }

  // --- Bookings ---
  public async addBooking(
    booking: Omit<BookingRequest, 'id' | 'createdAt' | 'status'>
  ): Promise<BookingRequest> {
    if (isPostgresConnected()) {
      try {
        return await pgAddBooking(booking);
      } catch (err) {
        console.error('[PostgreSQL Error: addBooking] falling back to disk:', err);
      }
    }

    const record: BookingRequest = {
      ...booking,
      status: 'pending',
      id: `book_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    this.data.bookings.unshift(record);
    this.flushToDisk();
    return record;
  }

  public async getBookings(): Promise<BookingRequest[]> {
    if (isPostgresConnected()) {
      try {
        return await pgGetBookings();
      } catch (err) {
        console.error('[PostgreSQL Error: getBookings] falling back to disk:', err);
      }
    }
    return this.data.bookings;
  }

  public async updateBookingStatus(
    id: string,
    status: BookingRequest['status']
  ): Promise<BookingRequest | null> {
    if (isPostgresConnected()) {
      try {
        return await pgUpdateBookingStatus(id, status);
      } catch (err) {
        console.error('[PostgreSQL Error: updateBookingStatus] falling back to disk:', err);
      }
    }

    const booking = this.data.bookings.find((b) => b.id === id);
    if (!booking) return null;
    booking.status = status;
    this.flushToDisk();
    return booking;
  }

  public async deleteBooking(id: string): Promise<boolean> {
    if (isPostgresConnected()) {
      try {
        return await pgDeleteBooking(id);
      } catch (err) {
        console.error('[PostgreSQL Error: deleteBooking] falling back to disk:', err);
      }
    }

    const index = this.data.bookings.findIndex((b) => b.id === id);
    if (index === -1) return false;
    this.data.bookings.splice(index, 1);
    this.flushToDisk();
    return true;
  }

  // --- CMS Content ---
  private cmsExtractedOnce = false;

  private async extractInlineBase64Images(node: unknown, uploadsDir: string): Promise<{ value: unknown; changed: boolean }> {
    if (typeof node === 'string' && node.length > 2048 && node.startsWith('data:image/')) {
      const match = node.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
      if (match) {
        const mimeMap: Record<string, { ext: string; mime: string }> = {
          'image/png': { ext: '.png', mime: 'image/png' },
          'image/jpeg': { ext: '.jpg', mime: 'image/jpeg' },
          'image/jpg': { ext: '.jpg', mime: 'image/jpeg' },
          'image/webp': { ext: '.webp', mime: 'image/webp' },
          'image/gif': { ext: '.gif', mime: 'image/gif' },
          'image/svg+xml': { ext: '.svg', mime: 'image/svg+xml' },
          'image/x-icon': { ext: '.ico', mime: 'image/x-icon' },
        };
        const info = mimeMap[match[1].toLowerCase()];
        if (info) {
          const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
          if (buffer.length > 0 && buffer.length <= 12 * 1024 * 1024) {
            const hash = crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 14);
            const filename = `cms-${hash}${info.ext}`;
            await this.saveMedia(filename, info.mime, buffer, uploadsDir);
            return { value: `/api/uploads/${filename}`, changed: true };
          }
        }
      }
    }

    if (Array.isArray(node)) {
      let anyChanged = false;
      const out = [];
      for (const item of node) {
        const res = await this.extractInlineBase64Images(item, uploadsDir);
        if (res.changed) anyChanged = true;
        out.push(res.value);
      }
      return { value: anyChanged ? out : node, changed: anyChanged };
    }

    if (node && typeof node === 'object') {
      let anyChanged = false;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const res = await this.extractInlineBase64Images(v, uploadsDir);
        if (res.changed) anyChanged = true;
        out[k] = res.value;
      }
      return { value: anyChanged ? out : node, changed: anyChanged };
    }

    return { value: node, changed: false };
  }

  private sanitizeLegacyCmsAssets(raw: Record<string, any>): { content: Record<string, any>; changed: boolean } {
    let changed = false;
    const c = JSON.parse(JSON.stringify(raw)) as Record<string, any>;

    // 1. Settings: fix 103-char truncated title, dull pinkish accent (#755c5f -> #E1DCC9), and legacy favicon
    if (c.settings && typeof c.settings === 'object') {
      if (typeof c.settings.siteTitle === 'string' && c.settings.siteTitle.length > 68) {
        c.settings.siteTitle = 'CODEXplus | Software House in Karachi – Web, Mobile & AI';
        changed = true;
      }
      if (c.settings.accentColor === '#755c5f') {
        c.settings.accentColor = '#E1DCC9';
        changed = true;
      }
      if (c.settings.favicon === '/api/uploads/cms-c5501fd091a6ed.webp') {
        c.settings.favicon = '/favicon.png';
        changed = true;
      }
    }

    // 2. Brand: upgrade legacy WebP base64-extracted logo to crisp official 3D gold logo.png (preserve explicit Admin edits)
    if (c.brand && typeof c.brand === 'object') {
      if (String(c.brand.logoUrl || '').includes('cms-4f25') || String(c.brand.logoUrl || '').startsWith('data:')) {
        c.brand.logoUrl = '/logo.png';
        changed = true;
      }
      if (c.brand.siteName === 'CodexPlus') {
        c.brand.siteName = 'CODEXplus';
        c.brand.name = 'CODEXplus';
        changed = true;
      }
    }

    // 3. Hero: punchy 2-line high-converting buyer subtitle instead of 6-line keyword wall
    if (c.hero && typeof c.hero === 'object') {
      if (typeof c.hero.subtitle === 'string' && c.hero.subtitle.length > 210) {
        c.hero.subtitle =
          'Karachi-headquartered software engineering studio building high-speed Web & Mobile Apps (iOS/Android), Multi-Agent AI Systems, UI/UX, and SEO/AEO/GEO growth engines—shipped in weekly milestones with 100% IP ownership.';
        c.hero.description = c.hero.subtitle;
        changed = true;
      }
    }

    // 4. About: replace third-party techmiresolutions.com hotlink with self-hosted /images/founder-jawwad.webp
    if (c.about && typeof c.about === 'object') {
      const fImg = String(c.about.founderImage || c.about?.founder?.avatar || '');
      if (fImg.includes('techmiresolutions.com')) {
        c.about.founderImage = '/images/founder-jawwad.webp';
        if (c.about.founder && typeof c.about.founder === 'object') {
          c.about.founder.avatar = '/images/founder-jawwad.webp';
        }
        changed = true;
      }
    }

    // 5. Services: replace mismatched Canva/stock/Edvard Munch/white-GEO graphics ONLY when legacy stock paths are detected
    const serviceShowcaseMap: Record<string, string> = {
      development: '/images/showcase/srv-fullstack.jpg',
      'graphics-design': '/images/showcase/srv-uiux.jpg',
      'video-editing': '/images/showcase/srv-video.jpg',
      'social-media-marketing': '/images/showcase/srv-marketing.jpg',
      'seo-geo': '/images/showcase/srv-seogeo.jpg',
      'service-1797493926583': '/images/showcase/srv-crm.jpg',
      'service-1797672234153': '/images/showcase/srv-devops.jpg',
    };
    const srvList = Array.isArray(c.services) ? c.services : Array.isArray(c.services?.items) ? c.services.items : null;
    if (srvList) {
      for (const s of srvList) {
        if (!s || typeof s !== 'object') continue;
        const img = String(s.image || '');
        const isLegacyStock =
          !img ||
          img.includes('Untitled-design') ||
          img.startsWith('/assets/p3-img-') ||
          img.startsWith('/assets/s3-img-');
        const mapped = serviceShowcaseMap[String(s.id || '')];
        if (isLegacyStock && mapped && img !== mapped) {
          s.image = mapped;
          changed = true;
        }
      }
    }

    // 6. Projects: replace coffee-beans / Edvard Munch / Nimo WP theme / broken cms-f601be19613e20.png & add real case-study descriptions
    const projectUpgradeMap: Record<string, { image: string; desc: string; stack: string[] }> = {
      'owl ai systems': {
        image: '/images/showcase/work-owl-ai.jpg',
        desc: 'Architected a deterministic multi-agent AI & RAG pipeline processing 14,000+ daily regulatory workflows with schema-validated tool execution and cryptographic audit logs—cutting manual analyst operations by 70%.',
        stack: ['Python', 'TypeScript', 'Multi-Agent RAG', 'PostgreSQL', 'Docker'],
      },
      'morheme tech': {
        image: '/images/showcase/work-morheme.jpg',
        desc: 'Engineered a real-time cloud observability suite ingesting 50K+ telemetry events/sec with automated AI root-cause summaries, achieving 99.99% uptime and reducing incident triage time by 70%.',
        stack: ['React 19', 'Node.js', 'WebSockets', 'Time-Series DB', 'Linux Cloud'],
      },
      'zainab bees global': {
        image: '/images/showcase/work-zainab-bees.jpg',
        desc: 'Rebuilt global D2C brand identity and headless e-commerce storefront with a sub-second mobile catalog, frictionless 1-step checkout, and structured product schema—lifting conversion by 2.4x.',
        stack: ['Next.js', 'Headless Commerce', 'Brand Identity', 'Technical SEO'],
      },
      'lumina intelligence': {
        image: '/images/showcase/work-lumina.jpg',
        desc: 'Designed and shipped a 60-FPS neural telemetry workspace and modular dark-luxury design token library with SSO, role-based dashboards, and instant executive reporting—increasing session depth by 65%.',
        stack: ['React', 'TypeScript', 'GPU Canvas', 'Design Tokens', 'REST API'],
      },
      'veritas capital': {
        image: '/images/showcase/work-veritas.jpg',
        desc: 'Delivered an institutional financial analytics portal and hardened low-latency API gateway (<85ms p95 execution) featuring signed session security, rate-limited endpoints, and automated LP PDF statements.',
        stack: ['TypeScript', 'Express', 'PostgreSQL', 'HMAC Security', 'Data Visualization'],
      },
      'apex cloud intelligence': {
        image: '/images/showcase/work-apex.jpg',
        desc: 'Executed full SaaS launch platform, 3D product keynote film, and unified Technical SEO + AEO + GEO entity architecture—doubling inbound enterprise demo bookings within 60 days.',
        stack: ['Next.js', '3D Motion Film', 'JSON-LD Graph', 'SEO / AEO / GEO'],
      },
    };
    const projList = Array.isArray(c.projects) ? c.projects : Array.isArray(c.projects?.items) ? c.projects.items : null;
    if (projList) {
      for (const p of projList) {
        if (!p || typeof p !== 'object') continue;
        const key = String(p.title || '').trim().toLowerCase();
        const projUrlLower = String(p.url || p.link || '').trim().toLowerCase();
        const img = String(p.image || '');

        // Upgrade Coconut Grove Sable if still pointing to the old /assets/p3-img-2.webp Edvard Munch template placeholder
        if (
          (key.includes('coconut grove') || projUrlLower.includes('coconut-grove-sable')) &&
          (!img || img.startsWith('/assets/p3-img-'))
        ) {
          p.image = '/images/showcase/work-coconut-grove.webp';
          changed = true;
        }

        // Clean generic HTML <title> placeholders ("Welcome", "Home") from live auto-fetched projects
        if ((key === 'welcome' || key === 'home') && p.client && String(p.client).trim().length >= 3) {
          const cleanClient = String(p.client).trim();
          if (cleanClient.toLowerCase() !== 'welcome' && cleanClient.toLowerCase() !== 'home') {
            p.title = cleanClient;
            changed = true;
          }
        } else if (key === 'welcome' && projUrlLower.includes('alhadico')) {
          p.title = 'Al-Hadi & Co.';
          p.client = 'Al-Hadi & Co.';
          changed = true;
        } else if (key === 'home' && projUrlLower.includes('coherenthis')) {
          p.title = 'Coherent HIS';
          p.client = 'Coherent Healthcare';
          changed = true;
        }

        const up = projectUpgradeMap[key];
        if (!up) continue;
        const isLegacyProjImg =
          !img ||
          img.startsWith('/assets/p3-img-') ||
          img.startsWith('/assets/p1-img-') ||
          img.includes('cms-f601be19613e20');
        if (isLegacyProjImg && img !== up.image) {
          p.image = up.image;
          changed = true;
        }
        if (!p.desc || String(p.desc).trim().length < 20) {
          p.desc = up.desc;
          changed = true;
        }
        if (!Array.isArray(p.stack) || p.stack.length === 0) {
          p.stack = up.stack;
          changed = true;
        }
      }
    }

    // 7. Journal Posts: replace missing/broken cover images & set clean short slug for post #2
    if (Array.isArray(c.posts)) {
      for (const post of c.posts) {
        if (!post || typeof post !== 'object') continue;
        const titleLower = String(post.title || '').toLowerCase();
        const img = String(post.image || '');
        if (titleLower.includes('rise of seo') && (!img || img.includes('cms-f601be'))) {
          post.image = '/images/showcase/post-geo-2026.jpg';
          post.slug = 'the-rise-of-seo-geo-and-aeo-securing-search-and-ai-discovery-in-2026';
          changed = true;
        } else if (titleLower.includes('multi-agent workflows') && (!img || img.includes('cms-f601be'))) {
          post.image = '/images/showcase/post-multi-agent.jpg';
          post.slug = 'deterministic-multi-agent-workflows';
          changed = true;
        }
      }
    }

    return { content: c, changed };
  }

  private extractUploadFilenameFromUrl(rawUrl: unknown): string {
    if (typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (trimmed.includes('view?f=')) {
      return path.basename(decodeURIComponent(trimmed.split('view?f=')[1].split('&')[0]));
    }
    if (trimmed.includes('uploads/')) {
      return path.basename(decodeURIComponent(trimmed.split('uploads/')[1].split('?')[0]));
    }
    return '';
  }

  /**
   * Automatically shrinks any oversized (> 180 KB) uploaded PNG/JPG/WebP assets referenced in live CMS
   * (such as 6.3 MB raw Microlink PNG screenshots or 1 MB 2000x2000 favicons) into crisp < 90 KB WebP files!
   */
  private async optimizeReferencedCmsUploads(
    raw: Record<string, any>,
    uploadsDir: string
  ): Promise<{ content: Record<string, any>; changed: boolean }> {
    let changed = false;
    const c = JSON.parse(JSON.stringify(raw)) as Record<string, any>;

    const maybeShrinkUrl = async (
      urlVal: unknown,
      opts: { maxDimension: number; quality: number; squareBox?: boolean; thresholdBytes: number }
    ): Promise<string | null> => {
      const fname = this.extractUploadFilenameFromUrl(urlVal);
      if (!fname || fname.includes('-opt.webp')) return null;
      const media = await this.getMedia(fname, uploadsDir);
      if (!media || media.data.length <= opts.thresholdBytes) return null;

      const optimized = await optimizeMediaBuffer(media.data, media.mimeType, {
        maxDimension: opts.maxDimension,
        quality: opts.quality,
        forceWebp: true,
        squareBox: opts.squareBox,
      });
      if (!optimized.optimized || optimized.buffer.length >= media.data.length * 0.85) {
        return null;
      }

      const baseNoExt = path.basename(fname, path.extname(fname)).slice(0, 48);
      const newName = `${baseNoExt}-opt.webp`;
      await this.saveMedia(newName, optimized.mimeType, optimized.buffer, uploadsDir);
      console.log(
        `[Media Optimizer] Shrunk ${fname} (${Math.round(media.data.length / 1024)} KB) -> ${newName} (${Math.round(
          optimized.buffer.length / 1024
        )} KB)`
      );
      return `/api/uploads/view?f=${encodeURIComponent(newName)}`;
    };

    // Favicon: shrink 2000x2000 ~1 MB upload down to crisp 128x128 (~4 KB)
    if (c.settings?.favicon) {
      const nextFav = await maybeShrinkUrl(c.settings.favicon, {
        maxDimension: 128,
        quality: 88,
        squareBox: true,
        thresholdBytes: 40 * 1024,
      });
      if (nextFav) {
        c.settings.favicon = nextFav;
        changed = true;
      }
    }

    // Brand logo
    if (c.brand?.logoUrl) {
      const nextLogo = await maybeShrinkUrl(c.brand.logoUrl, {
        maxDimension: 480,
        quality: 88,
        thresholdBytes: 80 * 1024,
      });
      if (nextLogo) {
        c.brand.logoUrl = nextLogo;
        changed = true;
      }
    }

    // Founder avatar
    const founderAv = c.about?.founder?.avatar || c.about?.founderImage;
    if (founderAv) {
      const nextAv = await maybeShrinkUrl(founderAv, {
        maxDimension: 400,
        quality: 84,
        thresholdBytes: 90 * 1024,
      });
      if (nextAv) {
        if (c.about.founder) c.about.founder.avatar = nextAv;
        c.about.founderImage = nextAv;
        changed = true;
      }
    }

    // Collections: services, projects, team, testimonials, posts (+ gallery)
    const shrinkCollectionField = async (list: unknown, field: string, maxDimension = 1200) => {
      const arr = Array.isArray(list)
        ? list
        : list && typeof list === 'object' && Array.isArray((list as any).items)
          ? (list as any).items
          : list && typeof list === 'object' && Array.isArray((list as any).members)
            ? (list as any).members
            : null;
      if (!arr) return;
      for (const item of arr) {
        if (!item || typeof item !== 'object') continue;
        if (item[field]) {
          const nextUrl = await maybeShrinkUrl(item[field], {
            maxDimension,
            quality: 80,
            thresholdBytes: 180 * 1024,
          });
          if (nextUrl) {
            item[field] = nextUrl;
            changed = true;
          }
        }
        if (Array.isArray(item.gallery)) {
          for (let i = 0; i < item.gallery.length; i++) {
            const gNext = await maybeShrinkUrl(item.gallery[i], {
              maxDimension: 1200,
              quality: 80,
              thresholdBytes: 180 * 1024,
            });
            if (gNext) {
              item.gallery[i] = gNext;
              changed = true;
            }
          }
        }
      }
    };

    await shrinkCollectionField(c.services, 'image', 1200);
    await shrinkCollectionField(c.projects, 'image', 1200);
    await shrinkCollectionField(c.team, 'image', 720);
    await shrinkCollectionField(c.testimonials, 'avatar', 320);
    await shrinkCollectionField(c.posts, 'image', 1200);

    return { content: c, changed };
  }

  public async getCmsContent(): Promise<Record<string, unknown> | null> {
    if (this.cmsCache && Date.now() < this.cmsCache.expiresAt) {
      return this.cmsCache.data;
    }

    let content: Record<string, unknown> | null = null;
    if (isPostgresConnected()) {
      try {
        content = await pgGetCmsContent();
      } catch (err) {
        console.error('[PostgreSQL Error: getCmsContent] falling back to disk:', err);
      }
    }
    if (!content) {
      content = this.data.cmsContent || null;
    }

    if (content && 'pricing' in content) {
      delete content.pricing;
    }

    if (content && !this.cmsExtractedOnce) {
      this.cmsExtractedOnce = true;
      try {
        const uploadsDir = path.resolve(__dirname, '../../uploads');
        const extracted = await this.extractInlineBase64Images(content, uploadsDir);
        let working = (extracted.changed && extracted.value && typeof extracted.value === 'object'
          ? extracted.value
          : content) as Record<string, any>;
        const sanitized = this.sanitizeLegacyCmsAssets(working);
        const optimizedRefs = await this.optimizeReferencedCmsUploads(sanitized.content, uploadsDir);
        if (extracted.changed || sanitized.changed || optimizedRefs.changed) {
          content = await this.updateCmsContent(optimizedRefs.content);
          console.log('[CMS] Upgraded & WebP-compressed oversized CMS media assets.');
        }
      } catch (err) {
        console.warn('[CMS] Migration skipped:', err);
      }
    }

    if (content) {
      this.cmsCache = {
        data: content,
        expiresAt: Date.now() + StorageEngine.CMS_CACHE_TTL_MS,
      };
    }

    return content;
  }

  public async updateCmsContent(content: Record<string, unknown>): Promise<Record<string, unknown>> {
    const uploadsDir = path.resolve(__dirname, '../../uploads');
    const extracted = await this.extractInlineBase64Images(content, uploadsDir);
    const cleanContent = (extracted.value as Record<string, unknown>) || content;

    if (isPostgresConnected()) {
      try {
        const saved = await pgUpdateCmsContent(cleanContent);
        this.cmsCache = {
          data: saved,
          expiresAt: Date.now() + StorageEngine.CMS_CACHE_TTL_MS,
        };
        return saved;
      } catch (err) {
        console.error('[PostgreSQL Error: updateCmsContent] falling back to disk:', err);
      }
    }
    this.data.cmsContent = cleanContent;
    this.flushToDisk();
    this.cmsCache = {
      data: this.data.cmsContent,
      expiresAt: Date.now() + StorageEngine.CMS_CACHE_TTL_MS,
    };
    return this.data.cmsContent;
  }

  // --- Newsletter ---
  public async addSubscription(
    email: string
  ): Promise<{ subscription: NewsletterSubscription; isNew: boolean }> {
    if (isPostgresConnected()) {
      try {
        return await pgAddSubscription(email);
      } catch (err) {
        console.error('[PostgreSQL Error: addSubscription] falling back to disk:', err);
      }
    }

    const normalized = email.toLowerCase().trim();
    const existing = this.data.subscriptions.find((s) => s.email.toLowerCase() === normalized);
    if (existing) {
      return { subscription: existing, isNew: false };
    }
    const record: NewsletterSubscription = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      email: normalized,
      subscribedAt: new Date().toISOString(),
    };
    this.data.subscriptions.unshift(record);
    this.flushToDisk();
    return { subscription: record, isNew: true };
  }

  public async getSubscriptions(): Promise<NewsletterSubscription[]> {
    if (isPostgresConnected()) {
      try {
        return await pgGetSubscriptions();
      } catch (err) {
        console.error('[PostgreSQL Error: getSubscriptions] falling back to disk:', err);
      }
    }
    return this.data.subscriptions || [];
  }

  public async deleteSubscription(id: string): Promise<boolean> {
    if (isPostgresConnected()) {
      try {
        return await pgDeleteSubscription(id);
      } catch (err) {
        console.error('[PostgreSQL Error: deleteSubscription] falling back to disk:', err);
      }
    }
    const idx = this.data.subscriptions.findIndex((s) => s.id === id);
    if (idx !== -1) {
      this.data.subscriptions.splice(idx, 1);
      this.flushToDisk();
      return true;
    }
    return false;
  }

  // --- Media Uploads (RAM Cache + Disk + PostgreSQL Triple-Tier Persistence) ---
  public async saveMedia(
    filename: string,
    mimeType: string,
    buffer: Buffer,
    uploadsDir: string
  ): Promise<void> {
    const safeName = path.basename(filename);
    this.putMediaRamCache(safeName, { mimeType, data: buffer });

    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const filePath = path.join(uploadsDir, safeName);
    try {
      fs.writeFileSync(filePath, buffer);
    } catch (err) {
      console.warn('[Storage: saveMedia] Disk write warning (ephemeral/read-only fs):', err);
    }

    if (isPostgresConnected()) {
      try {
        await pgSaveMediaUpload(safeName, mimeType, buffer);
      } catch (err) {
        console.error('[PostgreSQL Error: saveMedia] continuing with disk copy:', err);
      }
    }
  }

  public async getMedia(
    filename: string,
    uploadsDir: string
  ): Promise<{ mimeType: string; data: Buffer } | null> {
    const safeName = path.basename(filename);
    const ramHit = this.mediaRamCache.get(safeName);
    if (ramHit) {
      return ramHit;
    }

    const filePath = path.join(uploadsDir, safeName);

    const extMimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.avif': 'image/avif',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
    };

    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath);
        const ext = path.extname(safeName).toLowerCase();
        const entry = {
          mimeType: extMimeMap[ext] || 'application/octet-stream',
          data,
        };
        this.putMediaRamCache(safeName, entry);
        return entry;
      } catch (err) {
        console.warn('[Storage: getMedia] Failed reading disk file, checking PostgreSQL:', err);
      }
    }

    if (isPostgresConnected()) {
      try {
        const dbRecord = await pgGetMediaUpload(safeName);
        if (dbRecord) {
          this.putMediaRamCache(safeName, dbRecord);
          // Warm local disk cache if writable
          try {
            if (!fs.existsSync(uploadsDir)) {
              fs.mkdirSync(uploadsDir, { recursive: true });
            }
            fs.writeFileSync(filePath, dbRecord.data);
          } catch {
            // Ignore read-only filesystem errors
          }
          return dbRecord;
        }
      } catch (err) {
        console.error('[PostgreSQL Error: getMedia]:', err);
      }
    }

    return null;
  }
}

export const storage = new StorageEngine();
