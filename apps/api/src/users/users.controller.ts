import { Controller, Get, Query } from '@nestjs/common';
import type { PublicUserDto } from '@pigeon/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { UserSearchDto } from './dto/user-search.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async search(
    @Query() query: UserSearchDto,
    @CurrentUser() user: { id: string },
  ): Promise<PublicUserDto[]> {
    return this.users.search(query.search ?? '', user.id);
  }
}
