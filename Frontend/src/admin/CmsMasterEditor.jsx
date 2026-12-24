import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Building,
  Layers,
  Cpu,
  Users,
  DollarSign,
  FolderGit2,
  HelpCircle,
  MessageSquareQuote,
  ShieldAlert,
  ChevronRight,
  ExternalLink,
  CodeXml,
  Globe,
  Mail,
  Phone,
  MapPin,
  Clock,
  Check,
  Upload,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Share2,
  Type,
  User,
  Loader2
} from 'lucide-react';
import { DEFAULT_CMS_DATA, normalizeHeroPills, parseStatMetric } from '../context/CmsContext';
import { apiUrl, resolveMediaUrl, adminHeaders } from '../config/api';

const ALLOWED_IMAGE_MIMES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
];

function isTestMode() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.MODE === 'test') {
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

/**
 * Smart client-side image optimizer:
 * - Preserves full original aspect ratio (never crops!) unless `squareBox: true` is requested (for favicons).
 * - Automatically scales oversized 4K/8K/50MB camera or Canva exports down to `maxDimension` (default 1920px)
 *   and encodes cleanly (WebP/PNG) so ANY image size uploaded by the Admin succeeds fast without 413/network timeouts.
 */
async function optimizeRasterDataUrl(rawDataUrl, fileType, { maxDimension = 1920, squareBox = false, fileSize = 0 } = {}) {
  if (
    isTestMode() ||
    !maxDimension ||
    !Number.isFinite(maxDimension) ||
    maxDimension <= 0 ||
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    typeof Image === 'undefined'
  ) {
    return null;
  }

  const lowerType = String(fileType || '').toLowerCase();
  if (
    lowerType === 'image/svg+xml' ||
    lowerType === 'image/gif' ||
    lowerType === 'image/x-icon' ||
    lowerType === 'image/vnd.microsoft.icon'
  ) {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 0;
        const natH = img.naturalHeight || 0;
        if (!natW || !natH) {
          resolve(null);
          return;
        }

        // If image is already within target dimensions and under 1.8 MB (and doesn't need square framing), keep original bytes
        if (!squareBox && natW <= maxDimension && natH <= maxDimension && fileSize > 0 && fileSize <= 1800 * 1024) {
          resolve(null);
          return;
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        if (squareBox) {
          const size = Math.round(maxDimension);
          canvas.width = size;
          canvas.height = size;
          ctx.clearRect(0, 0, size, size);
          const scale = Math.min(size / natW, size / natH);
          const drawW = Math.max(1, Math.round(natW * scale));
          const drawH = Math.max(1, Math.round(natH * scale));
          const offsetX = Math.round((size - drawW) / 2);
          const offsetY = Math.round((size - drawH) / 2);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          const pngOut = canvas.toDataURL('image/png');
          resolve(pngOut && pngOut.startsWith('data:image/png') ? { dataUrl: pngOut, ext: '.png' } : null);
          return;
        }

        // Preserve exact aspect ratio (100% full image, zero cropping!)
        const scale = Math.min(1, maxDimension / Math.max(natW, natH));
        const targetW = Math.max(1, Math.round(natW * scale));
        const targetH = Math.max(1, Math.round(natH * scale));
        canvas.width = targetW;
        canvas.height = targetH;
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Prefer WebP (supports full alpha transparency + high quality at fraction of file size), fallback to PNG
        const webpOut = canvas.toDataURL('image/webp', 0.82);
        if (webpOut && webpOut.startsWith('data:image/webp')) {
          resolve({ dataUrl: webpOut, ext: '.webp' });
          return;
        }
        const pngOut = canvas.toDataURL('image/png');
        resolve(pngOut && pngOut.startsWith('data:image/png') ? { dataUrl: pngOut, ext: '.png' } : null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = rawDataUrl;
  });
}

async function uploadMediaFile(file, options = {}) {
  if (!file) {
    throw new Error('No image file selected.');
  }
  if (file.type && !ALLOWED_IMAGE_MIMES.includes(file.type.toLowerCase())) {
    throw new Error(`Unsupported file type "${file.type}". Please upload PNG, JPG, WebP, AVIF, GIF, ICO, or SVG.`);
  }
  if (file.size > 40 * 1024 * 1024) {
    throw new Error('Image exceeds the 40MB local file limit. Please choose an image under 40MB.');
  }

  let dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw new Error('Selected file could not be encoded as a valid image.');
  }

  let uploadFilename = file.name;
  const targetMaxDim = options.maxDimension || 1280;
  const optimized = await optimizeRasterDataUrl(dataUrl, file.type, {
    maxDimension: targetMaxDim,
    squareBox: Boolean(options.squareBox),
    fileSize: 0, // always run client-side WebP optimization so uploads stay < 90 KB
  });
  if (optimized) {
    dataUrl = optimized.dataUrl;
    uploadFilename = String(file.name || 'media').replace(/\.[a-z0-9]+$/i, '') + optimized.ext;
  }

  let res;
  try {
    res = await fetch(apiUrl('/api/upload'), {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ dataUrl, filename: uploadFilename }),
    });
  } catch {
    throw new Error('Network error: Unable to reach /api/upload server. Please verify the backend is running.');
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.success === false) {
    throw new Error(json?.message || json?.error || `Image upload failed (HTTP ${res.status}).`);
  }

  if (!json.url || typeof json.url !== 'string') {
    throw new Error('Upload succeeded but server did not return a valid image URL.');
  }

  return json.url;
}

function getInitialsFromText(text = '') {
  const parts = String(text).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function MediaDropzone({
  label,
  alt = 'Uploaded Media',
  value,
  onChange,
  hint = 'Any size PNG, JPG, WebP, AVIF, or SVG (auto-fitted to website)',
  aspect = '16/10',
  round = false,
  fallbackInitials = '',
  maxDimension,
  squareBox = false,
}) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [imgStatus, setImgStatus] = useState('idle'); // 'idle' | 'loading' | 'loaded' | 'error'

  const resolvedSrc = resolveMediaUrl(value);

  useEffect(() => {
    if (!resolvedSrc) {
      setImgStatus('idle');
      return;
    }
    setImgStatus('loading');
  }, [resolvedSrc]);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const url = await uploadMediaFile(file, { maxDimension, squareBox });
      onChange(url);
    } catch (err) {
      setUploadError(err?.message || 'Failed to upload image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const showValidImage = Boolean(resolvedSrc) && imgStatus !== 'error';

  return (
    <div className="space-y-2">
      {label && <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">{label}</label>}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer?.files?.[0];
          if (f) handleFile(f);
        }}
        style={{
          border: `1.5px dashed ${uploadError ? 'rgba(244, 63, 94, 0.65)' : dragging ? '#e1dcc9' : 'rgba(225, 220, 201, 0.3)'}`,
          background: dragging ? 'rgba(225, 220, 201, 0.08)' : '#0d0906',
          borderRadius: '0.85rem',
          padding: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div
          className={`cms-media-preview ${round ? 'cms-media-preview--round rounded-full' : ''}`}
          style={{
            position: 'relative',
            width: round ? '72px' : '104px',
            height: round ? '72px' : '68px',
            borderRadius: round ? '9999px' : '0.65rem',
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #2b1d10 0%, #160e07 100%)',
            border: `1.5px solid ${imgStatus === 'error' ? 'rgba(244, 63, 94, 0.55)' : 'rgba(225, 220, 201, 0.32)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            aspectRatio: round ? '1/1' : aspect,
          }}
        >
          {showValidImage && (
            <img
              key={resolvedSrc}
              src={resolvedSrc}
              alt={alt}
              onLoad={() => setImgStatus('loaded')}
              onError={() => setImgStatus('error')}
              className={round ? 'w-full h-full object-cover rounded-full' : 'w-full h-full object-cover'}
              style={{
                width: '100%',
                height: '100%',
                objectFit: squareBox ? 'contain' : 'cover',
                objectPosition: round ? 'center 22%' : 'center',
                borderRadius: round ? '9999px' : '0.55rem',
                display: 'block',
                opacity: imgStatus === 'loading' ? 0 : 1,
                transition: 'opacity 0.2s ease',
              }}
            />
          )}

          {/* Placeholder / Loading / Error state — high contrast, never clipped text */}
          {(!resolvedSrc || imgStatus === 'loading' || imgStatus === 'error') && (
            <div
              aria-hidden={showValidImage && imgStatus === 'loaded'}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#f5f0e6',
                userSelect: 'none',
              }}
              title={imgStatus === 'error' ? 'Unable to load image preview from URL' : alt}
            >
              {uploading || imgStatus === 'loading' ? (
                <Loader2 size={20} style={{ color: '#e1dcc9' }} />
              ) : fallbackInitials ? (
                <span
                  style={{
                    color: '#f5f0e6',
                    fontWeight: 800,
                    fontSize: round ? '1.05rem' : '0.95rem',
                    letterSpacing: '0.04em',
                    lineHeight: 1,
                  }}
                >
                  {fallbackInitials}
                </span>
              ) : round ? (
                <User size={24} strokeWidth={2} style={{ color: '#e1dcc9' }} />
              ) : (
                <ImageIcon size={22} strokeWidth={1.9} style={{ color: '#e1dcc9' }} />
              )}
            </div>
          )}
        </div>

        <div style={{ flex: 1, minWidth: '180px' }}>
          <input
            type="text"
            placeholder="https://... or /api/uploads/... or /assets/..."
            value={value || ''}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white text-xs"
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.45rem', flexWrap: 'wrap' }}>
            <label
              style={{
                margin: 0,
                cursor: uploading ? 'wait' : 'pointer',
                padding: '0.38rem 0.75rem',
                borderRadius: '0.5rem',
                background: '#e1dcc9',
                color: '#0a0a0a',
                fontSize: '0.72rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                opacity: uploading ? 0.7 : 1,
              }}
            >
              <Upload size={12} />
              <span>{uploading ? 'Uploading...' : value ? 'Replace Image' : 'Upload Image'}</span>
              <input
                type="file"
                disabled={uploading}
                accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml,image/x-icon"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  e.target.value = '';
                }}
              />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  onChange('');
                }}
                style={{
                  padding: '0.38rem 0.65rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(244, 63, 94, 0.15)',
                  border: '1px solid rgba(244, 63, 94, 0.35)',
                  color: '#fda4af',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                }}
              >
                <Trash2 size={12} />
                <span>Remove</span>
              </button>
            )}
            <span style={{ fontSize: '0.68rem', color: 'rgba(225, 220, 201, 0.65)' }}>{hint}</span>
          </div>

          {uploadError && (
            <div
              role="alert"
              style={{
                marginTop: '0.5rem',
                padding: '0.45rem 0.65rem',
                borderRadius: '0.5rem',
                background: 'rgba(244, 63, 94, 0.16)',
                border: '1px solid rgba(244, 63, 94, 0.4)',
                color: '#fecdd3',
                fontSize: '0.73rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <AlertCircle size={14} style={{ flexShrink: 0, color: '#fb7185' }} />
              <span>{uploadError}</span>
            </div>
          )}

          {!uploadError && resolvedSrc && imgStatus === 'error' && (
            <div
              role="status"
              style={{
                marginTop: '0.5rem',
                padding: '0.4rem 0.65rem',
                borderRadius: '0.5rem',
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.38)',
                color: '#fde68a',
                fontSize: '0.72rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <AlertCircle size={13} style={{ flexShrink: 0, color: '#fbbf24' }} />
              <span>Image at this path could not be loaded. Re-upload an image or verify the URL.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const LABEL_GROUPS = [
  { title: 'Header', fields: [['headerCta', 'Header button']] },
  { title: 'About', fields: [['aboutStoryTitle', 'Story heading'], ['aboutGoalTitle', 'Goal heading']] },
  { title: 'Services', fields: [['servicesTitle', 'Section title']] },
  { title: 'Projects', fields: [['projectsTitle', 'Section title'], ['projectsIntro', 'Intro text'], ['projectsCtaSmall', 'End card small text'], ['projectsCtaBig', 'End card big text'], ['projectsSwipeHint', 'Mobile swipe hint']] },
  { title: 'FAQ & Contact Form', fields: [['faqTitle', 'Section title'], ['faqFormTitle', 'Form title'], ['faqFormButton', 'Form button'], ['faqFormSending', 'Button while sending'], ['faqFormService', 'Inquiry type saved with form']] },
  { title: 'Team', fields: [['teamTitle', 'Section title']] },
  { title: 'Testimonials', fields: [['testimonialsRing', 'Rotating ring text']] },
  { title: 'Journal', fields: [['journalTitle', 'Section title'], ['journalCta', 'Link text']] },
  { title: 'Footer', fields: [['footerTitle', 'Big title'], ['footerBadge', 'Rotating badge text'], ['footerContactTitle', 'Contact heading'], ['footerExploreTitle', 'Explore heading'], ['footerNewsletterTitle', 'Newsletter heading'], ['footerNewsletterText', 'Newsletter text'], ['footerNewsletterThanks', 'Subscribed message']] },
];

export default function CmsMasterEditor({ cmsData, setCmsData, onPublish, publishing, saveAlert, activeSection: controlledSection, onSectionChange }) {
  const [internalSection, setInternalSection] = useState('brand');
  const activeSection = controlledSection ?? internalSection;
  const setActiveSection = onSectionChange ?? setInternalSection;
  const [rawJsonText, setRawJsonText] = useState('');
  const [rawJsonError, setRawJsonError] = useState(null);
  const [projectFetchState, setProjectFetchState] = useState({});
  const lastFetchedProjectUrlRef = React.useRef({});

  const autoFetchProjectFromUrl = async (projKey, rawInputUrl) => {
    const trimmed = String(rawInputUrl || '').trim();
    if (!trimmed) return;
    const normalizedCandidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(normalizedCandidate);
      if (!parsed.hostname || !parsed.hostname.includes('.')) return;
    } catch {
      return;
    }

    setProjectFetchState(prev => ({
      ...prev,
      [projKey]: { loading: true, error: null, success: null },
    }));

    try {
      const res = await fetch(apiUrl('/api/project-preview'), {
        method: 'POST',
        headers: adminHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ url: normalizedCandidate }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || `Unable to fetch website metadata (HTTP ${res.status})`);
      }

      const fetched = json.data;
      lastFetchedProjectUrlRef.current[projKey] = normalizedCandidate;

      setCmsData(prev => {
        const rawList = prev?.projects;
        const currentItems = Array.isArray(rawList)
          ? [...rawList]
          : Array.isArray(rawList?.items)
            ? [...rawList.items]
            : [...(DEFAULT_CMS_DATA.projects || [])];

        const targetIdx = currentItems.findIndex((item, idx) => String(item?.id || idx) === String(projKey));
        if (targetIdx === -1) return prev;

        const existing = currentItems[targetIdx] || {};
        const updatedItem = {
          ...existing,
          title: fetched.title || existing.title,
          client: fetched.client || existing.client,
          category: fetched.category || existing.category || 'Development',
          year: fetched.year || existing.year || String(new Date().getFullYear()),
          role: fetched.role || existing.role,
          desc: fetched.desc || existing.desc,
          stack: Array.isArray(fetched.stack) && fetched.stack.length > 0 ? fetched.stack : existing.stack,
          url: fetched.url || normalizedCandidate,
          link: fetched.url || normalizedCandidate,
          image: fetched.image || existing.image,
        };

        currentItems[targetIdx] = updatedItem;

        if (Array.isArray(rawList)) {
          return { ...prev, projects: currentItems };
        }
        return {
          ...prev,
          projects: {
            ...(rawList || {}),
            items: currentItems,
          },
        };
      });

      setProjectFetchState(prev => ({
        ...prev,
        [projKey]: {
          loading: false,
          error: null,
          success: `Fetched "${fetched.title}"${fetched.image ? ' + live cover screenshot' : ''} automatically! Click "Publish All Changes" to save.`,
        },
      }));
    } catch (err) {
      setProjectFetchState(prev => ({
        ...prev,
        [projKey]: {
          loading: false,
          error: err?.message || 'Failed to auto-fetch website details.',
          success: null,
        },
      }));
    }
  };

  const updateSectionField = (section, field, value) => {
    setCmsData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const handleResetSection = (section) => {
    if (!window.confirm(`Reset "${section}" section to factory default content?`)) return;
    setCmsData(prev => ({
      ...prev,
      [section]: JSON.parse(JSON.stringify(DEFAULT_CMS_DATA[section]))
    }));
  };

  const handleResetAll = () => {
    if (!window.confirm('WARNING: Reset ALL website content to default initial configuration?')) return;
    setCmsData(JSON.parse(JSON.stringify(DEFAULT_CMS_DATA)));
  };

  // Helper arrays
  const brand = cmsData?.brand || DEFAULT_CMS_DATA.brand;
  const hero = cmsData?.hero || DEFAULT_CMS_DATA.hero;
  const heroPills = normalizeHeroPills(hero.pills, cmsData?.searches || DEFAULT_CMS_DATA.searches);
  const about = cmsData?.about || DEFAULT_CMS_DATA.about;
  const aboutStats = (Array.isArray(about?.stats) && about.stats.length > 0 ? about.stats : DEFAULT_CMS_DATA.about.stats).map(
    (s, idx) => parseStatMetric(s, DEFAULT_CMS_DATA.about.stats[idx] || { value: '0', to: 0, label: '' })
  );
  const primaryMarquee = cmsData?.primaryMarquee || DEFAULT_CMS_DATA.primaryMarquee;
  const rawServices = cmsData?.services || DEFAULT_CMS_DATA.services;
  const services = Array.isArray(rawServices) ? { items: rawServices } : { ...rawServices, items: Array.isArray(rawServices?.items) ? rawServices.items : DEFAULT_CMS_DATA.services };
  const rawTeam = cmsData?.team || DEFAULT_CMS_DATA.team;
  const team = Array.isArray(rawTeam) ? { members: rawTeam } : { ...rawTeam, members: Array.isArray(rawTeam?.members) ? rawTeam.members : DEFAULT_CMS_DATA.team };
  const rawProjects = cmsData?.projects || DEFAULT_CMS_DATA.projects;
  const projects = Array.isArray(rawProjects) ? { items: rawProjects } : { ...rawProjects, items: Array.isArray(rawProjects?.items) ? rawProjects.items : DEFAULT_CMS_DATA.projects };
  const rawFaqs = cmsData?.faqs || DEFAULT_CMS_DATA.faqs;
  const faqs = Array.isArray(rawFaqs) ? { items: rawFaqs } : { ...rawFaqs, items: Array.isArray(rawFaqs?.items) ? rawFaqs.items : DEFAULT_CMS_DATA.faqs };
  const rawTestimonials = cmsData?.testimonials || DEFAULT_CMS_DATA.testimonials;
  const testimonials = Array.isArray(rawTestimonials) ? { items: rawTestimonials } : { ...rawTestimonials, items: Array.isArray(rawTestimonials?.items) ? rawTestimonials.items : DEFAULT_CMS_DATA.testimonials };
  const postsList = Array.isArray(cmsData?.posts) ? cmsData.posts : DEFAULT_CMS_DATA.posts;
  const partnersList = Array.isArray(cmsData?.partners) ? cmsData.partners : DEFAULT_CMS_DATA.partners;
  const socialsList = Array.isArray(brand?.socials) ? brand.socials : DEFAULT_CMS_DATA.brand.socials;
  const paymentPolicy = cmsData?.paymentPolicy || DEFAULT_CMS_DATA.paymentPolicy;
  const privacyPolicy = cmsData?.privacyPolicy || DEFAULT_CMS_DATA.privacyPolicy;

  const updateServicesList = (newItems) => {
    setCmsData(prev => ({
      ...prev,
      services: newItems,
    }));
  };

  const updateTestimonialsList = (newItems) => {
    setCmsData(prev => ({
      ...prev,
      testimonials: newItems,
    }));
  };

  const sectionsMenu = [
    { id: 'hero', name: 'Hero Section', icon: Sparkles, count: `${heroPills.length} Pills` },
    { id: 'about', name: 'Key Metrics & About', icon: Building, count: `${aboutStats.length} Stats` },
    { id: 'marquee', name: 'Primary Marquee Slider', icon: Type, count: '2 Rows' },
    { id: 'services', name: 'Capabilities & Services', icon: Cpu, count: `${services?.items?.length || 5} Services` },
    { id: 'testimonials', name: 'Client Reviews', icon: MessageSquareQuote, count: `${testimonials?.items?.length || 5} Reviews` },
    { id: 'journal', name: 'Journal & Posts', icon: Layers, count: `${postsList.length} Posts` },
    { id: 'footer', name: 'Footer Marquee & Socials', icon: Share2, count: `${socialsList.length} Socials` },
    { id: 'projects', name: 'Flagship Deployments', icon: FolderGit2, count: `${projects?.items?.length || 0} Projects` },
    { id: 'team', name: 'Team Members', icon: Users, count: `${team?.members?.length || 0} Members` },
    { id: 'faqs', name: 'Technical FAQs', icon: HelpCircle, count: `${faqs?.items?.length || 5} FAQs` },
    { id: 'brand', name: 'Global Brand & Hubs', icon: Globe, count: '9 Fields' },
    { id: 'labels', name: 'Site Text & Labels', icon: Type, count: '25 Labels' },
    { id: 'theme', name: 'Theme Colors', icon: Sparkles, count: '4 Colors' },
    { id: 'settings', name: 'Site Settings & SEO', icon: Building, count: '7 Settings' },
    { id: 'navigation', name: 'Navigation Links', icon: Globe, count: `${Array.isArray(cmsData?.nav) ? cmsData.nav.length : 0} Links` },
    { id: 'policies', name: 'Compliance & Policies', icon: ShieldAlert, count: '2 Legal Docs' },
    { id: 'raw', name: 'Raw JSON Editor', icon: CodeXml, count: 'Full CMS' },
  ];

  return (
    <div className="cms-editor-root">
      <style>{`
        .cms-editor-root { display: flex; flex-direction: column; gap: 1.5rem; font-family: inherit; color: #111827; }
        .cms-editor-root > div:first-of-type { background: linear-gradient(135deg, #170933, #110526); color: #fff; padding: 1.75rem 2rem; border-radius: 1.5rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.25rem; }
        .cms-editor-root > div:first-of-type h1 { color: #fff; font-size: 1.75rem; font-weight: 800; margin: 0.35rem 0; }
        .cms-editor-root > div:first-of-type p { color: rgba(233,213,255,0.8); font-size: 0.9rem; margin: 0; max-width: 42rem; }
        .cms-editor-root > div:first-of-type > div:last-child { display: flex; gap: 0.75rem; align-items: center; }
        .cms-editor-root button { display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.1rem; border-radius: 0.75rem; border: 1px solid #e5e7eb; background: #fff; color: #1f2937; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.15s; }
        .cms-editor-root button:hover { background: #f3f4f6; }
        .cms-editor-root > div:first-of-type button:last-child,
        .cms-editor-root > div:last-child button { background: #4f46e5; color: #fff; border-color: #4f46e5; }
        .cms-editor-root > div:first-of-type button:last-child:hover,
        .cms-editor-root > div:last-child button:hover { background: #4338ca; }
        .cms-editor-root > div:nth-of-type(2):not(:last-child) { background: #fff; border: 1px solid #e5e7eb; border-radius: 1.25rem; padding: 1.75rem; display: flex; flex-direction: column; gap: 1.25rem; }
        .cms-editor-root .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.25rem; width: 100%; }
        .cms-editor-root img:not(.object-cover) { width: 56px; height: 56px; object-fit: cover; border-radius: 0.75rem; flex-shrink: 0; }
        .cms-editor-root .w-full { width: 100% !important; }
        .cms-editor-root .h-full { height: 100% !important; }
        .cms-editor-root .object-cover { object-fit: cover !important; }
        .cms-editor-root .rounded-full { border-radius: 9999px !important; }
        .cms-editor-root .space-y-6 { display: flex; flex-direction: column; gap: 1.25rem; width: 100%; }
        .cms-editor-root .space-y-4 { display: flex; flex-direction: column; gap: 1rem; width: 100%; }
        .cms-editor-root .space-y-3 { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; }
        .cms-editor-root .space-y-2 { display: flex; flex-direction: column; gap: 0.5rem; width: 100%; }
        .cms-editor-root .flex { display: flex; flex-wrap: wrap; gap: 0.75rem; }
        .cms-editor-root .items-center { align-items: center; }
        .cms-editor-root .justify-between { justify-content: space-between; }
        .cms-editor-root .p-5, .cms-editor-root .p-6 { padding: 1.25rem; border: 1px solid #e5e7eb; border-radius: 1rem; background: #f9fafb; }
        .cms-editor-root input[type="text"],
        .cms-editor-root input[type="email"],
        .cms-editor-root input[type="url"],
        .cms-editor-root input[type="number"],
        .cms-editor-root textarea,
        .cms-editor-root select { width: 100%; box-sizing: border-box; padding: 0.65rem 0.85rem; border-radius: 0.65rem; border: 1.5px solid #d1d5db; background: #fff; color: #111827; font-size: 0.9rem; font-family: inherit; margin-top: 0.25rem; }
        .cms-editor-root input:focus, .cms-editor-root textarea:focus, .cms-editor-root select:focus { outline: none; border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.12); }
        .cms-editor-root label { display: block; font-size: 0.8rem; font-weight: 600; color: #374151; margin-top: 0.75rem; }
        .cms-editor-root h2, .cms-editor-root h3 { font-size: 1.15rem; font-weight: 700; color: #111827; margin: 0 0 0.5rem; }
        .cms-editor-root > div:last-child { position: sticky; bottom: 1rem; background: #100720; color: #fff; padding: 1rem 1.5rem; border-radius: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; box-shadow: 0 10px 30px rgba(0,0,0,0.2); }
      `}</style>
      
      {/* Top Banner & Control Bar */}
      <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#170933] via-[#110526] to-[#0d041c] border border-[#e1dcc9]/25 shadow-[0_0_40px_rgba(212,197,169,0.15)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-[#e1dcc9]/20 border border-[#e1dcc9]/35 text-[10px] font-mono text-[#e1dcc9] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#e1dcc9]" />
              Master Site Content Management System
            </span>
            <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Sync Active
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-sans">
            Site-Wide Content Editor
          </h1>
          <p className="text-xs sm:text-sm text-[#e1dcc9]/70 mt-1 max-w-2xl font-sans leading-relaxed">
            Directly customize every headline, quote, pricing tier, architect, deliverable, and legal clause across the entire website with instant disk persistence to <code className="text-[#e1dcc9] font-mono">db.json</code>.
          </p>
        </div>

        {/* Global Save / Reset Action Buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetAll}
            className="px-4 py-2.5 rounded-xl bg-[#e1dcc9]/10 hover:bg-rose-500/20 text-[#e1dcc9] hover:text-rose-200 border border-[#e1dcc9]/20 hover:border-rose-500/30 text-xs font-mono transition-all cursor-pointer flex items-center gap-2"
            title="Reset everything to factory defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All</span>
          </button>

          <button
            type="button"
            onClick={onPublish}
            disabled={publishing}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#e1dcc9] via-[#c8b696] to-[#b8a484] text-[#0a0a0a] hover:from-[#e1dcc9] hover:to-[#e1dcc9] text-white font-mono text-xs font-bold uppercase tracking-wider shadow-[0_0_25px_rgba(212,197,169,0.5)] hover:shadow-[0_0_35px_rgba(232,226,213,0.7)] transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
          >
            <Save className={`w-4 h-4 ${publishing ? 'animate-spin' : ''}`} />
            <span>{publishing ? 'Saving to Disk...' : 'Publish All Changes'}</span>
          </button>
        </div>
      </div>

      {/* Save Notification Alert */}
      {saveAlert && (
        <div className={`p-4 rounded-2xl border flex items-center gap-3 text-xs font-mono animate-in fade-in ${
          saveAlert.type === 'success' 
            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200' 
            : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
        }`}>
          {saveAlert.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{saveAlert.text}</span>
        </div>
      )}

      {/* Navigation Sub-Menu Bar (hidden when controlled by AdminPanel sidebar) */}
      {!controlledSection && (
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-[#e1dcc9]/15">
        {sectionsMenu.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-mono whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#e1dcc9] to-[#b8a484] text-[#0a0a0a] font-bold shadow-[0_0_20px_rgba(212,197,169,0.4)] border border-[#e1dcc9]/40'
                  : 'bg-[#1f150c] text-[#e1dcc9]/70 hover:text-white hover:bg-[#e1dcc9]/15 border border-[#e1dcc9]/20'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                isActive ? 'bg-[#1f150c]/20 text-white' : 'bg-[#e1dcc9]/15 text-[#e1dcc9]'
              }`}>
                {item.count}
              </span>
            </button>
          );
        })}
      </div>
      )}

      {/* ================= 1. GLOBAL BRAND & HUBS ================= */}
      {activeSection === 'brand' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Global Studio Branding & Footprint</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Governs site title, footer hubs, phone, direct emails, and copyright notices.</p>
            </div>
            <button
              type="button"
              onClick={() => handleResetSection('brand')}
              className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
            >
              Reset Brand Defaults
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Studio Brand Name</label>
              <input
                type="text"
                value={brand.siteName || ''}
                onChange={(e) => updateSectionField('brand', 'siteName', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Brand Tagline</label>
              <input
                type="text"
                value={brand.tagline || ''}
                onChange={(e) => updateSectionField('brand', 'tagline', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Header Marquee Pill Badge</label>
              <input
                type="text"
                value={brand.headerBadge || ''}
                onChange={(e) => updateSectionField('brand', 'headerBadge', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Primary Ingestion Email</label>
              <input
                type="email"
                value={brand.primaryEmail || ''}
                onChange={(e) => updateSectionField('brand', 'primaryEmail', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Primary Direct Phone</label>
              <input
                type="text"
                value={brand.phone || ''}
                onChange={(e) => updateSectionField('brand', 'phone', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Architect SLA Guarantee Text</label>
              <input
                type="text"
                value={brand.slaResponse || ''}
                onChange={(e) => updateSectionField('brand', 'slaResponse', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Studio Address (Karachi / Headquarters)</label>
              <input
                type="text"
                placeholder="R-591, F.B Area Block 20, Karachi, Sindh, Pakistan"
                value={brand.address || brand.sfAddress || ''}
                onChange={(e) => updateSectionField('brand', 'address', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">WhatsApp Direct Number (for Click-to-Chat)</label>
              <input
                type="text"
                placeholder="+923253315524"
                value={brand.whatsapp || ''}
                onChange={(e) => updateSectionField('brand', 'whatsapp', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Hero Location Tag</label>
              <input
                type="text"
                value={brand.city || ''}
                onChange={(e) => updateSectionField('brand', 'city', e.target.value)}
                placeholder="e.g. Karachi, Pakistan & Global Remote"
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
          </div>

          <MediaDropzone
            label="Brand Logo Image (Upload or URL)"
            alt="Brand Logo"
            value={brand.logoUrl || ''}
            onChange={(url) => updateSectionField('brand', 'logoUrl', url)}
          />

          <div>
            <label className="block text-[#e1dcc9] uppercase mb-2">Footer Copyright Statement</label>
            <input
              type="text"
              value={brand.copyright || ''}
              onChange={(e) => updateSectionField('brand', 'copyright', e.target.value)}
              className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
            />
          </div>
        </div>
      )}

      {/* ================= 2. HERO SECTION ================= */}
      {activeSection === 'hero' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Hero Section CMS Editor</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Dynamically control the location tagline, main hero headline, subtitle, pill tags, and availability CTA badge.</p>
            </div>
            <button
              type="button"
              onClick={() => handleResetSection('hero')}
              className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
            >
              Reset Hero Defaults
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Location Tagline (Top Badge)</label>
              <input
                type="text"
                placeholder="CODEX+ • Karachi, Sindh, Pakistan"
                value={hero.locationTagline ?? `${brand.name || 'CODEXplus'} • ${brand.city || ''}`}
                onChange={(e) => updateSectionField('hero', 'locationTagline', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Big Wordmark (Bottom of Hero)</label>
              <input
                type="text"
                placeholder={brand.name || 'CODEXplus'}
                value={hero.wordmark ?? ''}
                onChange={(e) => updateSectionField('hero', 'wordmark', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Search Pills Label</label>
              <input
                type="text"
                placeholder="People also search for"
                value={hero.searchLabel ?? 'People also search for'}
                onChange={(e) => updateSectionField('hero', 'searchLabel', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#e1dcc9] uppercase mb-2">Main Hero Headline</label>
            <input
              type="text"
              placeholder="Engineering Software, AI & Hardware for Modern Brands"
              value={
                hero.headline !== undefined
                  ? hero.headline
                  : [hero.titleLine1, hero.titleHighlight, hero.titleLine2].filter(Boolean).join(' ')
              }
              onChange={(e) => updateSectionField('hero', 'headline', e.target.value)}
              className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white font-bold focus:border-[#e1dcc9] outline-none"
            />
          </div>

          <div>
            <label className="block text-[#e1dcc9] uppercase mb-2">Optional Hero Subtitle / Narrative</label>
            <textarea
              rows={2}
              placeholder="Optional supporting copy rendered beneath the main hero headline..."
              value={hero.subtitle ?? hero.description ?? ''}
              onChange={(e) => {
                updateSectionField('hero', 'subtitle', e.target.value);
                updateSectionField('hero', 'description', e.target.value);
              }}
              className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none resize-none leading-relaxed"
            />
          </div>

          {/* Dynamic Pill Tags Manager */}
          <div className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-white font-bold text-sm">Dynamic Pill Tags ("{hero.searchLabel || 'People also search for'}")</h4>
                <p className="text-[11px] text-[#e1dcc9]/65">Add, edit, reorder, or delete pill tags and their target anchor/URL.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextPills = [...heroPills, { label: 'New Capability', href: '#services' }];
                  updateSectionField('hero', 'pills', nextPills);
                  setCmsData(prev => ({ ...prev, searches: nextPills.map(p => p.label) }));
                }}
                className="px-3 py-1.5 rounded-xl bg-[#e1dcc9] text-[#0a0a0a] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Pill Tag</span>
              </button>
            </div>

            <div className="space-y-2">
              {heroPills.map((pill, pIdx) => (
                <div key={pIdx} className="flex items-center gap-2 bg-[#1f150c] p-2.5 rounded-xl border border-[#e1dcc9]/20">
                  <span className="text-[11px] text-[#e1dcc9]/70 px-1.5">#{pIdx + 1}</span>
                  <input
                    type="text"
                    placeholder="Tag Label (e.g. Autonomous AI)"
                    value={pill.label || ''}
                    onChange={(e) => {
                      const nextPills = [...heroPills];
                      nextPills[pIdx] = { ...nextPills[pIdx], label: e.target.value };
                      updateSectionField('hero', 'pills', nextPills);
                      setCmsData(prev => ({ ...prev, searches: nextPills.map(p => p.label).filter(Boolean) }));
                    }}
                    className="flex-1 bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-1.5 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Target URL / Anchor (#services)"
                    value={pill.href || ''}
                    onChange={(e) => {
                      const nextPills = [...heroPills];
                      nextPills[pIdx] = { ...nextPills[pIdx], href: e.target.value };
                      updateSectionField('hero', 'pills', nextPills);
                    }}
                    className="flex-1 bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-1.5 text-[#e1dcc9]"
                  />
                  <button
                    type="button"
                    disabled={pIdx === 0}
                    onClick={() => {
                      if (pIdx === 0) return;
                      const nextPills = [...heroPills];
                      [nextPills[pIdx - 1], nextPills[pIdx]] = [nextPills[pIdx], nextPills[pIdx - 1]];
                      updateSectionField('hero', 'pills', nextPills);
                      setCmsData(prev => ({ ...prev, searches: nextPills.map(p => p.label).filter(Boolean) }));
                    }}
                    title="Move Up"
                    className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pIdx === heroPills.length - 1}
                    onClick={() => {
                      if (pIdx === heroPills.length - 1) return;
                      const nextPills = [...heroPills];
                      [nextPills[pIdx + 1], nextPills[pIdx]] = [nextPills[pIdx], nextPills[pIdx + 1]];
                      updateSectionField('hero', 'pills', nextPills);
                      setCmsData(prev => ({ ...prev, searches: nextPills.map(p => p.label).filter(Boolean) }));
                    }}
                    title="Move Down"
                    className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextPills = heroPills.filter((_, idx) => idx !== pIdx);
                      updateSectionField('hero', 'pills', nextPills);
                      setCmsData(prev => ({ ...prev, searches: nextPills.map(p => p.label).filter(Boolean) }));
                    }}
                    title="Delete Pill"
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">CTA Availability Circular Badge Text</label>
              <input
                type="text"
                placeholder="Available for new projects • "
                value={hero.availabilityText ?? 'Available for new projects • '}
                onChange={(e) => updateSectionField('hero', 'availabilityText', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">CTA Availability Badge Link / Anchor</label>
              <input
                type="text"
                placeholder="#contact"
                value={hero.availabilityHref ?? '#contact'}
                onChange={(e) => updateSectionField('hero', 'availabilityHref', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. ABOUT & KEY METRICS ================= */}
      {activeSection === 'about' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Key Metrics / Stats & Studio Philosophy</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Edit animated counter stats (supports +, %, /5, decimals) alongside founder statement, story, and goal.</p>
            </div>
            <button
              type="button"
              onClick={() => handleResetSection('about')}
              className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
            >
              Reset About Defaults
            </button>
          </div>

          {/* Key Metrics / Stats Manager */}
          <div className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-white font-bold text-sm">Key Metrics / Stats ({aboutStats.length} Blocks)</h4>
                <p className="text-[11px] text-[#e1dcc9]/65">Enter values like 50+, 99.9%, 25+, or 4.9/5 — prefixes, decimals, and suffixes are parsed safely without NaN.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextStats = [
                    ...aboutStats,
                    parseStatMetric({ value: '100+', label: 'New Studio Metric' }),
                  ];
                  updateSectionField('about', 'stats', nextStats);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#e1dcc9] text-[#0a0a0a] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Stat Block</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {aboutStats.map((st, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-[#1f150c] border border-[#e1dcc9]/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#e1dcc9] uppercase font-bold">Stat #{idx + 1}</span>
                    {aboutStats.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextStats = aboutStats.filter((_, i) => i !== idx);
                          updateSectionField('about', 'stats', nextStats);
                        }}
                        className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        title="Remove Stat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9]/70 block mb-1">Value (e.g. 50+, 99.9%, 4.9/5)</label>
                    <input
                      type="text"
                      value={st.value ?? ''}
                      onChange={(e) => {
                        const nextStats = [...aboutStats];
                        nextStats[idx] = parseStatMetric({ ...nextStats[idx], value: e.target.value, prefix: undefined, suffix: undefined, decimals: undefined });
                        updateSectionField('about', 'stats', nextStats);
                      }}
                      className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9]/70 block mb-1">Label</label>
                    <input
                      type="text"
                      value={st.label || ''}
                      onChange={(e) => {
                        const nextStats = [...aboutStats];
                        nextStats[idx] = { ...nextStats[idx], label: e.target.value };
                        updateSectionField('about', 'stats', nextStats);
                      }}
                      className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Section Heading Label</label>
              <input
                type="text"
                value={about.sectionBadge || 'Who we are'}
                onChange={(e) => updateSectionField('about', 'sectionBadge', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Founder Name</label>
              <input
                type="text"
                value={about.founder?.name ?? about.founderName ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setCmsData(prev => ({
                    ...prev,
                    about: {
                      ...(prev?.about || {}),
                      founderName: val,
                      founder: {
                        ...(prev?.about?.founder || DEFAULT_CMS_DATA.about.founder),
                        name: val,
                      },
                    },
                  }));
                }}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Founder Role Title</label>
              <input
                type="text"
                value={about.founder?.role ?? about.founderRole ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setCmsData(prev => ({
                    ...prev,
                    about: {
                      ...(prev?.about || {}),
                      founderRole: val,
                      founder: {
                        ...(prev?.about?.founder || DEFAULT_CMS_DATA.about.founder),
                        role: val,
                      },
                    },
                  }));
                }}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#e1dcc9] uppercase mb-2">Executive Statement (Scroll-Reveal Text)</label>
            <textarea
              rows={3}
              value={about.statement || about.quote || ''}
              onChange={(e) => {
                updateSectionField('about', 'statement', e.target.value);
                updateSectionField('about', 'quote', e.target.value);
              }}
              className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none resize-none leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Our Story Card</label>
              <textarea
                rows={3}
                value={about.story || ''}
                onChange={(e) => updateSectionField('about', 'story', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none resize-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Our Goal Card</label>
              <textarea
                rows={3}
                value={about.goal || ''}
                onChange={(e) => updateSectionField('about', 'goal', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-3 text-white focus:border-[#e1dcc9] outline-none resize-none"
              />
            </div>
          </div>

          <MediaDropzone
            label="Founder Portrait Avatar"
            alt="Founder Portrait"
            round
            fallbackInitials={getInitialsFromText(about.founder?.name || about.founderName || 'Founder')}
            value={about.founder?.avatar ?? about.founderImage ?? ''}
            onChange={(url) => {
              setCmsData(prev => ({
                ...prev,
                about: {
                  ...(prev?.about || {}),
                  founderImage: url,
                  founder: {
                    ...(prev?.about?.founder || DEFAULT_CMS_DATA.about.founder),
                    avatar: url,
                  },
                },
              }));
            }}
          />
        </div>
      )}

      {/* ================= 3B. PRIMARY MARQUEE SLIDER (POST-STATS) ================= */}
      {activeSection === 'marquee' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Primary Marquee Ticker Slider (Post-Stats)</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Control Row 1 (solid luxury typography), Row 2 (outlined/stroke typography), and scroll velocity.</p>
            </div>
            <button
              type="button"
              onClick={() => handleResetSection('primaryMarquee')}
              className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
            >
              Reset Marquee Defaults
            </button>
          </div>

          {/* Speed Control */}
          <div className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-white font-bold text-sm block">Marquee Scroll Velocity: {primaryMarquee.speed || 60} px/s</span>
              <span className="text-[11px] text-[#e1dcc9]/65">Adjust base continuous scroll speed (20 = slow editorial, 60 = standard, 120 = kinetic).</span>
            </div>
            <input
              type="range"
              min={15}
              max={160}
              step={5}
              value={primaryMarquee.speed || 60}
              onChange={(e) => updateSectionField('primaryMarquee', 'speed', Number(e.target.value))}
              style={{ width: '220px', accentColor: '#e1dcc9' }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Row 1 Solid */}
            <div className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-white font-bold text-sm">Row 1 Phrases (Solid Typography)</h4>
                  <p className="text-[11px] text-[#e1dcc9]/65">Joined seamlessly with " — "</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextRow = [...(primaryMarquee.row1 || []), 'New Solid Phrase'];
                    updateSectionField('primaryMarquee', 'row1', nextRow);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#e1dcc9] text-[#0a0a0a] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Phrase
                </button>
              </div>
              <div className="space-y-2">
                {(primaryMarquee.row1 || []).map((phrase, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={phrase}
                      onChange={(e) => {
                        const nextRow = [...(primaryMarquee.row1 || [])];
                        nextRow[idx] = e.target.value;
                        updateSectionField('primaryMarquee', 'row1', nextRow);
                      }}
                      className="flex-1 bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextRow = (primaryMarquee.row1 || []).filter((_, i) => i !== idx);
                        updateSectionField('primaryMarquee', 'row1', nextRow);
                      }}
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Row 2 Outlined */}
            <div className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-white font-bold text-sm">Row 2 Phrases (Outlined / Stroke)</h4>
                  <p className="text-[11px] text-[#e1dcc9]/65">Rendered in hollow stroke typography</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextRow = [...(primaryMarquee.row2 || []), 'New Outlined Phrase'];
                    updateSectionField('primaryMarquee', 'row2', nextRow);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#e1dcc9] text-[#0a0a0a] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Phrase
                </button>
              </div>
              <div className="space-y-2">
                {(primaryMarquee.row2 || []).map((phrase, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={phrase}
                      onChange={(e) => {
                        const nextRow = [...(primaryMarquee.row2 || [])];
                        nextRow[idx] = e.target.value;
                        updateSectionField('primaryMarquee', 'row2', nextRow);
                      }}
                      className="flex-1 bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextRow = (primaryMarquee.row2 || []).filter((_, i) => i !== idx);
                        updateSectionField('primaryMarquee', 'row2', nextRow);
                      }}
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 4. CAPABILITIES & SERVICES ================= */}
      {activeSection === 'services' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Our Services — Dynamic Accordion & Artwork Manager</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Upload custom right-side preview artwork (PNG, JPG, WebP) for each discipline (01 Development to 05 SEO/GEO).</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const newItems = [...(services.items || [])];
                  newItems.push({
                    id: `service-${Date.now()}`,
                    num: String(newItems.length + 1).padStart(2, '0'),
                    title: 'New Studio Capability',
                    body: 'High-throughput enterprise platform built with zero layout shifts and deterministic responses.',
                    desc: 'High-throughput enterprise platform built with zero layout shifts and deterministic responses.',
                    tags: ['TypeScript', 'Edge Workers', 'SOC2 Isolation'],
                    image: '/assets/p3-img-2.webp'
                  });
                  updateServicesList(newItems);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#e1dcc9]/20 hover:bg-[#e1dcc9]/30 text-[#e1dcc9] hover:text-white border border-[#e1dcc9]/30 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Service</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetSection('services')}
                className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          {/* List of Services */}
          <div className="space-y-4">
            {(services.items || []).map((srv, sIdx) => (
              <div key={srv.id || sIdx} className="p-5 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#e1dcc9]/15 text-[#e1dcc9] flex items-center justify-center font-bold">
                      {srv.num || String(sIdx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-white font-bold text-sm">{srv.title || 'Untitled Service'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete service "${srv.title}"?`)) return;
                      const newItems = services.items.filter((_, idx) => idx !== sIdx);
                      updateServicesList(newItems);
                    }}
                    className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Service Title</label>
                    <input
                      type="text"
                      value={srv.title || ''}
                      onChange={(e) => {
                        const newItems = [...services.items];
                        newItems[sIdx] = { ...newItems[sIdx], title: e.target.value };
                        updateServicesList(newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Tags (Comma-separated)</label>
                    <input
                      type="text"
                      value={Array.isArray(srv.tags) ? srv.tags.join(', ') : (srv.tags || '')}
                      onChange={(e) => {
                        const newItems = [...services.items];
                        newItems[sIdx] = { ...newItems[sIdx], tags: e.target.value.split(',').map(s => s.trim()) };
                        updateServicesList(newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Service Description</label>
                  <textarea
                    rows={2}
                    value={srv.body ?? srv.desc ?? ''}
                    onChange={(e) => {
                      const newItems = [...services.items];
                      newItems[sIdx] = { ...newItems[sIdx], body: e.target.value, desc: e.target.value };
                      updateServicesList(newItems);
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white resize-none"
                  />
                </div>

                <MediaDropzone
                  label="Service Preview Artwork (Crossfades on Accordion Hover/Click)"
                  value={srv.image || ''}
                  aspect="4/5"
                  onChange={(url) => {
                    const newItems = [...services.items];
                    newItems[sIdx] = { ...newItems[sIdx], image: url };
                    updateServicesList(newItems);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 5. TEAM & ARCHITECTS ================= */}
      {activeSection === 'team' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Principal Architects & Bench Leads</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Manage partners, systems engineers, design directors, and recruitment fellowship details.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const newMembers = [...(team.members || [])];
                  newMembers.push({
                    id: `team-${Date.now()}`,
                    name: 'New Principal Architect',
                    role: 'Systems Architect',
                    specialty: 'Distributed Infrastructure & Vector Meshes',
                    location: 'San Francisco, CA',
                    image: '/assets/t3-img-1.webp',
                    bio: 'Senior architect engineering deterministic software and luxury digital systems.'
                  });
                  updateSectionField('team', 'members', newMembers);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#e1dcc9]/20 hover:bg-[#e1dcc9]/30 text-[#e1dcc9] hover:text-white border border-[#e1dcc9]/30 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Architect</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetSection('team')}
                className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Section Badge</label>
              <input
                type="text"
                value={team.sectionBadge || ''}
                onChange={(e) => updateSectionField('team', 'sectionBadge', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Section Title</label>
              <input
                type="text"
                value={team.title || ''}
                onChange={(e) => updateSectionField('team', 'title', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[#e1dcc9] uppercase mb-2">Fellowship Recruitment Email</label>
              <input
                type="text"
                value={team.fellowshipEmail || ''}
                onChange={(e) => updateSectionField('team', 'fellowshipEmail', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white outline-none"
              />
            </div>
          </div>

          {/* Members List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#e1dcc9]/15">
            {(team.members || []).map((member, mIdx) => (
              <div key={member.id || mIdx} className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(member.image) || '/assets/t3-img-1.webp'}
                      alt={member.name}
                      className="w-10 h-10 rounded-xl object-cover border border-[#e1dcc9]/30"
                    />
                    <div>
                      <span className="text-white font-bold text-sm block">{member.name || 'Architect Name'}</span>
                      <span className="text-[#e1dcc9] text-xs">{member.role || 'Role'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete architect "${member.name}"?`)) return;
                      const newMembers = team.members.filter((_, idx) => idx !== mIdx);
                      updateSectionField('team', 'members', newMembers);
                    }}
                    className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Name</label>
                    <input
                      type="text"
                      value={member.name || ''}
                      onChange={(e) => {
                        const newMembers = [...team.members];
                        newMembers[mIdx] = { ...newMembers[mIdx], name: e.target.value };
                        updateSectionField('team', 'members', newMembers);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Role Title</label>
                    <input
                      type="text"
                      value={member.role || ''}
                      onChange={(e) => {
                        const newMembers = [...team.members];
                        newMembers[mIdx] = { ...newMembers[mIdx], role: e.target.value };
                        updateSectionField('team', 'members', newMembers);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Specialty</label>
                    <input
                      type="text"
                      value={member.specialty || ''}
                      onChange={(e) => {
                        const newMembers = [...team.members];
                        newMembers[mIdx] = { ...newMembers[mIdx], specialty: e.target.value };
                        updateSectionField('team', 'members', newMembers);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Location Hub</label>
                    <input
                      type="text"
                      value={member.location || ''}
                      onChange={(e) => {
                        const newMembers = [...team.members];
                        newMembers[mIdx] = { ...newMembers[mIdx], location: e.target.value };
                        updateSectionField('team', 'members', newMembers);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Bio</label>
                  <textarea
                    rows={2}
                    value={member.bio || ''}
                    onChange={(e) => {
                      const newMembers = [...team.members];
                      newMembers[mIdx] = { ...newMembers[mIdx], bio: e.target.value };
                      updateSectionField('team', 'members', newMembers);
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white resize-none"
                  />
                </div>

                <MediaDropzone
                  label="Architect Portrait Image"
                  alt={member.name || 'Architect Portrait'}
                  round
                  fallbackInitials={getInitialsFromText(member.name)}
                  value={member.image || ''}
                  onChange={(url) => {
                    const newMembers = [...team.members];
                    newMembers[mIdx] = { ...newMembers[mIdx], image: url };
                    updateSectionField('team', 'members', newMembers);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 7. SELECTED WORKS & PROJECTS ================= */}
      {activeSection === 'projects' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Flagship Deployments & Case Studies</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Manage client portfolio items, categories, tags, and architectural roles.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const newItems = [...(projects.items || [])];
                  newItems.push({
                    id: `proj-${Date.now()}`,
                    title: 'New Enterprise Platform',
                    client: 'Enterprise Client',
                    category: 'Development',
                    tag: '{ Cloud Architecture }',
                    year: '2026',
                    role: 'Autonomous Systems & Edge Platform',
                    desc: 'High-throughput enterprise platform built with zero layout shifts and deterministic responses.',
                    image: '/assets/p3-img-2.webp'
                  });
                  updateSectionField('projects', 'items', newItems);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#e1dcc9]/20 hover:bg-[#e1dcc9]/30 text-[#e1dcc9] hover:text-white border border-[#e1dcc9]/30 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetSection('projects')}
                className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Projects List */}
          <div className="space-y-4">
            {(projects.items || []).map((proj, pIdx) => {
              const projKey = String(proj.id || pIdx);
              const fetchStatus = projectFetchState[projKey] || {};
              return (
              <div key={proj.id || pIdx} className="p-5 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold text-sm">{proj.title || 'Untitled Project'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete project "${proj.title}"?`)) return;
                      const newItems = projects.items.filter((_, idx) => idx !== pIdx);
                      updateSectionField('projects', 'items', newItems);
                    }}
                    className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Project URL Auto-Fetch Bar (Top of Card — Paste URL to auto-populate all fields & cover image!) */}
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '0.85rem',
                    background: '#160d29',
                    border: '1.5px solid rgba(225, 220, 201, 0.28)',
                  }}
                >
                  <label
                    style={{
                      display: 'block',
                      margin: '0 0 0.45rem 0',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      color: '#e1dcc9',
                    }}
                  >
                    Live Project / Website URL — Paste link to auto-fetch Title, Client, Description, Tech Stack &amp; Cover Image
                  </label>
                  <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      type="url"
                      placeholder="https://your-client-website.com"
                      value={proj.url || proj.link || ''}
                      style={{ flex: '1 1 260px', marginTop: 0 }}
                      onChange={(e) => {
                        const val = e.target.value;
                        const newItems = [...projects.items];
                        newItems[pIdx] = { ...newItems[pIdx], url: val, link: val };
                        updateSectionField('projects', 'items', newItems);
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData?.getData('text') || '';
                        const clean = pasted.trim();
                        if (/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(clean)) {
                          setTimeout(() => autoFetchProjectFromUrl(projKey, clean), 60);
                        }
                      }}
                      onBlur={(e) => {
                        const val = (e.target.value || '').trim();
                        const normalized = /^https?:\/\//i.test(val) ? val : val ? `https://${val}` : '';
                        if (
                          normalized &&
                          /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(normalized) &&
                          lastFetchedProjectUrlRef.current[projKey] !== normalized &&
                          !fetchStatus.loading
                        ) {
                          autoFetchProjectFromUrl(projKey, normalized);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          autoFetchProjectFromUrl(projKey, proj.url || proj.link || '');
                        }
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                    <button
                      type="button"
                      disabled={Boolean(fetchStatus.loading) || !(proj.url || proj.link)}
                      onClick={() => autoFetchProjectFromUrl(projKey, proj.url || proj.link || '')}
                      style={{
                        background: '#e1dcc9',
                        color: '#110b06',
                        borderColor: '#e1dcc9',
                        fontWeight: 700,
                        padding: '0.62rem 1rem',
                        opacity: fetchStatus.loading || !(proj.url || proj.link) ? 0.65 : 1,
                        cursor: fetchStatus.loading ? 'wait' : 'pointer',
                      }}
                    >
                      {fetchStatus.loading ? (
                        <>
                          <Loader2 size={14} />
                          <span>Fetching Site &amp; Screenshot...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={14} />
                          <span>Auto-Fetch from Link</span>
                        </>
                      )}
                    </button>
                  </div>

                  {fetchStatus.loading && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#fde68a' }}>
                      Scanning live website metadata, tech stack, and capturing cover screenshot (~4–8s)...
                    </div>
                  )}
                  {fetchStatus.success && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#86efac', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <CheckCircle2 size={14} />
                      <span>{fetchStatus.success}</span>
                    </div>
                  )}
                  {fetchStatus.error && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#fda4af', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <AlertCircle size={14} />
                      <span>{fetchStatus.error}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Project Title</label>
                    <input
                      type="text"
                      value={proj.title || ''}
                      onChange={(e) => {
                        const newItems = [...projects.items];
                        newItems[pIdx] = { ...newItems[pIdx], title: e.target.value };
                        updateSectionField('projects', 'items', newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Client Name</label>
                    <input
                      type="text"
                      value={proj.client || ''}
                      onChange={(e) => {
                        const newItems = [...projects.items];
                        newItems[pIdx] = { ...newItems[pIdx], client: e.target.value };
                        updateSectionField('projects', 'items', newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Category</label>
                    <select
                      value={proj.category || 'Development'}
                      onChange={(e) => {
                        const newItems = [...projects.items];
                        newItems[pIdx] = { ...newItems[pIdx], category: e.target.value };
                        updateSectionField('projects', 'items', newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    >
                      <option value="Development">Development</option>
                      <option value="AI Systems">AI Systems</option>
                      <option value="Visual Identity">Visual Identity</option>
                      <option value="Motion & 3D">Motion & 3D</option>
                      <option value="SEO / GEO">SEO / GEO</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Year</label>
                    <input
                      type="text"
                      value={proj.year || '2026'}
                      onChange={(e) => {
                        const newItems = [...projects.items];
                        newItems[pIdx] = { ...newItems[pIdx], year: e.target.value };
                        updateSectionField('projects', 'items', newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Role &amp; Scope</label>
                    <input
                      type="text"
                      value={proj.role || ''}
                      onChange={(e) => {
                        const newItems = [...projects.items];
                        newItems[pIdx] = { ...newItems[pIdx], role: e.target.value };
                        updateSectionField('projects', 'items', newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-[#e1dcc9]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Tech Stack Tags (Comma-separated)</label>
                    <input
                      type="text"
                      placeholder="Next.js, Tailwind CSS, AI / LLM, Technical SEO"
                      value={Array.isArray(proj.stack) ? proj.stack.join(', ') : (proj.stack || '')}
                      onChange={(e) => {
                        const newItems = [...projects.items];
                        const stackArr = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                        newItems[pIdx] = { ...newItems[pIdx], stack: stackArr };
                        updateSectionField('projects', 'items', newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>

                <MediaDropzone
                  label="Project Cover Artwork (Auto-captured from URL or Upload Custom Image)"
                  alt={proj.title || 'Project Cover'}
                  value={proj.image || ''}
                  aspect="4/5"
                  onChange={(url) => {
                    const newItems = [...projects.items];
                    newItems[pIdx] = { ...newItems[pIdx], image: url };
                    updateSectionField('projects', 'items', newItems);
                  }}
                />

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={proj.desc || ''}
                    onChange={(e) => {
                      const newItems = [...projects.items];
                      newItems[pIdx] = { ...newItems[pIdx], desc: e.target.value };
                      updateSectionField('projects', 'items', newItems);
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white resize-none"
                  />
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 8. TECHNICAL FAQS ================= */}
      {activeSection === 'faqs' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Technical FAQs & Questions</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Manage answers to enterprise client questions regarding methodology, pricing, GEO, and vetting.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const newItems = [...(faqs.items || [])];
                  newItems.push({
                    id: `faq-${Date.now()}`,
                    q: 'New Question regarding engineering craft?',
                    a: 'Detailed technical explanation outlining deterministic engineering standards and zero-downtime protocols.'
                  });
                  updateSectionField('faqs', 'items', newItems);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#e1dcc9]/20 hover:bg-[#e1dcc9]/30 text-[#e1dcc9] hover:text-white border border-[#e1dcc9]/30 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add FAQ</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetSection('faqs')}
                className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {(faqs.items || []).map((faq, fIdx) => (
              <div key={faq.id || fIdx} className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[#e1dcc9] font-bold text-xs">Question #{fIdx + 1}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm('Delete this FAQ question?')) return;
                      const newItems = faqs.items.filter((_, idx) => idx !== fIdx);
                      updateSectionField('faqs', 'items', newItems);
                    }}
                    className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Question</label>
                  <input
                    type="text"
                    value={faq.q || ''}
                    onChange={(e) => {
                      const newItems = [...faqs.items];
                      newItems[fIdx] = { ...newItems[fIdx], q: e.target.value };
                      updateSectionField('faqs', 'items', newItems);
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Answer</label>
                  <textarea
                    rows={3}
                    value={faq.a || ''}
                    onChange={(e) => {
                      const newItems = [...faqs.items];
                      newItems[fIdx] = { ...newItems[fIdx], a: e.target.value };
                      updateSectionField('faqs', 'items', newItems);
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white resize-none leading-relaxed"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 9. CLIENT TESTIMONIALS ================= */}
      {activeSection === 'testimonials' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Client Reviews & Reviewer Profile Photo Manager</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Upload circular reviewer profile photos ("Trusted by founders" badge) with automatic initials fallback when removed.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const newItems = [...(testimonials.items || [])];
                  newItems.push({
                    id: `test-${Date.now()}`,
                    name: 'Nadia Karim',
                    role: 'CEO at Zainab Bees',
                    quote: 'CODEX+ delivered unmatched architectural execution. Our platform response times plummeted while conversion surged.',
                    avatar: '',
                  });
                  updateTestimonialsList(newItems);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#e1dcc9]/20 hover:bg-[#e1dcc9]/30 text-[#e1dcc9] hover:text-white border border-[#e1dcc9]/30 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Review</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetSection('testimonials')}
                className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {(testimonials.items || []).map((t, tIdx) => {
              const initials = String(t.name || 'CX')
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .map((w) => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();

              return (
                <div key={t.id || tIdx} className="p-4 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm">
                      #{tIdx + 1} — {t.name || 'Client Name'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`Delete review from "${t.name}"?`)) return;
                        const newItems = testimonials.items.filter((_, idx) => idx !== tIdx);
                        updateTestimonialsList(newItems);
                      }}
                      className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Client Name</label>
                      <input
                        type="text"
                        value={t.name || ''}
                        onChange={(e) => {
                          const newItems = [...testimonials.items];
                          newItems[tIdx] = { ...newItems[tIdx], name: e.target.value };
                          updateTestimonialsList(newItems);
                        }}
                        className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Role / Company (e.g. CEO at Zainab Bees)</label>
                      <input
                        type="text"
                        value={t.role || ''}
                        onChange={(e) => {
                          const newItems = [...testimonials.items];
                          newItems[tIdx] = { ...newItems[tIdx], role: e.target.value };
                          updateTestimonialsList(newItems);
                        }}
                        className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Review Quote</label>
                    <textarea
                      rows={3}
                      value={t.quote || ''}
                      onChange={(e) => {
                        const newItems = [...testimonials.items];
                        newItems[tIdx] = { ...newItems[tIdx], quote: e.target.value };
                        updateTestimonialsList(newItems);
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white resize-none"
                    />
                  </div>

                  <MediaDropzone
                    label={`Reviewer Avatar / Photo (Remove to fall back to "${initials}" initials)`}
                    round
                    fallbackInitials={initials}
                    value={t.avatar || ''}
                    onChange={(url) => {
                      const newItems = [...testimonials.items];
                      newItems[tIdx] = { ...newItems[tIdx], avatar: url };
                      updateTestimonialsList(newItems);
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 10. COMPLIANCE & POLICIES ================= */}
      {activeSection === 'policies' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-8 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h3 className="text-lg font-bold text-white font-sans">Payment & Privacy Policy Frameworks</h3>
              <p className="text-[#e1dcc9]/70 text-xs">Edit the clauses, headings, and legal terms published on /payment-policy and /privacy-policy.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                handleResetSection('paymentPolicy');
                handleResetSection('privacyPolicy');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
            >
              Reset Policies
            </button>
          </div>

          {/* Payment Policy Block */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#e1dcc9]" />
              <span>Payment Policy Page Content</span>
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[#e1dcc9] uppercase mb-1">Page Title</label>
                <input
                  type="text"
                  value={paymentPolicy.title || ''}
                  onChange={(e) => updateSectionField('paymentPolicy', 'title', e.target.value)}
                  className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block text-[#e1dcc9] uppercase mb-1">Badge</label>
                <input
                  type="text"
                  value={paymentPolicy.badge || ''}
                  onChange={(e) => updateSectionField('paymentPolicy', 'badge', e.target.value)}
                  className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[#e1dcc9] uppercase mb-1">Subtitle</label>
              <input
                type="text"
                value={paymentPolicy.subtitle || ''}
                onChange={(e) => updateSectionField('paymentPolicy', 'subtitle', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white"
              />
            </div>

            <div className="space-y-3 pt-2">
              <span className="text-[#e1dcc9] font-bold block">Payment Policy Clauses</span>
              {(paymentPolicy.sections || []).map((sec, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[#e1dcc9] font-bold">Section {sec.num || idx + 1}:</span>
                    <input
                      type="text"
                      value={sec.title || ''}
                      onChange={(e) => {
                        const newSecs = [...paymentPolicy.sections];
                        newSecs[idx] = { ...newSecs[idx], title: e.target.value };
                        updateSectionField('paymentPolicy', 'sections', newSecs);
                      }}
                      className="flex-1 bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1 text-white font-bold"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={sec.content || ''}
                    onChange={(e) => {
                      const newSecs = [...paymentPolicy.sections];
                      newSecs[idx] = { ...newSecs[idx], content: e.target.value };
                      updateSectionField('paymentPolicy', 'sections', newSecs);
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white resize-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Privacy Policy Block */}
          <div className="space-y-4 pt-6 border-t border-[#e1dcc9]/20">
            <h4 className="text-white font-bold text-sm flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#e1dcc9]" />
              <span>Terms & Privacy Policy Page Content</span>
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[#e1dcc9] uppercase mb-1">Page Title</label>
                <input
                  type="text"
                  value={privacyPolicy.title || ''}
                  onChange={(e) => updateSectionField('privacyPolicy', 'title', e.target.value)}
                  className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block text-[#e1dcc9] uppercase mb-1">Badge</label>
                <input
                  type="text"
                  value={privacyPolicy.badge || ''}
                  onChange={(e) => updateSectionField('privacyPolicy', 'badge', e.target.value)}
                  className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[#e1dcc9] uppercase mb-1">Subtitle</label>
              <input
                type="text"
                value={privacyPolicy.subtitle || ''}
                onChange={(e) => updateSectionField('privacyPolicy', 'subtitle', e.target.value)}
                className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl px-4 py-2.5 text-white"
              />
            </div>

            <div className="space-y-3 pt-2">
              <span className="text-[#e1dcc9] font-bold block">Privacy Policy Clauses</span>
              {(privacyPolicy.sections || []).map((sec, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[#e1dcc9] font-bold">Section {sec.num || idx + 1}:</span>
                    <input
                      type="text"
                      value={sec.title || ''}
                      onChange={(e) => {
                        const newSecs = [...privacyPolicy.sections];
                        newSecs[idx] = { ...newSecs[idx], title: e.target.value };
                        updateSectionField('privacyPolicy', 'sections', newSecs);
                      }}
                      className="flex-1 bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1 text-white font-bold"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={sec.content || ''}
                    onChange={(e) => {
                      const newSecs = [...privacyPolicy.sections];
                      newSecs[idx] = { ...newSecs[idx], content: e.target.value };
                      updateSectionField('privacyPolicy', 'sections', newSecs);
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white resize-none"
                  />
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* 1.5 SITE SETTINGS & SEO */}
      {activeSection === 'labels' && (
        <div className="p-6 rounded-2xl bg-[#1f150c] border border-[#e1dcc9]/20 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white font-sans">Site Text &amp; Labels</h2>
              <p className="text-xs text-[#e1dcc9]/60 font-mono">Every fixed heading, button and label on the website. Leave a field empty to use the default text.</p>
            </div>
            <button type="button" onClick={() => handleResetSection('labels')} className="text-xs font-mono text-[#e1dcc9]/70 border border-[#e1dcc9]/25 rounded-lg px-3 py-1.5 hover:bg-[#412d15]">Reset</button>
          </div>
          {LABEL_GROUPS.map(group => (
            <div key={group.title} className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#e1dcc9]">{group.title}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.fields.map(([key, label]) => (
                  <div key={key} className="space-y-1.5">
                    <label className="text-xs font-mono text-[#e1dcc9]/80">{label}</label>
                    <input
                      type="text"
                      placeholder={DEFAULT_CMS_DATA.labels?.[key] || ''}
                      value={cmsData?.labels?.[key] ?? ''}
                      onChange={e => updateSectionField('labels', key, e.target.value)}
                      className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeSection === 'theme' && (
        <div className="p-6 rounded-2xl bg-[#1f150c] border border-[#e1dcc9]/20 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white font-sans">Theme Colors</h2>
              <p className="text-xs text-[#e1dcc9]/60 font-mono">The four brand colors used across the whole website (default palette: 000000 / 1F150C / 412D15 / E1DCC9).</p>
            </div>
            <button type="button" onClick={() => handleResetSection('theme')} className="text-xs font-mono text-[#e1dcc9]/70 border border-[#e1dcc9]/25 rounded-lg px-3 py-1.5 hover:bg-[#412d15]">Reset</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ['black', 'Background (Black)'],
              ['dark', 'Surface (Deep Brown)'],
              ['bronze', 'Accent (Bronze)'],
              ['cream', 'Text & Highlights (Cream)'],
            ].map(([key, label]) => {
              const val = cmsData?.theme?.[key] || DEFAULT_CMS_DATA.theme?.[key] || '#000000';
              return (
                <div key={key} className="space-y-1.5">
                  <label className="text-xs font-mono text-[#e1dcc9]/80">{label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : '#000000'}
                      onChange={e => updateSectionField('theme', key, e.target.value.toUpperCase())}
                      className="h-9 w-12 rounded bg-transparent border border-[#e1dcc9]/25 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={val}
                      onChange={e => updateSectionField('theme', key, e.target.value)}
                      className="flex-1 bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeSection === 'settings' && (
        <div className="p-6 rounded-2xl bg-[#1f150c] border border-[#e1dcc9]/20 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-white font-sans">Site Settings &amp; SEO</h2>
            <p className="text-xs text-[#e1dcc9]/60 font-mono">Configure global site metadata, theme accent, maintenance mode, and footer copyright.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[#e1dcc9]">Site Title (Browser Tab)</label>
              <input
                type="text"
                placeholder="CodeX Plus — Digital Engineering Studio"
                value={cmsData?.settings?.siteTitle || ''}
                onChange={e => updateSectionField('settings', 'siteTitle', e.target.value)}
                className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="space-y-1.5">
              <MediaDropzone
                label="Favicon URL / Upload Image"
                alt="Site Favicon"
                hint="ICO, PNG, WebP, or SVG (auto-optimized to 128×128)"
                maxDimension={128}
                squareBox
                value={cmsData?.settings?.favicon || ''}
                onChange={url => updateSectionField('settings', 'favicon', url)}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-mono text-[#e1dcc9]">Meta Description (SEO)</label>
              <textarea
                rows={2}
                placeholder="High-performance web applications, AI systems, and digital products."
                value={cmsData?.settings?.metaDescription || ''}
                onChange={e => updateSectionField('settings', 'metaDescription', e.target.value)}
                className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs text-white resize-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[#e1dcc9]">Primary Accent Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={cmsData?.settings?.accentColor || '#E1DCC9'}
                  onChange={e => updateSectionField('settings', 'accentColor', e.target.value)}
                  className="h-9 w-12 rounded bg-transparent border border-[#e1dcc9]/25 cursor-pointer"
                />
                <input
                  type="text"
                  value={cmsData?.settings?.accentColor || '#E1DCC9'}
                  onChange={e => updateSectionField('settings', 'accentColor', e.target.value)}
                  className="flex-1 bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs font-mono text-white"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[#e1dcc9]">Google Analytics / Tracking ID</label>
              <input
                type="text"
                placeholder="G-XXXXXXXXXX"
                value={cmsData?.settings?.analyticsId || ''}
                onChange={e => updateSectionField('settings', 'analyticsId', e.target.value)}
                className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[#e1dcc9]">Footer Copyright Text</label>
              <input
                type="text"
                placeholder="© 2026 CodeX Plus. All rights reserved."
                value={cmsData?.settings?.copyright || ''}
                onChange={e => updateSectionField('settings', 'copyright', e.target.value)}
                className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#1f150c] border border-[#e1dcc9]/20">
              <div>
                <div className="text-xs font-mono text-white font-bold">Maintenance Mode</div>
                <div className="text-[11px] text-[#e1dcc9]/60">Show maintenance page to public visitors</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(cmsData?.settings?.maintenanceMode)}
                onChange={e => updateSectionField('settings', 'maintenanceMode', e.target.checked)}
                className="w-4 h-4 accent-[#e1dcc9] cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#1f150c] border border-[#e1dcc9]/20">
              <div>
                <div className="text-xs font-mono text-white font-bold">Developer Mode (This Browser)</div>
                <div className="text-[11px] text-[#e1dcc9]/60">Bypass maintenance page for you while testing</div>
              </div>
              <input
                type="checkbox"
                defaultChecked={typeof window !== 'undefined' && window.localStorage.getItem('codexplus_dev_mode') === 'true'}
                onChange={e => {
                  if (e.target.checked) {
                    window.localStorage.setItem('codexplus_dev_mode', 'true');
                  } else {
                    window.localStorage.removeItem('codexplus_dev_mode');
                  }
                }}
                className="w-4 h-4 accent-[#e1dcc9] cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* 11. JOURNAL & POSTS */}
      {activeSection === 'journal' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h2 className="text-lg font-bold text-white font-sans">Journal ("Latest from the studio") — Cover Media & Full Article Editor</h2>
              <p className="text-xs text-[#e1dcc9]/70">Upload cover images, inline gallery images, metadata, and full Markdown/Rich-Text article body for the luxury reader modal.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCmsData(prev => ({
                    ...prev,
                    posts: [
                      {
                        id: `post-${Date.now()}`,
                        title: 'New Studio Editorial Article',
                        category: 'AI & Architecture',
                        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                        readTime: '5 min read',
                        excerpt: 'Brief editorial summary displayed on the homepage journal card...',
                        body: '## Executive Thesis\n\nWrite your full editorial article here. Supports **bold highlights**, `## Headings`, bullet lists (`- item`), blockquotes (`> quote`), and inline gallery visuals.',
                        image: '/assets/p3-img-2.webp',
                        gallery: []
                      },
                      ...postsList,
                    ]
                  }));
                }}
                className="px-4 py-2 rounded-xl bg-[#e1dcc9] text-[#0a0a0a] font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Article
              </button>
              <button
                type="button"
                onClick={() => handleResetSection('posts')}
                className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {postsList.map((post, idx) => (
              <div key={post.id || idx} className="p-5 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold text-sm">
                    Article #{idx + 1} {idx === 0 ? '(Lead Featured Card)' : ''} — {post.title || 'Untitled'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete article "${post.title}"?`)) return;
                      const updated = postsList.filter((_, i) => i !== idx);
                      setCmsData(prev => ({ ...prev, posts: updated }));
                    }}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Article Title</label>
                  <input
                    type="text"
                    placeholder="Article Headline"
                    value={post.title || ''}
                    onChange={e => {
                      const updated = [...postsList];
                      updated[idx] = { ...updated[idx], title: e.target.value };
                      setCmsData(prev => ({ ...prev, posts: updated }));
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white font-bold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Category Badge</label>
                    <input
                      type="text"
                      placeholder="AI & Discovery"
                      value={post.category || ''}
                      onChange={e => {
                        const updated = [...postsList];
                        updated[idx] = { ...updated[idx], category: e.target.value };
                        setCmsData(prev => ({ ...prev, posts: updated }));
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Publish Date</label>
                    <input
                      type="text"
                      placeholder="May 17, 2025"
                      value={post.date || ''}
                      onChange={e => {
                        const updated = [...postsList];
                        updated[idx] = { ...updated[idx], date: e.target.value };
                        setCmsData(prev => ({ ...prev, posts: updated }));
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Read Time</label>
                    <input
                      type="text"
                      placeholder="6 min read"
                      value={post.readTime || ''}
                      onChange={e => {
                        const updated = [...postsList];
                        updated[idx] = { ...updated[idx], readTime: e.target.value };
                        setCmsData(prev => ({ ...prev, posts: updated }));
                      }}
                      className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">Short Excerpt (Card Preview & Lead Subtitle)</label>
                  <textarea
                    rows={2}
                    placeholder="Concise summary displayed on the homepage journal card..."
                    value={post.excerpt || ''}
                    onChange={e => {
                      const updated = [...postsList];
                      updated[idx] = { ...updated[idx], excerpt: e.target.value };
                      setCmsData(prev => ({ ...prev, posts: updated }));
                    }}
                    className="w-full bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-white resize-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#e1dcc9] uppercase block mb-1">
                    Full Rich-Text / Markdown Article Body (Supports ## Headings, **Bold**, - Lists, &gt; Quotes, or HTML)
                  </label>
                  <textarea
                    rows={8}
                    placeholder="Write the full article content shown inside the animated pop-up modal..."
                    value={post.body ?? post.content ?? ''}
                    onChange={e => {
                      const updated = [...postsList];
                      updated[idx] = { ...updated[idx], body: e.target.value };
                      setCmsData(prev => ({ ...prev, posts: updated }));
                    }}
                    className="w-full bg-[#000000] border border-[#e1dcc9]/25 rounded-xl p-3.5 text-white leading-relaxed"
                  />
                </div>

                <MediaDropzone
                  label="Hero Cover Image (Drag & Drop or Upload)"
                  value={post.image || ''}
                  aspect="16/9"
                  onChange={url => {
                    const updated = [...postsList];
                    updated[idx] = { ...updated[idx], image: url };
                    setCmsData(prev => ({ ...prev, posts: updated }));
                  }}
                />

                {/* Inline Gallery Images */}
                <div className="p-3.5 rounded-xl bg-[#1f150c] border border-[#e1dcc9]/20 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#e1dcc9] uppercase font-bold">
                      Optional Inline Gallery / Content Images ({(post.gallery || []).length})
                    </span>
                    <label
                      style={{
                        margin: 0,
                        cursor: 'pointer',
                        padding: '0.35rem 0.7rem',
                        borderRadius: '0.5rem',
                        background: '#e1dcc9',
                        color: '#0a0a0a',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Upload size={12} />
                      <span>Upload Gallery Image</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml"
                        style={{ display: 'none' }}
                        onChange={async e => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          e.target.value = '';
                          try {
                            const url = await uploadMediaFile(f);
                            if (!url) return;
                            const updated = [...postsList];
                            const prevGallery = Array.isArray(updated[idx].gallery) ? updated[idx].gallery : [];
                            updated[idx] = { ...updated[idx], gallery: [...prevGallery, url] };
                            setCmsData(prev => ({ ...prev, posts: updated }));
                          } catch (err) {
                            window.alert(err?.message || 'Failed to upload gallery image.');
                          }
                        }}
                      />
                    </label>
                  </div>
                  {Array.isArray(post.gallery) && post.gallery.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                      {post.gallery.map((gUrl, gIdx) => (
                        <div key={gIdx} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#000', padding: '0.35rem', borderRadius: '0.65rem', border: '1px solid rgba(225,220,201,0.2)' }}>
                          <img src={resolveMediaUrl(gUrl)} alt={`Gallery ${gIdx + 1}`} style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '0.4rem' }} />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...postsList];
                              updated[idx] = {
                                ...updated[idx],
                                gallery: updated[idx].gallery.filter((_, i) => i !== gIdx),
                              };
                              setCmsData(prev => ({ ...prev, posts: updated }));
                            }}
                            style={{ padding: '0.25rem 0.45rem', background: 'rgba(244,63,94,0.2)', color: '#fda4af', border: 'none', borderRadius: '0.4rem', fontSize: '0.7rem' }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11B. PRE-FOOTER CLIENT MARQUEE & FOOTER SOCIAL MEDIA LINKS */}
      {activeSection === 'footer' && (
        <div className="bg-[#1f150c]/95 border border-[#e1dcc9]/20 rounded-3xl p-6 sm:p-8 space-y-6 text-xs font-mono shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#e1dcc9]/15">
            <div>
              <h2 className="text-lg font-bold text-white font-sans">Pre-Footer Partner Marquee &amp; Social Media Links Manager</h2>
              <p className="text-xs text-[#e1dcc9]/70">Manage the client/partner brand ticker (" / " separated) and footer social media buttons.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!window.confirm('Reset partner ticker and social links to factory defaults?')) return;
                setCmsData(prev => ({
                  ...prev,
                  partners: JSON.parse(JSON.stringify(DEFAULT_CMS_DATA.partners)),
                  brand: {
                    ...(prev?.brand || DEFAULT_CMS_DATA.brand),
                    socials: JSON.parse(JSON.stringify(DEFAULT_CMS_DATA.brand.socials)),
                  },
                }));
              }}
              className="px-3 py-1.5 rounded-lg bg-[#e1dcc9]/10 hover:bg-[#e1dcc9]/20 text-[#e1dcc9] text-[11px] border border-[#e1dcc9]/20 cursor-pointer"
            >
              Reset Defaults
            </button>
          </div>

          {/* 1. Pre-Footer Client/Brand Ticker */}
          <div className="p-5 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-sm">Footer Partner Marquee ({partnersList.length} Brands)</h3>
                <p className="text-[11px] text-[#e1dcc9]/65">Add, edit, reorder, or remove partner/brand names scrolling right above the footer.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCmsData(prev => ({
                    ...prev,
                    partners: [...partnersList, 'New Enterprise Partner'],
                  }));
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#e1dcc9] text-[#0a0a0a] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Partner
              </button>
            </div>

            <div className="space-y-2">
              {partnersList.map((partner, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-[#1f150c] p-2 rounded-xl border border-[#e1dcc9]/20">
                  <span className="text-[11px] text-[#e1dcc9]/60 px-2">#{idx + 1}</span>
                  <input
                    type="text"
                    value={typeof partner === 'string' ? partner : partner?.name || ''}
                    onChange={e => {
                      const nextPartners = [...partnersList];
                      nextPartners[idx] = e.target.value;
                      setCmsData(prev => ({ ...prev, partners: nextPartners }));
                    }}
                    className="flex-1 bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-1.5 text-white"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      if (idx === 0) return;
                      const nextPartners = [...partnersList];
                      [nextPartners[idx - 1], nextPartners[idx]] = [nextPartners[idx], nextPartners[idx - 1]];
                      setCmsData(prev => ({ ...prev, partners: nextPartners }));
                    }}
                    className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === partnersList.length - 1}
                    onClick={() => {
                      if (idx === partnersList.length - 1) return;
                      const nextPartners = [...partnersList];
                      [nextPartners[idx + 1], nextPartners[idx]] = [nextPartners[idx], nextPartners[idx + 1]];
                      setCmsData(prev => ({ ...prev, partners: nextPartners }));
                    }}
                    className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextPartners = partnersList.filter((_, i) => i !== idx);
                      setCmsData(prev => ({ ...prev, partners: nextPartners }));
                    }}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                    title="Delete Partner"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Footer Social Media Buttons CRUD Manager */}
          <div className="p-5 rounded-2xl bg-[#140a28] border border-[#e1dcc9]/20 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-sm">Footer Social Media Buttons ({socialsList.length} Platforms)</h3>
                <p className="text-[11px] text-[#e1dcc9]/65">Add, edit, reorder, toggle visibility, or delete social buttons (X, LinkedIn, GitHub, Instagram, WhatsApp, YouTube, etc.).</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextSocials = [
                    ...socialsList,
                    { label: 'Instagram', href: 'https://instagram.com', icon: 'instagram', visible: true },
                  ];
                  updateSectionField('brand', 'socials', nextSocials);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#e1dcc9] text-[#0a0a0a] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Social Platform
              </button>
            </div>

            <div className="space-y-2.5">
              {socialsList.map((soc, idx) => {
                const isVisible = soc.visible !== false;
                return (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center gap-2 bg-[#1f150c] p-3 rounded-xl border border-[#e1dcc9]/20"
                    style={{ opacity: isVisible ? 1 : 0.55 }}
                  >
                    <select
                      value={soc.icon || (soc.label || '').toLowerCase()}
                      onChange={e => {
                        const nextSocials = [...socialsList];
                        nextSocials[idx] = { ...nextSocials[idx], icon: e.target.value };
                        updateSectionField('brand', 'socials', nextSocials);
                      }}
                      style={{ width: '140px' }}
                      className="bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-2.5 py-1.5 text-white text-xs"
                    >
                      <option value="x">X / Twitter</option>
                      <option value="facebook">Facebook</option>
                      <option value="linkedin">LinkedIn</option>
                      <option value="github">GitHub</option>
                      <option value="dribbble">Dribbble</option>
                      <option value="instagram">Instagram</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="youtube">YouTube</option>
                      <option value="telegram">Telegram</option>
                      <option value="discord">Discord</option>
                      <option value="website">Website / Globe</option>
                      <option value="link">External Link</option>
                      <option value="none">No Icon (Text Only)</option>
                    </select>

                    <input
                      type="text"
                      placeholder="Platform Label (e.g. X, LinkedIn)"
                      value={soc.label || ''}
                      onChange={e => {
                        const nextSocials = [...socialsList];
                        nextSocials[idx] = { ...nextSocials[idx], label: e.target.value };
                        updateSectionField('brand', 'socials', nextSocials);
                      }}
                      style={{ flex: '1 1 140px' }}
                      className="bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-1.5 text-white"
                    />

                    <input
                      type="text"
                      placeholder="https://..."
                      value={soc.href || ''}
                      onChange={e => {
                        const nextSocials = [...socialsList];
                        nextSocials[idx] = { ...nextSocials[idx], href: e.target.value };
                        updateSectionField('brand', 'socials', nextSocials);
                      }}
                      style={{ flex: '2 1 220px' }}
                      className="bg-[#000000] border border-[#e1dcc9]/25 rounded-lg px-3 py-1.5 text-[#e1dcc9]"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        const nextSocials = [...socialsList];
                        nextSocials[idx] = { ...nextSocials[idx], visible: !isVisible };
                        updateSectionField('brand', 'socials', nextSocials);
                      }}
                      title={isVisible ? 'Visible (Click to hide)' : 'Hidden (Click to show)'}
                      className="p-1.5 rounded-lg cursor-pointer"
                    >
                      {isVisible ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-400" />}
                    </button>

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        if (idx === 0) return;
                        const nextSocials = [...socialsList];
                        [nextSocials[idx - 1], nextSocials[idx]] = [nextSocials[idx], nextSocials[idx - 1]];
                        updateSectionField('brand', 'socials', nextSocials);
                      }}
                      title="Move Up"
                      className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={idx === socialsList.length - 1}
                      onClick={() => {
                        if (idx === socialsList.length - 1) return;
                        const nextSocials = [...socialsList];
                        [nextSocials[idx + 1], nextSocials[idx]] = [nextSocials[idx], nextSocials[idx + 1]];
                        updateSectionField('brand', 'socials', nextSocials);
                      }}
                      title="Move Down"
                      className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const nextSocials = socialsList.filter((_, i) => i !== idx);
                        updateSectionField('brand', 'socials', nextSocials);
                      }}
                      title="Delete Platform"
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 12. NAVIGATION LINKS */}
      {activeSection === 'navigation' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-[#1f150c] border border-[#e1dcc9]/20 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-sans">Header &amp; Footer Navigation Links</h3>
              <button
                type="button"
                onClick={() => {
                  const current = Array.isArray(cmsData?.nav) ? cmsData.nav : [];
                  setCmsData(prev => ({ ...prev, nav: [...current, { label: 'New Link', href: '#section' }] }));
                }}
                className="px-3 py-1.5 rounded-lg bg-[#e1dcc9] text-[#0a0a0a] hover:bg-[#e1dcc9] text-xs font-mono flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Link
              </button>
            </div>
            <div className="space-y-2">
              {(Array.isArray(cmsData?.nav) ? cmsData.nav : []).map((link, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Label"
                    value={link.label || ''}
                    onChange={e => {
                      const updated = [...(cmsData?.nav || [])];
                      updated[idx] = { ...updated[idx], label: e.target.value };
                      setCmsData(prev => ({ ...prev, nav: updated }));
                    }}
                    className="flex-1 bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Href (#about, /services)"
                    value={link.href || ''}
                    onChange={e => {
                      const updated = [...(cmsData?.nav || [])];
                      updated[idx] = { ...updated[idx], href: e.target.value };
                      setCmsData(prev => ({ ...prev, nav: updated }));
                    }}
                    className="flex-1 bg-[#1f150c] border border-[#e1dcc9]/25 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const updated = [...(cmsData?.nav || [])];
                      updated.splice(idx, 1);
                      setCmsData(prev => ({ ...prev, nav: updated }));
                    }}
                    className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 13. RAW JSON EDITOR */}
      {activeSection === 'raw' && (
        <div className="p-5 rounded-2xl bg-[#1f150c] border border-[#e1dcc9]/20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white font-sans">Full CMS Raw JSON Editor</h2>
              <p className="text-xs text-[#e1dcc9]/60 font-mono">Edit any field in the entire CMS JSON directly, then click Apply JSON &amp; Publish.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRawJsonText(JSON.stringify(cmsData, null, 2));
                  setRawJsonError(null);
                }}
                className="px-3 py-2 rounded-xl bg-[#e1dcc9]/15 hover:bg-[#e1dcc9]/25 text-[#e1dcc9] text-xs font-mono cursor-pointer"
              >
                Load Current JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    const parsed = JSON.parse(rawJsonText || JSON.stringify(cmsData));
                    setCmsData(parsed);
                    setRawJsonError(null);
                  } catch (err) {
                    setRawJsonError(err.message);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" /> Apply JSON
              </button>
            </div>
          </div>
          {rawJsonError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-mono">
              JSON Error: {rawJsonError}
            </div>
          )}
          <textarea
            rows={18}
            value={rawJsonText || JSON.stringify(cmsData, null, 2)}
            onChange={e => setRawJsonText(e.target.value)}
            className="w-full bg-[#000000] border border-[#e1dcc9]/30 rounded-xl p-4 text-xs font-mono text-[#e1dcc9] leading-relaxed"
            spellCheck={false}
          />
        </div>
      )}

      {/* Floating Save Reminder */}
      <div className="sticky bottom-6 z-30 p-4 rounded-2xl bg-[#100720]/95 border border-[#e1dcc9]/30 shadow-[0_10px_40px_rgba(44,21,140,0.4)] backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#e1dcc9] animate-pulse" />
          <span className="text-xs font-mono text-[#e1dcc9]">
            Unsaved changes in this tab are held in state until you publish.
          </span>
        </div>
        <button
          type="button"
          onClick={onPublish}
          disabled={publishing}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#e1dcc9] via-[#c8b696] to-[#b8a484] text-[#0a0a0a] hover:from-[#e1dcc9] hover:to-[#e1dcc9] text-white font-mono text-xs font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(212,197,169,0.5)] cursor-pointer disabled:opacity-50 flex items-center gap-2"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{publishing ? 'Publishing...' : 'Save & Publish All Changes'}</span>
        </button>
      </div>

    </div>
  );
}
