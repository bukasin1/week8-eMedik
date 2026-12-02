import { defineConfig } from 'vitest/config';

const env = {
  NODE_ENV: 'test',
  DATABASE_URL:
    process.env.TEST_DATABASE_URL ?? 'postgresql://emedik:emedik@localhost:5432/emedik_test',
  JWT_SECRET: 'test-secret-that-is-long-enough',
};

export default defineConfig({
  test: {
    environment: 'node',
    env,
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup.ts'],
    fileParallelism: false,
    hookTimeout: 60000,
  },
});
