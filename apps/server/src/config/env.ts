import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';
import { repoRoot } from '../utils/repoRoot.js';

dotenv.config({ path: path.join(repoRoot, '.env') });

const envSchema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_ORIGIN: z.string().default('http://127.0.0.1:5173'),
  DATA_DIR: z.string().default('./data'),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  ADMIN_PASSWORD: z.string().optional().default(''),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(7),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

const parsed = envSchema.parse(process.env);

export const env = {
  host: parsed.HOST,
  port: parsed.PORT,
  appOrigin: parsed.APP_ORIGIN,
  dataDir: path.isAbsolute(parsed.DATA_DIR) ? parsed.DATA_DIR : path.resolve(repoRoot, parsed.DATA_DIR),
  cookieSecure: parsed.COOKIE_SECURE,
  adminPassword: parsed.ADMIN_PASSWORD,
  sessionTtlDays: parsed.SESSION_TTL_DAYS,
  nodeEnv: parsed.NODE_ENV,
  repoRoot,
};
