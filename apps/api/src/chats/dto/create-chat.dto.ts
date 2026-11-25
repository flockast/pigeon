import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { VALIDATION } from '@pigeon/shared';

export class CreateChatDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @Matches(/^[a-z0-9_]+$/, { message: 'username: только a-z, 0-9 и подчёркивание' })
  @MinLength(VALIDATION.USERNAME_MIN)
  @MaxLength(VALIDATION.USERNAME_MAX)
  username!: string;
}
