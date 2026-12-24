/**
 * Central API & Media URL Configuration for CODEX PLUS Frontend
 * Connects Frontend seamlessly to Backend across Local, Docker, and Production VPS (https://codexplus.site)
 */
const rawBase = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '';
export const API_BASE_URL = rawBase.replace(/\/$/, '');

/**
 * Returns normalized API endpoint URL.
 * If VITE_API_URL is configured (e.g. 'https://codexplus.site'), it prepends it.
 * If empty, it uses relative endpoint path (e.g. '/api/contact') which Vite proxies or Express serves.
 */
export const apiUrl = (endpoint) => {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return API_BASE_URL ? `${API_BASE_URL}${cleanEndpoint}` : cleanEndpoint;
};

/**
 * Resolves a stored CMS media path (e.g. '/api/uploads/founder-123.png', 'uploads/foo.png',
 * '/assets/t3-img-1.webp', 'data:image/...', or 'https://...') into a loadable browser URL.
 */
export const resolveMediaUrl = (src) => {
  if (!src || typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed) return '';

  // Data URLs, blob URLs, or full external URLs render directly
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    /^https?:\/\//i.test(trimmed)
  ) {
    return trimmed;
  }

  // Normalize bare "api/uploads/..." or "uploads/..." paths into extensionless "/api/uploads/view?f=..."
  // so Nginx image-extension static blocks never intercept Express/PostgreSQL media uploads!
  const toUploadView = (filePart) => {
    const cleanFile = filePart.split('?')[0].replace(/^\/+/, '');
    if (!cleanFile || cleanFile.startsWith('view')) return apiUrl(`/api/uploads/${filePart}`);
    return apiUrl(`/api/uploads/view?f=${encodeURIComponent(cleanFile)}`);
  };

  if (trimmed.startsWith('/api/uploads/view')) {
    return apiUrl(trimmed);
  }
  if (trimmed.startsWith('api/uploads/')) {
    return toUploadView(trimmed.slice('api/uploads/'.length));
  }
  if (trimmed.startsWith('/uploads/')) {
    return toUploadView(trimmed.slice('/uploads/'.length));
  }
  if (trimmed.startsWith('uploads/')) {
    return toUploadView(trimmed.slice('uploads/'.length));
  }
  if (trimmed.startsWith('/api/uploads/')) {
    return toUploadView(trimmed.slice('/api/uploads/'.length));
  }

  // Standard public asset path (e.g. '/assets/t3-img-1.webp')
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

/**
 * Admin session token (issued by POST /api/auth/login, verified by the backend on every admin request).
 */
const ADMIN_TOKEN_KEY = 'codexplus_admin_token';
const LEGACY_ADMIN_TOKEN_KEY = 'avista_admin_token';

const safeStorage = () => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

export const getAdminToken = () => safeStorage()?.getItem(ADMIN_TOKEN_KEY) || '';

export const setAdminToken = (token) => {
  const store = safeStorage();
  if (!store) return;
  store.removeItem(LEGACY_ADMIN_TOKEN_KEY);
  if (token) store.setItem(ADMIN_TOKEN_KEY, token);
  else store.removeItem(ADMIN_TOKEN_KEY);
};

export const clearAdminToken = () => setAdminToken('');

/** Headers for admin-only API calls: adds `Authorization: Bearer <token>` when signed in. */
export const adminHeaders = (extra = {}) => {
  const token = getAdminToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
};

export const slugifySeo = (text = '', fallback = 'item') => {
  const clean = String(text || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean || fallback;
};

export const resolveEntitySlug = (item = {}, fallback = 'item') => {
  if (item && typeof item.slug === 'string' && item.slug.trim()) {
    return slugifySeo(item.slug, fallback);
  }
  const rawId = item && typeof item.id === 'string' ? item.id.trim() : '';
  const isGeneratedId = /^(service|srv|proj|project|post|article|item|faq)[-_]?\d{6,}$/i.test(rawId);
  if (rawId && !isGeneratedId) {
    return slugifySeo(rawId, fallback);
  }
  return slugifySeo(item?.title || rawId, fallback);
};

export default { API_BASE_URL, apiUrl, resolveMediaUrl, getAdminToken, setAdminToken, clearAdminToken, adminHeaders, slugifySeo, resolveEntitySlug };
