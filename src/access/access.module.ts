import { Module } from '@nestjs/common';
import { AccountRepository } from './account.repository.js';
import { DrizzleSessionStore } from './drizzle-session.store.js';

// c'est le module des utilisateurs accesseur de la base de donne crud
@Module({
  providers: [AccountRepository, DrizzleSessionStore],
  exports: [AccountRepository],
})
export class AccessModule {}
