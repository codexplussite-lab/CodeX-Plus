import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { getAdminToken } from './helpers';

describe('Media Upload & Serving API', () => {
  const app = createApp();
  // 1x1 transparent PNG base64
  const tinyPngDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  it('POST /api/upload should store image and GET /api/uploads/:filename should return HTTP 200 with image Content-Type and cross-origin headers', async () => {
    const token = await getAdminToken(app);
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ dataUrl: tinyPngDataUrl, filename: 'founder-portrait.png' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.mimeType).toBe('image/png');
    expect(res.body.url).toMatch(/^\/api\/uploads\/(view\?f=)?founder-portrait-.*\.png$/);

    const getRes = await request(app).get(res.body.url);
    expect(getRes.status).toBe(200);
    expect(getRes.headers['content-type']).toContain('image/png');
    expect(getRes.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(Buffer.isBuffer(getRes.body) || getRes.body instanceof Uint8Array).toBe(true);
    expect(getRes.body.length).toBe(res.body.size);
  });

  it('GET /api/uploads/:filename should return 404 JSON when file does not exist', async () => {
    const res = await request(app).get('/api/uploads/non-existent-avatar-99999.png');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/upload should reject invalid payloads with 400', async () => {
    const token = await getAdminToken(app);
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ dataUrl: 'not-a-data-url' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/upload should reject uploads without an admin token', async () => {
    const res = await request(app)
      .post('/api/upload')
      .send({ dataUrl: tinyPngDataUrl, filename: 'anon.png' });
    expect(res.status).toBe(401);
  });
});
