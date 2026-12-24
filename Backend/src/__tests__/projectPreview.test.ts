import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { getAdminToken } from './helpers';
import { extractHtmlMetadata } from '../routes/projectPreview.routes';

describe('Project URL Auto-Fetch API (/api/project-preview)', () => {
  const app = createApp();

  it('extractHtmlMetadata extracts clean title, client, description, Next.js stack, role, and image candidates', () => {
    const sampleHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>NMZ Associates – One Door Solution for Apparel &amp; Textile</title>
          <meta name="description" content="Global apparel and textile sourcing company with 35+ years of experience." />
          <meta property="og:site_name" content="NMZ Associates" />
          <meta property="og:image" content="/images/cover.webp" />
          <script src="/_next/static/chunks/main.js"></script>
        </head>
        <body class="scroll-smooth"><h1>NMZ Associates</h1></body>
      </html>
    `;

    const meta = extractHtmlMetadata(sampleHtml, new URL('https://appareltextileservices.com/'));
    expect(meta.title).toBe('NMZ Associates');
    expect(meta.client).toBe('NMZ Associates');
    expect(meta.category).toBe('Development');
    expect(meta.desc).toContain('Global apparel and textile sourcing');
    expect(meta.stack).toContain('Next.js');
    expect(meta.role).toContain('Next.js');
    expect(meta.imageCandidates).toContain('https://appareltextileservices.com/images/cover.webp');
  });

  it('rejects unauthenticated calls with 401', async () => {
    const res = await request(app)
      .post('/api/project-preview')
      .send({ url: 'https://example.com' });
    expect(res.status).toBe(401);
  });

  it('blocks SSRF attempts against localhost and private IP addresses with 400', async () => {
    const token = await getAdminToken(app);
    const localRes = await request(app)
      .post('/api/project-preview')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'http://localhost:5000/api/cms' });
    expect(localRes.status).toBe(400);
    expect(localRes.body.success).toBe(false);

    const ipRes = await request(app)
      .post('/api/project-preview')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'http://169.254.169.254/latest/meta-data/' });
    expect(ipRes.status).toBe(400);
    expect(ipRes.body.success).toBe(false);
  });
});
