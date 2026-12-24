import React, { createContext, useContext, useState, useEffect } from 'react';
import * as defaultData from '../data/content.js';
import { apiUrl, adminHeaders, resolveMediaUrl } from '../config/api';

export function parseStatMetric(stat, fallbackStat = {}) {
  if (!stat || typeof stat !== 'object') {
    return parseStatMetric(fallbackStat, { value: '0', to: 0, prefix: '', suffix: '', decimals: 0, label: '' });
  }

  const label = stat.label ?? fallbackStat.label ?? '';
  const rawValue = stat.value !== undefined && stat.value !== null && String(stat.value).trim() !== ''
    ? String(stat.value).trim()
    : null;

  if (rawValue !== null) {
    const match = rawValue.match(/^([^0-9+-]*)(-?\d+(?:,\d{3})*(?:\.\d+)?)(.*)$/);
    if (match) {
      const prefix = stat.prefix !== undefined ? String(stat.prefix) : match[1];
      const numericStr = match[2].replace(/,/g, '');
      const num = parseFloat(numericStr);
      const suffix = stat.suffix !== undefined ? String(stat.suffix) : match[3];
      const decPart = numericStr.includes('.') ? numericStr.split('.')[1] : '';
      const decimals = typeof stat.decimals === 'number' && Number.isFinite(stat.decimals)
        ? stat.decimals
        : decPart.length;

      if (Number.isFinite(num)) {
        return {
          ...stat,
          value: rawValue,
          to: num,
          prefix,
          suffix,
          decimals,
          label,
        };
      }
    }
  }

  const parsedTo = typeof stat.to === 'number' && Number.isFinite(stat.to)
    ? stat.to
    : typeof stat.to === 'string' && stat.to.trim() !== '' && Number.isFinite(Number(stat.to))
      ? Number(stat.to)
      : typeof fallbackStat.to === 'number' && Number.isFinite(fallbackStat.to)
        ? fallbackStat.to
        : 0;

  const prefix = stat.prefix ?? fallbackStat.prefix ?? '';
  const suffix = stat.suffix ?? fallbackStat.suffix ?? '';
  const decStr = String(parsedTo).includes('.') ? String(parsedTo).split('.')[1] : '';
  const decimals = typeof stat.decimals === 'number' && Number.isFinite(stat.decimals)
    ? stat.decimals
    : typeof fallbackStat.decimals === 'number' && Number.isFinite(fallbackStat.decimals)
      ? fallbackStat.decimals
      : decStr.length;

  const synthesizedValue = rawValue ?? `${prefix}${parsedTo}${suffix}`;

  return {
    ...stat,
    value: synthesizedValue,
    to: parsedTo,
    prefix,
    suffix,
    decimals,
    label,
  };
}

export function normalizeHeroPills(pills, fallbackSearches) {
  if (Array.isArray(pills)) {
    const cleaned = pills
      .map(p => {
        if (typeof p === 'string') {
          const trimmed = p.trim();
          return trimmed ? { label: trimmed, href: '#services' } : null;
        }
        if (p && typeof p === 'object' && p.label) {
          return {
            label: String(p.label).trim(),
            href: p.href ? String(p.href).trim() : '#services',
          };
        }
        return null;
      })
      .filter(Boolean);
    if (cleaned.length > 0 || pills.length === 0) return cleaned;
  }
  if (Array.isArray(fallbackSearches) && fallbackSearches.length > 0) {
    return normalizeHeroPills(fallbackSearches, []);
  }
  return defaultData.hero.pills;
}

export const DEFAULT_CMS_DATA = {
  brand: defaultData.brand,
  hero: defaultData.hero,
  nav: defaultData.nav,
  searches: defaultData.searches,
  about: defaultData.about,
  marqueeLines: defaultData.marqueeLines,
  primaryMarquee: defaultData.primaryMarquee,
  services: defaultData.services,
  projects: defaultData.projects,
  faqs: defaultData.faqs,
  team: defaultData.team,
  testimonials: defaultData.testimonials,
  posts: defaultData.posts,
  partners: defaultData.partners,
  paymentPolicy: defaultData.paymentPolicy,
  privacyPolicy: defaultData.privacyPolicy,
  labels: defaultData.labels,
  theme: defaultData.theme,
  settings: defaultData.settings,
};

function inferIconMime(href = '') {
  const lower = decodeURIComponent(String(href)).toLowerCase();
  const basePart = lower.split('#')[0];
  if (basePart.startsWith('data:image/webp') || /\.webp(\b|$|\?|&)/.test(basePart)) return 'image/webp';
  if (basePart.startsWith('data:image/png') || /\.png(\b|$|\?|&)/.test(basePart)) return 'image/png';
  if (basePart.startsWith('data:image/jpeg') || basePart.startsWith('data:image/jpg') || /\.(jpg|jpeg)(\b|$|\?|&)/.test(basePart)) return 'image/jpeg';
  if (basePart.startsWith('data:image/x-icon') || /\.ico(\b|$|\?|&)/.test(basePart)) return 'image/x-icon';
  if (basePart.startsWith('data:image/svg+xml') || /\.svg(\b|$|\?|&)/.test(basePart)) return 'image/svg+xml';
  if (basePart.startsWith('data:image/gif') || /\.gif(\b|$|\?|&)/.test(basePart)) return 'image/gif';
  return '';
}

const CMS_LOCAL_CACHE_KEY = 'codexplus_cms_cache_v2';

function isTestRuntime() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.MODE === 'test') {
      return true;
    }
  } catch {
    // ignore
  }
  try {
    if (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'test') {
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function readInitialCmsState() {
  if (typeof window !== 'undefined' && !isTestRuntime()) {
    const inlineCms = window.__INITIAL_CMS_DATA__;
    if (inlineCms && typeof inlineCms === 'object' && !Array.isArray(inlineCms) && Object.keys(inlineCms).length > 0) {
      return {
        data: normalizeCmsPayload(inlineCms, DEFAULT_CMS_DATA),
        ready: true,
      };
    }
    try {
      const cachedRaw = window.localStorage?.getItem(CMS_LOCAL_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Object.keys(parsed).length > 0) {
          return {
            data: normalizeCmsPayload(parsed, DEFAULT_CMS_DATA),
            ready: true,
          };
        }
      }
    } catch {
      // ignore localStorage read/parse issues
    }
  }
  return {
    data: normalizeCmsPayload(DEFAULT_CMS_DATA, DEFAULT_CMS_DATA),
    ready: false,
  };
}

function persistCmsCache(payload) {
  if (typeof window === 'undefined' || isTestRuntime()) return;
  try {
    if (payload && typeof payload === 'object') {
      window.localStorage?.setItem(CMS_LOCAL_CACHE_KEY, JSON.stringify(payload));
    }
  } catch {
    // ignore storage quota errors
  }
}

let activeFaviconRequestToken = 0;

export function applyDocumentFavicon(rawFavicon) {
  if (!rawFavicon || typeof document === 'undefined') return;
  const trimmed = String(rawFavicon).trim();
  if (!trimmed) return;

  const resolved = resolveMediaUrl(trimmed);
  const mime = inferIconMime(trimmed) || inferIconMime(resolved);

  // Append a deterministic version hash parameter (except on data:/blob: URLs) so Chrome/Edge/Safari
  // immediately evicts any cached old favicon when the Admin publishes a new icon!
  let finalHref = resolved;
  if (!resolved.startsWith('data:') && !resolved.startsWith('blob:')) {
    let hash = 0;
    for (let i = 0; i < trimmed.length; i++) {
      hash = ((hash << 5) - hash + trimmed.charCodeAt(i)) | 0;
    }
    const ver = Math.abs(hash).toString(36);
    const sep = resolved.includes('?') ? '&' : '?';
    finalHref = `${resolved}${sep}v=${ver}`;
  }

  // Remove ALL existing icon / shortcut icon / apple-touch-icon links so no secondary <link rel="icon" href="/favicon.svg"> overrides the new CMS icon!
  document
    .querySelectorAll("link[rel='icon'], link[rel='shortcut icon'], link[rel~='icon'], link[rel='apple-touch-icon']")
    .forEach(el => el.remove());

  for (const relValue of ['icon', 'shortcut icon', 'apple-touch-icon']) {
    const link = document.createElement('link');
    link.rel = relValue;
    if (mime && relValue !== 'apple-touch-icon') {
      link.type = mime;
    }
    link.href = finalHref;
    document.head.appendChild(link);
  }

  // Downscale raster favicons (including 2000x2000 ~1MB WebP/PNG exports from Admin) onto a crisp 64x64 PNG canvas
  // so Chrome/Edge/Safari browser tabs render the icon immediately without dropping oversized images.
  if (
    typeof window !== 'undefined' &&
    typeof Image !== 'undefined' &&
    !isTestRuntime() &&
    mime !== 'image/svg+xml'
  ) {
    const requestToken = ++activeFaviconRequestToken;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (requestToken !== activeFaviconRequestToken) return;
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, size, size);
        const natW = img.naturalWidth || size;
        const natH = img.naturalHeight || size;
        const scale = Math.min(size / natW, size / natH);
        const drawW = Math.max(1, Math.round(natW * scale));
        const drawH = Math.max(1, Math.round(natH * scale));
        const offsetX = Math.round((size - drawW) / 2);
        const offsetY = Math.round((size - drawH) / 2);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        const pngDataUrl = canvas.toDataURL('image/png');
        if (!pngDataUrl || !pngDataUrl.startsWith('data:image/png')) return;

        document
          .querySelectorAll("link[rel='icon'], link[rel='shortcut icon']")
          .forEach(el => {
            el.setAttribute('type', 'image/png');
            el.setAttribute('href', pngDataUrl);
          });
      } catch {
        // Keep the direct URL fallback if canvas conversion is tainted or unsupported
      }
    };
    img.src = finalHref;
  }
}

function setMetaContent(selector, attrName, attrValue, content) {
  if (!content || typeof document === 'undefined') return;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function normalizeCmsPayload(raw, base = DEFAULT_CMS_DATA) {
  if (!raw || typeof raw !== 'object') return base;
  const next = { ...base };

  for (const [key, val] of Object.entries(raw)) {
    if (val === undefined || val === null || key === 'pricing') continue;

    if (Array.isArray(DEFAULT_CMS_DATA[key])) {
      if (Array.isArray(val)) next[key] = val;
      else if (val && typeof val === 'object' && Array.isArray(val.items)) next[key] = val.items;
      else if (val && typeof val === 'object' && Array.isArray(val.members)) next[key] = val.members;
    } else if (key === 'about' && typeof val === 'object') {
      const rawStats = Array.isArray(val.stats) ? val.stats : base.about.stats;
      const normalizedStats = rawStats.map((st, idx) =>
        parseStatMetric(st, defaultData.about.stats[idx] || { to: 0, value: '0', suffix: '', label: '' })
      );
      const founderObj = {
        ...(base.about?.founder || defaultData.about.founder),
        ...(val.founder && typeof val.founder === 'object' ? val.founder : {}),
      };
      if (val.founderName !== undefined) founderObj.name = val.founderName;
      if (val.founderRole !== undefined) founderObj.role = val.founderRole;
      if (val.founder?.avatar !== undefined) {
        founderObj.avatar = val.founder.avatar;
      } else if (val.founderImage !== undefined) {
        founderObj.avatar = val.founderImage;
      }

      next.about = {
        ...base.about,
        ...val,
        statement: val.statement ?? val.quote ?? base.about.statement,
        founderImage: founderObj.avatar,
        founderName: founderObj.name,
        founderRole: founderObj.role,
        founder: founderObj,
        stats: normalizedStats,
      };
    } else if (key === 'brand' && typeof val === 'object') {
      next.brand = {
        ...base.brand,
        ...val,
        name: val.siteName || val.name || base.brand.name,
        siteName: val.siteName || val.name || base.brand.siteName || base.brand.name,
        email: val.primaryEmail || val.email || base.brand.email,
        primaryEmail: val.primaryEmail || val.email || base.brand.primaryEmail || base.brand.email,
        address: val.address || val.karachiAddress || val.sfAddress || base.brand.address,
        socials: Array.isArray(val.socials) ? val.socials : base.brand.socials,
      };
    } else if (key === 'hero' && typeof val === 'object') {
      const mergedHero = {
        ...base.hero,
        ...val,
      };
      mergedHero.pills = normalizeHeroPills(
        val.pills,
        Array.isArray(raw.searches) ? raw.searches : base.hero.pills
      );
      next.hero = mergedHero;
    } else if ((key === 'labels' || key === 'theme') && typeof val === 'object' && !Array.isArray(val)) {
      const cleaned = Object.fromEntries(
        Object.entries(val).filter(([, v]) => typeof v === 'string' && v.trim() !== '')
      );
      next[key] = { ...DEFAULT_CMS_DATA[key], ...(base[key] || {}), ...cleaned };
    } else if (key === 'settings' && typeof val === 'object' && !Array.isArray(val)) {
      next.settings = { ...DEFAULT_CMS_DATA.settings, ...(base.settings || {}), ...val };
    } else if ((key === 'paymentPolicy' || key === 'privacyPolicy') && typeof val === 'object' && !Array.isArray(val)) {
      next[key] = {
        ...DEFAULT_CMS_DATA[key],
        ...(base[key] || {}),
        ...val,
        sections: Array.isArray(val.sections) ? val.sections : (base[key]?.sections || []),
      };
    } else if (key === 'primaryMarquee' && typeof val === 'object') {
      next.primaryMarquee = {
        ...base.primaryMarquee,
        ...val,
        row1: Array.isArray(val.row1) ? val.row1 : base.primaryMarquee.row1,
        row2: Array.isArray(val.row2) ? val.row2 : base.primaryMarquee.row2,
        speed: Number.isFinite(Number(val.speed)) && Number(val.speed) > 0 ? Number(val.speed) : base.primaryMarquee.speed,
      };
    } else {
      next[key] = val;
    }
  }

  // Normalize services body/desc compatibility
  if (Array.isArray(next.services)) {
    next.services = next.services.map((srv, idx) => ({
      ...srv,
      num: srv.num || String(idx + 1).padStart(2, '0'),
      body: srv.body || srv.desc || srv.description || '',
      desc: srv.desc || srv.body || srv.description || '',
      tags: Array.isArray(srv.tags) ? srv.tags : [],
    }));
  }

  return next;
}

const CmsContext = createContext({
  content: DEFAULT_CMS_DATA,
  cmsReady: false,
  loading: false,
  error: null,
  updateContent: async () => ({ success: true }),
  refreshContent: async () => {},
});

export function CmsProvider({ children }) {
  const [initialCms] = useState(() => readInitialCmsState());
  const [content, setContent] = useState(() => initialCms.data);
  const [cmsReady, setCmsReady] = useState(() => initialCms.ready);
  const [loading, setLoading] = useState(() => !initialCms.ready);
  const [error, setError] = useState(null);

  const fetchCmsContent = async () => {
    try {
      setLoading(true);
      const res = await fetch(apiUrl('/api/cms'), { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data && Object.keys(json.data).length > 0) {
          persistCmsCache(json.data);
          setContent(normalizeCmsPayload(json.data, DEFAULT_CMS_DATA));
        }
      }
    } catch (err) {
      setError(err?.message || 'Error fetching CMS data');
    } finally {
      setLoading(false);
      setCmsReady(true);
    }
  };

  useEffect(() => {
    fetchCmsContent();
  }, []);

  // Apply CMS brand palette & primary accent color to CSS variables across the site
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const isHex = v => typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.trim());
    const t = content?.theme;
    if (t) {
      if (isHex(t.black)) root.style.setProperty('--c-black', t.black.trim());
      if (isHex(t.dark)) root.style.setProperty('--c-dark', t.dark.trim());
      if (isHex(t.bronze)) root.style.setProperty('--c-bronze', t.bronze.trim());
      if (isHex(t.cream)) root.style.setProperty('--c-cream', t.cream.trim());
    }
    const accent = content?.settings?.accentColor;
    if (isHex(accent)) {
      root.style.setProperty('--blue-soft', accent.trim());
    }
  }, [content?.theme, content?.settings?.accentColor]);

  // Apply CMS SEO settings: title, metaDescription (ONLY on root '/', never overwriting subpage /services, /work, /journal meta!), favicon, and Google Analytics
  useEffect(() => {
    const s = content?.settings;
    if (!s || typeof document === 'undefined') return;
    const isSubRoute =
      typeof window !== 'undefined' &&
      /^\/(services|work|journal)\//i.test(window.location.pathname || '');

    if (!isSubRoute && s.siteTitle && String(s.siteTitle).trim()) {
      const cleanTitle = String(s.siteTitle).trim();
      document.title = cleanTitle;
      setMetaContent('meta[property="og:title"]', 'property', 'og:title', cleanTitle);
      setMetaContent('meta[name="twitter:title"]', 'name', 'twitter:title', cleanTitle);
    }

    if (!isSubRoute && s.metaDescription && String(s.metaDescription).trim()) {
      const cleanDesc = String(s.metaDescription).trim();
      setMetaContent('meta[name="description"]', 'name', 'description', cleanDesc);
      setMetaContent('meta[property="og:description"]', 'property', 'og:description', cleanDesc);
      setMetaContent('meta[name="twitter:description"]', 'name', 'twitter:description', cleanDesc);
    }

    if (s.favicon && String(s.favicon).trim()) {
      applyDocumentFavicon(s.favicon);
    }

    const gaId = typeof s.analyticsId === 'string' ? s.analyticsId.trim() : '';
    if (/^(G|GT|UA|AW)-[A-Z0-9-]+$/i.test(gaId) && !document.getElementById('cx-ga-script')) {
      const script = document.createElement('script');
      script.id = 'cx-ga-script';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      function gtag() {
        window.dataLayer.push(arguments);
      }
      window.gtag = window.gtag || gtag;
      window.gtag('js', new Date());
      window.gtag('config', gaId);
    }
  }, [content?.settings]);

  const updateContent = async (newContent) => {
    const previousContent = content;
    const normalizedNew = normalizeCmsPayload(newContent, DEFAULT_CMS_DATA);
    try {
      setContent(normalizedNew);
      const res = await fetch(apiUrl('/api/cms'), {
        method: 'PUT',
        headers: adminHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(normalizedNew),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json || json.success === false) {
        setContent(previousContent);
        return {
          success: false,
          status: res.status,
          error: json?.message || json?.error || `Request failed with status ${res.status}`,
        };
      }
      if (json.data) {
        persistCmsCache(json.data);
        setContent(normalizeCmsPayload(json.data, DEFAULT_CMS_DATA));
      } else {
        persistCmsCache(normalizedNew);
      }
      return json;
    } catch (err) {
      setContent(previousContent);
      return { success: false, error: err.message };
    }
  };

  return (
    <CmsContext.Provider
      value={{
        content,
        cmsReady,
        loading,
        error,
        updateContent,
        refreshContent: fetchCmsContent,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
}

export function useCms() {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    return {
      content: DEFAULT_CMS_DATA,
      cmsReady: true,
      loading: false,
      error: null,
      updateContent: async () => ({ success: true }),
      refreshContent: async () => {},
    };
  }
  return ctx;
}

/** Site text & labels from the CMS, falling back to the defaults for any empty field. */
export function useLabels() {
  const { content } = useContext(CmsContext);
  return { ...defaultData.labels, ...(content?.labels || {}) };
}
