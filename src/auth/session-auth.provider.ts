import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import type { AccessUser } from '../access/access-user.js';
import { toAccessUser } from '../access/access-user.js';
import { AccountRepository } from '../access/account.repository.js';

@Injectable()
export class SessionAuth extends SessionCookieProvider<AccessUser> {
  constructor(
    private readonly accounts: AccountRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async validate(session: SessionRecord): Promise<AccessUser | null> {
    const account = await this.accounts.findById(session.userId);
    return account ? toAccessUser(account) : null;
  }
}
