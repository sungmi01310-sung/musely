import { randomUUID } from 'node:crypto';
import { AiClient, AiJobNotFoundError } from './ai.client.js';
import type {
  AiCandidate,
  AiCreateJobRequest,
  AiJobAccepted,
  AiJobStatusResponse,
  AiStep,
  AiStepKey,
} from './ai.types.js';

/* ──────────────────────────────────────────────────────────────
   ⚠️ Mock AI Client — AI 서버 없이 백엔드 흐름을 개발하기 위한 시뮬레이션
   - 메모리에만 저장 (서버 재시작 시 사라짐)
   - 단계 진행은 경과 시간으로 흉내 냄 — 실제 AI 처리 아님
   - 가상의 샘플 후보만 반환하며, 기피 성분 코드는 하드 필터로 제외(완화 없음)
   ────────────────────────────────────────────────────────────── */

type MockJob = { request: AiCreateJobRequest; createdAt: number };

type MockCandidate = AiCandidate & { avoid: string[] };

const STEPS: { key: AiStepKey; label: string }[] = [
  { key: 'profile', label: '프로필 분석' },
  { key: 'search', label: '조건에 맞는 제품 찾기' },
  { key: 'conflict', label: '성분 조합 검수' },
  { key: 'commentary', label: '추천 이유 작성' },
];

const COSMETICS: MockCandidate[] = [
  {
    itemId: 'sample-cos-01',
    name: '카밍 배리어 세럼',
    brand: 'Atelier Calme',
    category: 'serum',
    score: 90,
    note: '[샘플] 진정 성분 중심의 세럼이에요.',
    avoid: [],
  },
  {
    itemId: 'sample-cos-02',
    name: '클래리파잉 BHA 토너',
    brand: 'Maison Lune',
    category: 'toner',
    score: 82,
    note: '[샘플] 모공 고민에 맞춘 토너예요.',
    avoid: ['alcohol'],
  },
];
const FRAGRANCES: MockCandidate[] = [
  {
    itemId: 'sample-fra-02',
    name: '소프트 머스크',
    brand: 'Atelier Calme',
    score: 88,
    note: '[샘플] 포근한 머스크 계열이에요.',
    notes: {
      family: 'musk',
      top: ['페어'],
      heart: ['화이트 머스크'],
      base: ['앰브레트'],
    },
    avoid: ['fragrance'],
  },
  {
    itemId: 'sample-fra-01',
    name: '우드 앤 리넨',
    brand: 'Maison Lune',
    score: 80,
    note: '[샘플] 차분한 우디 계열이에요.',
    notes: {
      family: 'woody',
      top: ['베르가못'],
      heart: ['아이리스'],
      base: ['샌달우드'],
    },
    avoid: ['alcohol', 'fragrance'],
  },
];

export class MockAiClient extends AiClient {
  readonly kind = 'mock';
  private readonly jobs = new Map<string, MockJob>();

  constructor(
    /** 단계 하나에 걸리는 시간(ms) — 테스트에서는 0으로 */
    private readonly stepMs = 1200,
  ) {
    super();
  }

  createJob(request: AiCreateJobRequest): Promise<AiJobAccepted> {
    const jobId = `mockai_${randomUUID()}`;
    this.jobs.set(jobId, { request, createdAt: Date.now() });
    return Promise.resolve({ jobId, status: 'PENDING' });
  }

  getJob(aiJobId: string): Promise<AiJobStatusResponse> {
    const job = this.jobs.get(aiJobId);
    if (!job) return Promise.reject(new AiJobNotFoundError(aiJobId));

    const elapsedMs = Date.now() - job.createdAt;
    const current =
      this.stepMs === 0 ? STEPS.length : Math.floor(elapsedMs / this.stepMs);
    const fragranceOnly = job.request.track === 'fragrance';
    const steps: AiStep[] = STEPS.map((s, i) => ({
      key: s.key,
      label: s.label,
      // 향수 전용 트랙은 성분 조합 검수 생략
      status:
        fragranceOnly && s.key === 'conflict'
          ? 'skipped'
          : i < current
            ? 'done'
            : i === current
              ? 'running'
              : 'pending',
    }));

    if (current < STEPS.length) {
      return Promise.resolve({
        jobId: aiJobId,
        status: current === 0 && elapsedMs < 300 ? 'PENDING' : 'RUNNING',
        steps,
        result: null,
        error: null,
        elapsedMs,
      });
    }

    const avoid = new Set(job.request.avoidIngredients);
    const pick = (list: MockCandidate[]) =>
      list
        .filter((c) => !c.avoid.some((a) => avoid.has(a)))
        .map(({ avoid: _avoid, ...c }) => c);
    const cosmetic = job.request.track === 'fragrance' ? [] : pick(COSMETICS);
    const fragrance = job.request.track === 'cosmetic' ? [] : pick(FRAGRANCES);
    const empty = cosmetic.length === 0 && fragrance.length === 0;

    return Promise.resolve({
      jobId: aiJobId,
      status: 'DONE',
      steps,
      result: {
        summary: empty
          ? '[샘플] 조건에 맞는 제품을 찾지 못했어요.'
          : '[샘플] Mock AI가 만든 예시 추천이에요.',
        cosmetic,
        fragrance,
        cautions: [],
        relaxationLevel: 0,
        blockedBy: empty ? [...avoid] : [],
      },
      error: null,
      elapsedMs,
    });
  }
}
