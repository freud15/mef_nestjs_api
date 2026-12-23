import type { AccountRow } from '../database/access.schema.js';
import type { Role } from './role.js';

export interface AccessUser {
  id: string;
  email: string;
  role: Role;
}

export const toAccessUser = (account: AccountRow): AccessUser => ({
  id: account.id,
  email: account.email,
  role: account.role,
});
