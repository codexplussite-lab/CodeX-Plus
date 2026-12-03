import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

describe('Media Upload API', () => {
  const app = createApp();
  // 1x1 transparent PNG base64
  const tinyPngDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  it('POST /api/upload should store image and return accessible /api/uploads URL', async () => {
    const res = await request(app)
      .post('/api/upload')
      .send({ dataUrl: tinyPngDataUrl, filename: 'test-service.png' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.url).toMatch(/^\/api\/uploads\/test-service-.*\.png$/);

    const getRes = await request(app).get(res.body.url);
    expect(getRes.status).toBe(200);
  });

  it('POST /api/upload should reject invalid payloads with 400', async () => {
    const res = await request(app).post('/api/upload').send({ dataUrl: 'not-a-data-url' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
