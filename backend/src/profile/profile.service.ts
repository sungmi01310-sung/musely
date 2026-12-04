import { Injectable } from '@nestjs/common';
import { notImplemented } from '../common/exceptions/not-implemented.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import type {
  BeautyProfileDto,
  BeautyProfileResponseDto,
} from './dto/beauty-profile.dto.js';

/**
 * 뷰티 프로필 — 회원당 1개 (STEP 07: Prisma BeautyProfile, 배열 필드는 MySQL JSON 컬럼)
 * 기피 성분은 프론트엔드와 같은 규칙으로 한 번 더 정규화(중복 · 동의어)해서 저장합니다.
 */
@Injectable()
export class ProfileService {
  create(
    _member: AuthenticatedMember,
    _dto: BeautyProfileDto,
  ): Promise<BeautyProfileResponseDto> {
    notImplemented('STEP 07', '뷰티 프로필 생성');
  }

  getMine(_member: AuthenticatedMember): Promise<BeautyProfileResponseDto> {
    notImplemented('STEP 07', '뷰티 프로필 조회');
  }

  replaceMine(
    _member: AuthenticatedMember,
    _dto: BeautyProfileDto,
  ): Promise<BeautyProfileResponseDto> {
    notImplemented('STEP 07', '뷰티 프로필 수정');
  }
}
