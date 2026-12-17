import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { resetLoginThrottle } from '../controllers/auth.controller';
import { TEST_ADMIN_PASSWORD } from './helpers';

const app = createApp();

describe('Admin Authentication API', () => {
  beforeEach(() => resetLoginThrottle());

  it('POST /api/auth/login should reject invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'attacker@unknown.io',
        password: 'wrongpassword123',
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Invalid administrator credentials/i);
  });

  it('POST /api/auth/login should reject malformed input', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'not-an-email',
        password: 'short',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/auth/login should authenticate valid admin credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@codexplus.site',
        password: TEST_ADMIN_PASSWORD,
        rememberMe: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('admin@codexplus.site');
  });

  it('POST /api/auth/login should reject the old hardcoded demo passwords', async () => {
    for (const password of ['codexplus2026', 'codexplus2026!', 'password123', 'admin123']) {
      const res = await request(app).post('/api/auth/login').send({ email: 'admin', password });
      expect(res.status).toBe(401);
    }
  });

  it('POST /api/auth/login should reject the removed client account', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'client@codexplus.site', password: TEST_ADMIN_PASSWORD });
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/login should lock out an IP after repeated failures', async () => {
    for (let i = 0; i < 10; i++) {
      await request(app).post('/api/auth/login').send({ email: 'admin', password: 'wrong-password' });
    }
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin', password: TEST_ADMIN_PASSWORD });
    expect(res.status).toBe(429);
  });

  it('GET /api/auth/verify should validate a real session token', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin', password: TEST_ADMIN_PASSWORD });
    const res = await request(app)
      .get('/api/auth/verify')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.valid).toBe(true);
    expect(res.body.user.email).toBe('admin@codexplus.site');
  });

  it('GET /api/auth/verify should reject forged or tampered tokens', async () => {
    const forged = await request(app)
      .get('/api/auth/verify')
      .set('Authorization', 'Bearer cx_sec_testtoken');
    expect(forged.status).toBe(401);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin', password: TEST_ADMIN_PASSWORD });
    const token: string = login.body.token;
    const tampered = token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA');
    const res = await request(app).get('/api/auth/verify').set('Authorization', `Bearer ${tampered}`);
    expect(res.status).toBe(401);
  });
});

