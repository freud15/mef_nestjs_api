import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import type { AccessUser } from '../access/access-user.js';
import type { loginDto } from './auth.schemas.js';
import { loginSchema } from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body({ schema: loginSchema }) body: loginDto,
  ): Promise<AccessUser> {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Email ou mot de passe invalide');
    }
    await this.signInService.signIn(user.id, { method: 'password' });
    return user;
  }

  @Post('logout')
  @HttpCode(204)
  async logout(): Promise<void> {
    if (!(await this.signInService.signOut())) {
      throw new UnauthorizedException();
    }
  }

  @Get('me')
  @HttpCode(200)
  me(@CurrentUser() user: AccessUser): AccessUser {
    return user;
  }
}
