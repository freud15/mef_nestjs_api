import type { AccessUser } from '../access/access-user.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AccessUser;
  }
}
