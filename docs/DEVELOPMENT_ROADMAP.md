# 개발 로드맵

> ✅ 완료 · 🔄 진행 중 · ⏳ 예정. 각 STEP이 끝나면 결과를 정리하고 확인을 받은 뒤 다음 STEP으로 넘어간다.
> 프론트엔드 디자인은 확정이 아니며, 백엔드 작업과 병행해 계속 개선한다(`CLAUDE.md`).

| STEP | 내용 | 상태 |
|---|---|---|
| 01 | 디자인 시스템 · 메인 홈 | ✅ |
| 02 | 로그인 · 회원가입 UI (인증 API 미연결) | ✅ |
| 03 | 피부 · 향 취향 프로필 (임시 저장 + Mock 저장) | ✅ |
| 04 | AI 추천 진행 · 결과 화면 (Mock 어댑터) | ✅ |
| 05 | 추천 히스토리 · 마이페이지 | ✅ |
| 06 | NestJS 백엔드 기본 구축 · API 명세 · Swagger · Health | ✅ |
| 07-1 | MySQL 구축 · Prisma 연동 · 스키마 · Migration · Seed · readiness | ✅ |
| 07-2 | Redis · Passport/JWT 인증 · 회원가입/로그인 · 도메인 CRUD | ⏳ |
| 08 | 프론트엔드 ↔ 백엔드 연동 (Mock → 실제 API) | ⏳ |
| 09 | AI 서비스(ai-core) 연동 | ⏳ |
| 10 | 테스트 · Docker · AWS EC2 배포 | ⏳ |
| 상시 | 프론트엔드 디자인 · UX 고도화 | 🔄 |

## STEP 06 — 완료
- `backend/` NestJS 12 (ESM · TypeScript strict · ESLint · Prettier · Vitest), Config 검증, CORS, ValidationPipe, 공통 오류 응답, Swagger, Health
- 도메인 모듈 8개 + AI 모듈(엔드포인트 · DTO · 검증, 로직은 501), `AiClient` 추상화, ai-core mock 호출 확인

## STEP 07-1 — 완료
- 로컬 MySQL 8.4 LTS (포터블, 관리자 권한 불필요) — `npm run db:init / db:start / db:stop / db:status`
- `musely` · `musely_shadow` DB(utf8mb4), 최소 권한 앱 계정 `musely`
- Prisma 7.10 (`prisma.config.ts`, `prisma-client` 생성기 · ESM, `@prisma/adapter-mariadb`)
- 스키마 7개 테이블 · Enum · Unique · Index · FK(Restrict / SET NULL), 첫 Migration `init`
- `CoreModule → PrismaModule → PrismaService` (싱글턴, 연결 · 종료 정리, DB 장애 시에도 앱 기동)
- `GET /api/health/ready` (MySQL · Prisma 점검, 실패 시 503)
- Seed: 회원 2 · 프로필 1 · 샘플 화장품 10 · 샘플 향수 10 · 추천 Job 1 · 결과 1 · 피드백 1 (재실행 안전, 운영 거부)
- DTO를 DB 설계에 맞춤(성분 데이터 상태, `scentFamilies`, `isSample`)
- 문서: `DATABASE_SCHEMA.md` 신규, 나머지 갱신

## STEP 07-2 — 할 일
1. **Redis**: 로컬 Redis 준비(포터블/Memurai 또는 Docker 검토), `core/redis`(RedisService), readiness에 `checks.redis` 추가
2. **인증**: `@nestjs/passport` · `passport-jwt` · `passport-local` · `@nestjs/jwt` · bcrypt(설치됨)
   - 회원가입(이메일 중복 409) · 로그인(가입 여부 노출 없는 동일 응답 · 더미 해시 비교) · Refresh 회전(Redis) · 로그아웃
   - `JwtAuthGuard` · `RolesGuard`(`@Auth()` 메타데이터) · `@CurrentMember()` · `cookie-parser`
3. **도메인 구현(501 제거)**: Member · BeautyProfile · Product · Fragrance(관리자) · Feedback CRUD
   - 서비스 계층에서 JSON 필드 검증 · 기피 성분 정규화(프론트엔드 `ingredients.ts`와 같은 규칙)
   - API 소문자 track ↔ DB 대문자 ENUM 변환, `sentiment` ↔ `rating` 변환
4. **회원 탈퇴 정책 결정** (`DATABASE_SCHEMA.md` §8) 후 트랜잭션 구현
5. **추천 Job**: Job 저장 · AiClient 호출 · Lazy Relay Polling · 결과 저장(UNIQUE 충돌 시 기존 결과 재조회), 기피 성분 이중 검사
6. **보안**: 로그인 · 추천 요청 rate limit(429) 검토
7. **테스트**: 서비스 단위 테스트 + DB e2e (현재 `test/database.e2e-spec.ts` 확장)

## STEP 08 — 미리 정리한 연동 작업
- `docs/API_SPEC.md` §3 "프론트엔드 타입과의 차이" 정리 (+ 향수 `scentFamilies`, 성분 데이터 상태)
- 프론트엔드 데이터 로딩 · 상태를 훅으로 분리 (`ARCHITECTURE.md` §6 대상 컴포넌트)
- Access Token 메모리 보관 · 401 시 refresh 재시도 · 로그인 상태 UI
- Mock 어댑터는 개발용으로 남기고 환경 변수로 전환

## STEP 09 — AI 연동 전 협의
- `docs/AI_API_CONTRACT.md` §4의 협의 항목(17개)
