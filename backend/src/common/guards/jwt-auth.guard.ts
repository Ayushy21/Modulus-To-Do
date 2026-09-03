import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * Applied globally in `app.module.ts`, so every route is protected by default
 * and a new endpoint cannot accidentally ship unauthenticated. Routes opt out
 * explicitly with `@Public()` (register, login, health check).
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    return super.canActivate(context);
  }

  /**
   * Normalises every failure mode (missing header, malformed token, expired
   * token) into one 401 with a message the mobile app can show verbatim. The
   * Axios interceptor keys off this status to clear the session.
   */
  handleRequest<TUser>(err: unknown, user: TUser, info: unknown): TUser {
    if (err || !user) {
      const reason =
        (info as Error | undefined)?.name === 'TokenExpiredError'
          ? 'Your session has expired. Please log in again.'
          : 'You are not authenticated. Please log in.';
      throw err instanceof Error ? err : new UnauthorizedException(reason);
    }
    return user;
  }
}
