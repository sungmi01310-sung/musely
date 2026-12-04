import type { MemberRole } from './member-role.js';

/**
 * JWT 검증 후 request.user 에 담길 값 (STEP 07에서 JwtStrategy가 채움)
 * 회원 개인 데이터는 항상 이 값(토큰)으로 조회 — 요청 본문의 memberId/userId는 신뢰하지 않음
 */
export interface AuthenticatedMember {
  id: string;
  email: string;
  role: MemberRole;
}
