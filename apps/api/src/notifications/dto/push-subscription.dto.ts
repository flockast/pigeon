import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, IsUrl, ValidateNested } from 'class-validator';
import type { PushSubscribePayload, PushUnsubscribePayload } from '@pigeon/shared';

export class PushKeysDto {
  @IsString()
  @IsNotEmpty()
  p256dh!: string;

  @IsString()
  @IsNotEmpty()
  auth!: string;
}

export class PushSubscribeDto implements PushSubscribePayload {
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['https'] })
  endpoint!: string;

  @ValidateNested()
  @Type(() => PushKeysDto)
  keys!: PushKeysDto;
}

export class PushUnsubscribeDto implements PushUnsubscribePayload {
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['https'] })
  endpoint!: string;
}
