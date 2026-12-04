/* ──────────────────────────────────────────────────────────────
   Prisma 7 CLI 설정 (migrate · studio · db seed · generate 가 읽음)
   - Prisma 7은 .env를 자동으로 읽지 않으므로 여기서 직접 불러옵니다.
     (추가 라이브러리 없이 Node 내장 process.loadEnvFile 사용)
   - 앱 실행 시의 DB 연결은 src/core/prisma/prisma.service.ts 가 담당합니다.
   ────────────────────────────────────────────────────────────── */
import { defineConfig } from 'prisma/config';

try {
  process.loadEnvFile('.env');
} catch {
  // .env가 없으면(CI · 배포 환경) 이미 설정된 환경 변수를 사용
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // 개발용 테스트 데이터 — 운영 환경에서는 seed.ts가 스스로 실행을 거부함
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // prisma generate는 URL 없이도 동작하므로 필수로 강제하지 않음
    url: process.env.DATABASE_URL ?? '',
    // migrate dev가 변경 검증에 쓰는 임시 DB (musely 계정 권한 범위 안의 전용 DB)
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
