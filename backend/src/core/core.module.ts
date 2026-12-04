import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from '../config/env.validation.js';

/* ──────────────────────────────────────────────────────────────
   CoreModule — 앱 전체가 공유하는 인프라 (한 번만 import)
   - 지금(STEP 06): 환경 변수(ConfigModule) + 검증
   - STEP 07 추가 예정: core/prisma(PrismaService) · core/redis(RedisService)
                         · core/jwt(JwtModule 설정) — 여기서 export
   도메인 모듈은 CoreModule을 다시 import하지 않고 바로 주입받습니다(@Global).
   ────────────────────────────────────────────────────────────── */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      // 앞의 파일이 우선 (.env.local은 개인 설정용)
      envFilePath: ['.env.local', '.env'],
      validate: validateEnv,
    }),
  ],
})
export class CoreModule {}
