import { ConflictException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';

import { User } from './schemas/user.schema';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let model: {
    create: jest.Mock;
    findOne: jest.Mock;
    findById: jest.Mock;
  };

  beforeEach(async () => {
    model = {
      create: jest.fn(),
      findOne: jest.fn(),
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: getModelToken(User.name), useValue: model }],
    }).compile();

    service = module.get(UsersService);
  });

  describe('create', () => {
    it('stores a bcrypt hash rather than the plain password', async () => {
      model.create.mockImplementation(async (doc: Record<string, string>) => doc);

      await service.create('john@example.com', 'Password123', 'John');

      const stored = model.create.mock.calls[0][0] as { passwordHash: string };
      expect(stored.passwordHash).not.toBe('Password123');
      expect(stored.passwordHash.startsWith('$2')).toBe(true);
      await expect(bcrypt.compare('Password123', stored.passwordHash)).resolves.toBe(true);
    });

    it('normalises the email to lowercase and trims it', async () => {
      model.create.mockImplementation(async (doc: Record<string, string>) => doc);

      await service.create('  John@Example.COM ', 'Password123');

      expect(model.create.mock.calls[0][0]).toMatchObject({ email: 'john@example.com' });
    });

    it('converts a duplicate-key error into a 409', async () => {
      model.create.mockRejectedValue({ code: 11000 });

      await expect(service.create('john@example.com', 'Password123')).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('rethrows unrelated database errors untouched', async () => {
      model.create.mockRejectedValue(new Error('connection lost'));

      await expect(service.create('john@example.com', 'Password123')).rejects.toThrow(
        'connection lost',
      );
    });
  });

  describe('findByEmailWithPassword', () => {
    it('explicitly selects the otherwise hidden password hash', async () => {
      const select = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
      model.findOne.mockReturnValue({ select });

      await service.findByEmailWithPassword('John@Example.com');

      expect(model.findOne).toHaveBeenCalledWith({ email: 'john@example.com' });
      expect(select).toHaveBeenCalledWith('+passwordHash');
    });
  });

  describe('findById', () => {
    it('returns null for a syntactically invalid id without querying', async () => {
      await expect(service.findById('not-an-object-id')).resolves.toBeNull();
      expect(model.findById).not.toHaveBeenCalled();
    });
  });

  describe('findByIdOrFail', () => {
    it('throws 404 when the user is gone', async () => {
      await expect(service.findByIdOrFail('not-an-object-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('verifyPassword', () => {
    it('accepts the right password and rejects the wrong one', async () => {
      const hash = await bcrypt.hash('Password123', 10);

      await expect(service.verifyPassword('Password123', hash)).resolves.toBe(true);
      await expect(service.verifyPassword('Password124', hash)).resolves.toBe(false);
    });
  });
});
