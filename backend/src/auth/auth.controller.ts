import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErrorResponses } from '../common/decorators/api-error-responses.decorator.js';
import { AuthService } from './auth.service.js';
import { AuthResponseDto, LoginDto, SignupDto } from './dto/auth.dto.js';

export const REFRESH_COOKIE = 'musely_rt';

/** 쿠키 파서는 STEP 07에서 추가 — 지금은 Cookie 헤더에서 직접 읽음 */
function readRefreshCookie(req: Request): string | undefined {
  const hit = (req.headers.cookie ?? '')
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${REFRESH_COOKIE}=`));
  return hit
    ? decodeURIComponent(hit.slice(REFRESH_COOKIE.length + 1))
    : undefined;
}

@ApiTags('Auth')
@ApiErrorResponses(501)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @ApiOperation({
    summary: '회원가입',
    description: '가입과 동시에 로그인 처리 (Access Token + Refresh 쿠키).',
  })
  @ApiCreatedResponse({ type: AuthResponseDto })
  @ApiErrorResponses(400, 409, 429)
  signup(@Body() dto: SignupDto) {
    return this.authService.signup(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '로그인',
    description: '이메일 존재 여부와 관계없이 같은 401 메시지를 반환합니다.',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrorResponses(400, 401, 429)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOperation({
    summary: 'Access Token 재발급',
    description:
      'httpOnly Refresh 쿠키로 재발급하고 Refresh Token도 교체(rotation)합니다.',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrorResponses(401)
  refresh(@Req() req: Request) {
    return this.authService.refresh(readRefreshCookie(req));
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOperation({
    summary: '로그아웃',
    description: 'Refresh Token 폐기 + 쿠키 삭제.',
  })
  @ApiNoContentResponse({ description: '로그아웃 완료' })
  logout(@Req() req: Request) {
    return this.authService.logout(readRefreshCookie(req));
  }
}
