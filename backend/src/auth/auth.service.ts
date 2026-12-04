import { Injectable } from '@nestjs/common';
import { notImplemented } from '../common/exceptions/not-implemented.js';
import type { AuthResponseDto, LoginDto, SignupDto } from './dto/auth.dto.js';

/**
 * 인증 — STEP 07에서 Passport(Local · JWT) + bcrypt + Redis(Refresh Token)로 구현
 * 구현 시 주의: 없는 이메일과 틀린 비밀번호의 응답 시간 · 메시지를 같게 (가입 여부 노출 방지)
 */
@Injectable()
export class AuthService {
  signup(_dto: SignupDto): Promise<AuthResponseDto> {
    notImplemented('STEP 07', '회원가입');
  }

  login(_dto: LoginDto): Promise<AuthResponseDto> {
    notImplemented('STEP 07', '로그인');
  }

  refresh(_refreshToken: string | undefined): Promise<AuthResponseDto> {
    notImplemented('STEP 07', '토큰 재발급');
  }

  logout(_refreshToken: string | undefined): Promise<void> {
    notImplemented('STEP 07', '로그아웃');
  }
}
