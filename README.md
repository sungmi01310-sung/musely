# musely

AI 맞춤 화장품 · 향수 추천 플랫폼. 피부 타입, 피부 고민, 기피 성분, 사용 중인 성분, 향 취향을 바탕으로 제품을 추천하고 그 이유를 설명합니다.

## 구성

| 폴더 | 내용 | 상태 |
|---|---|---|
| `frontend/` | Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 | STEP 01–05 완료 (디자인은 계속 개선) |
| `backend/` | NestJS 12 · TypeScript · Swagger · class-validator (STEP 07: Prisma · MySQL · Redis · Passport/JWT) | STEP 06 기본 구축 완료 |
| `docs/` | 아키텍처 · API 명세 · AI 연동 계약 · 로드맵 | |

AI 추천 서비스(FastAPI · LangGraph · Vector DB · LLM)는 나연님이 별도로 개발합니다. 통신 방향은 **Next.js → NestJS → FastAPI**.

## 실행

```bash
# 프론트엔드 — http://localhost:3000
cd frontend
npm install
npm run dev

# 백엔드 — http://localhost:10000/api , Swagger http://localhost:10000/api/docs
cd backend
npm install
cp .env.example .env   # 개발은 기본값 그대로도 실행됩니다
npm run start:dev
```

Node.js 20 이상이 필요합니다.

## 진행 상황

- [x] STEP 01 디자인 시스템 · 메인 홈
- [x] STEP 02 로그인 · 회원가입 (UI만, 인증 API 미연결)
- [x] STEP 03 피부 · 향 취향 프로필 (Mock 저장)
- [x] STEP 04 AI 추천 진행 · 결과 화면 (Mock 어댑터)
- [x] STEP 05 추천 히스토리 · 마이페이지(설정)
- [x] STEP 06 NestJS 백엔드 기본 구축 (Health 구현, 나머지 API는 명세 · 검증까지 — 501)
- [ ] STEP 07 MySQL · Prisma · Redis · JWT 인증
- [ ] STEP 08 프론트엔드 ↔ 백엔드 연동
- [ ] STEP 09 AI 서비스 연동
- [ ] STEP 10 테스트 · 배포

> 프론트엔드의 추천 · 프로필 · 피드백은 아직 브라우저에만 저장되는 개발용 Mock이며, 화면에 "Mock/샘플"로 표시됩니다.
> 백엔드의 DB가 필요한 API는 성공을 가장하지 않고 `501 Not Implemented`를 반환합니다.

## 문서
- [개발 원칙 (CLAUDE.md)](CLAUDE.md)
- [아키텍처](docs/ARCHITECTURE.md)
- [REST API 명세](docs/API_SPEC.md)
- [AI 서비스 연동 계약 (협의용 초안)](docs/AI_API_CONTRACT.md)
- [개발 로드맵](docs/DEVELOPMENT_ROADMAP.md)
