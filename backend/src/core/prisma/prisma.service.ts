import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../../generated/prisma/client.js';
import type { EnvironmentVariables } from '../../config/env.validation.js';

/** 커넥션 풀 크기 — Prisma 7에서는 URL 파라미터가 아니라 어댑터 옵션으로 설정 */
const CONNECTION_LIMIT = 10;
const CONNECT_TIMEOUT_MS = 5_000;
const HEALTH_TIMEOUT_MS = 2_000;

/**
 * PrismaService — 앱 전체가 공유하는 하나의 PrismaClient
 *
 * - Nest가 싱글턴으로 1번만 만든다 → 커넥션 풀 1개를 모든 요청이 재사용
 *   (요청마다 new PrismaClient()를 하면 연결이 계속 늘어나 DB가 거부함)
 * - Prisma 7은 드라이버 어댑터로 DB에 연결한다. MySQL은 MariaDB 드라이버(@prisma/adapter-mariadb)
 * - 시작 시 연결을 시도하되, 실패해도 앱은 뜬다 → /api/health/ready 가 503으로 알려줌
 *   (DB가 잠깐 내려가도 프로세스를 죽이지 않고, 복구되면 다음 쿼리에서 다시 연결)
 * - 종료 시 연결을 정리한다 (main.ts의 enableShutdownHooks)
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const url = new URL(config.get('DATABASE_URL', { infer: true }));
    super({
      adapter: new PrismaMariaDb({
        host: url.hostname,
        port: Number(url.port || 3306),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: url.pathname.replace(/^\//, ''),
        connectionLimit: CONNECTION_LIMIT,
        connectTimeout: CONNECT_TIMEOUT_MS,
        // MySQL 8 기본 인증(caching_sha2_password)을 TLS 없이 쓰는 로컬 개발용.
        // 운영에서는 TLS 연결로 바꾸고 이 옵션은 끈다 (docs/DATABASE_SCHEMA.md).
        allowPublicKeyRetrieval:
          url.hostname === '127.0.0.1' || url.hostname === 'localhost',
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      await this.$queryRaw`SELECT 1`;
      this.logger.log('MySQL 연결 완료');
    } catch (error) {
      // 연결 문자열 · 비밀번호는 로그에 남기지 않고 오류 코드만
      this.logger.error(
        `MySQL에 연결하지 못했어요 (${describeDbError(error)}). /api/health/ready 가 503을 반환합니다.`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /** readiness 체크용 — Prisma로 실제 쿼리가 되는지 (제한 시간 안에) */
  async isHealthy(): Promise<boolean> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('timeout')),
            HEALTH_TIMEOUT_MS,
          );
        }),
      ]);
      return true;
    } catch (error) {
      this.logger.warn(`DB health check 실패 (${describeDbError(error)})`);
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
}

/** 오류에서 코드만 추출 (메시지에 접속 정보가 섞일 수 있어 그대로 쓰지 않음) */
export function describeDbError(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const e = error as {
      code?: unknown;
      name?: unknown;
      cause?: { code?: unknown };
    };
    const code = e.code ?? e.cause?.code;
    if (typeof code === 'string') return code;
    if (typeof e.name === 'string') return e.name;
  }
  return 'UNKNOWN';
}
