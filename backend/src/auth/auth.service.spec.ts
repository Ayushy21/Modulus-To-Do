import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

/**
 * These are pure unit tests: `UsersService` is replaced by a double, so no
 * MongoDB instance is involved.
 */
describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<
    Pick<UsersService, 'create' | 'findByEmailWithPassword' | 'verifyPassword' | 'findByIdOrFail'>
  >;

  const userDoc = {
    _id: { toString: () => 'user-1' },
    email: 'john@example.com',
    name: 'John Doe',
    passwordHash: '$2a$10$hashedvalue',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  beforeEach(async () => {
    usersService = {
      create: jest.fn(),
      findByEmailWithPassword: jest.fn(),
      verifyPassword: jest.fn(),
      findByIdOrFail: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: { signAsync: jest.fn().mockResolvedValue('signed.jwt') } },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('register', () => {
    it('creates the account and returns a token plus a hash-free user', async () => {
      usersService.create.mockResolvedValue(userDoc as never);

      const result = await service.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'Password123',
      });

      expect(usersService.create).toHaveBeenCalledWith(
        'john@example.com',
        'Password123',
        'John Doe',
      );
      expect(result.accessToken).toBe('signed.jwt');
      expect(result.user).toEqual({
        id: 'user-1',
        email: 'john@example.com',
        name: 'John Doe',
        createdAt: userDoc.createdAt,
        updatedAt: userDoc.updatedAt,
      });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('propagates the 409 raised for a duplicate email', async () => {
      usersService.create.mockRejectedValue(
        new ConflictException('An account with this email already exists'),
      );

      await expect(
        service.register({ email: 'john@example.com', password: 'Password123' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('returns a token for correct credentials', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(userDoc as never);
      usersService.verifyPassword.mockResolvedValue(true);

      const result = await service.login({ email: 'john@example.com', password: 'Password123' });

      expect(result.accessToken).toBe('signed.jwt');
      expect(result.user.id).toBe('user-1');
    });

    it('rejects an unknown email with 401', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nobody@example.com', password: 'Password123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a wrong password with 401', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(userDoc as never);
      usersService.verifyPassword.mockResolvedValue(false);

      await expect(
        service.login({ email: 'john@example.com', password: 'WrongPassword1' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('uses an identical message for both failures so emails cannot be enumerated', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(null);
      const unknownEmail = await service
        .login({ email: 'nobody@example.com', password: 'Password123' })
        .catch((error: Error) => error.message);

      usersService.findByEmailWithPassword.mockResolvedValue(userDoc as never);
      usersService.verifyPassword.mockResolvedValue(false);
      const wrongPassword = await service
        .login({ email: 'john@example.com', password: 'nope' })
        .catch((error: Error) => error.message);

      expect(unknownEmail).toBe(wrongPassword);
    });
  });

  describe('getProfile', () => {
    it('returns the stored profile', async () => {
      usersService.findByIdOrFail.mockResolvedValue({
        id: 'user-1',
        email: 'john@example.com',
        name: 'John Doe',
        createdAt: userDoc.createdAt,
        updatedAt: userDoc.updatedAt,
      });

      await expect(service.getProfile('user-1')).resolves.toMatchObject({ id: 'user-1' });
    });

    it('surfaces 404 when the account no longer exists', async () => {
      usersService.findByIdOrFail.mockRejectedValue(new NotFoundException('User not found'));

      await expect(service.getProfile('missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
