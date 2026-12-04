import { ApiProperty } from '@nestjs/swagger';

/** 모든 오류 응답의 공통 형태 (Global Exception Filter가 생성) */
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Bad Request', description: 'HTTP 상태 이름' })
  error: string;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['email must be an email'],
    description: '사용자에게 보여줄 수 있는 메시지 (검증 오류는 배열)',
  })
  message: string | string[];

  @ApiProperty({
    example: 'VALIDATION_FAILED',
    required: false,
    description: '프론트엔드 분기용 코드',
  })
  code?: string;

  @ApiProperty({ example: '/api/auth/signup' })
  path: string;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  timestamp: string;
}
