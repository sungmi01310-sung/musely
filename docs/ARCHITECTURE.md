# musely 아키텍처

> 상태 표기: ✅ 구현 완료 · 🟡 구조만 있음(501 응답) · ⏳ 예정

## 1. 전체 구성

```text
[브라우저]
   │  Next.js (frontend/, :3000)
   │    - 화면 · 디자인 시스템 · 폼 검증 · 상태 관리
   │    - 현재는 Mock 어댑터(localStorage)로 동작 → STEP 08에서 실제 API로 교체
   ▼
[NestJS API] (backend/, :10000, /api)
   │    - 인증(JWT) · 회원 · 프로필 · 카탈로그 · 추천 Job · 피드백
   │    - MySQL(Prisma) · Redis ← STEP 07
   ▼
[AI 서비스 ai-core] (FastAPI · LangGraph · Vector DB · LLM — 나연 담당)
        - POST /jobs, GET /jobs/{jobId}
```

통신 방향은 항상 **Next.js → NestJS → FastAPI**. 브라우저는 AI 서비스를 직접 부르지 않는다(인증 · 기피 성분 검증 · 결과 저장을 NestJS가 책임).

## 2. 저장소 구조

```text
musely/
├── frontend/   Next.js 16 · React 19 · Tailwind v4        (STEP 01–05 ✅)
├── backend/    NestJS 12 · TypeScript · Vitest            (STEP 06 ✅ 기본 구조)
├── docs/       설계 문서
├── CLAUDE.md   개발 원칙
└── README.md
```

프론트엔드는 이미 `frontend/`에 분리되어 있어 이동하지 않았다. 백엔드는 형제 폴더 `backend/`로 추가했다. 두 프로젝트는 `package.json`이 따로이며 각각 설치 · 실행한다.

## 3. 백엔드 구조 (CoreModule 기반)

```text
backend/src/
├── main.ts              앱 생성 → setupApp → listen
├── app.setup.ts         전역 설정 (prefix · CORS · ValidationPipe · 예외 필터 · Swagger)
├── app.module.ts        CoreModule + 도메인 모듈
├── config/              환경 변수 검증 (class-validator)
├── core/                전역 인프라 — Config ✅ / prisma · redis · jwt ⏳ STEP 07
├── common/
│   ├── decorators/      @Auth(...roles) · @CurrentMember() · @ApiErrorResponses()
│   ├── filters/         AllExceptionsFilter (오류 응답 통일)
│   ├── exceptions/      notImplemented() → 501
│   ├── dto/             ErrorResponseDto · PaginationQueryDto
│   └── types/           MemberRole · AuthenticatedMember · 뷰티 코드값
├── health/              GET /api/health ✅
├── auth/  member/  profile/  product/  fragrance/  recommendation/  feedback/   🟡
└── ai/                  AiClient(추상) · MockAiClient · HttpAiClient · ai-job.mapper ✅
```

- **Controller**는 HTTP만 담당(파라미터 · 상태 코드 · 서비스 1회 호출), **Service**가 규칙을 담당한다. DTO는 요청 검증과 Swagger 문서를 겸한다.
- 아직 `guards/` · `interceptors/` 폴더는 만들지 않았다. JWT 가드 · 권한 가드는 STEP 07에서 `common/guards/`에 추가한다(빈 폴더 · 빈 파일을 만들지 않는 원칙).

### 요청 처리 순서

```text
요청 → CORS → (STEP 07: JwtAuthGuard → RolesGuard) → ValidationPipe(DTO 검증 · 변환)
     → Controller → Service → 응답
                     └ 예외 발생 시 → AllExceptionsFilter → { statusCode, error, message, code?, path, timestamp }
```

### 인증 설계 (STEP 07 구현)
- Access Token(JWT, 15분): 응답 본문으로 전달 → 프론트엔드가 메모리에 보관하고 `Authorization: Bearer`로 전송.
- Refresh Token(7일): **httpOnly · Secure · SameSite 쿠키**로만 전달, Redis에 저장해 회전(rotation) · 폐기.
- `@Auth()` 데코레이터가 붙은 API만 보호. `@Auth(MemberRole.Admin)`은 관리자 전용(제품 · 향수 등록 · 수정 · 삭제).
- 회원 개인 데이터는 경로/본문의 회원 ID를 받지 않고 `/members/me`, `/profiles/me`처럼 **토큰의 회원**으로만 조회.

## 4. AI 추천 흐름 — Lazy Relay Polling

```text
프론트엔드                NestJS                               FastAPI(ai-core)
POST /api/recommendations ─▶ 프로필 조회 · Job(PENDING) 저장
                            aiClient.createJob() ───────────▶ POST /jobs → 202 { jobId }
◀── 202 { jobId }           aiJobId 저장
(약 1초마다)
GET /api/recommendations/jobs/{jobId}
                         ─▶ DONE/FAILED면 저장값 반환
                            아니면 aiClient.getJob() 1회 ───▶ GET /jobs/{aiJobId}
                            상태 · 단계 변환(ai-job.mapper)
                            DONE이면 결과 검증 · 저장 → recommendationId
◀── { status, steps, recommendationId? }
GET /api/recommendations/{id} ─▶ 저장된 결과
```

- 메시지 큐 · 스케줄러 · WebSocket을 쓰지 않는다. **폴링 요청이 올 때만** AI에 상태를 물어본다(Lazy Relay).
- `AiClient`는 abstract class(DI 토큰). `AI_CLIENT=mock`이면 서버 내 시뮬레이션, `http`면 FastAPI 호출. RecommendationService는 구현을 모른다.
- AI 표기(`profile/search/conflict/commentary`, 소문자 상태)는 `ai-job.mapper.ts`에서 프론트엔드 표기(`PROFILE_ANALYSIS…`, 대문자)로 변환한다. AI 쪽 계약이 바뀌어도 이 파일만 고친다.
- **기피 성분은 어떤 경우에도 완화하지 않는다.** AI가 `relaxationLevel > 0`을 주더라도 NestJS가 결과 저장 전에 제품 DB 성분과 대조해 기피 성분이 든 후보를 제거한다(이중 검사, STEP 09).
- AI 오류 → HTTP: 연결 실패 503 · 시간 초과 504 · 이상 응답 502. AI 내부 오류 메시지는 로그에만 남긴다.

## 5. 데이터 모델 초안 (Prisma 스키마는 STEP 07)

| 모델 | 주요 필드 | 비고 |
|---|---|---|
| Member | id, email(unique), passwordHash, name?, role(USER/ADMIN), createdAt, updatedAt | 명칭 `Member`로 통일 |
| BeautyProfile | id, memberId(unique), skinType, concerns, avoidIngredients, currentActives, preferredScentFamilies, occasion?, createdAt, updatedAt | 회원당 1개 |
| Product | id, name, brand, category, ingredients, keyIngredients, description?, imageUrl?, createdAt, updatedAt | |
| Fragrance | id, name, brand, family, families, concentration?, topNotes, heartNotes, baseNotes, occasions, ingredients, description?, imageUrl? | |
| RecommendationJob | id, memberId, profileId, profileSnapshot, track, status, aiJobId?, recommendationId?, errorCode?, createdAt, finishedAt? | |
| Recommendation | id, jobId(unique), memberId, track, summary, items(cosmetics · fragrances), cautions, relaxationLevel, blockedBy, createdAt, deletedAt? | 히스토리 삭제는 soft delete |
| Feedback | id, recommendationId, memberId, sentiment(LIKE/DISLIKE), comment?, createdAt | 추천당 1개(갱신) |

### MySQL에서 배열 데이터를 어떻게 저장할까
MySQL은 PostgreSQL처럼 Prisma scalar list(`String[]`)를 지원하지 않는다. 필드별로 판단했다.

| 데이터 | 선택 | 이유 |
|---|---|---|
| 프로필의 concerns · avoidIngredients · currentActives · preferredScentFamilies | **JSON 컬럼** | 항상 프로필 단위로 통째로 읽고 쓰며, DB에서 "고민별 회원 검색"이 필요 없음 |
| profileSnapshot · 추천 items · cautions · blockedBy | **JSON 컬럼** | 추천 당시 값을 그대로 보존(이후 제품이 바뀌어도 히스토리 유지) |
| 향수 노트(top/heart/base) · families · occasions | **JSON 컬럼** | 카드 표시용, 검색 대상 아님 |
| 제품 · 향수 **성분** | **초안: JSON** → 성분 검색 · 통계가 필요해지면 `Ingredient` + `ProductIngredient` 조인 테이블로 전환 | 기피 성분 필터는 AI(Vector DB)와 NestJS 검증에서 메모리로 처리. 관리자 화면에서 "이 성분을 포함한 제품 찾기"가 필요해지면 관계형이 유리 |

JSON 컬럼은 Prisma에서 `Json` 타입이라 TypeScript 타입이 느슨해진다 → 저장 전에 DTO(class-validator)로 검증하고, 읽을 때 타입 가드를 거친다.

## 6. 프론트엔드 구조와 역할 분리

현재 구조는 역할이 이미 나뉘어 있어 전체 재구성은 하지 않는다. 요청된 구조와의 대응:

| 요청된 역할 | 현재 위치 |
|---|---|
| app/ (라우팅) | `src/app/` |
| components/ui · layout | `src/components/ui/`, `src/components/layout/` |
| components/features (기능 화면) | `src/components/{home,auth,profile,recommendation,history,settings}/` |
| features (도메인 로직) | `src/lib/profile/`, `src/lib/recommendation/` (규칙 · 매핑 · 폴링 훅) |
| services (API 호출) | `src/lib/api/` + `src/lib/recommendation/{adapter,http-adapter}.ts` |
| types | `src/types/` |
| stores (상태) | `ProfileFormProvider`(React Hook Form) · 훅 — 별도 전역 스토어는 아직 불필요 |
| styles (디자인 토큰) | `src/app/globals.css` `@theme` |
| hooks | 도메인 훅은 `lib/<domain>/use-*.ts` |

**개선 예정(STEP 08, 실제 API로 교체할 때):** 아래 컴포넌트는 서비스 계층을 통하긴 하지만 컴포넌트 안에서 직접 데이터를 불러오고 상태를 관리한다. 실제 API 연동 시 `use-*` 훅(예: `useHistory`, `useAccount`, `useRecommendationResult`)으로 옮겨 UI를 순수 표현 컴포넌트로 만든다.
`HistoryView` · `RecommendationResultView` · `RecommendationRunner` · `RecommendationFeedback` · `SettingsView` · `AccountInfoCard` · `AccountActions` · `PasswordChangeForm` · `NotificationSettings` · `LoginForm` · `SignupForm` · `ForgotPasswordDialog`

## 7. 환경 변수
`backend/.env.example` 참고. 서버 시작 시 `src/config/env.validation.ts`가 검증하며, 잘못되면 **어떤 변수가 문제인지(값은 출력하지 않음)** 알리고 시작하지 않는다. 운영(`NODE_ENV=production`)에서는 `DATABASE_URL` · `JWT_*_SECRET`(32자 이상)이 필수이고 Swagger는 기본 비공개다.
