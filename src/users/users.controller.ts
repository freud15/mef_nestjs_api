import { z } from 'zod';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { Page, User } from '../types/usersType.js';
import { listUsersSchema, userSchema } from './users.schemas.js';
import type { listUsersDto } from './users.schemas.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { UsersService } from './users.service.js';

export const updateUserSchema = userSchema.partial();

export type createUserDto = z.infer<typeof userSchema>;
export type updateUserDto = z.infer<typeof updateUserSchema>;

@Controller('users')
@UseGuards(RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @HttpCode(200)
  findAll(
    @Query({ schema: listUsersSchema }) query: listUsersDto,
  ): Promise<Page<User>> {
    return this.usersService.findAll(query);
  }

  @Get(':npi')
  @HttpCode(200)
  findOne(@Param('npi', ParseIntPipe) npi: number): Promise<User> {
    return this.usersService.findOne(npi);
  }

  @Post()
  @Roles('admin')
  @HttpCode(201)
  createUser(@Body({ schema: userSchema }) user: createUserDto): Promise<User> {
    return this.usersService.createUser(user);
  }

  @Patch(':npi')
  @Roles('admin')
  @HttpCode(200)
  updateUser(
    @Param('npi', ParseIntPipe) npi: number,
    @Body({ schema: updateUserSchema }) user: updateUserDto,
  ): Promise<User> {
    return this.usersService.updateUser(npi, user);
  }

  @Delete(':npi')
  @Roles('admin')
  @HttpCode(204)
  deleteUser(@Param('npi', ParseIntPipe) npi: number): Promise<void> {
    return this.usersService.deleteUser(npi);
  }
}
