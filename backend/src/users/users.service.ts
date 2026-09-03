import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';

import { SafeUser, User, UserDocument, toSafeUser } from './schemas/user.schema';

/** Cost factor for bcrypt. 10 is the common default: safe, and fast enough for a mobile login. */
const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) {}

  /**
   * Creates a user with a bcrypt-hashed password.
   *
   * Two users could pass the "does this email exist" check concurrently, so we
   * also catch MongoDB's duplicate-key error (11000) raised by the unique index
   * and translate it into the same 409 response.
   */
  async create(email: string, password: string, name?: string): Promise<UserDocument> {
    const normalisedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    try {
      return await this.userModel.create({
        email: normalisedEmail,
        passwordHash,
        name: name?.trim(),
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  /**
   * Looks a user up for authentication. `passwordHash` is `select: false` on the
   * schema, so it must be explicitly requested here — the only place it is read.
   */
  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .select('+passwordHash')
      .exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return this.userModel.findById(id).exec();
  }

  /** Same as {@link findById} but throws the correct HTTP error when absent. */
  async findByIdOrFail(id: string): Promise<SafeUser> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toSafeUser(user);
  }

  /** Constant-time-ish comparison delegated to bcrypt. */
  async verifyPassword(password: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(password, passwordHash);
  }
}
