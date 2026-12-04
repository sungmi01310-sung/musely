import type {
  AiErrorCode,
  AiJobStatusResponse,
  AiStepKey,
  AiStepStatus,
} from './ai.types.js';

/* ──────────────────────────────────────────────────────────────
   ai-core 응답 → musely API 응답(프론트엔드 RecommendationJobResponse) 변환
   AI 쪽 표기가 바뀌어도 이 파일만 고치면 프론트엔드는 영향을 받지 않습니다.
   ────────────────────────────────────────────────────────────── */

export type ApiStepKey =
  | 'PROFILE_ANALYSIS'
  | 'PRODUCT_MATCHING'
  | 'INGREDIENT_CHECK'
  | 'REASON_WRITING';
export type ApiStepStatus =
  'PENDING' | 'RUNNING' | 'DONE' | 'FAILED' | 'SKIPPED';
export type ApiJobErrorCode = 'SERVER_ERROR' | 'TIMEOUT';

export interface ApiJobStatusView {
  status: AiJobStatusResponse['status'];
  steps: { key: ApiStepKey; status: ApiStepStatus }[];
  error?: { code: ApiJobErrorCode; message: string };
}

const STEP_KEY: Record<AiStepKey, ApiStepKey> = {
  profile: 'PROFILE_ANALYSIS',
  search: 'PRODUCT_MATCHING',
  conflict: 'INGREDIENT_CHECK',
  commentary: 'REASON_WRITING',
};

const STEP_STATUS: Record<AiStepStatus, ApiStepStatus> = {
  pending: 'PENDING',
  running: 'RUNNING',
  done: 'DONE',
  skipped: 'SKIPPED',
};

/** 사용자에게 AI 내부 오류 메시지를 그대로 보여주지 않음 */
const ERROR_VIEW: Record<
  AiErrorCode,
  { code: ApiJobErrorCode; message: string }
> = {
  TIMEOUT: { code: 'TIMEOUT', message: '추천 처리 시간이 초과되었어요.' },
  LLM_ERROR: {
    code: 'SERVER_ERROR',
    message: '추천 이유를 작성하는 중 문제가 생겼어요.',
  },
  INTERNAL: { code: 'SERVER_ERROR', message: '추천 서버에서 문제가 생겼어요.' },
  JOB_NOT_FOUND: {
    code: 'SERVER_ERROR',
    message: '추천 작업을 찾을 수 없어요.',
  },
  VALIDATION_ERROR: {
    code: 'SERVER_ERROR',
    message: '추천 요청을 처리하지 못했어요.',
  },
};

export function toApiJobStatus(ai: AiJobStatusResponse): ApiJobStatusView {
  const steps = ai.steps
    .filter((s) => s.key in STEP_KEY)
    .map((s) => ({
      key: STEP_KEY[s.key],
      status: STEP_STATUS[s.status] ?? 'PENDING',
    }));

  if (ai.status === 'FAILED') {
    // 진행 중이던 단계를 실패로 표시 (프론트엔드 실패 아이콘)
    const running = steps.findIndex((s) => s.status === 'RUNNING');
    if (running >= 0) steps[running] = { ...steps[running], status: 'FAILED' };
    const error =
      (ai.error && ERROR_VIEW[ai.error.code]) ?? ERROR_VIEW.INTERNAL;
    return { status: 'FAILED', steps, error };
  }
  return { status: ai.status, steps };
}
