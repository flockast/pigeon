import { IsOptional, IsString, MaxLength } from 'class-validator';
import { VALIDATION } from '@pigeon/shared';

export class UserSearchDto {
  @IsOptional()
  @IsString()
  @MaxLength(VALIDATION.USERNAME_MAX)
  search?: string;
}
