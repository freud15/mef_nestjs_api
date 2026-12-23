import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module.js';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { SessionAuth } from './session-auth.provider.js';

@Module({
  imports: [AccessModule],
  controllers: [AuthController],
  providers: [CredentialsService, SessionAuth],
})
export class AuthModule {}
