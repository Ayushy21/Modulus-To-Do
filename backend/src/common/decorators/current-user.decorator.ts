import { ExecutionContext, createParamDecorator } from '@nestjs/common';

import { AuthenticatedUser } from '../../auth/strategies/jwt.strategy';

/**
 * Pulls the JWT-derived user off the request.
 *
 * Ownership is always taken from here — never from a request body or query
 * parameter — which is what makes it impossible for a client to act on another
 * user's data by forging an id.
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
    return data ? request.user?.[data] : request.user;
  },
);
