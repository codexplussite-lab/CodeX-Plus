import fs from 'fs';
import path from 'path';
import { Request, Response } from 'express';
import { storage } from '../db/storage';

const SITE_ORIGIN = 'https://codexplus.site';

export const slugifySeo = (text: string, fallback = 'item'): string => {
  const clean = String(text || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean || fallback;
};

export const resolveEntitySlug = (item: Record<string, any>, fallback: string): string => {
  if (typeof item.slug === 'string' && item.slug.trim()) {
    return slugifySeo(item.slug, fallback);
  }
  const rawId = typeof item.id === 'string' ? item.id.trim() : '';
  const isGeneratedId = /^(service|srv|proj|project|post|article|item|faq)[-_]?\d{6,}$/i.test(rawId);
  if (rawId && !isGeneratedId) {
    return slugifySeo(rawId, fallback);
  }
  return slugifySeo(item.title || rawId, fallback);
};

const escapeHtml = (str: string): string =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const escapeXml = (str: string): string =>
  escapeHtml(str).replace(/'/g, '&apos;');

const toAbsoluteUrl = (rawUrl: string, fallback = `${SITE_ORIGIN}/og-image.jpg`): string => {
  const u = String(rawUrl || '').trim();
  if (!u || u.startsWith('data:')) return fallback;
  if (/^https?:\/\//i.test(u)) return u;
  return `${SITE_ORIGIN}${u.startsWith('/') ? u : `/${u}`}`;
};

interface NormalizedSeoEntities {
  brandName: string;
  brandEmail: string;
  brandPhone: string;
  brandAddress: string;
  brandCity: string;
  siteTitle: string;
  metaDescription: string;
  faviconUrl: string;
  faviconMime: string;
  socials: string[];
  founderName: string;
  founderRole: string;
  services: Array<{ slug: string; title: string; body: string; tags: string[]; image: string }>;
  projects: Array<{ slug: string; title: string; category: string; role: string; year: string; desc: string; image: string; url: string }>;
  posts: Array<{ slug: string; title: string; category: string; date: string; readTime: string; excerpt: string; body: string; image: string }>;
  faqs: Array<{ q: string; a: string }>;
  rawCms: Record<string, any>;
}

const getSeoEntities = async (): Promise<NormalizedSeoEntities> => {
  const raw = (await storage.getCmsContent()) || {};
  const cms = raw as Record<string, any>;

  const brand = cms.brand && typeof cms.brand === 'object' ? cms.brand : {};
  const settings = cms.settings && typeof cms.settings === 'object' ? cms.settings : {};
  const about = cms.about && typeof cms.about === 'object' ? cms.about : {};

  const brandName = String(brand.siteName || brand.name || 'CODEXplus').trim();
  const brandEmail = String(brand.primaryEmail || brand.email || 'info@codexplus.site').trim();
  const brandPhone = String(brand.phone || '+92-325-3315524').trim();
  const brandAddress = String(brand.address || 'R-591, F.B Area Block 20, Karachi, Sindh, Pakistan').trim();
  const brandCity = String(brand.city || 'Karachi, Sindh, Pakistan').trim();

  const rawTitle = String(
    settings.siteTitle || `${brandName} | Software House in Karachi – Web, Mobile & AI Development`
  ).trim();
  const siteTitle = rawTitle.length > 68 ? `${brandName} | Software House in Karachi – Web, Mobile & AI` : rawTitle;

  const metaDescription = String(
    settings.metaDescription ||
      `${brandName} is a software house in Karachi, Pakistan building custom web & mobile apps, AI/LLM systems, SaaS/ERP, Arduino/IoT, UI/UX, and SEO/GEO/AEO growth for clients worldwide.`
  ).trim();

  const rawFavicon = String(settings.favicon || '/favicon.png').trim();
  const toServerMediaHref = (src: string): string => {
    if (!src) return '/favicon.png';
    if (src.startsWith('data:') || /^https?:\/\//i.test(src)) return src;
    if (src.startsWith('/api/uploads/view')) return src;
    if (src.startsWith('/api/uploads/')) {
      return `/api/uploads/view?f=${encodeURIComponent(src.slice('/api/uploads/'.length))}`;
    }
    if (src.startsWith('api/uploads/')) {
      return `/api/uploads/view?f=${encodeURIComponent(src.slice('api/uploads/'.length))}`;
    }
    if (src.startsWith('/uploads/')) {
      return `/api/uploads/view?f=${encodeURIComponent(src.slice('/uploads/'.length))}`;
    }
    if (src.startsWith('uploads/')) {
      return `/api/uploads/view?f=${encodeURIComponent(src.slice('uploads/'.length))}`;
    }
    return src.startsWith('/') ? src : `/${src}`;
  };
  const faviconUrl = toServerMediaHref(rawFavicon);
  const favLower = rawFavicon.toLowerCase();
  const faviconMime = favLower.includes('.webp') || favLower.startsWith('data:image/webp')
    ? 'image/webp'
    : favLower.includes('.svg') || favLower.startsWith('data:image/svg')
      ? 'image/svg+xml'
      : favLower.includes('.ico') || favLower.startsWith('data:image/x-icon')
        ? 'image/x-icon'
        : favLower.includes('.jpg') || favLower.includes('.jpeg') || favLower.startsWith('data:image/jpeg')
          ? 'image/jpeg'
          : 'image/png';

  const socials = (Array.isArray(brand.socials) ? brand.socials : [])
    .filter((s: any) => s && s.visible !== false && typeof s.href === 'string' && /^https?:\/\//i.test(s.href))
    .map((s: any) => String(s.href).trim());

  const founderName = String(about?.founder?.name || about?.founderName || 'Syed Muhammad Jawwad Abbas Rizvi').trim();
  const founderRole = String(about?.founder?.role || about?.founderRole || 'CEO and Founder').trim();

  const rawServices = Array.isArray(cms.services)
    ? cms.services
    : Array.isArray(cms.services?.items)
      ? cms.services.items
      : [];
  const services = rawServices
    .filter((s: any) => s && s.title)
    .map((s: any, idx: number) => ({
      slug: resolveEntitySlug(s, `service-${idx + 1}`),
      title: String(s.title).trim(),
      body: String(s.body || s.desc || s.description || '').trim(),
      tags: Array.isArray(s.tags) ? s.tags.map(String).filter(Boolean) : [],
      image: String(s.image || ''),
    }));

  const rawProjects = Array.isArray(cms.projects)
    ? cms.projects
    : Array.isArray(cms.projects?.items)
      ? cms.projects.items
      : [];
  const projects = rawProjects
    .filter((p: any) => p && p.title)
    .map((p: any, idx: number) => ({
      slug: resolveEntitySlug(p, `project-${idx + 1}`),
      title: String(p.title).trim(),
      category: String(p.category || p.type || 'Engineering').trim(),
      role: String(p.role || p.type || '').trim(),
      year: String(p.year || '').trim(),
      desc: String(p.desc || p.description || '').trim(),
      image: String(p.image || ''),
      url: String(p.url || p.link || '').trim(),
    }));

  const rawPosts = Array.isArray(cms.posts) ? cms.posts : [];
  const posts = rawPosts
    .filter((p: any) => p && p.title)
    .map((p: any, idx: number) => ({
      slug: resolveEntitySlug(p, `article-${idx + 1}`),
      title: String(p.title).trim(),
      category: String(p.category || 'Engineering').trim(),
      date: String(p.date || '').trim(),
      readTime: String(p.readTime || '5 min read').trim(),
      excerpt: String(p.excerpt || '').trim(),
      body: String(p.body || p.content || '').trim(),
      image: String(p.image || ''),
    }));

  const rawFaqs = Array.isArray(cms.faqs)
    ? cms.faqs
    : Array.isArray(cms.faqs?.items)
      ? cms.faqs.items
      : [];
  const faqs = rawFaqs
    .filter((f: any) => f && f.q && f.a)
    .map((f: any) => ({
      q: String(f.q).trim(),
      a: String(f.a).trim(),
    }));

  return {
    brandName,
    brandEmail,
    brandPhone,
    brandAddress,
    brandCity,
    siteTitle,
    metaDescription,
    faviconUrl,
    faviconMime,
    socials,
    founderName,
    founderRole,
    services,
    projects,
    posts,
    faqs,
    rawCms: cms,
  };
};

export const handleDynamicSitemap = async (_req: Request, res: Response): Promise<void> => {
  const seo = await getSeoEntities();
  const today = new Date().toISOString().slice(0, 10);

  const urls: Array<{ loc: string; priority: string; changefreq: string }> = [
    { loc: `${SITE_ORIGIN}/`, priority: '1.0', changefreq: 'weekly' },
  ];

  for (const srv of seo.services) {
    urls.push({ loc: `${SITE_ORIGIN}/services/${encodeURIComponent(srv.slug)}`, priority: '0.85', changefreq: 'weekly' });
  }
  for (const proj of seo.projects) {
    urls.push({ loc: `${SITE_ORIGIN}/work/${encodeURIComponent(proj.slug)}`, priority: '0.80', changefreq: 'monthly' });
  }
  for (const post of seo.posts) {
    urls.push({ loc: `${SITE_ORIGIN}/journal/${encodeURIComponent(post.slug)}`, priority: '0.85', changefreq: 'weekly' });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(xml);
};

export const handleDynamicLlmsTxt = async (_req: Request, res: Response): Promise<void> => {
  const seo = await getSeoEntities();

  const lines: string[] = [
    `# ${seo.brandName}`,
    '',
    `> ${seo.metaDescription}`,
    '',
    `${seo.brandName} is a full-stack software house and AI engineering studio headquartered in ${seo.brandCity}, founded by ${seo.founderName} (${seo.founderRole}).`,
    '',
  ];

  if (seo.services.length > 0) {
    lines.push('## Services', '');
    for (const s of seo.services) {
      lines.push(`- [${s.title}](${SITE_ORIGIN}/services/${s.slug}): ${s.body}`);
    }
    lines.push('');
  }

  if (seo.projects.length > 0) {
    lines.push('## Case Studies & Shipped Work', '');
    for (const p of seo.projects) {
      const desc = p.desc || p.role || p.category;
      lines.push(`- [${p.title}](${SITE_ORIGIN}/work/${p.slug}): ${desc}`);
    }
    lines.push('');
  }

  if (seo.posts.length > 0) {
    lines.push('## Technical Journal & Articles', '');
    for (const post of seo.posts) {
      lines.push(`- [${post.title}](${SITE_ORIGIN}/journal/${post.slug}): ${post.excerpt || post.category}`);
    }
    lines.push('');
  }

  if (seo.faqs.length > 0) {
    lines.push('## Frequently Asked Questions', '');
    for (const f of seo.faqs) {
      lines.push(`### ${f.q}`, f.a, '');
    }
  }

  lines.push(
    '## Contact',
    '',
    `- Website: ${SITE_ORIGIN}/`,
    `- Email: ${seo.brandEmail}`,
    `- Phone: ${seo.brandPhone}`,
    `- Address: ${seo.brandAddress}`
  );
  for (const soc of seo.socials) {
    lines.push(`- Social: ${soc}`);
  }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(lines.join('\n') + '\n');
};

export const syncSeoFilesToDisk = async (frontendDistPath: string): Promise<void> => {
  try {
    if (!fs.existsSync(frontendDistPath)) return;
    const seo = await getSeoEntities();
    const today = new Date().toISOString().slice(0, 10);

    const urls: Array<{ loc: string; priority: string; changefreq: string }> = [
      { loc: `${SITE_ORIGIN}/`, priority: '1.0', changefreq: 'weekly' },
      ...seo.services.map((s) => ({ loc: `${SITE_ORIGIN}/services/${encodeURIComponent(s.slug)}`, priority: '0.85', changefreq: 'weekly' })),
      ...seo.projects.map((p) => ({ loc: `${SITE_ORIGIN}/work/${encodeURIComponent(p.slug)}`, priority: '0.80', changefreq: 'monthly' })),
      ...seo.posts.map((post) => ({ loc: `${SITE_ORIGIN}/journal/${encodeURIComponent(post.slug)}`, priority: '0.85', changefreq: 'weekly' })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) => `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>\n`;

    const lines: string[] = [
      `# ${seo.brandName}`,
      '',
      `> ${seo.metaDescription}`,
      '',
      `${seo.brandName} is a full-stack software house and AI engineering studio headquartered in ${seo.brandCity}, founded by ${seo.founderName} (${seo.founderRole}).`,
      '',
    ];
    if (seo.services.length > 0) {
      lines.push('## Services', '', ...seo.services.map((s) => `- [${s.title}](${SITE_ORIGIN}/services/${s.slug}): ${s.body}`), '');
    }
    if (seo.projects.length > 0) {
      lines.push('## Case Studies & Shipped Work', '', ...seo.projects.map((p) => `- [${p.title}](${SITE_ORIGIN}/work/${p.slug}): ${p.desc || p.role || p.category}`), '');
    }
    if (seo.posts.length > 0) {
      lines.push('## Technical Journal & Articles', '', ...seo.posts.map((post) => `- [${post.title}](${SITE_ORIGIN}/journal/${post.slug}): ${post.excerpt || post.category}`), '');
    }
    if (seo.faqs.length > 0) {
      lines.push('## Frequently Asked Questions', '');
      for (const f of seo.faqs) lines.push(`### ${f.q}`, f.a, '');
    }
    lines.push(
      '## Contact',
      '',
      `- Website: ${SITE_ORIGIN}/`,
      `- Email: ${seo.brandEmail}`,
      `- Phone: ${seo.brandPhone}`,
      `- Address: ${seo.brandAddress}`,
      ...seo.socials.map((soc) => `- Social: ${soc}`)
    );

    fs.writeFileSync(path.join(frontendDistPath, 'sitemap.xml'), xml, 'utf-8');
    fs.writeFileSync(path.join(frontendDistPath, 'llms.txt'), lines.join('\n') + '\n', 'utf-8');

    // Pre-render static HTML files into Frontend/dist/<route>/index.html so Nginx `try_files $uri $uri/index.html`
    // serves unique <title>, <meta description>, <link rel="canonical">, JSON-LD, and static HTML body for every URL!
    const templatePath = path.join(frontendDistPath, 'index.html');
    const baseTemplateBackup = path.join(frontendDistPath, '_spa_template.html');
    if (fs.existsSync(templatePath)) {
      const currentIndex = fs.readFileSync(templatePath, 'utf-8');
      // Refresh backup whenever a fresh Vite build wrote index.html (identified by Vite's static comment)
      if (!fs.existsSync(baseTemplateBackup) || currentIndex.includes('<!-- Static content for search engines')) {
        fs.copyFileSync(templatePath, baseTemplateBackup);
      }
    }

    if (fs.existsSync(baseTemplateBackup)) {
      // Clear stale generated route directories before writing current CMS routes
      for (const dirName of ['services', 'work', 'journal']) {
        const fullDir = path.join(frontendDistPath, dirName);
        if (fs.existsSync(fullDir)) {
          fs.rmSync(fullDir, { recursive: true, force: true });
        }
      }

      const routePaths = [
        '/',
        ...seo.services.map((s) => `/services/${s.slug}`),
        ...seo.projects.map((p) => `/work/${p.slug}`),
        ...seo.posts.map((post) => `/journal/${post.slug}`),
      ];

      for (const routePath of routePaths) {
        const { status, html } = await renderDynamicSeoHtml(frontendDistPath, routePath, baseTemplateBackup);
        if (status !== 200) continue;
        if (routePath === '/') {
          fs.writeFileSync(templatePath, html, 'utf-8');
        } else {
          const routeDir = path.join(frontendDistPath, ...routePath.split('/').filter(Boolean));
          fs.mkdirSync(routeDir, { recursive: true });
          fs.writeFileSync(path.join(routeDir, 'index.html'), html, 'utf-8');
        }
      }
    }

    // Write official Bing Webmaster IndexNow verification key file & ping Bing/IndexNow automatically
    const indexNowKey = '560c8040add54b2d9440f8051a75e55b';
    fs.writeFileSync(path.join(frontendDistPath, `${indexNowKey}.txt`), indexNowKey, 'utf-8');
    if (process.env.NODE_ENV === 'production') {
      void fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: 'codexplus.site',
          key: indexNowKey,
          keyLocation: `${SITE_ORIGIN}/${indexNowKey}.txt`,
          urlList: urls.map((u) => u.loc),
        }),
      }).catch(() => {});
    }
  } catch (err) {
    console.warn('[SEO] Disk sync warning:', err);
  }
};

export const renderDynamicSeoHtml = async (
  frontendDistPath: string,
  reqPath: string,
  explicitTemplatePath?: string
): Promise<{ status: number; html: string }> => {
  const indexHtmlPath = explicitTemplatePath || path.join(frontendDistPath, 'index.html');
  const template = fs.readFileSync(indexHtmlPath, 'utf-8');
  const cleanPath = reqPath.replace(/\/+$/, '') || '/';

  if (cleanPath === '/admin') {
    const adminHtml = template
      .replace(/<meta name="robots"[^>]*>/i, '<meta name="robots" content="noindex, nofollow" />');
    return { status: 200, html: adminHtml };
  }

  const seo = await getSeoEntities();

  let pageTitle = seo.siteTitle;
  let pageDesc = seo.metaDescription;
  let canonicalUrl = `${SITE_ORIGIN}/`;
  let ogType = 'website';
  let ogImage = `${SITE_ORIGIN}/og-image.jpg`;
  let status = 200;
  let staticBodyHtml = '';
  let extraGraphNode: Record<string, unknown> | null = null;

  const serviceMatch = cleanPath.match(/^\/services\/([a-z0-9-]+)$/i);
  const workMatch = cleanPath.match(/^\/work\/([a-z0-9-]+)$/i);
  const journalMatch = cleanPath.match(/^\/journal\/([a-z0-9-]+)$/i);

  if (cleanPath === '/') {
    staticBodyHtml = `
      <div class="seo-static">
        <header>
          <h1>${escapeHtml(seo.brandName)} — Software House &amp; AI Engineering Agency in Karachi, Pakistan</h1>
          <p>${escapeHtml(seo.metaDescription)}</p>
        </header>
        ${
          seo.services.length > 0
            ? `<section><h2>Our Services</h2><ul>${seo.services
                .map(
                  (s) =>
                    `<li><a href="/services/${escapeHtml(s.slug)}"><strong>${escapeHtml(s.title)}</strong></a> — ${escapeHtml(s.body)}</li>`
                )
                .join('')}</ul></section>`
            : ''
        }
        ${
          seo.projects.length > 0
            ? `<section><h2>Selected Work &amp; Case Studies</h2><ul>${seo.projects
                .map(
                  (p) =>
                    `<li><a href="/work/${escapeHtml(p.slug)}"><strong>${escapeHtml(p.title)}</strong></a> (${escapeHtml(p.category)}) ${escapeHtml(p.desc || p.role)}</li>`
                )
                .join('')}</ul></section>`
            : ''
        }
        ${
          seo.posts.length > 0
            ? `<section><h2>Engineering Journal</h2><ul>${seo.posts
                .map(
                  (post) =>
                    `<li><a href="/journal/${escapeHtml(post.slug)}"><strong>${escapeHtml(post.title)}</strong></a> — ${escapeHtml(post.excerpt)}</li>`
                )
                .join('')}</ul></section>`
            : ''
        }
        ${
          seo.faqs.length > 0
            ? `<section><h2>Frequently Asked Questions</h2>${seo.faqs
                .map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`)
                .join('')}</section>`
            : ''
        }
        <footer><p>Contact: <a href="mailto:${escapeHtml(seo.brandEmail)}">${escapeHtml(seo.brandEmail)}</a> · ${escapeHtml(seo.brandPhone)} · ${escapeHtml(seo.brandAddress)} · <a href="https://techbehemoths.com/company/codexplus" target="_blank" rel="noopener" data-techbehemoths-verification><img src="https://cdn.techbehemoths.com/public/static/validation/tb-verified-logo.svg" alt="TechBehemoths Verification" /></a></p></footer>
      </div>`;
  } else if (serviceMatch) {
    const slug = serviceMatch[1].toLowerCase();
    const srv = seo.services.find((s) => s.slug === slug);
    if (!srv) {
      status = 404;
    } else {
      pageTitle = `${srv.title} | ${seo.brandName}`;
      pageDesc = srv.body || seo.metaDescription;
      canonicalUrl = `${SITE_ORIGIN}/services/${srv.slug}`;
      ogImage = toAbsoluteUrl(srv.image);
      extraGraphNode = {
        '@type': 'Service',
        '@id': `${canonicalUrl}#service`,
        name: srv.title,
        description: pageDesc,
        url: canonicalUrl,
        provider: { '@id': `${SITE_ORIGIN}/#organization` },
        areaServed: ['Pakistan', 'Worldwide'],
      };
      staticBodyHtml = `<article class="seo-static"><p><a href="/">← ${escapeHtml(seo.brandName)} Home</a></p><h1>${escapeHtml(srv.title)}</h1><p>${escapeHtml(srv.body)}</p>${
        srv.tags.length > 0 ? `<ul>${srv.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>` : ''
      }</article>`;
    }
  } else if (workMatch) {
    const slug = workMatch[1].toLowerCase();
    const proj = seo.projects.find((p) => p.slug === slug);
    if (!proj) {
      status = 404;
    } else {
      pageTitle = `${proj.title} – Case Study | ${seo.brandName}`;
      pageDesc = proj.desc || `${proj.title} (${proj.category}) engineered by ${seo.brandName}.`;
      canonicalUrl = `${SITE_ORIGIN}/work/${proj.slug}`;
      ogImage = toAbsoluteUrl(proj.image);
      extraGraphNode = {
        '@type': 'CreativeWork',
        '@id': `${canonicalUrl}#work`,
        name: proj.title,
        description: pageDesc,
        url: canonicalUrl,
        creator: { '@id': `${SITE_ORIGIN}/#organization` },
      };
      staticBodyHtml = `<article class="seo-static"><p><a href="/">← ${escapeHtml(seo.brandName)} Home</a></p><h1>${escapeHtml(proj.title)}</h1><p><strong>${escapeHtml(proj.category)}</strong> ${proj.year ? `· ${escapeHtml(proj.year)}` : ''}</p><p>${escapeHtml(pageDesc)}</p></article>`;
    }
  } else if (journalMatch) {
    const slug = journalMatch[1].toLowerCase();
    const post = seo.posts.find((p) => p.slug === slug);
    if (!post) {
      status = 404;
    } else {
      pageTitle = `${post.title} | ${seo.brandName}`;
      pageDesc = post.excerpt || post.body.slice(0, 160) || seo.metaDescription;
      canonicalUrl = `${SITE_ORIGIN}/journal/${post.slug}`;
      ogType = 'article';
      ogImage = toAbsoluteUrl(post.image);
      extraGraphNode = {
        '@type': 'Article',
        '@id': `${canonicalUrl}#article`,
        headline: post.title,
        description: pageDesc,
        image: ogImage,
        url: canonicalUrl,
        author: {
          '@type': 'Person',
          name: seo.founderName,
          jobTitle: seo.founderRole,
        },
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      };
      staticBodyHtml = `<article class="seo-static"><p><a href="/">← ${escapeHtml(seo.brandName)} Home</a></p><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(post.category)} ${post.date ? `· ${escapeHtml(post.date)}` : ''}</p><p>${escapeHtml(post.excerpt)}</p><div>${escapeHtml(post.body)}</div></article>`;
    }
  } else {
    status = 404;
  }

  if (status === 404) {
    const notFoundHtml = template
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>Page Not Found (404) | ${escapeHtml(seo.brandName)}</title>`)
      .replace(/<meta name="robots"[^>]*>/i, '<meta name="robots" content="noindex, nofollow" />');
    return { status: 404, html: notFoundHtml };
  }

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': ['Organization', 'ProfessionalService'],
      '@id': `${SITE_ORIGIN}/#organization`,
      name: seo.brandName,
      alternateName: ['CODEX+', 'Codex Plus', 'CODEXplus'],
      url: `${SITE_ORIGIN}/`,
      logo: `${SITE_ORIGIN}/logo.png`,
      image: `${SITE_ORIGIN}/og-image.jpg`,
      description: seo.metaDescription,
      email: seo.brandEmail,
      telephone: seo.brandPhone,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Karachi',
        addressRegion: 'Sindh',
        postalCode: '75950',
        addressCountry: 'PK',
        streetAddress: 'R-591, F.B Area Block 20',
      },
      areaServed: ['Pakistan', 'Worldwide'],
      founder: {
        '@type': 'Person',
        name: seo.founderName,
        jobTitle: seo.founderRole,
      },
      sameAs: Array.from(new Set([...seo.socials, 'https://techbehemoths.com/company/codexplus'])),
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      url: `${SITE_ORIGIN}/`,
      name: seo.brandName,
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      inLanguage: 'en',
    },
  ];

  if (cleanPath === '/' && seo.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${SITE_ORIGIN}/#faq`,
      mainEntity: seo.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a,
        },
      })),
    });
  }

  if (extraGraphNode) {
    graph.push(extraGraphNode);
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: seo.brandName, item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: pageTitle.replace(` | ${seo.brandName}`, ''), item: canonicalUrl },
      ],
    });
  }

  const jsonLdString = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/<\//g, '<\\/');
  const hasInitialCms = seo.rawCms && Object.keys(seo.rawCms).length > 0;
  const initialCmsScript = hasInitialCms
    ? `\n    <script id="cx-initial-cms">window.__INITIAL_CMS_DATA__=${JSON.stringify(seo.rawCms)
        .replace(/<\//g, '<\\/')
        .replace(/<!--/g, '<\\!--')};</script>`
    : '';

  let out = template
    .replace(/<script id="cx-initial-cms">[\s\S]*?<\/script>\s*/gi, '')
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`)
    .replace(/<meta name="description"[^>]*>/i, `<meta name="description" content="${escapeHtml(pageDesc)}" />`)
    .replace(/<link rel="canonical"[^>]*>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`)
    .replace(/<link rel="icon"[^>]*>\s*/gi, '')
    .replace(/<link rel="shortcut icon"[^>]*>\s*/gi, '')
    .replace(
      /<link rel="apple-touch-icon"[^>]*>/i,
      `<link rel="icon" type="${escapeHtml(seo.faviconMime)}" href="${escapeHtml(seo.faviconUrl)}" />\n    <link rel="shortcut icon" type="${escapeHtml(seo.faviconMime)}" href="${escapeHtml(seo.faviconUrl)}" />\n    <link rel="apple-touch-icon" href="${escapeHtml(seo.faviconUrl)}" />`
    )
    .replace(/<meta property="og:type"[^>]*>/i, `<meta property="og:type" content="${escapeHtml(ogType)}" />`)
    .replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`)
    .replace(/<meta property="og:title"[^>]*>/i, `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`)
    .replace(/<meta property="og:description"[^>]*>/i, `<meta property="og:description" content="${escapeHtml(pageDesc)}" />`)
    .replace(/<meta property="og:image"[^>]*>/i, `<meta property="og:image" content="${escapeHtml(ogImage)}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`)
    .replace(/<meta name="twitter:description"[^>]*>/i, `<meta name="twitter:description" content="${escapeHtml(pageDesc)}" />`)
    .replace(/<meta name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`)
    .replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">${jsonLdString}</script>${initialCmsScript}`
    );

  if (staticBodyHtml) {
    out = out.replace(/<div id="root">[\s\S]*?<\/script>/i, (match) => {
      const scriptIdx = match.lastIndexOf('<script');
      const scriptPart = scriptIdx >= 0 ? match.slice(scriptIdx) : '<script type="module" src="/src/main.jsx"></script>';
      return `<div id="root">${staticBodyHtml}</div>\n    ${scriptPart}`;
    });
  }

  return { status: 200, html: out };
};
