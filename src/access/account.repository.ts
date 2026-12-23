import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { accounts, type AccountRow } from '../database/access.schema.js';

export interface AccountCredentials {
  account: AccountRow;
  passwordHash: string;
}

export const normalizeEmail = (email: string): string =>
  email.trim().normalize('NFC').toLowerCase();

@Injectable()
export class AccountRepository {
  constructor(@InjectDrizzle('access') private readonly db: NodePgDatabase) {}

  async findById(id: string): Promise<AccountRow | null> {
    const [account] = await this.db
      .select()
      .from(accounts)
      .where(and(eq(accounts.id, id), eq(accounts.isActive, true)))
      .limit(1);
    return account ?? null;
  }

  async findByEmail(email: string): Promise<AccountRow | null> {
    const [account] = await this.db
      .select()
      .from(accounts)
      .where(eq(accounts.email, normalizeEmail(email)))
      .limit(1);
    return account ?? null;
  }

  async findCredentials(email: string): Promise<AccountCredentials | null> {
    const account = await this.findByEmail(email);
    return account ? { account, passwordHash: account.passwordHash } : null;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.db
      .update(accounts)
      .set({ passwordHash })
      .where(eq(accounts.id, id));
  }
}
