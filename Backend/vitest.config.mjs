import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    env: {
      ADMIN_PASSWORD: 'test-admin-password-123',
      ADMIN_SESSION_SECRET: 'test-session-secret-0123456789',
    },
  },
});
