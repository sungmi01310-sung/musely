import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from '../config/env.validation.js';
import { PrismaModule } from './prisma/prisma.module.js';

/* ──────────────────────────────────────────────────────────────
   CoreModule — 앱 전체가 공유하는 인프라 (AppModule에서 한 번만 import)
   - ConfigModule: 환경 변수 로드 + 검증
   - PrismaModule: MySQL 연결(PrismaService)              ← STEP 07-1
   - STEP 07-2 추가 예정: core/redis(RedisService) · core/jwt(JwtModule)
   @Global이므로 도메인 모듈은 CoreModule을 다시 import하지 않고 바로 주입받습니다.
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
    PrismaModule,
  ],
  exports: [PrismaModule],
})
export class CoreModule {}
