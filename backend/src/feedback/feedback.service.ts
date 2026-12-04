import { Injectable } from '@nestjs/common';
import { notImplemented } from '../common/exceptions/not-implemented.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import type {
  CreateFeedbackDto,
  FeedbackResponseDto,
} from './dto/feedback.dto.js';

/**
 * 추천 피드백 — STEP 07: 본인 추천에만 작성 가능(아니면 404), 추천당 1개(다시 보내면 갱신)
 */
@Injectable()
export class FeedbackService {
  create(
    _member: AuthenticatedMember,
    _dto: CreateFeedbackDto,
  ): Promise<FeedbackResponseDto> {
    notImplemented('STEP 07', '추천 피드백 저장');
  }
}
