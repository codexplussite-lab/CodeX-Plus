import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { storage } from '../db/storage';

describe('Dynamic Multi-Page SEO, Sitemap & llms.txt Engine', () => {
  const app = createApp();

  it('GET /sitemap.xml dynamically lists homepage, services, projects, and journal URLs from CMS', async () => {
    await storage.updateCmsContent({
      brand: { name: 'CODEXplus', email: 'info@codexplus.site', phone: '+92-325-3315524' },
      services: [{ title: 'Web & Mobile App Development', body: 'Custom apps' }],
      projects: [{ title: 'Apex Cloud Intelligence', category: 'SEO / GEO', desc: 'Enterprise GEO rollout' }],
      posts: [{ title: 'The Rise of GEO in 2026', category: 'AI & Discovery', excerpt: 'GEO guide' }],
      faqs: [{ q: 'What does CODEXplus build?', a: 'Custom web, mobile, and AI software.' }],
    });

    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/xml');
    expect(res.text).toContain('https://codexplus.site/');
    expect(res.text).toContain('https://codexplus.site/services/web-and-mobile-app-development');
    expect(res.text).toContain('https://codexplus.site/work/apex-cloud-intelligence');
    expect(res.text).toContain('https://codexplus.site/journal/the-rise-of-geo-in-2026');
  });

  it('GET /llms.txt dynamically outputs live CMS services, work, journal links, and FAQs for AI engines', async () => {
    const res = await request(app).get('/llms.txt');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('# CODEXplus');
    expect(res.text).toContain('https://codexplus.site/services/web-and-mobile-app-development');
    expect(res.text).toContain('https://codexplus.site/work/apex-cloud-intelligence');
    expect(res.text).toContain('https://codexplus.site/journal/the-rise-of-geo-in-2026');
    expect(res.text).toContain('What does CODEXplus build?');
  });
});
