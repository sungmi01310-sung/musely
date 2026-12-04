import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthResponseDto } from './dto/health-response.dto.js';

/**
 * GET /api/health — 서버 프로세스가 살아 있는지 (liveness)
 * DB · Redis 연결 검사는 STEP 07에서 별도 readiness 체크로 추가합니다.
 * (이 API는 DB가 죽어도 200이어야 서버 재시작 판단이 정확해집니다)
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({
    summary: '서버 상태 확인',
    description: 'NestJS 서버 프로세스 실행 여부만 확인합니다.',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  check(): HealthResponseDto {
    return { status: 'ok', service: 'musely-backend' };
  }
}
