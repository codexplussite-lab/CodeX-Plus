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

  // Normalize bare "api/uploads/..." or "uploads/..." paths into "/api/uploads/..."
  if (trimmed.startsWith('api/uploads/')) {
    return apiUrl(`/${trimmed}`);
  }
  if (trimmed.startsWith('/uploads/')) {
    return apiUrl(`/api${trimmed}`);
  }
  if (trimmed.startsWith('uploads/')) {
    return apiUrl(`/api/${trimmed}`);
  }
  if (trimmed.startsWith('/api/uploads/')) {
    return apiUrl(trimmed);
  }

  // Standard public asset path (e.g. '/assets/t3-img-1.webp')
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

export default { API_BASE_URL, apiUrl, resolveMediaUrl };
