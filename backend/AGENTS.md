# AGENTS.md — musely-backend

프로젝트 전체 원칙은 루트 `CLAUDE.md`, API 명세는 `docs/API_SPEC.md`를 먼저 읽는다.

## NestJS 12 (학습 데이터보다 새 버전)
- 문서 색인: https://docs.nestjs.com/llms.txt (챕터마다 `.md`). 공식 에이전트 스킬은 `.agents/skills/`(`npx @nestjs/skills add --agent all`로 갱신).
- **ESM 프로젝트**: 상대 경로 import는 `.js`로 끝난다(`./member.service.js`). `__dirname` 대신 `import.meta.dirname`.
- 테스트는 **Vitest**(`vi.fn()`). 단위 테스트는 코드 옆 `*.spec.ts`, e2e는 `test/*.e2e-spec.ts`.
- **주입받는 클래스를 `import type`으로 가져오지 않는다** — DI 메타데이터가 사라져 시작 시 실패. 반대로 데코레이터 시그니처의 순수 타입(express `Request` 등)은 `import type`.
- `@IsOptional()`은 `null`도 통과시킨다. "생략 가능, null 불가"는 `@ValidateIf((_, v) => v !== undefined)`.
- 생성이 아닌 POST(로그인 등)는 `@HttpCode(200)`.
- 설정값은 `process.env`가 아니라 `ConfigService`로 읽는다(검증 · 변환된 값).
- 로그인 구현 시 없는 이메일 / 틀린 비밀번호의 응답 시간 · 메시지를 같게(더미 해시 비교).
- 서버 종료는 PID 또는 포트로. `pkill -f nest` 금지.

## 이 프로젝트의 구조
- `src/main.ts` → `src/app.setup.ts`(prefix · CORS · ValidationPipe · 예외 필터 · Swagger, e2e도 같은 함수 사용)
- `src/core/` — 전역 인프라(Config, STEP 07: Prisma · Redis · JWT)
- `src/common/` — 데코레이터(`@Auth`, `@CurrentMember`, `@ApiErrorResponses`), 예외 필터, 타입
- 도메인: `auth` `member` `profile` `product` `fragrance` `recommendation` `feedback` `ai` `health` — Module · Controller(HTTP만) · Service(규칙) · dto/
- 구현 전 기능은 `notImplemented()`로 **501**을 반환한다(성공을 가장하지 않음).
- AI 서비스는 `AiClient`(abstract class) 뒤에 숨긴다. `AI_CLIENT=mock|http`로 교체.

## Prisma 7 (설정 방식을 Prisma 6와 섞지 않는다)
- CLI 설정은 `prisma.config.ts`(DB URL · shadow DB · seed). 스키마 `datasource`에는 URL을 쓰지 않는다.
- 생성기 `prisma-client`(ESM, `importFileExtension = "js"`) → `src/generated/prisma`(Git 제외, `npm install` 시 자동 생성). import는 `../generated/prisma/client.js`.
- 앱 연결은 드라이버 어댑터 `PrismaMariaDb`(MySQL). 커넥션 풀 크기는 어댑터 옵션. URL 파라미터(`connection_limit`)는 무시됨.
- `PrismaService`(core/prisma)만 사용 — `new PrismaClient()`를 서비스 안에서 만들지 않는다(seed 스크립트 제외).
- `migrate dev`는 generate · seed를 자동 실행하지 않는다. 스키마 변경 후 `npm run prisma:generate`.
- `migrate reset` 등 파괴적 명령은 Prisma가 AI 에이전트 실행을 막는다. **사용자 확인 없이 우회하지 않는다.**
- 오류 코드: P2002(Unique 위반), P2003(외래키 위반). 오류 메시지에는 접속 정보가 섞일 수 있어 코드만 로그.

## 명령
`npm run start:dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run test:e2e`(로컬 MySQL 필요)
`npm run db:init|db:start|db:stop|db:status` · `npm run prisma:migrate|prisma:deploy|prisma:status|prisma:generate|prisma:studio` · `npm run db:seed`

## 사용하지 않는 것
NestJS Observe(`@nestjs/observe`) · Mau 배포는 제거했다(외부 SaaS, 스택 외). 다시 추가하지 않는다.
