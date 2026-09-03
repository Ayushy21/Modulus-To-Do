import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument, Types } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    /**
     * Defence in depth: even if a controller accidentally returns a raw user
     * document, the password hash and Mongoose internals are stripped here.
     */
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
      return ret;
    },
  },
})
export class User {
  /**
   * Stored lower-cased and trimmed so that `John@Example.com` and
   * `john@example.com` cannot both register. The unique index enforces it at
   * the database level, which is what makes the duplicate check race-safe.
   */
  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email!: string;

  /** bcrypt hash — never the plain password, and never serialised to clients. */
  @Prop({ required: true, select: false })
  passwordHash!: string;

  @Prop({ trim: true })
  name?: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

/** Convenience shape used when a service returns a user without its hash. */
export interface SafeUser {
  id: string;
  email: string;
  name?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const toSafeUser = (user: UserDocument): SafeUser => ({
  id: (user._id as Types.ObjectId).toString(),
  email: user.email,
  name: user.name,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});
