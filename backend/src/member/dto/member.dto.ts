import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  Length,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { MemberRole } from '../../common/types/member-role.js';

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;
export const NAME_MAX = 20;

/** 회원 정보 응답 — 비밀번호 해시는 절대 포함하지 않음 */
export class MemberResponseDto {
  @ApiProperty({ example: 'mbr_01JD7K2Q8R' })
  id: string;

  @ApiProperty({ example: 'hello@musely.app' })
  email: string;

  @ApiProperty({ example: '뮤즐리', nullable: true, type: String })
  name: string | null;

  @ApiProperty({ enum: MemberRole, example: MemberRole.User })
  role: MemberRole;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  updatedAt: string;
}

/** PATCH /members/me — 이름(닉네임)만 수정 가능, null이면 이름 삭제 */
export class UpdateMemberDto {
  @ApiProperty({
    example: '뮤즐리',
    nullable: true,
    type: String,
    maxLength: NAME_MAX,
  })
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @Length(1, NAME_MAX)
  name: string | null;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'current-password' })
  @IsString()
  @MinLength(1)
  currentPassword: string;

  @ApiProperty({
    example: 'new-password-123',
    minLength: PASSWORD_MIN,
    maxLength: PASSWORD_MAX,
  })
  @IsString()
  @MinLength(PASSWORD_MIN)
  @MaxLength(PASSWORD_MAX)
  newPassword: string;
}
