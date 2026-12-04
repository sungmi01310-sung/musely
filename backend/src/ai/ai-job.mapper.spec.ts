import { toApiJobStatus } from './ai-job.mapper.js';
import type { AiJobStatusResponse } from './ai.types.js';

const base: AiJobStatusResponse = {
  jobId: 'ai_1',
  status: 'RUNNING',
  steps: [
    { key: 'profile', label: '프로필 분석', status: 'done' },
    { key: 'search', label: '제품 찾기', status: 'running' },
    { key: 'conflict', label: '성분 조합 검수', status: 'pending' },
    { key: 'commentary', label: '추천 이유 작성', status: 'pending' },
  ],
  result: null,
  error: null,
  elapsedMs: 1200,
};

describe('toApiJobStatus', () => {
  it('ai-core 단계 키 · 상태를 프론트엔드 표기로 바꾼다', () => {
    expect(toApiJobStatus(base)).toEqual({
      status: 'RUNNING',
      steps: [
        { key: 'PROFILE_ANALYSIS', status: 'DONE' },
        { key: 'PRODUCT_MATCHING', status: 'RUNNING' },
        { key: 'INGREDIENT_CHECK', status: 'PENDING' },
        { key: 'REASON_WRITING', status: 'PENDING' },
      ],
    });
  });

  it('생략된 단계는 SKIPPED (향수 전용 트랙)', () => {
    const view = toApiJobStatus({
      ...base,
      steps: [{ key: 'conflict', label: '', status: 'skipped' }],
    });
    expect(view.steps).toEqual([
      { key: 'INGREDIENT_CHECK', status: 'SKIPPED' },
    ]);
  });

  it('FAILED면 진행 중 단계를 FAILED로, AI 내부 메시지는 감춘다', () => {
    const view = toApiJobStatus({
      ...base,
      status: 'FAILED',
      error: { code: 'LLM_ERROR', message: 'OpenAI 429 rate limit key=sk-xxx' },
    });
    expect(view.status).toBe('FAILED');
    expect(view.steps[1]).toEqual({
      key: 'PRODUCT_MATCHING',
      status: 'FAILED',
    });
    expect(view.error?.code).toBe('SERVER_ERROR');
    expect(JSON.stringify(view)).not.toContain('sk-xxx');
  });

  it('AI TIMEOUT은 TIMEOUT으로 전달', () => {
    const view = toApiJobStatus({
      ...base,
      status: 'FAILED',
      error: { code: 'TIMEOUT', message: 'x' },
    });
    expect(view.error?.code).toBe('TIMEOUT');
  });
});
