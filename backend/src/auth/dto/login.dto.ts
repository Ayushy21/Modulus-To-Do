import { IsEmail, IsString, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @IsEmail({}, { message: 'Please enter a valid email address' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  email!: string;

  // Deliberately not re-validating the full password policy: an existing account
  // must still be able to log in if the policy is ever tightened.
  @IsString()
  @MinLength(1, { message: 'Password is required' })
  password!: string;
}
