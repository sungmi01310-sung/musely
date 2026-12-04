import { Injectable, Logger } from '@nestjs/common';
import {
  describeDbError,
  PrismaService,
} from '../core/prisma/prisma.service.js';

export type CheckState = 'up' | 'down';

export interface ReadinessResult {
  ready: boolean;
  checks: { server: CheckState; database: CheckState; prisma: CheckState };
}

/**
 * 준비 상태 점검 (readiness)
 *  - database: MySQL에 연결해 SELECT 1이 되는지
 *  - prisma:   Prisma 모델 쿼리가 되는지 (= Migration이 적용돼 테이블이 있고, 생성된 클라이언트와 스키마가 맞는지)
 * 오류 원인 · 접속 정보는 응답에 담지 않고 로그에 코드만 남김
 */
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async readiness(): Promise<ReadinessResult> {
    const database: CheckState = (await this.prisma.isHealthy())
      ? 'up'
      : 'down';
    let prisma: CheckState = 'down';
    if (database === 'up') {
      try {
        await this.prisma.member.count();
        prisma = 'up';
      } catch (error) {
        this.logger.warn(
          `Prisma 모델 쿼리 실패 (${describeDbError(error)}) — migration 적용 여부를 확인하세요`,
        );
      }
    }
    return {
      ready: database === 'up' && prisma === 'up',
      checks: { server: 'up', database, prisma },
    };
  }
}
