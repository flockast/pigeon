import { IsString, IsUUID, Length } from 'class-validator';
import { VALIDATION } from '@pigeon/shared';

export class SendMessageDto {
  @IsUUID()
  chatId!: string;

  @IsString()
  @Length(1, VALIDATION.MESSAGE_MAX)
  body!: string;
}

export class ReadChatDto {
  @IsUUID()
  chatId!: string;

  @IsUUID()
  upToMessageId!: string;
}
