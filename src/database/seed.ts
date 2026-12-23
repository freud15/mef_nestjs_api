import { randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import { drizzle } from 'drizzle-orm/node-postgres';
import { accounts } from './access.schema.js';
import type { Role } from '../access/role.js';

const seeds: Array<{ email?: string; password?: string; role: Role }> = [
  {
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
    role: 'admin',
  },
  {
    email: process.env.SEED_LECTEUR_EMAIL,
    password: process.env.SEED_LECTEUR_PASSWORD,
    role: 'lecteur',
  },
];

const url = process.env.ACCESS_DATABASE_URL;
if (!url) {
  throw new Error('ACCESS_DATABASE_URL est requis');
}

const db = drizzle(url);
const passwordHasher = new PasswordHasher();

for (const seed of seeds) {
  if (!seed.email || !seed.password) {
    continue;
  }
  await db
    .insert(accounts)
    .values({
      id: randomUUID(),
      email: seed.email.trim().toLowerCase(),
      passwordHash: await passwordHasher.hash(seed.password),
      role: seed.role,
      isActive: true,
    })
    .onConflictDoNothing();
}

await db.$client.end();
