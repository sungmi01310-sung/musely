import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedMember } from '../types/authenticated-member.js';

/**
 * 인증된 회원 정보 꺼내기 — @CurrentMember() member: AuthenticatedMember
 * STEP 07의 JwtAuthGuard가 request.user를 채웁니다. 그 전에는 undefined.
 */
export const CurrentMember = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<Request & { user?: AuthenticatedMember }>()
      .user as AuthenticatedMember,
);
