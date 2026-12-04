/* ──────────────────────────────────────────────────────────────
   뷰티 프로필 코드값 — frontend/src/lib/profile/options.ts 와 동일하게 유지
   (값 = API · DB · AI에 전달되는 영문 코드, 화면 라벨은 프론트엔드에서만 관리)
   ────────────────────────────────────────────────────────────── */

export const SKIN_TYPES = ['dry', 'oily', 'combination', 'sensitive'] as const;
export const CONCERNS = [
  'acne',
  'pores',
  'flaking',
  'redness',
  'wrinkles',
  'pigmentation',
  'blackheads',
  'dryness',
] as const;
/** 기본 기피 성분 코드 — 직접 입력한 성분명(문자열)도 허용 */
export const AVOID_PRESETS = [
  'alcohol',
  'fragrance',
  'paraben',
  'essential_oil',
] as const;
export const CURRENT_ACTIVES = [
  'retinol',
  'vitamin_c',
  'aha_bha',
  'niacinamide',
] as const;
export const SCENT_FAMILIES = [
  'woody',
  'floral',
  'citrus',
  'musk',
  'spicy',
  'fruity',
  'aquatic',
] as const;
export const OCCASIONS = ['daily', 'office', 'date', 'special'] as const;

export type SkinType = (typeof SKIN_TYPES)[number];
export type Concern = (typeof CONCERNS)[number];
export type CurrentActive = (typeof CURRENT_ACTIVES)[number];
export type ScentFamily = (typeof SCENT_FAMILIES)[number];
export type Occasion = (typeof OCCASIONS)[number];

/** 기피 성분 입력 제한 — 프론트엔드 ingredients.ts 와 동일 */
export const INGREDIENT_MAX_LENGTH = 40;
export const AVOID_MAX_COUNT = 30;

/** 추천 범위 (ai-core track과 동일한 소문자) */
export const RECOMMENDATION_TRACKS = ['cosmetic', 'fragrance', 'both'] as const;
export type RecommendationTrack = (typeof RECOMMENDATION_TRACKS)[number];

export const JOB_STATUSES = ['PENDING', 'RUNNING', 'DONE', 'FAILED'] as const;
export type RecommendationJobStatus = (typeof JOB_STATUSES)[number];
