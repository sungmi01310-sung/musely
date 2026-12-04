/* ──────────────────────────────────────────────────────────────
   ai-core(FastAPI, 나연님 담당) 통신 타입
   출처: https://musely-ai-core-mock.onrender.com/openapi.json (v0.1.0, "1주차 계약 확인용 mock")
   → 확정 명세가 아니므로 docs/AI_API_CONTRACT.md 에서 협의 후 갱신합니다.
   이 타입은 NestJS ↔ FastAPI 사이에서만 쓰고, 프론트엔드 응답으로 그대로 내보내지 않습니다.
   ────────────────────────────────────────────────────────────── */

export type AiTrack = 'cosmetic' | 'fragrance' | 'both';
export type AiJobStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED';
export type AiStepKey = 'profile' | 'search' | 'conflict' | 'commentary';
export type AiStepStatus = 'pending' | 'running' | 'done' | 'skipped';
export type AiErrorCode =
  'TIMEOUT' | 'LLM_ERROR' | 'INTERNAL' | 'JOB_NOT_FOUND' | 'VALIDATION_ERROR';

/** POST /jobs 요청 (mock의 _mockDelay · _mockFail · _mockFixture 는 실제 서버에 없음 → 보내지 않음) */
export interface AiCreateJobRequest {
  profileId: string;
  track: AiTrack;
  skinType: string | null;
  category?: string | null;
  concerns: string[];
  avoidIngredients: string[];
  currentActives: string[];
  preferredScentFamilies: string[];
  occasion: string | null;
}

/** POST /jobs → 202 */
export interface AiJobAccepted {
  jobId: string;
  status: AiJobStatus;
}

export interface AiStep {
  key: AiStepKey;
  label: string;
  status: AiStepStatus;
  elapsedMs?: number | null;
}

export interface AiFragranceNotes {
  family?: string | null;
  top: string[];
  heart: string[];
  base: string[];
}

export interface AiCandidate {
  itemId: string;
  name: string;
  brand: string;
  score: number;
  /** 추천 이유 */
  note: string;
  category?: string | null;
  notes?: AiFragranceNotes | null;
}

export interface AiCaution {
  pair: string[];
  pairLabels: string[];
  severity: 'caution' | 'avoid';
  message: string;
  source: string;
  confidence: 'low' | 'medium' | 'high';
}

export interface AiResult {
  summary: string;
  cosmetic: AiCandidate[];
  fragrance: AiCandidate[];
  cautions: AiCaution[];
  relaxationLevel: number;
  blockedBy: string[];
}

/** GET /jobs/{jobId} */
export interface AiJobStatusResponse {
  jobId: string;
  status: AiJobStatus;
  steps: AiStep[];
  result: AiResult | null;
  error: { code: AiErrorCode; message: string } | null;
  elapsedMs: number;
}
