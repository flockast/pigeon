import { Body, Controller, Get, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { ChatSummaryDto, CreatedChatDto } from '@pigeon/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { ChatsService } from './chats.service';
import { CreateChatDto } from './dto/create-chat.dto';

@Controller('chats')
export class ChatsController {
  constructor(private readonly chats: ChatsService) {}

  @Get()
  list(@CurrentUser() user: { id: string }): Promise<ChatSummaryDto[]> {
    return this.chats.listForUser(user.id);
  }

  @Post()
  async create(
    @Body() dto: CreateChatDto,
    @CurrentUser() user: { id: string },
    @Res({ passthrough: true }) response: Response,
  ): Promise<CreatedChatDto> {
    const result = await this.chats.create(user.id, dto.username);
    response.status(result.created ? 201 : 200);
    return result.chat;
  }
}
