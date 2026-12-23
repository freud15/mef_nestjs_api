import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AccessUser } from '../access/access-user.js';
import type { Role } from '../access/role.js';
import { ROLES_KEY } from './roles.decorator.js';

interface AuthenticatedRequest {
  readonly user?: AccessUser;
  readonly method: string;
}

const WRITE_METHODS: ReadonlySet<string> = new Set([
  'POST',
  'PATCH',
  'PUT',
  'DELETE',
]);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (roles?.length) {
      if (!request.user) {
        throw new UnauthorizedException('Authentification requise');
      }
      if (!roles.includes(request.user.role)) {
        throw new ForbiddenException('Accès refusé');
      }
      return true;
    }

    if (WRITE_METHODS.has(request.method)) {
      throw new ForbiddenException('Action non autorisée');
    }
    return true;
  }
}
