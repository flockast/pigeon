import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import type {
  AuthenticatedUser,
  PushPublicKeyDto,
} from '@pigeon/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { PushSubscribeDto, PushUnsubscribeDto } from './dto/push-subscription.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications/push')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('public-key')
  getPublicKey(): PushPublicKeyDto {
    return { publicKey: this.notifications.getPublicKey() };
  }

  @Post('subscribe')
  @HttpCode(HttpStatus.NO_CONTENT)
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PushSubscribeDto,
  ): Promise<void> {
    await this.notifications.subscribe(user.id, dto);
  }

  @Post('unsubscribe')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unsubscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PushUnsubscribeDto,
  ): Promise<void> {
    await this.notifications.unsubscribe(user.id, dto.endpoint);
  }
}
