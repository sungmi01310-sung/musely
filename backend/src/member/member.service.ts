import { Injectable } from '@nestjs/common';
import { notImplemented } from '../common/exceptions/not-implemented.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import type {
  ChangePasswordDto,
  MemberResponseDto,
  UpdateMemberDto,
} from './dto/member.dto.js';

/** 회원 — STEP 07에서 Prisma(Member 테이블) + bcrypt로 구현 */
@Injectable()
export class MemberService {
  getMe(_member: AuthenticatedMember): Promise<MemberResponseDto> {
    notImplemented('STEP 07', '내 정보 조회');
  }

  updateMe(
    _member: AuthenticatedMember,
    _dto: UpdateMemberDto,
  ): Promise<MemberResponseDto> {
    notImplemented('STEP 07', '내 정보 수정');
  }

  changePassword(
    _member: AuthenticatedMember,
    _dto: ChangePasswordDto,
  ): Promise<void> {
    notImplemented('STEP 07', '비밀번호 변경');
  }

  deleteMe(_member: AuthenticatedMember): Promise<void> {
    notImplemented('STEP 07', '회원 탈퇴');
  }
}
