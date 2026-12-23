import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/crud.schema.ts',
  out: './drizzle/crud',
  dbCredentials: {
    url: process.env.CRUD_DATABASE_URL ?? '',
  },
});
