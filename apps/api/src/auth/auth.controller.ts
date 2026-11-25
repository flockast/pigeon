import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import type { AuthResponseDto, PublicUserDto } from '@pigeon/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { Public } from '../common/public.decorator';
import { AuthService } from './auth.service';
import { ttlToMs } from './auth.utils';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { REFRESH_COOKIE, RefreshToken } from './refresh-token.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const { refreshToken, ...result } = await this.auth.register(dto);
    this.setRefreshCookie(response, refreshToken);
    return result;
  }

  @Public()
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const { refreshToken, ...result } = await this.auth.login(dto);
    this.setRefreshCookie(response, refreshToken);
    return result;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Res({ passthrough: true }) response: Response,
    @RefreshToken() token: string | undefined,
  ): Promise<AuthResponseDto> {
    if (!token) throw new UnauthorizedException('Refresh-cookie отсутствует');
    const { refreshToken, ...result } = await this.auth.refresh(token);
    this.setRefreshCookie(response, refreshToken);
    return result;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Res({ passthrough: true }) response: Response,
    @RefreshToken() token: string | undefined,
  ): Promise<void> {
    await this.auth.logout(token);
    response.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  }

  @Get('me')
  me(@CurrentUser() user: { id: string; username: string }): PublicUserDto {
    return { id: user.id, username: user.username };
  }

  private setRefreshCookie(response: Response, token: string): void {
    response.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.get('NODE_ENV') === 'production',
      path: '/api/auth',
      maxAge: ttlToMs(this.config.get<string>('JWT_REFRESH_TTL') ?? '7d'),
    });
  }
}
