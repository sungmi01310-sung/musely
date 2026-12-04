import { Injectable } from '@nestjs/common';
import { AiClient } from '../ai/ai.client.js';
import { notImplemented } from '../common/exceptions/not-implemented.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import type {
  CreateRecommendationDto,
  CreateRecommendationResponseDto,
  RecommendationJobResponseDto,
  RecommendationListQueryDto,
  RecommendationListResponseDto,
  RecommendationResultDto,
} from './dto/recommendation.dto.js';

/* ──────────────────────────────────────────────────────────────
   추천 — Lazy Relay Polling (STEP 07~09에서 구현)

   createJob (POST /recommendations → 202)
     1. 토큰의 회원 → 저장된 뷰티 프로필 조회 (없으면 400 PROFILE_REQUIRED)
     2. RecommendationJob(PENDING, 프로필 스냅샷) 저장
     3. aiClient.createJob() → aiJobId 저장
     4. { jobId } 반환

   getJob (GET /recommendations/jobs/:jobId — 프론트엔드가 약 1초마다 호출)
     1. 내 Job인지 확인 (아니면 404)
     2. 이미 DONE/FAILED → 저장된 상태 그대로 반환 (AI 재호출 없음)
     3. 아니면 aiClient.getJob(aiJobId) 1회 → 상태 갱신
        DONE이면 결과 검증 · 저장(Recommendation) 후 recommendationId 반환
     → 별도 스케줄러 · 큐 · WebSocket 없이, 폴링 요청이 올 때만 AI에 물어봄

   결과 저장 전 검증 (기피 성분은 어떤 경우에도 완화하지 않음)
     - AI 후보를 제품 DB와 대조해 기피 성분이 포함된 후보는 제거 (방어적 이중 검사)
     - 이미지 · 주요 성분은 제품 DB로 보강
   ────────────────────────────────────────────────────────────── */
@Injectable()
export class RecommendationService {
  constructor(private readonly aiClient: AiClient) {}

  /** 현재 연결된 AI 클라이언트 종류 (mock | http) */
  get aiClientKind(): string {
    return this.aiClient.kind;
  }

  createJob(
    _member: AuthenticatedMember,
    _dto: CreateRecommendationDto,
  ): Promise<CreateRecommendationResponseDto> {
    notImplemented('STEP 07', '추천 요청');
  }

  getJob(
    _member: AuthenticatedMember,
    _jobId: string,
  ): Promise<RecommendationJobResponseDto> {
    notImplemented('STEP 07', '추천 진행 상태 조회');
  }

  get(
    _member: AuthenticatedMember,
    _id: string,
  ): Promise<RecommendationResultDto> {
    notImplemented('STEP 07', '추천 결과 조회');
  }

  list(
    _member: AuthenticatedMember,
    _query: RecommendationListQueryDto,
  ): Promise<RecommendationListResponseDto> {
    notImplemented('STEP 07', '추천 히스토리');
  }
}
