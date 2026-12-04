# musely-backend

NestJS 12 기반 musely API 서버. 설계는 `../docs/ARCHITECTURE.md`, 엔드포인트는 `../docs/API_SPEC.md`를 참고하세요.

## 실행

```bash
npm install
cp .env.example .env      # 개발 환경은 기본값으로도 실행됨
npm run start:dev         # http://localhost:10000/api (코드 변경 시 자동 재시작)
```

- Health: `GET http://localhost:10000/api/health`
- Swagger: http://localhost:10000/api/docs (JSON: `/api/docs-json`)

## 스크립트

| 명령 | 설명 |
|---|---|
| `npm run start:dev` | 개발 서버 (watch) |
| `npm run build` → `npm run start:prod` | 빌드 후 `dist/main.js` 실행 |
| `npm run lint` | ESLint (타입 정보 기반) |
| `npm run typecheck` | TypeScript 검사 |
| `npm run format` | Prettier |
| `npm test` | 단위 테스트 (Vitest, `src/**/*.spec.ts`) |
| `npm run test:e2e` | HTTP 테스트 (`test/*.e2e-spec.ts`, DB 불필요) |

## 환경 변수
`.env.example` 참고. 시작 시 검증되며 잘못된 값이 있으면 서버가 시작되지 않습니다. `NODE_ENV=production`에서는 `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`(32자 이상)이 필수이고 Swagger는 기본 비공개(`SWAGGER_ENABLED=true`로 공개)입니다.

## 현재 상태 (STEP 06)
- 구현: Health, 공통 설정(CORS · 검증 · 오류 응답 · Swagger), AI 클라이언트(Mock / HTTP)
- 명세 · 검증만: Auth · Members · Profiles · Products · Fragrances · Recommendations · Feedback → `501 Not Implemented`
- STEP 07: Prisma(MySQL) · Redis · Passport/JWT · 도메인 CRUD
