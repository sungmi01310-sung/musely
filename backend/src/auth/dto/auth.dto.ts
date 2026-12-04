import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  Equals,
  IsEmail,
  IsString,
  Length,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  MemberResponseDto,
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
} from '../../member/dto/member.dto.js';

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

/** 회원가입 — 프론트엔드 SignupForm(이메일 · 비밀번호 · 약관 동의)과 동일 */
export class SignupDto {
  @ApiProperty({ example: 'hello@musely.app' })
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({
    example: 'musely-1234',
    minLength: PASSWORD_MIN,
    maxLength: PASSWORD_MAX,
  })
  @IsString()
  @MinLength(PASSWORD_MIN)
  @MaxLength(PASSWORD_MAX)
  password: string;

  @ApiPropertyOptional({
    example: '뮤즐리',
    maxLength: NAME_MAX,
    description: '선택 — 생략 가능 (null 불가)',
  })
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @Length(1, NAME_MAX)
  name?: string;

  @ApiProperty({ example: true, description: '서비스 이용약관 동의 (필수)' })
  @Equals(true, { message: 'agreeTerms must be true' })
  agreeTerms: boolean;

  @ApiProperty({ example: true, description: '개인정보 처리방침 동의 (필수)' })
  @Equals(true, { message: 'agreePrivacy must be true' })
  agreePrivacy: boolean;
}

export class LoginDto {
  @ApiProperty({ example: 'hello@musely.app' })
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'musely-1234' })
  @IsString()
  @MinLength(1)
  @MaxLength(PASSWORD_MAX)
  password: string;
}

/**
 * 로그인 · 회원가입 · 토큰 재발급 응답
 * - Access Token: 응답 본문 (프론트엔드 메모리에 보관, Authorization: Bearer)
 * - Refresh Token: httpOnly · Secure · SameSite 쿠키로만 전달 (JS에서 읽을 수 없음)
 */
export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: 'Bearer';

  @ApiProperty({ example: 900, description: 'Access Token 만료까지 남은 초' })
  expiresIn: number;

  @ApiProperty({ type: MemberResponseDto })
  member: MemberResponseDto;
}
