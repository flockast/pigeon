import { Controller, Get, Param } from '@nestjs/common';
import type { MessageDto } from '@pigeon/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { MessagesService } from './messages.service';

@Controller('chats/:chatId/messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Get()
  list(
    @Param('chatId') chatId: string,
    @CurrentUser() user: { id: string },
  ): Promise<MessageDto[]> {
    return this.messages.list(chatId, user.id);
  }
}
