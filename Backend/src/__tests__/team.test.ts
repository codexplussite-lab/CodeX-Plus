import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { storage } from '../db/storage';

describe('Team API (CMS-backed, zero fake default members)', () => {
  const app = createApp();

  it('GET /api/team should return CMS-configured team members without fake template personas', async () => {
    await storage.updateCmsContent({
      team: [
        {
          id: 'founder-1',
          name: 'Syed Muhammad Jawwad Abbas Rizvi',
          role: 'CEO and Founder',
          location: 'Karachi, Pakistan',
        },
      ],
    });

    const res = await request(app).get('/api/team');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].name).toBe('Syed Muhammad Jawwad Abbas Rizvi');
  });
});
