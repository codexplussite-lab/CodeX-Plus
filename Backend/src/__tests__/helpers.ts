import request from 'supertest';
import { Application } from 'express';

export const TEST_ADMIN_PASSWORD = 'test-admin-password-123';

export const getAdminToken = async (app: Application): Promise<string> => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@codexplus.site', password: TEST_ADMIN_PASSWORD });
  if (res.status !== 200 || !res.body.token) {
    throw new Error(`Admin login failed in test helper: ${res.status}`);
  }
  return res.body.token as string;
};
