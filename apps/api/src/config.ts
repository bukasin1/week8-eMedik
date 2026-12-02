import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((v) =>
      v
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    ),
  /** Directory of the built web app to serve from the API (single-origin deploys). */
  WEB_DIST_DIR: z.string().optional(),
  /** Defaults to true in production; set to "false" to run a production build over plain HTTP. */
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  /** Number of reverse proxies in front of the API (Express "trust proxy"); 0 when exposed directly. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;
export const isProduction = config.NODE_ENV === 'production';
export const secureCookies = config.COOKIE_SECURE ? config.COOKIE_SECURE === 'true' : isProduction;
