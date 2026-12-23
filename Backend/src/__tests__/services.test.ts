import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { storage } from '../db/storage';

describe('Services API (CMS-backed)', () => {
  const app = createApp();

  it('GET /api/services should return CMS-configured services', async () => {
    await storage.updateCmsContent({
      services: [
        {
          id: 'development',
          title: 'Full-Stack Web & AI Development',
          body: 'Custom web, mobile, and AI systems.',
          tags: ['React', 'Node.js'],
        },
      ],
    });

    const res = await request(app).get('/api/services');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0]).toHaveProperty('id', 'development');
    expect(res.body.data[0]).toHaveProperty('title');
    expect(res.body.data[0]).toHaveProperty('description');
  });

  it('GET /api/services/:id should return single discipline details or 404', async () => {
    const res = await request(app).get('/api/services/development');
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe('development');

    const missing = await request(app).get('/api/services/nonexistent-discipline');
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
  });
});
