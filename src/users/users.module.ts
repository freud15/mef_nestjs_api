import { Module } from '@nestjs/common';
import { RolesGuard } from '../common/roles.guard.js';
import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [UsersService, UsersRepository, RolesGuard],
})
export class UsersModule {}
