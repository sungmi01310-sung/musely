import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  Matches,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

/* ──────────────────────────────────────────────────────────────
   환경 변수 검증 — 서버 시작 시 1회 실행 (ConfigModule.forRoot({ validate }))
   - 잘못된 값이 있으면 앱이 "시작하지 않고" 어떤 변수가 문제인지 알려줍니다.
   - 반환한 객체만 ConfigService로 제공되므로, 숫자/불리언은 여기서 변환합니다.
   - 실제 값(비밀번호 · 키)은 코드가 아니라 .env 또는 배포 환경에만 둡니다.
   ────────────────────────────────────────────────────────────── */

export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export enum AiClientKind {
  /** 서버 안에서 시뮬레이션 — AI 서버 없이 개발 */
  Mock = 'mock',
  /** 나연님의 FastAPI(ai-core)로 HTTP 호출 */
  Http = 'http',
}

const toBoolean = ({ value }: { value: unknown }) =>
  value === undefined || value === ''
    ? undefined
    : value === true || value === 'true' || value === '1';

const isProduction = (o: EnvironmentVariables) =>
  o.NODE_ENV === NodeEnv.Production;

export class EnvironmentVariables {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 10000;

  /** CORS 허용 출처 — 쉼표로 여러 개 (예: http://localhost:3000,https://musely.app) */
  @IsString()
  FRONTEND_URL = 'http://localhost:3000';

  /** Swagger(/api/docs) 공개 여부 — 미지정 시 운영 환경에서만 비공개 */
  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean()
  SWAGGER_ENABLED?: boolean;

  /* ── MySQL (STEP 07-1부터 필수) ── */

  /** mysql://USER:PASSWORD@HOST:PORT/DATABASE — npm run db:init 이 로컬 값을 .env에 작성 */
  @IsString()
  @Matches(/^mysql:\/\/[^/]+\/[^/?]+/, {
    message:
      'DATABASE_URL must look like mysql://USER:PASSWORD@HOST:PORT/DATABASE',
  })
  DATABASE_URL: string;

  /* ── STEP 07-2에서 사용 (지금은 운영 환경에서만 필수) ── */

  @IsString()
  REDIS_HOST = 'localhost';

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  REDIS_PORT = 6379;

  /** HS256 서명 키 — 32자 이상 (짧은 키는 무차별 대입에 취약) */
  @ValidateIf(
    (o: EnvironmentVariables) =>
      isProduction(o) || o.JWT_ACCESS_SECRET !== undefined,
  )
  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET?: string;

  @ValidateIf(
    (o: EnvironmentVariables) =>
      isProduction(o) || o.JWT_REFRESH_SECRET !== undefined,
  )
  @IsString()
  @MinLength(32)
  JWT_REFRESH_SECRET?: string;

  @IsString()
  JWT_ACCESS_EXPIRES_IN = '15m';

  @IsString()
  JWT_REFRESH_EXPIRES_IN = '7d';

  /* ── AI 서비스 (FastAPI · 나연님 담당) ── */

  @IsEnum(AiClientKind)
  AI_CLIENT: AiClientKind = AiClientKind.Mock;

  /** AI_CLIENT=http 일 때 필수 */
  @ValidateIf(
    (o: EnvironmentVariables) =>
      o.AI_CLIENT === AiClientKind.Http || o.AI_SERVICE_URL !== undefined,
  )
  @IsUrl({ require_tld: false, require_protocol: true })
  AI_SERVICE_URL?: string;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(500)
  @Max(60_000)
  AI_SERVICE_TIMEOUT_MS = 5000;
}

/** ConfigModule의 validate 옵션 — 실패 시 예외로 앱 시작을 멈춤 */
export function validateEnv(
  raw: Record<string, unknown>,
): EnvironmentVariables {
  // 빈 문자열(예: "DATABASE_URL=")은 "설정 안 함"으로 취급
  const cleaned = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => v !== ''),
  );
  const env = plainToInstance(EnvironmentVariables, cleaned, {
    exposeDefaultValues: true,
  });
  const errors = validateSync(env, {
    skipMissingProperties: false,
    whitelist: false,
  });
  if (errors.length > 0) {
    const detail = errors
      .map(
        (e) =>
          `  - ${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`,
      )
      .join('\n');
    // 값 자체는 출력하지 않음 (비밀 값 노출 방지)
    throw new Error(`환경 변수 설정이 올바르지 않습니다.\n${detail}`);
  }
  return env;
}

/** Swagger 공개 여부 최종 판단 */
export function isSwaggerEnabled(
  env: Pick<EnvironmentVariables, 'NODE_ENV' | 'SWAGGER_ENABLED'>,
): boolean {
  return env.SWAGGER_ENABLED ?? env.NODE_ENV !== NodeEnv.Production;
}

/** FRONTEND_URL → CORS 허용 목록 */
export function corsOrigins(frontendUrl: string): string[] {
  return frontendUrl
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
}
