import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { getAdminToken } from './helpers';

describe('CMS Content API', () => {
  const app = createApp();

  it('GET /api/cms should return published CMS content', async () => {
    const res = await request(app).get('/api/cms');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
  });

  it('PUT /api/cms should reject requests without an admin token', async () => {
    const res = await request(app).put('/api/cms').send({ hero: { headline: 'Defaced' } });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('PUT /api/cms should reject a forged token', async () => {
    const res = await request(app)
      .put('/api/cms')
      .set('Authorization', 'Bearer cx_sec_testtoken')
      .send({ hero: { headline: 'Defaced' } });
    expect(res.status).toBe(401);
  });

  it('PUT /api/cms should update and publish CMS content', async () => {
    const payload = {
      hero: {
        headline: 'Automated Test Pipeline Execution',
      },
    };

    const token = await getAdminToken(app);
    const res = await request(app).put('/api/cms').set('Authorization', `Bearer ${token}`).send(payload);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('published');
  });

  it('PUT /api/cms should reject invalid payload with 400', async () => {
    const token = await getAdminToken(app);
    const res = await request(app)
      .put('/api/cms')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'text/plain')
      .send('Invalid plain text');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
