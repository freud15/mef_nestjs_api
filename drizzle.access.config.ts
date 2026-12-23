import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/access.schema.ts',
  out: './drizzle/access',
  dbCredentials: {
    url: process.env.ACCESS_DATABASE_URL ?? '',
  },
});
