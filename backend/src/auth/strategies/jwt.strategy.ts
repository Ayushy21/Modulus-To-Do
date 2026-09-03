import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UsersService } from '../../users/users.service';
import { JwtPayload } from '../auth.service';

/** The authenticated principal attached to `request.user` on protected routes. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name?: string;
}

/**
 * Passport JWT strategy.
 *
 * Flow for a protected request:
 *   1. `JwtAuthGuard` triggers this strategy.
 *   2. The token is read from the `Authorization: Bearer <token>` header.
 *   3. Passport verifies the signature and expiry against JWT_SECRET.
 *   4. `validate()` runs and re-loads the user from MongoDB.
 *
 * Step 4 matters: a token can be cryptographically valid but belong to an
 * account that has since been deleted. Re-loading guarantees every protected
 * handler sees a user that actually exists right now.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwtSecret') as string,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Session is no longer valid');
    }

    return { id: user._id.toString(), email: user.email, name: user.name };
  }
}
