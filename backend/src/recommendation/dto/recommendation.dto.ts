import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import {
  JOB_STATUSES,
  RECOMMENDATION_TRACKS,
} from '../../common/types/beauty.js';
import { BeautyProfileDto } from '../../profile/dto/beauty-profile.dto.js';

/* ──────────────────────────────────────────────────────────────
   추천 API DTO — frontend/src/types/recommendation.ts 와 같은 모양
   (차이점은 docs/API_SPEC.md "프론트엔드 타입과의 차이" 참고)
   ────────────────────────────────────────────────────────────── */

const STEP_KEYS = [
  'PROFILE_ANALYSIS',
  'PRODUCT_MATCHING',
  'INGREDIENT_CHECK',
  'REASON_WRITING',
] as const;
const STEP_STATUSES = [
  'PENDING',
  'RUNNING',
  'DONE',
  'FAILED',
  'SKIPPED',
] as const;

/* ── Job ── */

export class CreateRecommendationDto {
  @ApiProperty({
    enum: RECOMMENDATION_TRACKS,
    example: 'both',
    description:
      '추천 범위. 프로필은 요청 본문이 아니라 토큰의 회원 프로필을 사용합니다.',
  })
  @IsIn(RECOMMENDATION_TRACKS)
  track: string;
}

export class CreateRecommendationResponseDto {
  @ApiProperty({ example: 'job_01JD7K2Q8R' })
  jobId: string;
}

export class RecommendationJobStepDto {
  @ApiProperty({ enum: STEP_KEYS })
  key: string;

  @ApiProperty({
    enum: STEP_STATUSES,
    description: 'SKIPPED: 향수 전용 추천에서 성분 조합 검수 생략',
  })
  status: string;
}

export class RecommendationJobErrorDto {
  @ApiProperty({ enum: ['SERVER_ERROR', 'TIMEOUT'], example: 'SERVER_ERROR' })
  code: string;

  @ApiProperty({ example: '추천 서버에서 문제가 생겼어요.' })
  message: string;
}

export class RecommendationJobResponseDto {
  @ApiProperty({ example: 'job_01JD7K2Q8R' })
  jobId: string;

  @ApiProperty({ enum: JOB_STATUSES, example: 'RUNNING' })
  status: string;

  @ApiPropertyOptional({
    example: 'rec_01JD7K2Q8R',
    description: 'DONE일 때만',
  })
  recommendationId?: string;

  @ApiPropertyOptional({ type: [RecommendationJobStepDto] })
  steps?: RecommendationJobStepDto[];

  @ApiPropertyOptional({
    example: 50,
    description: '0~100 — AI가 실제 값을 줄 때만 (현재 계약에는 없음)',
  })
  progress?: number;

  @ApiPropertyOptional({
    type: RecommendationJobErrorDto,
    description: 'FAILED일 때',
  })
  error?: RecommendationJobErrorDto;
}

/* ── Result ── */

export class FragranceNotesDto {
  @ApiProperty({ type: [String], example: ['베르가못'] })
  top: string[];

  @ApiProperty({ type: [String], example: ['아이리스'] })
  heart: string[];

  @ApiProperty({ type: [String], example: ['샌달우드'] })
  base: string[];
}

export class CosmeticRecommendationDto {
  @ApiProperty({ example: 'prd_01JD7K2Q8R' }) itemId: string;
  @ApiProperty({ example: 'Atelier Calme' }) brand: string;
  @ApiProperty({ example: '카밍 배리어 세럼' }) name: string;
  @ApiProperty({ example: 'serum' }) category: string;
  @ApiPropertyOptional({ example: 'https://cdn.musely.app/products/serum.jpg' })
  imageUrl?: string;
  @ApiProperty({
    type: [String],
    example: ['판테놀', '세라마이드 NP'],
    description: '제품 DB에서 보강',
  })
  keyIngredients: string[];
  @ApiProperty({
    example: '트러블 · 홍조 고민을 고려해 판테놀 중심으로 골랐어요.',
  })
  reason: string;
  @ApiPropertyOptional({ type: [String] }) reasonDetails?: string[];
  @ApiPropertyOptional({
    example: 90,
    description:
      '0~100 (ai-core score 그대로 — 0~100 정수로 확인됨, 범위는 협의 중)',
  })
  score?: number;
}

export class FragranceRecommendationDto {
  @ApiProperty({ example: 'frg_01JD7K2Q8R' }) itemId: string;
  @ApiProperty({ example: 'Maison Lune' }) brand: string;
  @ApiProperty({ example: '우드 앤 리넨' }) name: string;
  @ApiProperty({ example: 'woody' }) family: string;
  @ApiPropertyOptional({ example: '오 드 퍼퓸' }) concentration?: string;
  @ApiPropertyOptional() imageUrl?: string;
  @ApiProperty({ type: FragranceNotesDto }) notes: FragranceNotesDto;
  @ApiProperty({ example: '선호한 우디 계열의 향이에요.' }) reason: string;
  @ApiPropertyOptional({ example: 80 }) score?: number;
}

export class IngredientCautionDto {
  @ApiProperty({ example: 'retinol+aha_bha' }) id: string;
  @ApiPropertyOptional({ type: [String], example: ['retinol', 'aha_bha'] })
  pair?: string[];
  @ApiPropertyOptional({ type: [String], example: ['레티놀', 'AHA/BHA'] })
  pairLabels?: string[];
  @ApiPropertyOptional() title?: string;
  @ApiProperty({ example: '같은 날 함께 쓰면 자극이 느껴질 수 있어요.' })
  message: string;
  @ApiPropertyOptional({
    enum: ['LOW', 'MEDIUM', 'HIGH'],
    description: 'AI가 제공할 때만 (ai-core: caution · avoid → 매핑 협의 필요)',
  })
  severity?: string;
  @ApiPropertyOptional({ example: '일반적 스킨케어 가이드라인' })
  source?: string;
  @ApiPropertyOptional({ example: 'medium' }) confidence?: string;
}

export class RecommendationMetaDto {
  @ApiProperty({ enum: ['mock', 'api'], example: 'api' }) source: string;
  @ApiProperty({ example: false, description: '샘플 데이터 여부' })
  sample: boolean;
}

export class RecommendationResultDto {
  @ApiProperty({ example: 'rec_01JD7K2Q8R' }) id: string;
  @ApiProperty({ example: 'job_01JD7K2Q8R' }) jobId: string;
  @ApiProperty({ enum: RECOMMENDATION_TRACKS }) track: string;
  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' }) createdAt: string;
  @ApiProperty({
    example:
      '복합성 피부와 트러블 고민을 고려해 알코올이 확인된 제품은 제외하고 골랐어요.',
  })
  summary: string;
  @ApiProperty({
    type: BeautyProfileDto,
    description: '추천 요청 당시 프로필 스냅샷',
  })
  profile: BeautyProfileDto;
  @ApiProperty({ type: [CosmeticRecommendationDto] })
  cosmetics: CosmeticRecommendationDto[];
  @ApiProperty({ type: [FragranceRecommendationDto] })
  fragrances: FragranceRecommendationDto[];
  @ApiProperty({ type: [IngredientCautionDto] })
  cautions: IngredientCautionDto[];
  @ApiPropertyOptional({
    example: 0,
    description: '조건 완화 단계 — 기피 성분은 어떤 단계에서도 완화하지 않음',
  })
  relaxationLevel?: number;
  @ApiPropertyOptional({
    type: [String],
    description: '결과가 비었을 때 후보를 걸러낸 조건',
  })
  blockedBy?: string[];
  @ApiProperty({ type: RecommendationMetaDto }) meta: RecommendationMetaDto;
}

/* ── History ── */

export class RecommendationListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: RECOMMENDATION_TRACKS,
    description: '유형 필터',
  })
  @IsOptional()
  @IsIn(RECOMMENDATION_TRACKS)
  track?: string;
}

export class RecommendationHistoryItemDto {
  @ApiProperty({ example: 'rec_01JD7K2Q8R' }) id: string;
  @ApiProperty({ example: 'rec_01JD7K2Q8R' }) recommendationId: string;
  @ApiProperty({
    enum: RECOMMENDATION_TRACKS,
    description: '실제로 담긴 제품 기준 유형',
  })
  track: string;
  @ApiProperty() summary: string;
  @ApiProperty({ example: 4 }) itemCount: number;
  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' }) createdAt: string;
  @ApiPropertyOptional({ example: 3 }) cosmeticCount?: number;
  @ApiPropertyOptional({ example: 1 }) fragranceCount?: number;
  @ApiPropertyOptional({ type: [String] }) thumbnailUrls?: string[];
  @ApiPropertyOptional({ type: [String], example: ['복합성', '트러블'] })
  tags?: string[];
}

export class RecommendationListResponseDto {
  @ApiProperty({ type: [RecommendationHistoryItemDto] })
  items: RecommendationHistoryItemDto[];
  @ApiProperty({ example: 4 }) total: number;
  @ApiProperty({ example: 1 }) page: number;
  @ApiProperty({ example: 20 }) limit: number;
}
