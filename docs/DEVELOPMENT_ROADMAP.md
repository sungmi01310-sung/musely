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
| 07 | MySQL · Prisma · Redis · JWT 인증 · 도메인 CRUD | ⏳ |
| 08 | 프론트엔드 ↔ 백엔드 연동 (Mock → 실제 API) | ⏳ |
| 09 | AI 서비스(ai-core) 연동 | ⏳ |
| 10 | 테스트 · Docker · AWS EC2 배포 | ⏳ |
| 상시 | 프론트엔드 디자인 · UX 고도화 | 🔄 |

## STEP 06 — 완료된 것
- `backend/` NestJS 12 프로젝트 (ESM · TypeScript strict · ESLint · Prettier · Vitest)
- ConfigModule + 환경 변수 검증(운영 환경 필수값 · JWT 키 길이 · AI 설정)
- 전역 `/api` prefix · CORS(프론트엔드 출처만, 쿠키 허용) · ValidationPipe(whitelist · forbidNonWhitelisted · transform)
- 공통 오류 응답(AllExceptionsFilter, 민감 정보 비노출)
- Swagger `/api/docs` (도메인별 태그 · DTO · 예시 · 상태 코드 · Bearer 인증, 운영 환경 비공개 기본)
- `GET /api/health` 구현
- 도메인 모듈 8개 + AI 모듈: 엔드포인트 · DTO · 검증까지, 비즈니스 로직은 501
- `AiClient` 추상화(Mock / HTTP), ai-core 응답 변환기, ai-core mock 서버 실제 호출 확인
- 문서: ARCHITECTURE · API_SPEC · AI_API_CONTRACT · 이 로드맵, 루트 `CLAUDE.md`

## STEP 07 — 할 일
1. **로컬 인프라**: MySQL 8 · Redis 7 준비 (Docker Desktop 설치 후 `docker compose`, 또는 로컬 설치). ※ 현재 PC에 Docker가 설치되어 있지 않음
2. **Prisma**: `prisma` · `@prisma/client` 설치, `schema.prisma`(MySQL, `ARCHITECTURE.md` §5 모델 · JSON 컬럼), 첫 migration, seed(샘플 제품 · 향수 — 프론트 Mock 카탈로그 기반, "샘플" 표시)
3. **CoreModule 확장**: `core/prisma`(PrismaService, 종료 훅) · `core/redis`(RedisService) · `core/jwt`(JwtModule 설정)
4. **인증**: `@nestjs/passport` · `passport-jwt` · `passport-local` · `@nestjs/jwt` · `bcrypt`
   - 회원가입(이메일 중복 409) · 로그인(가입 여부 노출 없는 동일 응답) · Refresh 회전(Redis) · 로그아웃
   - `JwtAuthGuard` · `RolesGuard`(`@Auth()` 메타데이터 사용) · `@CurrentMember()` 동작
   - 쿠키 파싱(`cookie-parser`) · Refresh 쿠키 옵션
5. **도메인 구현**: Member · BeautyProfile · Product · Fragrance · Feedback CRUD, 501 제거
6. **추천 Job**: Job 저장 · AiClient 호출 · Lazy Relay Polling · 결과 저장(기피 성분 이중 검사)
7. **Health 확장**: DB · Redis readiness 체크
8. **보안**: 로그인 · 추천 요청 rate limit(429) 검토, 운영 로그 형식
9. **테스트**: 서비스 단위 테스트 + 테스트 DB e2e

## STEP 08 — 미리 정리한 연동 작업
- `docs/API_SPEC.md` §3 "프론트엔드 타입과의 차이" 11개 항목 정리
- 프론트엔드에서 데이터 로딩 · 상태를 훅으로 분리 (`ARCHITECTURE.md` §6 대상 컴포넌트)
- Access Token 메모리 보관 · 401 시 refresh 재시도 · 로그인 상태 UI
- Mock 어댑터는 개발용으로 남기고 환경 변수로 전환

## STEP 09 — AI 연동 전 협의
- `docs/AI_API_CONTRACT.md` §4의 12개 협의 항목
