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

  public async getCmsContent(): Promise<Record<string, unknown> | null> {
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
        if (extracted.changed && extracted.value && typeof extracted.value === 'object') {
          content = await this.updateCmsContent(extracted.value as Record<string, unknown>);
          console.log('[CMS] Extracted inline base64 media into /api/uploads/* files for fast page loads.');
        }
      } catch (err) {
        console.warn('[CMS] Base64 extraction skipped:', err);
      }
    }

    return content;
  }

  public async updateCmsContent(content: Record<string, unknown>): Promise<Record<string, unknown>> {
    const uploadsDir = path.resolve(__dirname, '../../uploads');
    const extracted = await this.extractInlineBase64Images(content, uploadsDir);
    const cleanContent = (extracted.value as Record<string, unknown>) || content;

    if (isPostgresConnected()) {
      try {
        return await pgUpdateCmsContent(cleanContent);
      } catch (err) {
        console.error('[PostgreSQL Error: updateCmsContent] falling back to disk:', err);
      }
    }
    this.data.cmsContent = cleanContent;
    this.flushToDisk();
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

  // --- Media Uploads (PostgreSQL + Disk Dual Persistence) ---
  public async saveMedia(
    filename: string,
    mimeType: string,
    buffer: Buffer,
    uploadsDir: string
  ): Promise<void> {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const filePath = path.join(uploadsDir, filename);
    try {
      fs.writeFileSync(filePath, buffer);
    } catch (err) {
      console.warn('[Storage: saveMedia] Disk write warning (ephemeral/read-only fs):', err);
    }

    if (isPostgresConnected()) {
      try {
        await pgSaveMediaUpload(filename, mimeType, buffer);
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
    const filePath = path.join(uploadsDir, safeName);

    const extMimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
    };

    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath);
        const ext = path.extname(safeName).toLowerCase();
        return {
          mimeType: extMimeMap[ext] || 'application/octet-stream',
          data,
        };
      } catch (err) {
        console.warn('[Storage: getMedia] Failed reading disk file, checking PostgreSQL:', err);
      }
    }

    if (isPostgresConnected()) {
      try {
        const dbRecord = await pgGetMediaUpload(safeName);
        if (dbRecord) {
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
