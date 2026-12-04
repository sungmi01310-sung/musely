import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../dto/error-response.dto.js';

const DESCRIPTIONS: Record<number, string> = {
  400: '요청 값 검증 실패',
  401: '인증 필요 (Access Token 없음 · 만료)',
  403: '권한 없음',
  404: '대상을 찾을 수 없음',
  409: '중복 (예: 이미 가입된 이메일)',
  429: '요청이 너무 많음',
  501: '아직 구현되지 않음 (개발 단계 표시)',
  502: 'AI 서비스 응답 오류',
  503: 'AI 서비스 · 의존 서비스 사용 불가',
  504: 'AI 서비스 응답 시간 초과',
};

/** Swagger에 공통 오류 응답(ErrorResponseDto)을 한 번에 등록 */
export function ApiErrorResponses(...statuses: number[]) {
  return applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: DESCRIPTIONS[status] ?? '오류',
        type: ErrorResponseDto,
      }),
    ),
  );
}
