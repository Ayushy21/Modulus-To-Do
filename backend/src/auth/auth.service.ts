import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { UsersService } from '../users/users.service';
import { SafeUser, toSafeUser } from '../users/schemas/user.schema';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

/** Claims embedded in every access token. `sub` is the canonical user id. */
export interface JwtPayload {
  sub: string;
  email: string;
}

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    // UsersService.create also handles the duplicate-key race and throws 409.
    const user = await this.usersService.create(dto.email, dto.password, dto.name);
    return this.buildAuthResult(toSafeUser(user));
  }

  /**
   * Verifies credentials.
   *
   * Both "no such user" and "wrong password" return the identical message so an
   * attacker cannot use the endpoint to enumerate which emails are registered.
   */
  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await this.usersService.verifyPassword(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResult(toSafeUser(user));
  }

  /** Backing call for `GET /auth/me` — used by the app to validate a stored token. */
  async getProfile(userId: string): Promise<SafeUser> {
    return this.usersService.findByIdOrFail(userId);
  }

  private async buildAuthResult(user: SafeUser): Promise<AuthResult> {
    const payload: JwtPayload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);
    return { user, accessToken };
  }
}
