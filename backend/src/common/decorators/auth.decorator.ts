import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { MemberRole } from '../types/member-role.js';
import { ApiErrorResponses } from './api-error-responses.decorator.js';

export const ROLES_KEY = 'roles';
export const BEARER_AUTH_NAME = 'access-token';

/**
 * 로그인이 필요한 API 표시 (+ 선택적으로 필요한 권한)
 *   @Auth()                  → 로그인 회원
 *   @Auth(MemberRole.Admin)  → 관리자만
 *
 * 지금(STEP 06)은 Swagger 문서 · 메타데이터만 붙습니다.
 * STEP 07에서 JwtAuthGuard · RolesGuard가 이 메타데이터(ROLES_KEY)를 읽어 실제로 막습니다.
 */
export function Auth(...roles: MemberRole[]) {
  return applyDecorators(
    SetMetadata(ROLES_KEY, roles),
    ApiBearerAuth(BEARER_AUTH_NAME),
    ApiErrorResponses(401, ...(roles.length ? [403] : [])),
  );
}
