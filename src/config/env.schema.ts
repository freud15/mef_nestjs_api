import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  ACCESS_DATABASE_URL: z.string().min(1),
  CRUD_DATABASE_URL: z.string().min(1),
  WEB_ORIGINS: z.string().optional(),
  SEED_ADMIN_EMAIL: z.email().optional(),
  SEED_ADMIN_PASSWORD: z.string().min(4).optional(),
  SEED_LECTEUR_EMAIL: z.email().optional(),
  SEED_LECTEUR_PASSWORD: z.string().min(4).optional(),
});

export type Env = z.infer<typeof envSchema>;
