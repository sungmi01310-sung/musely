# NestJS ↔ AI 서비스(ai-core) API 계약 — 협의용 초안

- 작성: 성미(NestJS) / 검토 요청: 나연(ai-core)
- 기준: ai-core mock `https://musely-ai-core-mock.onrender.com` OpenAPI **v0.1.0** ("1주차 계약 확인용 mock")
- 확인 방법: 2026-12-04 NestJS `HttpAiClient`로 실제 호출(Job 생성 → 1초 폴링 → DONE, 없는 Job 404)해 응답 구조를 확인함
- 표기: ✅ mock에서 확인됨 · ❓ 협의 필요(확정 아님) · 💡 NestJS 쪽 제안

> 이 문서는 **확정 명세가 아니다.** ❓ 항목은 나연과 합의 후 이 문서와 `backend/src/ai/ai.types.ts`를 함께 갱신한다.

## 1. 역할 분담
| 책임 | NestJS | ai-core |
|---|---|---|
| 회원 인증 · 프로필 저장 | ✅ | |
| 추천 Job 저장 · 사용자 응답(폴링 중계) | ✅ | |
| 후보 검색 · 점수 · 추천 이유 · 성분 조합 검수 | | ✅ |
| 기피 성분 하드 필터 | ✅ 저장 전 이중 검사 | ✅ 1차 필터 |
| 제품 이미지 · 주요 성분 등 카탈로그 정보 보강 | ✅ (제품 DB) | |

통신 방향: **Next.js → NestJS → ai-core**. 브라우저는 ai-core를 직접 호출하지 않는다.

## 2. 엔드포인트

### POST /jobs — 추천 Job 생성 ✅
요청 (NestJS → ai-core):
```json
{
  "profileId": "prf_01JD7K2Q8R",
  "track": "both",
  "skinType": "combination",
  "category": null,
  "concerns": ["acne", "redness"],
  "avoidIngredients": ["alcohol", "실리콘"],
  "currentActives": ["retinol"],
  "preferredScentFamilies": ["woody", "musk"],
  "occasion": "date"
}
```
- ✅ `track`: `cosmetic | fragrance | both`
- ✅ mock 전용 필드 `_mockDelay` · `_mockFail` · `_mockFixture`는 실제 서버에 없으므로 NestJS는 보내지 않는다.
- ❓ `category`의 의미(화장품 카테고리 필터?)와 값 목록
- ❓ `avoidIngredients`에 직접 입력한 한글 성분명(예: "실리콘")이 섞여 오는데, ai-core가 이를 어떻게 매칭하는지(동의어 · INCI 이름)
- ❓ 코드값 목록 일치 여부: 아래 §4

응답: `202 { "jobId": "mock_750ec7b4e9f3", "status": "PENDING" }` ✅

### GET /jobs/{jobId} — 상태 조회 ✅
NestJS는 **프론트엔드가 폴링할 때만** 1회 호출한다(약 1초 간격, Lazy Relay Polling). 이미 DONE/FAILED로 저장된 Job은 다시 호출하지 않는다.

```json
{
  "jobId": "mock_750ec7b4e9f3",
  "status": "RUNNING",
  "steps": [
    { "key": "profile", "label": "프로필 분석", "status": "done", "elapsedMs": 800 },
    { "key": "search", "label": "조건에 맞는 제품 찾기", "status": "running" },
    { "key": "conflict", "label": "성분 조합 검수", "status": "pending" },
    { "key": "commentary", "label": "추천 이유 작성", "status": "pending" }
  ],
  "result": null,
  "error": null,
  "elapsedMs": 1500
}
```
- ✅ `status`: `PENDING | RUNNING | DONE | FAILED`
- ✅ `steps[].key`: `profile | search | conflict | commentary`, `steps[].status`: `pending | running | done | skipped`
- ✅ 없는 Job → 404 (NestJS는 우리 Job을 FAILED로 기록)
- ✅ DONE이면 `result`:

```json
{
  "summary": "…",
  "cosmetic": [{ "itemId": "p_001", "name": "시카 수딩 토너", "brand": "라보그린", "score": 84, "note": "알코올 무첨가에 …", "category": "토너", "notes": null }],
  "fragrance": [{ "itemId": "f_001", "name": "…", "brand": "…", "score": 79, "note": "…", "category": null,
                  "notes": { "family": "woody", "top": ["베르가못"], "heart": ["아이리스"], "base": ["샌달우드"] } }],
  "cautions": [{ "pair": ["retinol", "aha"], "pairLabels": ["레티놀", "AHA"], "severity": "caution",
                 "message": "같은 날 밤에 함께 쓰면 자극이 누적될 수 있어요.", "source": "일반적 스킨케어 가이드라인", "confidence": "medium" }],
  "relaxationLevel": 0,
  "blockedBy": []
}
```
- ✅ FAILED면 `error: { code, message }`, `code`: `TIMEOUT | LLM_ERROR | INTERNAL | JOB_NOT_FOUND | VALIDATION_ERROR`

### GET /health ✅
`{ "status": "ok" | "degraded", "indexedCounts": { "cosmetic": 0, "fragrance": 0 } }` — NestJS readiness 체크(STEP 07+)에서 참고 예정.

## 3. NestJS가 하는 변환 (프론트엔드에는 ai-core 형식을 그대로 노출하지 않음)
`backend/src/ai/ai-job.mapper.ts`

| ai-core | musely API(프론트엔드) |
|---|---|
| step `profile / search / conflict / commentary` | `PROFILE_ANALYSIS / PRODUCT_MATCHING / INGREDIENT_CHECK / REASON_WRITING` |
| step status `pending / running / done / skipped` | `PENDING / RUNNING / DONE / SKIPPED` |
| FAILED 시 running 단계 | 해당 단계 `FAILED` |
| error `TIMEOUT` | `TIMEOUT` |
| error `LLM_ERROR / INTERNAL / JOB_NOT_FOUND / VALIDATION_ERROR` | `SERVER_ERROR` (AI 내부 메시지는 사용자에게 보여주지 않고 로그에만) |
| 연결 실패 / 시간 초과 / 5xx · 형식 오류 | HTTP 503 / 504 / 502 |
| candidate `note` | `reason` |
| candidate `notes.top/heart/base` | `notes.top/heart/base`, `notes.family` → `family` |
| candidate (이미지 · 주요 성분 없음) | 💡 NestJS가 `itemId`로 제품 DB를 조회해 `imageUrl` · `keyIngredients` 보강 |

## 4. 협의가 필요한 항목 ❓

1. **기피 성분과 `relaxationLevel`** — mock 호출에서 `avoidIngredients: ["alcohol"]`인데 `relaxationLevel: 1`이 왔다. musely 원칙상 기피 성분은 **어떤 단계에서도 완화하지 않는다.**
   - 완화 단계마다 무엇을 완화하는지(예: 고민 일치도 · 향 계열 범위) 정의가 필요하다.
   - 💡 제안: 완화 대상을 응답에 명시(`relaxed: ["concernMatch"]` 등). NestJS는 저장 전에 후보 성분을 제품 DB와 대조해 기피 성분이 있으면 제거한다(이중 검사).
2. **`score` 범위** — mock은 `84`처럼 0~100 정수. 0~1이 될 가능성이 있는지 확정 필요(프론트엔드는 0~100 표시).
3. **`category` 값** — mock은 한글 라벨("토너"). 💡 코드(`toner` 등)로 받고 라벨은 프론트엔드에서 관리하길 제안. NestJS 제품 카테고리: `toner serum ampoule cream gel_cream balm pad cleanser sunscreen`.
4. **액티브 성분 코드** — mock 주의사항 `pair`가 `["retinol", "aha"]`. musely 프로필 코드는 `aha_bha`(AHA/BHA 통합), `vitamin_c`, `niacinamide`. 같은 코드 체계로 맞출지 결정 필요.
5. **`severity`** — ai-core `caution | avoid` ↔ 프론트엔드 `LOW | MEDIUM | HIGH`. 💡 ai-core 값을 그대로 쓰고 프론트엔드가 맞추는 방향 검토.
6. **`itemId` 체계** — ai-core의 `p_001`이 NestJS 제품 DB의 ID와 같은 값이어야 이미지 · 성분 보강과 기피 성분 이중 검사가 가능하다. 카탈로그를 누가 관리하는지(NestJS DB → ai-core 인덱싱?) 결정 필요.
7. **`profileId`** — NestJS 프로필 ID(문자열)를 보낸다. ai-core가 이 값으로 무엇을 하는지(로그용?) 확인.
8. **진행률 `progress`** — 현재 계약에 없음. 프론트엔드는 실제 값이 있을 때만 퍼센트를 표시하므로 없어도 된다.
9. **Job 취소** — 현재 계약에 없음. 프론트엔드 "취소"는 화면 이탈 + 폴링 중단만 의미한다. 필요하면 `DELETE /jobs/{id}` 추가 검토.
10. **보관 기간** — ai-core가 Job을 얼마나 보관하는지(재시작 시 사라지는지). NestJS는 DONE 결과를 자체 DB에 저장하므로 짧아도 되지만, 폴링 도중 사라지면 FAILED 처리된다.
11. **인증** — NestJS → ai-core 호출에 서비스 간 인증(API Key 헤더 등)을 둘지. 💡 운영 환경에서는 `X-Internal-Api-Key` 같은 헤더 제안.
12. **시간 제한** — NestJS 호출 타임아웃은 `AI_SERVICE_TIMEOUT_MS`(기본 5초, 요청 1회당). 전체 Job 처리 시간 목표(예: 10초 이내)도 합의 필요.

## 5. NestJS 쪽 구현 현황
- `AiClient`(abstract class) · `MockAiClient` · `HttpAiClient` · `ai-job.mapper` — STEP 06 ✅ (단위 테스트 포함)
- `AI_CLIENT=http` + `AI_SERVICE_URL=https://musely-ai-core-mock.onrender.com`으로 mock 서버 호출 확인 ✅
- 추천 Job 저장 · 결과 저장 · 이중 검사 — STEP 07~09 ⏳
