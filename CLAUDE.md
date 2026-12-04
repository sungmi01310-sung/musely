# musely — 개발 원칙 (모든 STEP에 적용)

AI 맞춤 화장품 · 향수 추천 플랫폼. 프론트엔드 + NestJS 백엔드는 성미 담당, AI·LLM 추천 엔진(FastAPI)은 나연 담당.
목표는 기능만 동작하는 포트폴리오가 아니라 **디자인 완성도와 기술 완성도를 모두 갖춘 실서비스 수준의 프리미엄 뷰티 플랫폼**.

## 진행 방식
- 10단계 로드맵(`docs/DEVELOPMENT_ROADMAP.md`)을 STEP 단위로 진행하고, **각 STEP이 끝나면 결과를 정리한 뒤 사용자 확인을 기다린다.** 다음 STEP을 미리 만들지 않는다.
- 요청서(프롬프트)와 화면 설계 PDF(`Desktop/musely 화면 설계 (웹).pdf`)가 다르면 요청서를 따르고 차이를 알린다.
- 실행하지 못한 테스트를 통과했다고 쓰지 않는다. 구현되지 않은 기능을 동작하는 것처럼 표시하지 않는다(가짜 로그인 · 가짜 JWT · 가짜 저장 성공 금지).

## 기술 스택 (고정)
- Frontend: Next.js · React · TypeScript · Tailwind CSS (`frontend/`)
- Backend: NestJS · TypeScript · Prisma · MySQL · Redis · Passport · JWT · bcrypt · Swagger · class-validator/transformer (`backend/`)
- Infra: Docker · GitHub · AWS EC2
- **사용하지 않음: Spring Boot · JPA · PostgreSQL** (`Desktop/backend`의 예전 Spring 코드는 API 계약 참고용으로만)

## 프론트엔드 디자인은 "확정되지 않음"
- 홈 레이아웃, 브랜드 컬러 · 타이포, Header/Footer, 카드 · 버튼 · 폼, 프로필 UI, 추천 애니메이션, 결과 · 히스토리 · 마이페이지, 반응형, 인터랙션 모두 **계속 수정될 수 있다.** 현재 디자인을 최종본으로 취급하지 않는다.
- 사용자가 주는 디자인 레퍼런스와 수정 요청을 반영할 수 있도록 유연하게 만든다.

### UI와 비즈니스 로직 분리
- UI 컴포넌트 안에 API 호출 · 복잡한 비즈니스 로직을 직접 쓰지 않는다. API 호출은 `lib/api/*`(서비스)와 어댑터, 데이터 흐름은 훅/Provider로 분리한다.
- 디자인 변경이 API · DB 수정으로 번지지 않게 한다. 반대로 백엔드는 프론트엔드의 시각 디자인에 종속되지 않는다.
- 디자인 변경으로 새 기능 · 데이터 필드가 필요하면 **영향 범위를 먼저 분석하고 API 명세 변경 여부를 확인**한 뒤 진행한다.

### 디자인 토큰
- 색 · 폰트 · 여백 · 라운드 · 그림자 · 모션은 `frontend/src/app/globals.css`의 `@theme` 토큰과 공통 유틸리티(`display`, `eyebrow`, `grain` 등) · 공통 UI(`components/ui/*`)로 관리한다. 페이지마다 같은 스타일을 반복하지 않는다.
- 브랜드 컬러 · 콘셉트를 바꿀 때 토큰만 고치면 전체에 반영되도록 유지한다.

### 디자인 수정 요청 처리 순서
1. 기존 화면 · 컴포넌트 분석 → 2. 요청 · 레퍼런스 분석 → 3. 수정 범위와 기존 기능 영향 확인 → 4. 디자인 수정 → 5. 기존 기능 동작 확인 → 6. 모바일 반응형 확인 → 7. TypeScript · 빌드 검증 → 8. 결과 정리
- 디자인을 바꾼다는 이유로 인증 · API · 상태 관리 · 폼 검증 · 라우팅 기능을 삭제하지 않는다.

## Git
- 커밋 · push는 사용자가 요청할 때만 한다. 기본 GitHub 계정이 다르므로 push는 `sungmi01310-sung` 계정 토큰으로 한다.
- **백엔드 작업과 디자인 수정은 가능하면 별도 커밋**으로 나눈다.
- `.env`, 키 파일은 절대 커밋하지 않는다(`.env.example`만).

## 데이터베이스 (MySQL 8.4 · Prisma 7)
- 설계 기준은 `docs/DATABASE_SCHEMA.md`. 스키마를 바꾸면 Migration(`npm run prisma:migrate -- --name …`)을 만들고 Git으로 관리한다.
- **`prisma migrate reset` · `db push --force-reset` · `--accept-data-loss`, DB · 테이블 DROP 등 데이터가 사라지는 작업은 반드시 사용자에게 먼저 확인**한다. 기존 데이터를 강제 초기화하지 않는다.
- 삭제 정책이 확정되지 않은 관계에 Cascade Delete를 임의로 넣지 않는다.
- 로컬 MySQL은 포터블 설치(`%USERPROFILE%\.musely`)이며 `npm run db:start`로 켠다. DB 비밀번호는 `backend/.env` · `.musely/mysql-root.txt`에만 있고 커밋하지 않는다.
- UI는 DB 구조를 직접 알지 않는다(화면 ← API DTO ← 서비스 변환 ← Prisma 모델). 디자인 변경으로 필드가 필요하면 영향 범위부터 확인한다.

## 데이터 · 보안 원칙
- 기피 성분(avoidIngredients)은 추천에서 **어떤 경우에도 자동 완화하지 않는 하드 필터**. 성분 정보가 없는 제품(UNKNOWN)은 기피 성분이 있는 사용자에게 추천하지 않는다.
- 회원 개인 데이터는 요청 본문의 userId가 아니라 **인증된 JWT의 회원**으로만 조회한다. 명칭은 `Member`로 통일(User 혼용 금지).
- 오류 응답에 스택 · 비밀번호 · 토큰 · 내부 메시지를 넣지 않는다.

## 폴더별 안내
- `frontend/AGENTS.md` — Next.js 16 주의사항 (코드 작성 전 `node_modules/next/dist/docs` 확인)
- `backend/AGENTS.md` — NestJS 12 주의사항 (ESM, `.js` import, Vitest)
- `docs/` — ARCHITECTURE · API_SPEC · AI_API_CONTRACT · DEVELOPMENT_ROADMAP
