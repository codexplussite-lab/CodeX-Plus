import React, { createContext, useContext, useState, useEffect } from 'react';
import * as defaultData from '../data/content.js';
import { apiUrl, adminHeaders } from '../config/api';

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
  if (Array.isArray(pills) && pills.length > 0) {
    return pills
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
  pricing: defaultData.pricing,
  paymentPolicy: defaultData.paymentPolicy,
  privacyPolicy: defaultData.privacyPolicy,
  labels: defaultData.labels,
  theme: defaultData.theme,
};

export function normalizeCmsPayload(raw, base = DEFAULT_CMS_DATA) {
  if (!raw || typeof raw !== 'object') return base;
  const next = { ...base };

  for (const [key, val] of Object.entries(raw)) {
    if (val === undefined || val === null) continue;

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
        statement: val.statement || val.quote || base.about.statement,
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
      body: srv.body || srv.desc || '',
      desc: srv.desc || srv.body || '',
      tags: Array.isArray(srv.tags) ? srv.tags : [],
    }));
  }

  return next;
}

const CmsContext = createContext({
  content: DEFAULT_CMS_DATA,
  loading: false,
  error: null,
  updateContent: async () => ({ success: true }),
  refreshContent: async () => {},
});

export function CmsProvider({ children }) {
  const [content, setContent] = useState(() => normalizeCmsPayload(DEFAULT_CMS_DATA, DEFAULT_CMS_DATA));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCmsContent = async () => {
    try {
      setLoading(true);
      const res = await fetch(apiUrl('/api/cms'), { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data && Object.keys(json.data).length > 0) {
          setContent(prev => normalizeCmsPayload(json.data, prev));
        }
      }
    } catch (err) {
      setError(err?.message || 'Error fetching CMS data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCmsContent();
  }, []);

  // Apply the CMS brand palette to the CSS variables used across the site
  useEffect(() => {
    const t = content?.theme;
    if (!t || typeof document === 'undefined') return;
    const root = document.documentElement;
    const isHex = v => typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.trim());
    if (isHex(t.black)) root.style.setProperty('--c-black', t.black.trim());
    if (isHex(t.dark)) root.style.setProperty('--c-dark', t.dark.trim());
    if (isHex(t.bronze)) root.style.setProperty('--c-bronze', t.bronze.trim());
    if (isHex(t.cream)) root.style.setProperty('--c-cream', t.cream.trim());
  }, [content?.theme]);

  useEffect(() => {
    const s = content?.settings;
    if (!s) return;
    if (s.siteTitle) document.title = s.siteTitle;
    if (s.favicon) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = s.favicon;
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
        setContent(prev => normalizeCmsPayload(json.data, prev));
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
