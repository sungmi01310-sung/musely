import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  HealthResponseDto,
  ReadinessResponseDto,
} from './dto/health-response.dto.js';
import { HealthService } from './health.service.js';

const SERVICE = 'musely-backend';

/**
 * 상태 확인
 *  - GET /api/health        살아 있는가 (liveness) — DB와 무관하게 200. 재시작 판단용
 *  - GET /api/health/ready  요청을 처리할 준비가 됐는가 (readiness) — MySQL · Prisma 점검, 실패 시 503
 * (Redis 점검은 STEP 07-2에서 readiness에 추가)
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: '서버 상태 확인 (liveness)',
    description: 'NestJS 서버 프로세스 실행 여부만 확인합니다.',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  check(): HealthResponseDto {
    return { status: 'ok', service: SERVICE };
  }

  @Get('ready')
  @ApiOperation({
    summary: '준비 상태 확인 (readiness)',
    description:
      'MySQL 연결과 Prisma 동작을 확인합니다. 하나라도 실패하면 503. 오류 원인은 응답에 포함하지 않습니다.',
  })
  @ApiOkResponse({ type: ReadinessResponseDto })
  @ApiServiceUnavailableResponse({
    type: ReadinessResponseDto,
    description: 'DB 또는 Prisma 사용 불가',
  })
  async ready(
    @Res({ passthrough: true }) res: Response,
  ): Promise<ReadinessResponseDto> {
    const { ready, checks } = await this.healthService.readiness();
    res.status(ready ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    return { status: ready ? 'ok' : 'error', service: SERVICE, checks };
  }
}
