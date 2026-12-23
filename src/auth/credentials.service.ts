import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { AccessUser } from '../access/access-user.js';
import { toAccessUser } from '../access/access-user.js';
import { AccountRepository } from '../access/account.repository.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async verify(email: string, password: string): Promise<AccessUser | null> {
    const found = await this.accounts.findCredentials(email);
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    if (!valid || !found) {
      return null;
    }
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.accounts.updatePasswordHash(
        found.account.id,
        await this.passwordHasher.hash(password),
      );
    }
    return toAccessUser(found.account);
  }
}
