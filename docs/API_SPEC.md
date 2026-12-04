# musely REST API 명세 (초안 v0.1)

- Base URL: `http://localhost:10000/api` (운영: 배포 후 확정)
- 문서: **Swagger UI `/api/docs`**, OpenAPI JSON `/api/docs-json` (운영 환경에서는 `SWAGGER_ENABLED=true`일 때만)
- 형식: JSON, 날짜는 ISO 8601 문자열, ID는 문자열
- 상태: ✅ 구현 · 🟡 엔드포인트 · DTO · 검증만 있음 → **501 Not Implemented** 응답 · ⏳ 미정

> 🟡 API는 요청 검증(400)까지 실제로 동작하고, 통과하면 `501 { code: "NOT_IMPLEMENTED" }`를 돌려준다. DB가 필요한 기능을 성공한 것처럼 응답하지 않기 위해서다. STEP 07부터 차례로 구현한다.

## 1. 공통

### 인증
| 구분 | 방식 |
|---|---|
| Access Token | 응답 본문 `accessToken` → 요청 헤더 `Authorization: Bearer <token>` (15분) |
| Refresh Token | `musely_rt` httpOnly · Secure · SameSite 쿠키 (7일, Redis 저장 · 회전) |
| 권한 | `USER`(기본) · `ADMIN` — 제품 · 향수 등록 · 수정 · 삭제는 ADMIN |

회원 개인 데이터(`/members/me`, `/profiles/me`, 추천, 피드백)는 **토큰의 회원으로만** 처리한다. 요청 본문 · 경로의 `userId`/`memberId`는 받지 않는다.

### 오류 응답 (모든 오류 공통)
```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["email must be an email", "agreeTerms must be true"],
  "code": "VALIDATION_FAILED",
  "path": "/api/auth/signup",
  "timestamp": "2026-12-04T09:00:00.000Z"
}
```
- `message`: 문자열 또는 문자열 배열(검증 오류). 화면 문구는 프론트엔드가 `code`/상태 코드로 결정한다.
- `code`(선택): `VALIDATION_FAILED` · `NOT_IMPLEMENTED` · `PROFILE_REQUIRED` · `EMAIL_TAKEN` · `INVALID_CREDENTIALS` · `AI_UNAVAILABLE` · `AI_TIMEOUT` · `AI_BAD_RESPONSE` …
- 500 오류는 일반 문구만 반환하고 원인은 서버 로그에만 남긴다. 스택 · 쿼리스트링 · 비밀 값은 응답에 포함되지 않는다.

### 상태 코드
| 코드 | 사용 |
|---|---|
| 200 OK | 조회 · 수정 · 로그인 · 토큰 재발급 |
| 201 Created | 회원가입, 프로필 · 제품 · 향수 · 피드백 생성 |
| 202 Accepted | 추천 요청(비동기 Job 생성) |
| 204 No Content | 로그아웃 · 비밀번호 변경 · 탈퇴 · 삭제 |
| 400 Bad Request | DTO 검증 실패, 정의되지 않은 필드, 프로필 없이 추천 요청(`PROFILE_REQUIRED`) |
| 401 Unauthorized | 토큰 없음 · 만료, 로그인 실패(이메일 존재 여부와 무관하게 같은 메시지) |
| 403 Forbidden | 권한 부족(관리자 API) |
| 404 Not Found | 없거나 **내 것이 아닌** 리소스(존재 여부 노출 방지를 위해 403 대신 404) |
| 409 Conflict | 이미 가입된 이메일, 이미 있는 프로필 |
| 429 Too Many Requests | 로그인 · 추천 요청 과다 (STEP 07+ `@nestjs/throttler` 검토) |
| 500 Internal Server Error | 예상하지 못한 오류 |
| 501 Not Implemented | 아직 구현 전(개발 단계 표시) |
| 502 Bad Gateway | AI 서비스가 오류 · 이상한 응답 |
| 503 Service Unavailable | AI 서비스 연결 불가 |
| 504 Gateway Timeout | AI 서비스 응답 시간 초과(`AI_SERVICE_TIMEOUT_MS`) |

### 목록 조회
`?page=1&limit=20` (limit 최대 50) → `{ items, total, page, limit }`

## 2. 엔드포인트

### Health
| 메서드 | 경로 | 인증 | 응답 | 상태 |
|---|---|---|---|---|
| GET | `/health` | - | 200 `{ "status": "ok", "service": "musely-backend" }` | ✅ |
| GET | `/health/ready` | - | 200 / **503** `{ "status": "ok" \| "error", "service", "checks": { "server", "database", "prisma" } }` | ✅ STEP 07-1 |

- `/health`(liveness): 프로세스 생존만 확인 — DB가 내려가도 200(불필요한 재시작 방지).
- `/health/ready`(readiness): `database` = MySQL `SELECT 1`, `prisma` = Prisma 모델 쿼리(Migration 적용 · 클라이언트 정상). 하나라도 `down`이면 **503**. 연결 문자열 · 오류 원인은 응답에 넣지 않는다. Redis 점검은 STEP 07-2에서 `checks.redis`로 추가.

### Auth
| 메서드 | 경로 | 인증 | 요청 | 응답 | 상태 |
|---|---|---|---|---|---|
| POST | `/auth/signup` | - | `SignupDto` | 201 `AuthResponse` + Refresh 쿠키 · 400 · 409 | 🟡 |
| POST | `/auth/login` | - | `LoginDto` | 200 `AuthResponse` + Refresh 쿠키 · 400 · 401 | 🟡 |
| POST | `/auth/refresh` | 쿠키 | - | 200 `AuthResponse`(Refresh 회전) · 401 | 🟡 |
| POST | `/auth/logout` | 쿠키 | - | 204 (Refresh 폐기 · 쿠키 삭제) | 🟡 |

```jsonc
// SignupDto
{ "email": "hello@musely.app", "password": "musely-1234", "name": "뮤즐리", "agreeTerms": true, "agreePrivacy": true }
// email: 이메일 형식 · 소문자 정규화, password: 8~64자, name: 선택 1~20자(null 불가), 약관 2개 true 필수

// LoginDto
{ "email": "hello@musely.app", "password": "musely-1234" }

// AuthResponse
{ "accessToken": "eyJ...", "tokenType": "Bearer", "expiresIn": 900, "member": { /* Member */ } }
```

### Members (내 계정)
| 메서드 | 경로 | 인증 | 요청 | 응답 | 상태 |
|---|---|---|---|---|---|
| GET | `/members/me` | ✅ | - | 200 `Member` | 🟡 |
| PATCH | `/members/me` | ✅ | `{ "name": "뮤즐리" \| null }` | 200 `Member` | 🟡 |
| PATCH | `/members/me/password` | ✅ | `{ "currentPassword", "newPassword" }` | 204 · 400 · 401 | 🟡 |
| DELETE | `/members/me` | ✅ | - | 204 (프로필 · 추천 · 피드백 함께 삭제) | 🟡 |

```jsonc
// Member — 비밀번호 해시는 절대 포함하지 않음. email은 읽기 전용
{ "id": "mbr_...", "email": "hello@musely.app", "name": "뮤즐리", "role": "USER", "createdAt": "...", "updatedAt": "..." }
```

### Profiles (뷰티 프로필, 회원당 1개)
| 메서드 | 경로 | 인증 | 요청 | 응답 | 상태 |
|---|---|---|---|---|---|
| POST | `/profiles` | ✅ | `BeautyProfile` | 201 · 400 · 409(이미 있음) | 🟡 |
| GET | `/profiles/me` | ✅ | - | 200 · 404(없음) | 🟡 |
| PUT | `/profiles/me` | ✅ | `BeautyProfile`(전체 교체) | 200 · 400 · 404 | 🟡 |

```jsonc
// BeautyProfile — frontend/src/types/beauty-profile.ts 와 동일
{
  "skinType": "combination",                 // dry | oily | combination | sensitive (필수)
  "concerns": ["acne", "redness"],            // acne pores flaking redness wrinkles pigmentation blackheads dryness
  "avoidIngredients": ["alcohol", "실리콘"],   // 코드(alcohol fragrance paraben essential_oil) 또는 직접 입력, 1~40자, 최대 30개
  "currentActives": ["retinol"],              // retinol vitamin_c aha_bha niacinamide
  "preferredScentFamilies": ["woody", "musk"],// woody floral citrus musk spicy fruity aquatic — 향 단계를 건너뛰면 []
  "occasion": "date"                          // daily office date special | null (생략 불가)
}
// 응답은 + id, createdAt, updatedAt
```

### Products (화장품)
| 메서드 | 경로 | 인증 | 요청 | 응답 | 상태 |
|---|---|---|---|---|---|
| GET | `/products?page&limit&category&q` | - | - | 200 `{ items: Product[], total, page, limit }` | 🟡 |
| GET | `/products/:id` | - | - | 200 `Product` · 404 | 🟡 |
| POST | `/products` | ADMIN | `CreateProduct` | 201 · 400 · 401 · 403 | 🟡 |
| PATCH | `/products/:id` | ADMIN | 일부 필드 | 200 · 404 | 🟡 |
| DELETE | `/products/:id` | ADMIN | - | 204 · 404 | 🟡 |

```jsonc
// Product
{
  "id": "prd_...", "name": "카밍 배리어 세럼", "brand": "Atelier Calme", "category": "serum",
  "ingredients": [{ "name": "판테놀" }, { "name": "변성알코올", "avoidCode": "alcohol" }, { "name": "살리실산(BHA)", "activeCode": "aha_bha" }],
  "ingredientDataStatus": "VERIFIED",        // UNKNOWN | SAMPLE | VERIFIED
  "keyIngredients": ["판테놀", "세라마이드 NP"],
  "description": "…", "imageUrl": "/images/serum-marble.jpg", "isSample": false, "createdAt": "…", "updatedAt": "…"
}
// category: toner serum ampoule cream gel_cream balm pad cleanser sunscreen (표시 라벨은 프론트엔드)
// ingredients[].avoidCode / activeCode: 기피 성분 하드 필터 · 성분 조합 검수에 사용
// ingredients: null = 성분 정보 없음(UNKNOWN) — "[] (성분 없음)"과 다름. 미확인 제품은 기피 성분이 있는 사용자에게 추천하지 않음
// imageUrl: http(s) URL 또는 /로 시작하는 경로. 삭제는 soft delete(목록 · 상세에서 제외, 추천 히스토리 스냅샷은 유지)
```

### Fragrances (향수)
| 메서드 | 경로 | 인증 | 요청 | 응답 | 상태 |
|---|---|---|---|---|---|
| GET | `/fragrances?page&limit&family&q` | - | - | 200 `{ items, total, page, limit }` | 🟡 |
| GET | `/fragrances/:id` | - | - | 200 · 404 | 🟡 |
| POST | `/fragrances` | ADMIN | `CreateFragrance` | 201 | 🟡 |
| PATCH | `/fragrances/:id` | ADMIN | 일부 필드 | 200 | 🟡 |
| DELETE | `/fragrances/:id` | ADMIN | - | 204 | 🟡 |

```jsonc
// Fragrance
{
  "id": "frg_...", "name": "우드 앤 리넨", "brand": "Maison Lune",
  "scentFamilies": ["woody", "musk"],         // 첫 번째 = 대표 계열
  "concentration": "오 드 퍼퓸",
  "topNotes": ["베르가못"], "heartNotes": ["아이리스"], "baseNotes": ["샌달우드"],   // 향 노트(분위기)
  "occasions": ["daily", "office"],
  "ingredients": [{ "name": "변성알코올", "avoidCode": "alcohol" }, { "name": "향료", "avoidCode": "fragrance" }],  // 실제 구성 성분
  "ingredientDataStatus": "VERIFIED",
  "description": "…", "imageUrl": "https://…", "isSample": false, "createdAt": "…", "updatedAt": "…"
}
// 향 노트와 구성 성분은 다른 정보 — 기피 성분 필터는 ingredients로만 판단
```

### Recommendations (AI 추천)
| 메서드 | 경로 | 인증 | 요청 | 응답 | 상태 |
|---|---|---|---|---|---|
| POST | `/recommendations` | ✅ | `{ "track": "cosmetic" \| "fragrance" \| "both" }` | **202** `{ "jobId" }` · 400(`PROFILE_REQUIRED`) · 502/503/504 | 🟡 |
| GET | `/recommendations/jobs/:jobId` | ✅ | - | 200 `RecommendationJob` · 404 | 🟡 |
| GET | `/recommendations?page&limit&track` | ✅ | - | 200 `{ items: RecommendationHistoryItem[], total, page, limit }` | 🟡 |
| GET | `/recommendations/:id` | ✅ | - | 200 `RecommendationResult` · 404 | 🟡 |

- 프로필은 요청 본문으로 받지 않고 **토큰 회원의 저장된 프로필**을 사용하며, 요청 시점 프로필을 Job에 스냅샷으로 저장한다.
- 프론트엔드는 `jobs/:jobId`를 약 1초 간격으로 폴링한다(Lazy Relay Polling, `docs/ARCHITECTURE.md` §4).
- 히스토리 · 상세 조회는 새 추천을 실행하지 않는다.

```jsonc
// RecommendationJob
{
  "jobId": "job_...",
  "status": "RUNNING",                       // PENDING | RUNNING | DONE | FAILED
  "recommendationId": "rec_...",             // DONE일 때만
  "steps": [                                  // AI가 제공할 때만
    { "key": "PROFILE_ANALYSIS", "status": "DONE" },
    { "key": "PRODUCT_MATCHING", "status": "RUNNING" },
    { "key": "INGREDIENT_CHECK", "status": "PENDING" },   // 향수 전용이면 SKIPPED
    { "key": "REASON_WRITING", "status": "PENDING" }
  ],
  "error": { "code": "SERVER_ERROR", "message": "…" }   // FAILED일 때 (TIMEOUT | SERVER_ERROR)
}

// RecommendationResult — frontend/src/types/recommendation.ts 의 RecommendationResult와 동일
{
  "id": "rec_...", "jobId": "job_...", "track": "both", "createdAt": "…",
  "summary": "복합성 피부와 트러블 고민을 고려해 알코올이 확인된 제품은 제외하고 골랐어요.",
  "profile": { /* BeautyProfile 스냅샷 */ },
  "cosmetics": [{ "itemId", "brand", "name", "category", "imageUrl?", "keyIngredients", "reason", "reasonDetails?", "score?" }],
  "fragrances": [{ "itemId", "brand", "name", "family", "concentration?", "imageUrl?", "notes": { "top", "heart", "base" }, "reason", "score?" }],
  "cautions": [{ "id", "pair?", "pairLabels?", "title?", "message", "severity?", "source?", "confidence?" }],
  "relaxationLevel": 0,
  "blockedBy": [],
  "meta": { "source": "api", "sample": false }
}

// RecommendationHistoryItem
{ "id", "recommendationId", "track", "summary", "itemCount", "createdAt", "cosmeticCount?", "fragranceCount?", "thumbnailUrls?", "tags?" }
```

### Feedback
| 메서드 | 경로 | 인증 | 요청 | 응답 | 상태 |
|---|---|---|---|---|---|
| POST | `/feedback` | ✅ | `{ "recommendationId", "sentiment": "LIKE" \| "DISLIKE", "comment?": "≤500자" }` | 201 `Feedback` · 404(내 추천 아님) | 🟡 |

- 회원당 추천 결과별 1개 — 다시 보내면 갱신(DB `UNIQUE(memberId, recommendationId)`). API `sentiment` = DB `feedbacks.rating`.

## 3. 프론트엔드 타입과의 차이 (STEP 08 연동 때 정리)

프론트엔드는 아직 Mock이라 실제 API 호출 코드(`lib/recommendation/http-adapter.ts`, `lib/api/*`)는 쓰이지 않는다. 연동 전에 아래를 맞춘다.

| # | 항목 | 프론트엔드 현재 | 백엔드 명세 | 처리 방향 |
|---|---|---|---|---|
| 1 | 계정 타입 · 경로 | `UserSettings`, 주석상 `/api/users/me` | `Member`(+`role`, `updatedAt`), `/api/members/me` | 프론트 타입을 `Member`로 이름 변경 |
| 2 | 로그인 응답 | `AuthUser { id, email, createdAt }` | `AuthResponse { accessToken, tokenType, expiresIn, member }` | 프론트 auth 서비스 교체 |
| 3 | 회원가입 요청 | `passwordConfirm` 포함 | 제외(화면에서만 확인) | 전송 시 제외 |
| 4 | 프로필 경로 | 주석상 `GET/PUT /me/beauty-profile`(upsert) | `POST /profiles` + `GET/PUT /profiles/me` | 저장 시 `PUT`, 404면 `POST` |
| 5 | 히스토리 경로 · 형태 | `GET /api/recommendations/history` → 배열 | `GET /api/recommendations` → `{ items, total, … }` | http-adapter 수정 |
| 6 | 히스토리 유형 표기 | `COSMETIC · FRAGRANCE · BOTH`(대문자) | `cosmetic · fragrance · both`(ai-core와 동일) | 프론트 변환 함수(`historyTrackOf`) 재사용 또는 한쪽으로 통일 결정 필요 |
| 7 | 진행 단계 상태 | `PENDING · RUNNING · DONE · FAILED` | + `SKIPPED`(향수 전용에서 성분 검수 생략) | 프론트 `ProgressStep`에 SKIPPED 표시 추가 |
| 8 | 피드백 | http-adapter가 `rating: 1/0` 전송 | `sentiment: LIKE/DISLIKE` | http-adapter 수정(프론트 타입은 이미 sentiment) |
| 9 | 주의 등급 | `LOW · MEDIUM · HIGH` | ai-core는 `caution · avoid` | 매핑 규칙 AI와 협의 |
| 10 | 제품 카테고리 | Mock은 한글 라벨("세럼") | 코드(`serum`), ai-core mock은 한글 라벨 | 코드로 통일 + 라벨은 프론트에서 |
| 11 | 알림 설정 | 타입 · 주석 경로만 있음 | 이번 명세에 없음 | 발송 기능 설계 시 추가 검토 |

## 4. 변경 이력
- v0.1 (STEP 06): 초안. Health만 구현, 나머지는 DTO · 검증 · Swagger까지.
- v0.2 (STEP 07-1): `GET /health/ready` 추가. DB 설계에 맞춰 Product · Fragrance 응답 변경 — `ingredients` nullable + `ingredientDataStatus`, `isSample`, 향수 `family/families` → `scentFamilies`, `imageUrl`에 `/` 경로 허용. 추천 유형은 API 소문자 · DB 대문자 ENUM(서비스에서 변환). 도메인 API는 여전히 501(STEP 07-2부터 구현).
