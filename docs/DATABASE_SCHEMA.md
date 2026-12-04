# musely 데이터베이스 스키마

- DB: **MySQL 8.4 LTS** · 데이터베이스 `musely` · 문자셋 `utf8mb4` · 시간대 UTC
- ORM: **Prisma 7.10** (드라이버 어댑터 `@prisma/adapter-mariadb`)
- 원본: `backend/prisma/schema.prisma` · Migration: `backend/prisma/migrations/`
- 상태: ✅ 확정(STEP 07-1 적용) · ❓ 미확정(협의 · 후속 단계)

## 1. Prisma 구성 요소 — 무엇이 무엇을 하나

| 구성 요소 | 파일 | 역할 |
|---|---|---|
| **Prisma Schema** | `prisma/schema.prisma` | 테이블 · 컬럼 · 관계 · 제약조건을 코드로 정의하는 "설계도". DB의 단일 기준 |
| **Prisma Config** | `prisma.config.ts` | Prisma 7 CLI 설정: 스키마 위치, Migration 폴더, seed 명령, DB URL(`DATABASE_URL`), shadow DB |
| **Migration** | `prisma/migrations/<시간>_<이름>/migration.sql` | 스키마 변경을 SQL로 기록한 파일. Git으로 관리하며 순서대로 적용하면 어느 PC · 서버에서도 같은 DB 구조가 됨. `_prisma_migrations` 테이블에 적용 이력 저장 |
| **Prisma Client** | `src/generated/prisma/` (Git 제외, 자동 생성) | 스키마로부터 생성된 **타입 안전한 쿼리 코드**. `prisma.member.findUnique(...)`처럼 사용하고, 필드 이름 · 타입이 틀리면 컴파일 단계에서 오류 |
| **PrismaService** | `src/core/prisma/prisma.service.ts` | Prisma Client를 NestJS 서비스로 감싼 것. 앱 전체에서 **1개만 생성**(싱글턴)되어 커넥션 풀을 공유. 시작 시 연결, 종료 시 정리 |
| **Seed** | `prisma/seed.ts` | 개발 · 테스트용 초기 데이터 입력 |

흐름: `schema.prisma` 수정 → `prisma migrate dev`(SQL 생성 · 적용) → `prisma generate`(Client 재생성) → 서비스에서 `PrismaService`로 사용.

> Prisma 7 변경점: DB URL이 스키마가 아니라 `prisma.config.ts`에 있고, Client는 `node_modules`가 아니라 지정한 폴더(`src/generated/prisma`)에 생성되며, 앱은 드라이버 어댑터로 연결합니다. `migrate dev`는 generate · seed를 자동 실행하지 않습니다.

## 2. ERD

```mermaid
erDiagram
    members ||--o| beauty_profiles : "1:1 (현재 프로필)"
    members ||--o{ recommendation_jobs : "요청"
    members ||--o{ recommendations : "소유"
    members ||--o{ feedbacks : "작성"
    beauty_profiles |o--o{ recommendation_jobs : "요청 시 사용 (SET NULL)"
    recommendation_jobs ||--o| recommendations : "결과 0~1개 (jobId UNIQUE)"
    recommendations ||--o{ feedbacks : "피드백"

    members {
        varchar36 id PK
        varchar254 email UK
        varchar255 passwordHash
        varchar20 name "nullable"
        enum role "USER|ADMIN"
    }
    beauty_profiles {
        varchar36 id PK
        varchar36 memberId FK,UK
        enum skinType
        json concerns
        json avoidIngredients
        json currentActives
        json preferredScentFamilies
        enum occasion "nullable"
    }
    products {
        varchar36 id PK
        varchar100 name
        varchar60 brand
        varchar30 category
        json ingredients "nullable = 미확인"
        enum ingredientDataStatus
        json keyIngredients
        bool isSample
        datetime deletedAt "soft delete"
    }
    fragrances {
        varchar36 id PK
        json scentFamilies
        json topNotes
        json heartNotes
        json baseNotes
        json occasions
        json ingredients "nullable = 미확인"
        enum ingredientDataStatus
        bool isSample
        datetime deletedAt
    }
    recommendation_jobs {
        varchar36 id PK
        varchar36 memberId FK
        varchar36 profileId FK "nullable"
        json profileSnapshot
        enum track
        enum status
        varchar100 aiJobId UK "nullable"
        datetime completedAt
    }
    recommendations {
        varchar36 id PK
        varchar36 jobId FK,UK
        varchar36 memberId FK
        json recommendedProducts "스냅샷"
        json recommendedFragrances "스냅샷"
        json reasons
        json cautions
        int relaxationLevel
    }
    feedbacks {
        varchar36 id PK
        varchar36 memberId FK
        varchar36 recommendationId FK
        enum rating "LIKE|DISLIKE"
    }
```

`products` · `fragrances`는 다른 테이블과 외래키로 묶지 않았습니다. 추천 결과는 제품 ID와 함께 **추천 당시 제품 정보를 스냅샷**으로 저장하므로, 제품이 수정 · 삭제돼도 과거 추천 기록이 그대로 남습니다.

## 3. 공통 규칙 ✅
- **ID**: UUID v7 문자열(`VARCHAR(36)`). 시간 순으로 증가해 InnoDB 클러스터 인덱스에 유리하고, URL에 노출돼도 순번 추측이 어렵습니다. (seed는 `sample-cos-01` 같은 고정 ID 사용)
- **테이블명**: snake_case 복수형(`@@map`). 컬럼명은 Prisma 필드명(camelCase) 그대로
- **날짜**: `DATETIME(3)` (밀리초), UTC 저장. `createdAt` 기본값 `now()`, `updatedAt`은 Prisma가 자동 갱신
- **문자셋**: 테이블 `utf8mb4_unicode_ci` (Prisma 기본) — 한글 · 이모지 저장 가능
- **삭제**: Cascade Delete 없음. 필수 관계의 외래키는 `ON DELETE RESTRICT`(자식이 있으면 부모 삭제 불가), 선택 관계(Job → 프로필)만 `SET NULL`

## 4. 테이블별 상세

### members — 회원
| 컬럼 | 타입 | Null | 기본값 | 설명 |
|---|---|---|---|---|
| id | VARCHAR(36) PK | | uuid(7) | |
| email | VARCHAR(254) | | | **UNIQUE** |
| passwordHash | VARCHAR(255) | | | bcrypt 해시만 (평문 저장 금지) |
| name | VARCHAR(20) | ✓ | | 이름 · 닉네임 |
| role | ENUM('USER','ADMIN') | | USER | 관리자: 제품 · 향수 등록 · 수정 · 삭제 |
| createdAt / updatedAt | DATETIME(3) | | now() / 자동 | |

### beauty_profiles — 현재 뷰티 프로필 (회원당 1개)
| 컬럼 | 타입 | Null | 설명 |
|---|---|---|---|
| id | VARCHAR(36) PK | | |
| memberId | VARCHAR(36) FK → members | | **UNIQUE** (1:1) |
| skinType | ENUM(dry, oily, combination, sensitive) | | 필수 |
| concerns | JSON | | `string[]` 고민 코드 |
| avoidIngredients | JSON | | `string[]` 기본 코드 또는 **직접 입력한 성분명** |
| currentActives | JSON | | `string[]` 액티브 성분 코드 |
| preferredScentFamilies | JSON | | `string[]`, 향 단계를 건너뛰면 `[]` |
| occasion | ENUM(daily, office, date, special) | ✓ | 건너뛰기 · 선택 안 함 = NULL |
| createdAt / updatedAt | DATETIME(3) | | |

- 코드값은 프론트엔드 `src/lib/profile/options.ts`와 같습니다(소문자). skinType · occasion은 값이 적고 고정적이라 ENUM, 목록형은 JSON.

### products — 화장품
| 컬럼 | 타입 | Null | 설명 |
|---|---|---|---|
| id | VARCHAR(36) PK | | |
| name / brand | VARCHAR(100) / VARCHAR(60) | | INDEX(brand) |
| category | VARCHAR(30) | | 코드값(toner, serum …), INDEX — 목록이 늘 수 있어 ENUM 대신 DTO에서 검증 |
| ingredients | JSON | ✓ | `{ name, avoidCode?, activeCode? }[]` — **NULL = 성분 정보 없음** |
| ingredientDataStatus | ENUM(UNKNOWN, SAMPLE, VERIFIED) | | 기본 UNKNOWN |
| keyIngredients | JSON | | `string[]` 카드 표시용 |
| description | TEXT | ✓ | |
| imageUrl | VARCHAR(500) | ✓ | http(s) URL 또는 `/images/…` |
| isSample | BOOLEAN | | 가상의 테스트 제품 |
| createdAt / updatedAt / deletedAt | DATETIME(3) | deletedAt ✓ | 관리자 삭제 = soft delete, INDEX(deletedAt) |

**"성분 정보 없음"과 "그 성분이 없음"의 구분**
- `ingredients = NULL`, `UNKNOWN` → 성분을 **모름**. 기피 성분이 하나라도 있는 사용자에게는 추천하지 않습니다(확인할 수 없으므로).
- `ingredients = [...]`, `SAMPLE`/`VERIFIED` → 목록에 없으면 그 성분이 없는 것으로 판단.
- `ingredients = []`는 "성분이 하나도 없음"을 뜻하므로 실제로는 거의 쓰지 않습니다.

### fragrances — 향수
| 컬럼 | 타입 | Null | 설명 |
|---|---|---|---|
| id, name, brand | | | products와 동일 |
| scentFamilies | JSON | | `string[]` 향 계열 코드, **첫 번째가 대표 계열** |
| concentration | VARCHAR(40) | ✓ | 부향률 · 제형 |
| topNotes / heartNotes / baseNotes | JSON | | `string[]` **향 노트(분위기 표현)** |
| occasions | JSON | | `string[]` 어울리는 상황 |
| ingredients / ingredientDataStatus | JSON? / ENUM | | **실제 구성 성분**(알코올 · 향료 · 에센셜오일 등) — 노트와 별개. 기피 성분 필터는 이 값으로만 판단 |
| description, imageUrl, isSample, createdAt, updatedAt, deletedAt | | | products와 동일 |

### recommendation_jobs — 추천 요청
| 컬럼 | 타입 | Null | 설명 |
|---|---|---|---|
| id | VARCHAR(36) PK | | API의 `jobId` |
| memberId | FK → members | | INDEX(memberId, createdAt) |
| profileId | FK → beauty_profiles | ✓ | 프로필 삭제 시 SET NULL, INDEX |
| profileSnapshot | JSON | | **요청 당시 프로필 전체** — 이후 프로필을 수정해도 근거가 바뀌지 않음 |
| track | ENUM(COSMETIC, FRAGRANCE, BOTH) | | |
| status | ENUM(PENDING, RUNNING, DONE, FAILED) | | 기본 PENDING, INDEX |
| aiJobId | VARCHAR(100) | ✓ | ai-core Job ID, **UNIQUE**(NULL은 여러 개 허용) |
| errorCode / errorMessage | VARCHAR(50) / VARCHAR(500) | ✓ | errorMessage는 내부용, API로 노출 안 함 |
| createdAt / updatedAt / completedAt | DATETIME(3) | completedAt ✓ | |

### recommendations — 추천 결과 (Job당 최대 1개)
| 컬럼 | 타입 | Null | 설명 |
|---|---|---|---|
| id | VARCHAR(36) PK | | API의 `recommendationId` |
| jobId | FK → recommendation_jobs | | **UNIQUE** — 동시에 여러 번 폴링해도 하나만 저장 |
| memberId | FK → members | | INDEX(memberId, createdAt) → 히스토리 |
| track | ENUM | | |
| summary | TEXT | | |
| recommendedProducts | JSON | | 스냅샷 `[{ productId, brand, name, category, imageUrl, keyIngredients, reason, reasonDetails, score }]` |
| recommendedFragrances | JSON | | 스냅샷 `[{ fragranceId, brand, name, family, concentration, imageUrl, notes:{top,heart,base}, reason, score }]` |
| reasons | JSON | | `string[]` 결과 전체 근거 |
| cautions | JSON | | `[{ id, pair, pairLabels, title, message, severity, source, confidence }]` |
| relaxationLevel | INT | | 기본 0. **기피 성분은 어떤 단계에서도 완화하지 않음** |
| blockedBy | JSON | ✓ | 결과가 비었을 때 걸러낸 조건 |
| isSample | BOOLEAN | | |
| createdAt | DATETIME(3) | | |

- 제품이 0개인 결과도 정상 완료 결과로 저장합니다(`recommendedProducts = []`).

### feedbacks — 추천 피드백
| 컬럼 | 타입 | Null | 설명 |
|---|---|---|---|
| id | VARCHAR(36) PK | | |
| memberId | FK → members | | |
| recommendationId | FK → recommendations | | INDEX |
| rating | ENUM(LIKE, DISLIKE) | | API 필드명은 `sentiment` (프론트엔드와 동일) → 서비스에서 변환 |
| comment | VARCHAR(500) | ✓ | |
| createdAt / updatedAt | DATETIME(3) | | |

- **UNIQUE(memberId, recommendationId)**: 기획 화면은 "좋아요/아쉬워요 + 코멘트 1회"이고 수정 기능만 있으므로 **회원당 추천 결과별 1개**(다시 보내면 갱신)를 기본안으로 적용했습니다.

## 5. 제약조건 · 인덱스 요약 ✅

| 종류 | 대상 | 목적 |
|---|---|---|
| UNIQUE | members.email | 중복 가입 방지 |
| UNIQUE | beauty_profiles.memberId | 회원당 프로필 1개 |
| UNIQUE | recommendation_jobs.aiJobId | AI Job 중복 연결 방지 |
| UNIQUE | recommendations.jobId | Job당 결과 1개 · 동시 폴링 중복 저장 방지 |
| UNIQUE | feedbacks(memberId, recommendationId) | 추천별 피드백 1개 |
| FK RESTRICT | profiles/jobs/recommendations/feedbacks → members, recommendations → jobs, feedbacks → recommendations | 자식 데이터가 있으면 부모 삭제 불가 |
| FK SET NULL | recommendation_jobs.profileId → beauty_profiles | 프로필이 지워져도 추천 기록 · 스냅샷 유지 |
| INDEX | jobs(memberId, createdAt), recommendations(memberId, createdAt) | 내 추천 · 히스토리 최신순 |
| INDEX | jobs(status) | 미완료 Job 조회 |
| INDEX | products(category), products(brand), fragrances(brand), *.deletedAt | 카탈로그 목록 · 필터 |

## 6. JSON vs 관계형 테이블

MySQL은 PostgreSQL과 달리 Prisma scalar list(`String[]`)를 지원하지 않아, 목록형 데이터는 JSON 컬럼이나 별도 테이블 중에 골라야 합니다.

| 방식 | 장점 | 단점 |
|---|---|---|
| **JSON 컬럼** | 테이블이 단순, 통째로 읽고 쓰기 쉬움, 스냅샷(당시 값 보존)에 적합 | DB가 내부 값을 강제하지 못함(→ DTO로 검증), 내부 값으로 검색 · 집계 · 외래키 불가 |
| **관계형 테이블** | 값 단위 검색 · 통계 · 무결성(FK) 가능 | 조인 · 테이블 증가, 저장 시 여러 행 쓰기 |

| 데이터 | 선택 | 이유 |
|---|---|---|
| 피부 고민 · 사용 중 성분 · 선호 향 계열 | JSON | 항상 프로필 단위로 읽음, 코드 목록이 짧고 DTO로 검증 |
| 기피 성분 | JSON | 직접 입력값(자유 문자열) 포함. 필터링은 추천 시 메모리에서 수행 |
| 화장품 · 향수 **성분** | JSON (MVP) ❓ | 기피 성분 필터는 NestJS 이중 검사와 ai-core에서 수행. **관리자 "성분으로 제품 찾기", 성분 통계, AI와 성분 사전 공유가 필요해지면** `ingredients` + `product_ingredients` 테이블로 전환 |
| 향수 노트 · 향 계열 · 상황 | JSON | 카드 표시용, 필터는 계열 정도(`JSON_CONTAINS`로 충분) |
| 추천 결과 · 프로필 스냅샷 | JSON | 당시 값을 그대로 보존하는 것이 목적 |

데이터 무결성 보완: JSON 필드는 저장 전에 DTO(class-validator)로 형식과 코드값을 검증하고, 읽을 때 타입 가드를 거칩니다(STEP 07-2 서비스 구현 시).

## 7. 프론트엔드 타입 ↔ API DTO ↔ DB 매핑

| 프론트엔드 (`frontend/src/types`) | API DTO (`backend/src/*/dto`) | DB | 변환 |
|---|---|---|---|
| `BeautyProfile` | `BeautyProfileDto` | `beauty_profiles` | 동일 필드 · 동일 코드값 |
| `UserSettings { id, email, name, createdAt }` | `MemberResponseDto` (+ role, updatedAt) | `members` | passwordHash는 절대 응답하지 않음 |
| `RecommendationTrack` `cosmetic/fragrance/both` | 소문자 | ENUM `COSMETIC/FRAGRANCE/BOTH` | 서비스에서 대 · 소문자 변환 |
| `RecommendationHistory.track` `COSMETIC…` | 소문자 | ENUM 대문자 | API_SPEC §3 #6 (통일 결정 필요) |
| `RecommendationJobResponse` | `RecommendationJobResponseDto` | `recommendation_jobs` | `id → jobId`, 결과 id는 `recommendation.id` |
| `RecommendationResult.cosmetics[]` | `CosmeticRecommendationDto` | `recommendations.recommendedProducts` | 스냅샷 `productId → itemId` |
| `RecommendationResult.fragrances[]` | `FragranceRecommendationDto` | `recommendations.recommendedFragrances` | `fragranceId → itemId` |
| `RecommendationResult.profile` | `BeautyProfileDto` | `recommendation_jobs.profileSnapshot` | |
| `RecommendationFeedbackRequest.sentiment` | `sentiment` | `feedbacks.rating` | 값 동일(LIKE/DISLIKE), 이름만 다름 |
| (Mock 카탈로그) `family`, `families` | `scentFamilies` | `fragrances.scentFamilies` | 첫 번째 = 대표 계열 |

UI는 DB 구조를 직접 알지 않습니다. 화면 ← API DTO ← 서비스(변환) ← Prisma 모델 순서로만 데이터가 흐르므로, 화면 디자인이 바뀌어도 DB를 바꿀 필요가 없고 반대도 마찬가지입니다.

## 8. 삭제 · 수정 정책 ❓ (Cascade 미적용)

| 상황 | 현재 동작 | 제안 (결정 필요) |
|---|---|---|
| 회원 탈퇴 | 프로필 · 추천 · 피드백이 있으면 DB가 삭제를 막음(RESTRICT) | 서비스에서 트랜잭션으로 자식부터 삭제(하드 삭제) **또는** 개인정보 익명화 + soft delete. 법적 보관 기간 · 통계 활용 여부를 정한 뒤 STEP 07-2에서 구현 |
| 프로필 수정 | 같은 행을 수정, 과거 추천은 `profileSnapshot`으로 보존 | ✅ 확정 |
| 프로필 삭제 | Job의 `profileId`만 NULL, 스냅샷 유지 | ✅ 확정 |
| 제품 · 향수 삭제 | `deletedAt` soft delete (목록에서 제외) | 추천 결과는 스냅샷이라 영향 없음 ✅ |
| 추천 기록 삭제(히스토리) | 기능 없음 | 필요 시 `recommendations.deletedAt` 추가(soft delete) |

## 9. 실행 방법

로컬 MySQL은 관리자 권한이 필요 없는 **포터블 MySQL 8.4**(`%USERPROFILE%\.musely\mysql`)로 구성했습니다.

```bash
cd backend

# 최초 1회: MySQL 데이터 폴더 초기화 · musely / musely_shadow DB · musely 계정 생성 · .env 작성
npm run db:init
#   이미 초기화돼 있으면 아무것도 지우지 않고 그대로 사용합니다.

npm run db:start          # MySQL 시작 (PC를 켠 뒤 1번)
npm run db:status         # 실행 여부
npm run db:stop           # 종료

# Migration
npm run prisma:status     # 적용 상태 확인
npm run prisma:migrate -- --name <변경_이름>   # 스키마 변경 → 새 Migration 생성 · 적용 (개발)
npm run prisma:deploy     # 이미 만들어진 Migration만 적용 (운영 · CI)
npm run prisma:generate   # Prisma Client 재생성 (npm install 시 자동)

# Seed (개발 · 테스트 데이터, 여러 번 실행해도 중복 없음, 운영에서는 거부)
npm run db:seed

# Prisma Studio — 브라우저로 데이터 보기 · 편집
npm run prisma:studio     # http://localhost:5555
```

- **테스트 계정**(seed): `test@musely.dev`(USER) · `admin@musely.dev`(ADMIN), 비밀번호 `musely-test-1234` — **로컬 개발 전용**, bcrypt 해시로 저장. `SEED_MEMBER_PASSWORD`로 변경 가능
- **root 비밀번호**: `%USERPROFILE%\.musely\mysql-root.txt` (이 PC에만 보관, Git 제외)
- **앱 계정** `musely`: `musely` · `musely_shadow` DB에만 권한(다른 DB 접근 불가). 접속 정보는 `backend/.env`(Git 제외)
- ⚠️ `prisma migrate reset` · `db push --force-reset` · `--accept-data-loss`는 **데이터가 삭제**됩니다. 반드시 사용자 확인 후에만 실행합니다.

### 운영 환경 메모 (STEP 10)
- MySQL은 관리형(RDS 등) 또는 Docker로 구성하고, 앱 계정은 같은 방식으로 최소 권한
- 연결은 TLS 사용, `allowPublicKeyRetrieval` 끄기(PrismaService는 로컬 주소일 때만 켬)
- 배포 시 `prisma migrate deploy`만 사용(shadow DB 불필요), seed 실행 금지

## 10. 확정 · 미확정 사항

✅ 확정 (STEP 07-1 적용)
- 7개 테이블 · Enum · 관계 · Unique · Index · Restrict/SET NULL
- 추천 결과 스냅샷 + Job당 결과 1개 + 빈 결과 저장
- 성분 데이터 상태(UNKNOWN/SAMPLE/VERIFIED)로 "미확인"과 "없음" 구분
- 피드백: 회원당 추천별 1개

❓ 미확정
- 회원 탈퇴 시 데이터 처리(하드 삭제 vs 익명화) — §8
- 성분 데이터를 관계형으로 전환할 시점 · 성분 사전(INCI명 · 동의어) — AI 담당자와 협의 (`AI_API_CONTRACT.md`)
- 추천 결과 히스토리 삭제 기능 여부
- 추천 유형 표기(대문자/소문자) 통일 — `API_SPEC.md` §3
- 제품 카테고리 코드 목록 확정
