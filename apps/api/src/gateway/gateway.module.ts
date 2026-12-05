import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ChatsModule } from '../chats/chats.module';
import { MessagesModule } from '../messages/messages.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { ChatGateway } from './chat.gateway';

@Module({
  imports: [JwtModule.register({}), UsersModule, ChatsModule, MessagesModule, NotificationsModule],
  providers: [ChatGateway],
})
export class GatewayModule {}
