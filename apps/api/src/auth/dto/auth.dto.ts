import { Transform } from 'class-transformer';
import {
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { VALIDATION } from '@pigeon/shared';

const normalizeUsername = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @Transform(normalizeUsername)
  @IsString()
  @Matches(/^[a-z0-9_]+$/, { message: 'username: только a-z, 0-9 и подчёркивание' })
  @MinLength(VALIDATION.USERNAME_MIN)
  @MaxLength(VALIDATION.USERNAME_MAX)
  username!: string;

  @IsString()
  @MinLength(VALIDATION.PASSWORD_MIN)
  @MaxLength(VALIDATION.PASSWORD_MAX)
  password!: string;
}

export class LoginDto {
  @Transform(normalizeUsername)
  @IsString()
  username!: string;

  @IsString()
  password!: string;
}
