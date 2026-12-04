# musely-backend

NestJS 12 + Prisma 7 + MySQL 8.4 기반 musely API 서버. 설계는 `../docs/ARCHITECTURE.md`, DB는 `../docs/DATABASE_SCHEMA.md`, 엔드포인트는 `../docs/API_SPEC.md`를 참고하세요.

## 처음 실행

```bash
npm install               # Prisma Client도 자동 생성(postinstall)
npm run db:init           # 최초 1회: 포터블 MySQL 초기화 · musely DB/계정 · .env 작성
npm run db:start          # MySQL 시작 (PC를 켤 때마다)
npm run prisma:deploy     # Migration 적용 → 테이블 생성
npm run db:seed           # 개발용 샘플 데이터 (선택, 여러 번 실행해도 중복 없음)
npm run start:dev         # http://localhost:10000/api
```

- MySQL 8.4 ZIP을 `%USERPROFILE%\.musely\mysql`에 풀어 두어야 합니다(`db:init`이 경로를 안내).
- Health: `GET /api/health`(liveness) · `GET /api/health/ready`(MySQL · Prisma, 실패 시 503)
- Swagger: http://localhost:10000/api/docs
- Prisma Studio: `npm run prisma:studio` → http://localhost:5555

## 스크립트

| 명령 | 설명 |
|---|---|
| `npm run start:dev` | 개발 서버 (watch) |
| `npm run build` → `npm run start:prod` | 빌드 후 `dist/main.js` 실행 |
| `npm run lint` · `npm run typecheck` · `npm run format` | 코드 검사 · 포맷 |
| `npm test` | 단위 테스트 (DB 불필요) |
| `npm run test:e2e` | HTTP · DB 제약조건 테스트 (**로컬 MySQL 실행 필요**) |
| `npm run db:init` · `db:start` · `db:stop` · `db:status` | 로컬 MySQL 관리 |
| `npm run prisma:migrate -- --name <이름>` | 스키마 변경 → Migration 생성 · 적용 (개발) |
| `npm run prisma:deploy` | 기존 Migration만 적용 (운영 · CI) |
| `npm run prisma:status` · `prisma:validate` · `prisma:generate` | 상태 확인 · 검증 · Client 생성 |
| `npm run prisma:studio` | 데이터 브라우저 |
| `npm run db:seed` | 개발용 Seed (운영 환경에서는 거부) |

⚠️ `prisma migrate reset`처럼 데이터를 지우는 명령은 실행 전에 반드시 확인하세요.

## 환경 변수
`.env.example` 참고(`db:init`이 `DATABASE_URL` · `SHADOW_DATABASE_URL`을 채움). 시작 시 검증되며 잘못된 값이 있으면 서버가 시작되지 않습니다. `NODE_ENV=production`에서는 `JWT_ACCESS_SECRET` · `JWT_REFRESH_SECRET`(32자 이상)도 필수이고 Swagger는 기본 비공개입니다.

## 현재 상태 (STEP 07-1)
- 구현: 공통 설정(CORS · 검증 · 오류 응답 · Swagger), Health(liveness · readiness), MySQL · Prisma 연동, 스키마 · Migration · Seed, AI 클라이언트(Mock / HTTP)
- 명세 · 검증만: Auth · Members · Profiles · Products · Fragrances · Recommendations · Feedback → `501 Not Implemented`
- STEP 07-2: Redis · Passport/JWT · 도메인 CRUD
